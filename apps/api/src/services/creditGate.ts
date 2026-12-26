import type { AppDb } from '../db/client.js';
import { newId } from '../lib/crypto.js';
import { getPlanConfig, type CreditChannel, type PlanTier } from './plans.js';

export function currentMonthKey(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function getSystemSetting(db: AppDb, key: string, fallback = ''): string {
  const row = db.prepare('SELECT value FROM system_settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? row.value : fallback;
}

export function setSystemSetting(db: AppDb, key: string, value: string, now = new Date()): void {
  const ts = now.toISOString();
  db.prepare(
    `INSERT INTO system_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run(key, value, ts);
}

export function getGlobalWaStatus(db: AppDb, now = new Date()): {
  paused: boolean;
  dailyCap: number;
  sentToday: number;
} {
  const paused = getSystemSetting(db, 'global_wa_paused', '0') === '1';
  const dailyCap = Math.max(0, Number(getSystemSetting(db, 'global_wa_daily_cap', '10000')) || 10000);
  const dayPrefix = now.toISOString().slice(0, 10);
  const row = db
    .prepare(
      `SELECT COUNT(*) as c FROM message_logs
       WHERE substr(created_at, 1, 10) = ?
         AND status IN ('SENT', 'DELIVERED', 'READ', 'QUEUED')`
    )
    .get(dayPrefix) as { c: number } | undefined;
  return { paused, dailyCap, sentToday: row?.c ?? 0 };
}

function columnSet(channel: CreditChannel): { rem: string; topup: string; used: string } {
  if (channel === 'wa_utility') {
    return { rem: 'wa_utility_remaining', topup: 'wa_utility_topup_remaining', used: 'wa_utility_used' };
  }
  return { rem: 'wa_marketing_remaining', topup: 'wa_marketing_topup_remaining', used: 'wa_marketing_used' };
}

/**
 * Ensures tenant_quotas exists AND performs automatic monthly rollover:
 * - Resets monthly base allowance to current plan_configs caps on a new UTC month
 * - PRESERVES unused paid top-up credits across month boundaries!
 * - Clears automatic quota-exhaustion lock reason on rollover
 */
export function ensureTenantQuota(db: AppDb, cafeId: string, now = new Date()): void {
  const mk = currentMonthKey(now);
  const ts = now.toISOString();
  const existing = db
    .prepare('SELECT cafe_id, month_key FROM tenant_quotas WHERE cafe_id = ?')
    .get(cafeId) as { cafe_id: string; month_key: string } | undefined;

  if (!existing) {
    const cafe = db.prepare('SELECT plan_tier FROM cafes WHERE id = ?').get(cafeId) as { plan_tier: PlanTier } | undefined;
    const cfg = getPlanConfig(db, cafe?.plan_tier || 'starter');
    db.prepare(
      `INSERT INTO tenant_quotas (
        cafe_id, month_key,
        wa_marketing_remaining, wa_utility_remaining,
        wa_marketing_topup_remaining, wa_utility_topup_remaining,
        wa_marketing_used, wa_utility_used,
        email_remaining, sms_remaining, email_used, sms_used, updated_at
      ) VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, ?)`
    ).run(cafeId, mk, cfg.waMarketingCap, cfg.waUtilityCap, ts);
    return;
  }

  if (existing.month_key !== mk) {
    const cafe = db
      .prepare('SELECT plan_tier, wa_api_lock_reason FROM cafes WHERE id = ?')
      .get(cafeId) as { plan_tier: PlanTier; wa_api_lock_reason: string | null } | undefined;
    const cfg = getPlanConfig(db, cafe?.plan_tier || 'starter');
    db.prepare(
      `UPDATE tenant_quotas
       SET month_key = ?,
           wa_marketing_remaining = ?,
           wa_utility_remaining = ?,
           wa_marketing_used = 0,
           wa_utility_used = 0,
           email_remaining = 0,
           sms_remaining = 0,
           email_used = 0,
           sms_used = 0,
           updated_at = ?
       WHERE cafe_id = ?`
    ).run(mk, cfg.waMarketingCap, cfg.waUtilityCap, ts, cafeId);

    if (cafe?.wa_api_lock_reason && /monthly|quota|limit/i.test(cafe.wa_api_lock_reason)) {
      db.prepare('UPDATE cafes SET wa_api_lock_reason = NULL WHERE id = ?').run(cafeId);
    }

    const ins = db.prepare(
      `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`
    );
    const cur = db
      .prepare(
        'SELECT wa_marketing_topup_remaining as mt, wa_utility_topup_remaining as ut FROM tenant_quotas WHERE cafe_id = ?'
      )
      .get(cafeId) as { mt: number; ut: number };
    ins.run(newId('led'), cafeId, 'wa_marketing', cfg.waMarketingCap, cfg.waMarketingCap + (cur?.mt || 0), `Monthly rollover (${mk})`, ts);
    ins.run(newId('led'), cafeId, 'wa_utility', cfg.waUtilityCap, cfg.waUtilityCap + (cur?.ut || 0), `Monthly rollover (${mk})`, ts);
  }
}

export function refillTenantQuotaForPlan(
  db: AppDb,
  cafeId: string,
  tier: PlanTier,
  reason: string,
  refId?: string,
  now = new Date()
): void {
  const cfg = getPlanConfig(db, tier);
  const ts = now.toISOString();
  const mk = currentMonthKey(now);
  ensureTenantQuota(db, cafeId, now);

  db.prepare(
    `UPDATE tenant_quotas
     SET month_key = ?,
         wa_marketing_remaining = ?,
         wa_utility_remaining = ?,
         wa_marketing_used = 0,
         wa_utility_used = 0,
         email_remaining = 0,
         sms_remaining = 0,
         email_used = 0,
         sms_used = 0,
         updated_at = ?
     WHERE cafe_id = ?`
  ).run(mk, cfg.waMarketingCap, cfg.waUtilityCap, ts, cafeId);

  // Clear quota-exhaustion lock on plan renewal/upgrade (manual admin fraud lock stays untouched)
  db.prepare(
    `UPDATE cafes
     SET wa_api_lock_reason = CASE WHEN wa_api_lock_reason LIKE '%limit%' OR wa_api_lock_reason LIKE '%quota%' OR wa_api_lock_reason LIKE '%exhaust%' THEN NULL ELSE wa_api_lock_reason END,
         wa_api_locked = CASE WHEN wa_api_lock_reason LIKE '%limit%' OR wa_api_lock_reason LIKE '%quota%' OR wa_api_lock_reason LIKE '%exhaust%' THEN 0 ELSE wa_api_locked END
     WHERE id = ?`
  ).run(cafeId);

  const cur = db
    .prepare(
      'SELECT wa_marketing_topup_remaining as mt, wa_utility_topup_remaining as ut FROM tenant_quotas WHERE cafe_id = ?'
    )
    .get(cafeId) as { mt: number; ut: number };

  const ins = db.prepare(
    `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  if (cfg.waMarketingCap > 0) {
    ins.run(newId('led'), cafeId, 'wa_marketing', cfg.waMarketingCap, cfg.waMarketingCap + (cur?.mt || 0), reason, refId || null, ts);
  }
  if (cfg.waUtilityCap > 0) {
    ins.run(newId('led'), cafeId, 'wa_utility', cfg.waUtilityCap, cfg.waUtilityCap + (cur?.ut || 0), reason, refId || null, ts);
  }
}

export function addTopUpCredits(
  db: AppDb,
  cafeId: string,
  channel: CreditChannel,
  amount: number,
  reason: string,
  refId?: string,
  now = new Date()
): number {
  ensureTenantQuota(db, cafeId, now);
  const { rem, topup } = columnSet(channel);
  const ts = now.toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`UPDATE tenant_quotas SET ${topup} = ${topup} + ?, updated_at = ? WHERE cafe_id = ?`).run(
      amount,
      ts,
      cafeId
    );
    const row = db
      .prepare(`SELECT ${rem} as baseRem, ${topup} as topupRem FROM tenant_quotas WHERE cafe_id = ?`)
      .get(cafeId) as { baseRem: number; topupRem: number };
    const totalBal = (row?.baseRem ?? 0) + (row?.topupRem ?? 0);

    // Auto-clear quota restriction when top-up unlocks the cafe
    db.prepare(
      `UPDATE cafes
       SET wa_api_lock_reason = CASE WHEN wa_api_lock_reason LIKE '%limit%' OR wa_api_lock_reason LIKE '%quota%' OR wa_api_lock_reason LIKE '%top-up%' THEN NULL ELSE wa_api_lock_reason END,
           wa_api_locked = CASE WHEN wa_api_lock_reason LIKE '%limit%' OR wa_api_lock_reason LIKE '%quota%' OR wa_api_lock_reason LIKE '%top-up%' THEN 0 ELSE wa_api_locked END
       WHERE id = ?`
    ).run(cafeId);

    db.prepare(
      `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(newId('led'), cafeId, channel, amount, totalBal, reason, refId || null, ts);

    db.exec('COMMIT');
    return totalBal;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }
}

export interface CreditGateResult {
  allowed: boolean;
  code?:
    | 'GLOBAL_PAUSED'
    | 'GLOBAL_DAILY_CAP'
    | 'CAFE_NOT_FOUND'
    | 'PLAN_EXPIRED'
    | 'API_RESTRICTED'
    | 'HOURLY_RATE_LIMITED'
    | 'QUOTA_EXHAUSTED';
  status?: 'quota_exhausted';
  upgradeRequired?: boolean;
  message?: string;
  balanceAfter?: number;
}

/**
 * Unbypassable atomic prepaid credit & restriction gate executed BEFORE every outbound Meta WhatsApp send.
 * Runs inside BEGIN IMMEDIATE so parallel requests cannot overspend a cafe's monthly allowance or bypass locks.
 */
export function deductCreditAtomic(
  db: AppDb,
  input: {
    cafeId: string;
    channel: CreditChannel;
    amount?: number;
    reason: string;
    refId?: string;
    recipient?: string;
    body?: string;
    skipRateLimit?: boolean;
    now?: Date;
  }
): CreditGateResult {
  const amount = Math.max(1, input.amount ?? 1);
  const now = input.now || new Date();
  const ts = now.toISOString();
  const { rem, topup, used } = columnSet(input.channel);

  ensureTenantQuota(db, input.cafeId, now);

  db.exec('BEGIN IMMEDIATE');
  try {
    // 1. Platform-wide 24/7 kill-switch
    const pausedRow = db.prepare("SELECT value FROM system_settings WHERE key = 'global_wa_paused'").get() as
      | { value: string }
      | undefined;
    if (pausedRow?.value === '1') {
      db.exec('ROLLBACK');
      return {
        allowed: false,
        code: 'GLOBAL_PAUSED',
        message: 'Outbound WhatsApp API is temporarily paused by platform administrator for maintenance.',
      };
    }

    // 2. Platform-wide daily safety spend cap (0 blocks all sends immediately)
    const capRow = db.prepare("SELECT value FROM system_settings WHERE key = 'global_wa_daily_cap'").get() as
      | { value: string }
      | undefined;
    const parsedCap = capRow?.value !== undefined ? Number(capRow.value) : 10000;
    const dailyCap = Number.isFinite(parsedCap) ? Math.max(0, parsedCap) : 10000;
    const dayPrefix = ts.slice(0, 10);
    const globalUsed = db
      .prepare(
        `SELECT COUNT(*) as c FROM message_logs
         WHERE substr(created_at, 1, 10) = ?
           AND status IN ('SENT', 'DELIVERED', 'READ', 'QUEUED')`
      )
      .get(dayPrefix) as { c: number } | undefined;
    if ((globalUsed?.c ?? 0) >= dailyCap) {
      db.exec('ROLLBACK');
      return {
        allowed: false,
        code: 'GLOBAL_DAILY_CAP',
        message: 'Platform daily WhatsApp safety spend cap reached. Please contact TableBack support.',
      };
    }

    // 3. Tenant existence, subscription expiry & explicit API restriction lock
    const cafe = db
      .prepare('SELECT id, plan_tier, plan_status, plan_expires_at, wa_api_locked, wa_api_lock_reason, hourly_wa_limit FROM cafes WHERE id = ?')
      .get(input.cafeId) as
      | {
          id: string;
          plan_tier: PlanTier;
          plan_status: string;
          plan_expires_at: string;
          wa_api_locked: number;
          wa_api_lock_reason: string | null;
          hourly_wa_limit: number;
        }
      | undefined;

    if (!cafe) {
      db.exec('ROLLBACK');
      return { allowed: false, code: 'CAFE_NOT_FOUND', message: 'Cafe not found' };
    }

    const isExpired = cafe.plan_status !== 'active' || new Date(cafe.plan_expires_at).getTime() < now.getTime();
    if (isExpired) {
      db.exec('ROLLBACK');
      return {
        allowed: false,
        code: 'PLAN_EXPIRED',
        upgradeRequired: true,
        message: 'Subscription expired or suspended. Renew your plan in the Owner Dashboard to resume WhatsApp sending.',
      };
    }

    if (cafe.wa_api_locked === 1) {
      db.exec('ROLLBACK');
      return {
        allowed: false,
        code: 'API_RESTRICTED',
        upgradeRequired: true,
        message:
          cafe.wa_api_lock_reason ||
          'WhatsApp API access is restricted for this cafe. Buy a top-up pack or contact TableBack HQ.',
      };
    }

    // 4. Rolling 1-hour burst velocity guard per cafe (stricter of plan cap and per-cafe override)
    if (!input.skipRateLimit) {
      const cfg = getPlanConfig(db, cafe.plan_tier || 'starter');
      const planLimit = Math.max(1, Number(cfg.hourlyBurstLimit || 60));
      const cafeOverride = Number(cafe.hourly_wa_limit || 0);
      const hourlyLimit = cafeOverride > 0 ? Math.min(planLimit, cafeOverride) : planLimit;
      const oneHourAgo = new Date(now.getTime() - 3600 * 1000).toISOString();
      const recentRow = db
        .prepare(
          `SELECT COUNT(*) as c FROM message_logs
           WHERE cafe_id = ?
             AND created_at >= ?
             AND status IN ('SENT', 'DELIVERED', 'READ', 'QUEUED')`
        )
        .get(input.cafeId, oneHourAgo) as { c: number } | undefined;
      if ((recentRow?.c ?? 0) >= hourlyLimit) {
        db.exec('ROLLBACK');
        return {
          allowed: false,
          code: 'HOURLY_RATE_LIMITED',
          message: `Hourly safety limit reached (${hourlyLimit} WhatsApp msgs/hr on your plan). Please wait a few minutes.`,
        };
      }
    }

    // 5. Atomic balance check (base monthly allowance + preserved paid top-up balance)
    const balRow = db
      .prepare(`SELECT ${rem} as baseRem, ${topup} as topupRem FROM tenant_quotas WHERE cafe_id = ?`)
      .get(input.cafeId) as { baseRem: number; topupRem: number } | undefined;

    const baseRem = balRow?.baseRem ?? 0;
    const topupRem = balRow?.topupRem ?? 0;
    const totalAvailable = baseRem + topupRem;

    if (totalAvailable < amount) {
      const lockMsg = 'Monthly WhatsApp limit reached — buy a top-up pack to unlock';
      db.prepare('UPDATE cafes SET wa_api_lock_reason = COALESCE(wa_api_lock_reason, ?) WHERE id = ?').run(
        lockMsg,
        input.cafeId
      );
      db.prepare(
        `INSERT INTO message_logs (id, cafe_id, channel, adapter, recipient, body, status, reason, created_at)
         VALUES (?, ?, ?, 'credit_gate', ?, ?, 'quota_exhausted', ?, ?)`
      ).run(
        newId('msg'),
        input.cafeId,
        input.channel,
        input.recipient || 'unknown',
        input.body || input.reason,
        `Insufficient ${input.channel} credits (${totalAvailable}/${amount})`,
        ts
      );
      db.exec('COMMIT');
      return {
        allowed: false,
        code: 'QUOTA_EXHAUSTED',
        status: 'quota_exhausted',
        upgradeRequired: true,
        balanceAfter: totalAvailable,
        message: `${input.channel === 'wa_utility' ? 'WhatsApp Utility' : 'WhatsApp Campaign'} monthly limit reached. Buy a WhatsApp top-up pack in Plans & Billing to unlock immediately.`,
      };
    }

    const fromBase = Math.min(baseRem, amount);
    const fromTopup = amount - fromBase;
    const balanceAfter = totalAvailable - amount;

    db.prepare(
      `UPDATE tenant_quotas
       SET ${rem} = ${rem} - ?,
           ${topup} = ${topup} - ?,
           ${used} = ${used} + ?,
           updated_at = ?
       WHERE cafe_id = ?`
    ).run(fromBase, fromTopup, amount, ts, input.cafeId);

    db.prepare(
      `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(newId('led'), input.cafeId, input.channel, -amount, balanceAfter, input.reason, input.refId || null, ts);

    db.exec('COMMIT');
    return { allowed: true, balanceAfter };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }
}

/**
 * Atomic compensating refund when Meta returns an error or credentials are missing.
 */
export function refundCreditAtomic(
  db: AppDb,
  input: {
    cafeId: string;
    channel: CreditChannel;
    amount?: number;
    reason: string;
    refId?: string;
    now?: Date;
  }
): number {
  const amount = Math.max(1, input.amount ?? 1);
  const now = input.now || new Date();
  const ts = now.toISOString();
  const { rem, topup, used } = columnSet(input.channel);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `UPDATE tenant_quotas
       SET ${rem} = ${rem} + ?, ${used} = MAX(0, ${used} - ?), updated_at = ?
       WHERE cafe_id = ?`
    ).run(amount, amount, ts, input.cafeId);

    const row = db
      .prepare(`SELECT ${rem} as baseRem, ${topup} as topupRem FROM tenant_quotas WHERE cafe_id = ?`)
      .get(input.cafeId) as { baseRem: number; topupRem: number } | undefined;
    const totalBal = (row?.baseRem ?? 0) + (row?.topupRem ?? 0);

    db.prepare(
      `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(newId('led'), input.cafeId, input.channel, amount, totalBal, input.reason, input.refId || null, ts);

    db.exec('COMMIT');
    return totalBal;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }
}

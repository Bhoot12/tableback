import type { AppDb } from '../db/client.js';
import { newId } from '../lib/crypto.js';
import { getPlanConfig, type CreditChannel, type PlanTier } from './plans.js';

export function currentMonthKey(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function columnPair(channel: CreditChannel): { rem: string; used: string } {
  switch (channel) {
    case 'wa_marketing':
      return { rem: 'wa_marketing_remaining', used: 'wa_marketing_used' };
    case 'wa_utility':
      return { rem: 'wa_utility_remaining', used: 'wa_utility_used' };
    case 'email':
      return { rem: 'email_remaining', used: 'email_used' };
    case 'sms':
      return { rem: 'sms_remaining', used: 'sms_used' };
  }
}

export function ensureTenantQuota(db: AppDb, cafeId: string, now = new Date()): void {
  const existing = db.prepare('SELECT cafe_id FROM tenant_quotas WHERE cafe_id = ?').get(cafeId);
  if (existing) return;
  const cafe = db.prepare('SELECT plan_tier FROM cafes WHERE id = ?').get(cafeId) as { plan_tier: PlanTier } | undefined;
  const cfg = getPlanConfig(db, cafe?.plan_tier || 'starter');
  db.prepare(
    `INSERT INTO tenant_quotas (
      cafe_id, month_key, wa_marketing_remaining, wa_utility_remaining, email_remaining, sms_remaining,
      wa_marketing_used, wa_utility_used, email_used, sms_used, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?)`
  ).run(cafeId, currentMonthKey(now), cfg.waMarketingCap, cfg.waUtilityCap, cfg.emailCap, cfg.smsCap, now.toISOString());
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
         email_remaining = ?,
         sms_remaining = ?,
         wa_marketing_used = 0,
         wa_utility_used = 0,
         email_used = 0,
         sms_used = 0,
         updated_at = ?
     WHERE cafe_id = ?`
  ).run(mk, cfg.waMarketingCap, cfg.waUtilityCap, cfg.emailCap, cfg.smsCap, ts, cafeId);

  const ins = db.prepare(
    `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  if (cfg.waMarketingCap > 0) ins.run(newId('led'), cafeId, 'wa_marketing', cfg.waMarketingCap, cfg.waMarketingCap, reason, refId || null, ts);
  if (cfg.waUtilityCap > 0) ins.run(newId('led'), cafeId, 'wa_utility', cfg.waUtilityCap, cfg.waUtilityCap, reason, refId || null, ts);
  if (cfg.emailCap > 0) ins.run(newId('led'), cafeId, 'email', cfg.emailCap, cfg.emailCap, reason, refId || null, ts);
  if (cfg.smsCap > 0) ins.run(newId('led'), cafeId, 'sms', cfg.smsCap, cfg.smsCap, reason, refId || null, ts);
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
  const { rem } = columnPair(channel);
  const ts = now.toISOString();
  db.prepare(`UPDATE tenant_quotas SET ${rem} = ${rem} + ?, updated_at = ? WHERE cafe_id = ?`).run(amount, ts, cafeId);
  const row = db.prepare(`SELECT ${rem} as bal FROM tenant_quotas WHERE cafe_id = ?`).get(cafeId) as { bal: number };
  db.prepare(
    `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(newId('led'), cafeId, channel, amount, row.bal, reason, refId || null, ts);
  return row.bal;
}

export interface CreditGateResult {
  allowed: boolean;
  code?: 'PLAN_EXPIRED' | 'QUOTA_EXHAUSTED' | 'CAFE_NOT_FOUND';
  status?: 'quota_exhausted';
  upgradeRequired?: boolean;
  message?: string;
  balanceAfter?: number;
}

/**
 * Atomic prepaid credit deduction BEFORE an outbound send.
 * Runs in BEGIN IMMEDIATE so parallel requests cannot overspend a cafe's balance.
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
    now?: Date;
  }
): CreditGateResult {
  const amount = Math.max(1, input.amount ?? 1);
  const now = input.now || new Date();
  const ts = now.toISOString();
  const { rem, used } = columnPair(input.channel);

  ensureTenantQuota(db, input.cafeId, now);

  db.exec('BEGIN IMMEDIATE');
  try {
    const cafe = db
      .prepare('SELECT id, plan_status, plan_expires_at FROM cafes WHERE id = ?')
      .get(input.cafeId) as { id: string; plan_status: string; plan_expires_at: string } | undefined;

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
        message: 'Subscription expired or suspended. Renew your plan in the Owner Dashboard to resume sending.',
      };
    }

    const update = db
      .prepare(
        `UPDATE tenant_quotas
         SET ${rem} = ${rem} - ?, ${used} = ${used} + ?, updated_at = ?
         WHERE cafe_id = ? AND ${rem} >= ?`
      )
      .run(amount, amount, ts, input.cafeId, amount);

    if (update.changes === 0) {
      db.prepare(
        `INSERT INTO message_logs (id, cafe_id, channel, adapter, recipient, body, status, reason, created_at)
         VALUES (?, ?, ?, 'credit_gate', ?, ?, 'quota_exhausted', ?, ?)`
      ).run(
        newId('msg'),
        input.cafeId,
        input.channel,
        input.recipient || 'unknown',
        input.body || input.reason,
        `Insufficient ${input.channel} credits`,
        ts
      );
      db.exec('COMMIT');
      return {
        allowed: false,
        code: 'QUOTA_EXHAUSTED',
        status: 'quota_exhausted',
        upgradeRequired: true,
        balanceAfter: 0,
        message: `${input.channel.replace('_', ' ').toUpperCase()} credit balance exhausted. Upgrade your plan or purchase a top-up pack in the Owner Dashboard.`,
      };
    }

    const row = db.prepare(`SELECT ${rem} as bal FROM tenant_quotas WHERE cafe_id = ?`).get(input.cafeId) as { bal: number };
    db.prepare(
      `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(newId('led'), input.cafeId, input.channel, -amount, row.bal, input.reason, input.refId || null, ts);

    db.exec('COMMIT');
    return { allowed: true, balanceAfter: row.bal };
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
 * Atomic compensating refund when provider returns a hard rejection before delivery.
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
  const { rem, used } = columnPair(input.channel);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `UPDATE tenant_quotas
       SET ${rem} = ${rem} + ?, ${used} = MAX(0, ${used} - ?), updated_at = ?
       WHERE cafe_id = ?`
    ).run(amount, amount, ts, input.cafeId);

    const row = db.prepare(`SELECT ${rem} as bal FROM tenant_quotas WHERE cafe_id = ?`).get(input.cafeId) as { bal: number } | undefined;
    const bal = row?.bal ?? 0;
    db.prepare(
      `INSERT INTO credit_ledger (id, cafe_id, channel, delta, balance_after, reason, ref_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(newId('led'), input.cafeId, input.channel, amount, bal, input.reason, input.refId || null, ts);

    db.exec('COMMIT');
    return bal;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }
}

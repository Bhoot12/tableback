import type { AppDb } from '../db/client.js';
import { PLANS, type Channel, type PlanTier } from './plans.js';

export interface QuotaCheckResult {
  allowed: boolean;
  code?: 'CAFE_NOT_FOUND' | 'PLAN_EXPIRED' | 'CAP_EXCEEDED' | 'SUBWALLET_EMPTY';
  message?: string;
  effectiveChannel?: Channel;
  fallback?: boolean;
  used?: number;
  limit?: number;
  remaining?: number;
}

export interface QuotaSnapshot {
  monthKey: string;
  planTier: PlanTier;
  planStatus: string;
  planExpiresAt: string;
  isExpired: boolean;
  daysUntilExpiry: number;
  email: { used: number; baseLimit: number; topup: number; totalLimit: number; remaining: number };
  whatsapp: { used: number; baseLimit: number; topup: number; totalLimit: number; remaining: number };
  sms: { used: number; baseLimit: number; topup: number; totalLimit: number; remaining: number };
  smsSubwalletEnabled: boolean;
  smsSubwalletBalance: number;
}

export function getCurrentMonthKey(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function getQuotaSnapshot(db: AppDb, cafeId: string, now = new Date()): QuotaSnapshot | null {
  const cafe = db.prepare('SELECT id, plan_tier, plan_status, plan_expires_at FROM cafes WHERE id = ?').get(cafeId) as
    | { id: string; plan_tier: PlanTier; plan_status: string; plan_expires_at: string }
    | undefined;
  if (!cafe) return null;

  const monthKey = getCurrentMonthKey(now);
  let quota = db.prepare('SELECT * FROM cafe_quotas WHERE cafe_id = ?').get(cafeId) as
    | {
        cafe_id: string;
        month_key: string;
        email_used: number;
        email_topup: number;
        wa_used: number;
        wa_topup: number;
        sms_used: number;
        sms_topup: number;
        sms_subwallet_enabled: number;
        sms_subwallet_balance: number;
      }
    | undefined;

  if (!quota) {
    db.prepare(
      'INSERT INTO cafe_quotas (cafe_id, month_key, updated_at) VALUES (?, ?, ?)'
    ).run(cafeId, monthKey, now.toISOString());
    quota = db.prepare('SELECT * FROM cafe_quotas WHERE cafe_id = ?').get(cafeId) as NonNullable<typeof quota>;
  }

  const plan = PLANS[cafe.plan_tier] || PLANS.starter;
  const expiresMs = new Date(cafe.plan_expires_at).getTime();
  const isExpired = cafe.plan_status !== 'active' || expiresMs < now.getTime();
  const daysUntilExpiry = Math.ceil((expiresMs - now.getTime()) / (86400 * 1000));

  const emailTotal = plan.limits.email + quota.email_topup;
  const waTotal = plan.limits.whatsapp + quota.wa_topup;
  const smsTotal = plan.limits.sms + quota.sms_topup;

  return {
    monthKey: quota.month_key,
    planTier: cafe.plan_tier,
    planStatus: cafe.plan_status,
    planExpiresAt: cafe.plan_expires_at,
    isExpired,
    daysUntilExpiry,
    email: {
      used: quota.email_used,
      baseLimit: plan.limits.email,
      topup: quota.email_topup,
      totalLimit: emailTotal,
      remaining: Math.max(0, emailTotal - quota.email_used),
    },
    whatsapp: {
      used: quota.wa_used,
      baseLimit: plan.limits.whatsapp,
      topup: quota.wa_topup,
      totalLimit: waTotal,
      remaining: Math.max(0, waTotal - quota.wa_used),
    },
    sms: {
      used: quota.sms_used,
      baseLimit: plan.limits.sms,
      topup: quota.sms_topup,
      totalLimit: smsTotal,
      remaining: Math.max(0, smsTotal - quota.sms_used),
    },
    smsSubwalletEnabled: quota.sms_subwallet_enabled === 1,
    smsSubwalletBalance: quota.sms_subwallet_balance,
  };
}

/**
 * Atomic server-side hard-limit gate.
 * Uses BEGIN IMMEDIATE so parallel send clicks cannot bypass channel caps.
 */
export function enforceQuotaAndExpiry(
  db: AppDb,
  input: {
    cafeId: string;
    channel: Channel;
    count: number;
    allowFallbackEmail?: boolean;
    now?: Date;
  }
): QuotaCheckResult {
  const { cafeId, channel, count, allowFallbackEmail = false } = input;
  const now = input.now || new Date();

  if (count <= 0) {
    return { allowed: true, effectiveChannel: channel, fallback: false };
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const cafe = db
      .prepare('SELECT id, plan_tier, plan_status, plan_expires_at, auto_fallback_email FROM cafes WHERE id = ?')
      .get(cafeId) as
      | {
          id: string;
          plan_tier: PlanTier;
          plan_status: string;
          plan_expires_at: string;
          auto_fallback_email: number;
        }
      | undefined;

    if (!cafe) {
      db.exec('ROLLBACK');
      return { allowed: false, code: 'CAFE_NOT_FOUND', message: 'Cafe not found' };
    }

    const expiresMs = new Date(cafe.plan_expires_at).getTime();
    if (cafe.plan_status !== 'active' || expiresMs < now.getTime()) {
      db.exec('ROLLBACK');
      return {
        allowed: false,
        code: 'PLAN_EXPIRED',
        message: 'Plan expired or suspended. Renew to resume outbound messaging (QR lead capture stays live).',
      };
    }

    const quota = db.prepare('SELECT * FROM cafe_quotas WHERE cafe_id = ?').get(cafeId) as
      | {
          email_used: number;
          email_topup: number;
          wa_used: number;
          wa_topup: number;
          sms_used: number;
          sms_topup: number;
        }
      | undefined;

    if (!quota) {
      db.prepare('INSERT INTO cafe_quotas (cafe_id, month_key, updated_at) VALUES (?, ?, ?)').run(
        cafeId,
        getCurrentMonthKey(now),
        now.toISOString()
      );
    }

    const q = quota || { email_used: 0, email_topup: 0, wa_used: 0, wa_topup: 0, sms_used: 0, sms_topup: 0 };
    const plan = PLANS[cafe.plan_tier] || PLANS.starter;

    const map = {
      email: { used: q.email_used, limit: plan.limits.email + q.email_topup, col: 'email_used' },
      whatsapp: { used: q.wa_used, limit: plan.limits.whatsapp + q.wa_topup, col: 'wa_used' },
      sms: { used: q.sms_used, limit: plan.limits.sms + q.sms_topup, col: 'sms_used' },
    };

    const target = map[channel];
    if (target.used + count <= target.limit) {
      db.prepare(`UPDATE cafe_quotas SET ${target.col} = ${target.col} + ?, updated_at = ? WHERE cafe_id = ?`).run(
        count,
        now.toISOString(),
        cafeId
      );
      db.exec('COMMIT');
      return {
        allowed: true,
        effectiveChannel: channel,
        fallback: false,
        used: target.used + count,
        limit: target.limit,
        remaining: target.limit - (target.used + count),
      };
    }

    // Smart Auto-Fallback to Email when WhatsApp cap is full
    if (channel === 'whatsapp' && allowFallbackEmail && cafe.auto_fallback_email === 1) {
      const emailTarget = map.email;
      if (emailTarget.used + count <= emailTarget.limit) {
        db.prepare('UPDATE cafe_quotas SET email_used = email_used + ?, updated_at = ? WHERE cafe_id = ?').run(
          count,
          now.toISOString(),
          cafeId
        );
        db.exec('COMMIT');
        return {
          allowed: true,
          effectiveChannel: 'email',
          fallback: true,
          used: emailTarget.used + count,
          limit: emailTarget.limit,
          remaining: emailTarget.limit - (emailTarget.used + count),
        };
      }
    }

    db.exec('ROLLBACK');
    return {
      allowed: false,
      code: 'CAP_EXCEEDED',
      message: `${channel.toUpperCase()} monthly cap reached (${target.used}/${target.limit}). Add a top-up pack or upgrade your plan.`,
      used: target.used,
      limit: target.limit,
      remaining: Math.max(0, target.limit - target.used),
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }
}

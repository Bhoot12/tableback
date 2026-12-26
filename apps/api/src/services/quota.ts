import type { AppDb } from '../db/client.js';
import { getPlanConfig, type PlanTier } from './plans.js';
import { currentMonthKey, ensureTenantQuota } from './creditGate.js';

export interface QuotaBucket {
  used: number;
  baseLimit: number;
  topupRemaining: number;
  totalLimit: number;
  remaining: number;
}

export interface QuotaSnapshot {
  monthKey: string;
  planTier: PlanTier;
  planStatus: string;
  planExpiresAt: string;
  isExpired: boolean;
  daysUntilExpiry: number;
  apiLocked: boolean;
  apiLockReason: string | null;
  hourlyBurstLimit: number;
  waMarketing: QuotaBucket;
  waUtility: QuotaBucket;
  /** Compatibility alias pointing at waMarketing */
  whatsapp: QuotaBucket;
}

export function getCurrentMonthKey(date = new Date()): string {
  return currentMonthKey(date);
}

/**
 * Single authoritative WhatsApp-only quota snapshot sourced directly from `tenant_quotas` + `plan_configs`.
 */
export function getQuotaSnapshot(db: AppDb, cafeId: string, now = new Date()): QuotaSnapshot | null {
  const cafe = db
    .prepare('SELECT id, plan_tier, plan_status, plan_expires_at, wa_api_locked, wa_api_lock_reason, hourly_wa_limit FROM cafes WHERE id = ?')
    .get(cafeId) as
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
  if (!cafe) return null;

  ensureTenantQuota(db, cafeId, now);
  const tq = db.prepare('SELECT * FROM tenant_quotas WHERE cafe_id = ?').get(cafeId) as {
    month_key: string;
    wa_marketing_remaining: number;
    wa_utility_remaining: number;
    wa_marketing_topup_remaining: number;
    wa_utility_topup_remaining: number;
    wa_marketing_used: number;
    wa_utility_used: number;
  };

  const planCfg = getPlanConfig(db, cafe.plan_tier);
  const expiresMs = new Date(cafe.plan_expires_at).getTime();
  const isExpired = cafe.plan_status !== 'active' || expiresMs < now.getTime();
  const daysUntilExpiry = Math.ceil((expiresMs - now.getTime()) / (86400 * 1000));

  const mktBase = planCfg.waMarketingCap;
  const mktTopupRem = Number(tq.wa_marketing_topup_remaining ?? 0);
  const mktBaseRem = Number(tq.wa_marketing_remaining ?? 0);
  const mktUsed = Number(tq.wa_marketing_used ?? 0);
  const mktRemaining = Math.max(0, mktBaseRem + mktTopupRem);
  const waMarketing: QuotaBucket = {
    used: mktUsed,
    baseLimit: mktBase,
    topupRemaining: mktTopupRem,
    totalLimit: mktUsed + mktRemaining,
    remaining: mktRemaining,
  };

  const utilBase = planCfg.waUtilityCap;
  const utilTopupRem = Number(tq.wa_utility_topup_remaining ?? 0);
  const utilBaseRem = Number(tq.wa_utility_remaining ?? 0);
  const utilUsed = Number(tq.wa_utility_used ?? 0);
  const utilRemaining = Math.max(0, utilBaseRem + utilTopupRem);
  const waUtility: QuotaBucket = {
    used: utilUsed,
    baseLimit: utilBase,
    topupRemaining: utilTopupRem,
    totalLimit: utilUsed + utilRemaining,
    remaining: utilRemaining,
  };

  return {
    monthKey: tq.month_key,
    planTier: cafe.plan_tier,
    planStatus: cafe.plan_status,
    planExpiresAt: cafe.plan_expires_at,
    isExpired,
    daysUntilExpiry,
    apiLocked: cafe.wa_api_locked === 1,
    apiLockReason: cafe.wa_api_lock_reason || null,
    hourlyBurstLimit: Number(planCfg.hourlyBurstLimit || cafe.hourly_wa_limit || 60),
    waMarketing,
    waUtility,
    whatsapp: waMarketing,
  };
}

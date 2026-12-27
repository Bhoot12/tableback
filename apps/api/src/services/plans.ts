import type { AppDb } from '../db/client.js';

export type PlanTier = 'free_survival' | 'test' | 'starter' | 'growth' | 'pro';
export type TopUpPackId =
  | 'wa_25'
  | 'wa_75'
  | 'wa_370'
  | 'wa_740'
  | 'wa_250'
  | 'wa_600'
  | 'wa_util_500';
export type Channel = 'whatsapp';
export type CreditChannel = 'wa_marketing' | 'wa_utility';

export interface PlanConfigRow {
  tier: PlanTier;
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  hourlyBurstLimit: number;
  updatedAt?: string;
}

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceMonthlyInr: number;
  featured?: boolean;
  limits: Record<Channel, number>;
  creditCaps: Record<CreditChannel, number>;
  hourlyBurstLimit: number;
  perks: string[];
  setupFeeInr: number;
  numberSupport: string;
}

export const SETUP_FEE_INR = 0;

/**
 * V4.3 Profitable Option 1 Meta WhatsApp Cloud API plan definitions.
 * Prices: ₹0 Survival / ₹499 Starter / ₹999 Growth / ₹1,999 Pro (+ internal ₹5 Test Pass).
 * Zero setup fee everywhere. QR scans deliver instant ₹0 browser passes (no paid Meta receipts).
 * Authoritative runtime caps live in DB table `plan_configs` (editable by Super-Admin).
 */
export const PLANS: Record<PlanTier, PlanDefinition> = {
  free_survival: {
    id: 'free_survival',
    name: '₹0 Survival',
    priceMonthlyInr: 0,
    setupFeeInr: 0,
    hourlyBurstLimit: 20,
    limits: { whatsapp: 0 },
    creditCaps: { wa_marketing: 0, wa_utility: 0 },
    numberSupport: 'Browser Pass + WhatsApp Channel Only',
    perks: [
      'Up to 250 active digital passes & stamp cards (₹0)',
      'Unlimited QR scans & Counter Mode (Chrome Web)',
      'Free WhatsApp Channel/Community join link (₹0/msg under Meta policy)',
      'No credit card, no AutoPay, no setup fee',
    ],
  },
  test: {
    id: 'test',
    name: 'Test Pass',
    priceMonthlyInr: 5,
    setupFeeInr: 0,
    hourlyBurstLimit: 20,
    limits: { whatsapp: 8 },
    creditCaps: { wa_marketing: 3, wa_utility: 5 },
    numberSupport: 'Shared Meta Cloud Sender',
    perks: [
      '₹5 live checkout & flow test',
      '3 WhatsApp Campaigns & Birthdays/mo',
      '5 WhatsApp Utility / OTP credits/mo',
      '₹0 setup fee',
    ],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    priceMonthlyInr: 499,
    setupFeeInr: 0,
    hourlyBurstLimit: 60,
    limits: { whatsapp: 50 },
    creditCaps: { wa_marketing: 50, wa_utility: 0 },
    numberSupport: 'Shared Meta Cloud Sender',
    perks: [
      'Unlimited QR scans, browser passes & stamp cards (₹0)',
      'Counter Mode (Chrome Web + Android APK)',
      'WhatsApp Channel/Community growth (₹0/msg under Meta policy)',
      '50 automated Birthday/Win-back credits/mo included',
      'Manual UPI month-by-month — zero AutoPay, ₹0 setup fee',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    priceMonthlyInr: 999,
    featured: true,
    setupFeeInr: 0,
    hourlyBurstLimit: 120,
    limits: { whatsapp: 100 },
    creditCaps: { wa_marketing: 100, wa_utility: 0 },
    numberSupport: 'Own Meta-Verified Number',
    perks: [
      'Everything in Starter + Own Meta-verified number',
      '100 automated Birthday/Win-back credits/mo included',
      'VIP segmentation, Selective Customer Picker & analytics',
      'Direct Meta Billing option available',
      'Manual UPI month-by-month — zero AutoPay, ₹0 setup fee',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthlyInr: 1999,
    setupFeeInr: 0,
    hourlyBurstLimit: 250,
    limits: { whatsapp: 250 },
    creditCaps: { wa_marketing: 250, wa_utility: 0 },
    numberSupport: 'Priority Verified Hosting',
    perks: [
      'Everything in Growth + multi-counter & staff analytics',
      '250 automated Birthday/Win-back credits/mo included',
      '250 msgs/hr priority velocity shield',
      'Dedicated Meta number health monitoring',
      'Manual UPI month-by-month — zero AutoPay, ₹0 setup fee',
    ],
  },
};

export function listPlanConfigs(db: AppDb): PlanConfigRow[] {
  const rows = db
    .prepare(
      `SELECT tier, name, price_monthly_inr as priceMonthlyInr,
              wa_marketing_cap as waMarketingCap, wa_utility_cap as waUtilityCap,
              COALESCE(hourly_burst_limit, 60) as hourlyBurstLimit, updated_at as updatedAt
       FROM plan_configs ORDER BY price_monthly_inr ASC`
    )
    .all() as unknown as PlanConfigRow[];
  return rows;
}

export function getPlanConfig(db: AppDb, tier: PlanTier): PlanConfigRow {
  const row = db
    .prepare(
      `SELECT tier, name, price_monthly_inr as priceMonthlyInr,
              wa_marketing_cap as waMarketingCap, wa_utility_cap as waUtilityCap,
              COALESCE(hourly_burst_limit, 60) as hourlyBurstLimit, updated_at as updatedAt
       FROM plan_configs WHERE tier = ?`
    )
    .get(tier) as PlanConfigRow | undefined;
  if (row) return row;
  const fallback = PLANS[tier] || PLANS.starter;
  return {
    tier: fallback.id,
    name: fallback.name,
    priceMonthlyInr: fallback.priceMonthlyInr,
    waMarketingCap: fallback.creditCaps.wa_marketing,
    waUtilityCap: fallback.creditCaps.wa_utility,
    hourlyBurstLimit: fallback.hourlyBurstLimit,
  };
}

export function updatePlanConfig(
  db: AppDb,
  tier: PlanTier,
  patch: Partial<Omit<PlanConfigRow, 'tier' | 'updatedAt'>>
): PlanConfigRow {
  const current = getPlanConfig(db, tier);
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE plan_configs
     SET name = ?, price_monthly_inr = ?, wa_marketing_cap = ?, wa_utility_cap = ?,
         email_cap = 0, sms_cap = 0, hourly_burst_limit = ?, updated_at = ?
     WHERE tier = ?`
  ).run(
    patch.name ?? current.name,
    patch.priceMonthlyInr ?? current.priceMonthlyInr,
    patch.waMarketingCap ?? current.waMarketingCap,
    patch.waUtilityCap ?? current.waUtilityCap,
    patch.hourlyBurstLimit ?? current.hourlyBurstLimit,
    now,
    tier
  );
  return getPlanConfig(db, tier);
}

export interface TopUpDefinition {
  id: TopUpPackId;
  channel: Channel;
  creditChannel: CreditChannel;
  label: string;
  amount: number;
  priceInr: number;
  note: string;
}

export const TOPUP_PACKS: Record<TopUpPackId, TopUpDefinition> = {
  wa_25: {
    id: 'wa_25',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+25 VIP Test Messages',
    amount: 25,
    priceInr: 33.75,
    note: 'Message 25 exact VIPs for ₹33.75 (₹1.35/msg, never expires).',
  },
  wa_75: {
    id: 'wa_75',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+75 Wallet Messages',
    amount: 75,
    priceInr: 101.25,
    note: 'Loads 75 broadcast/birthday WhatsApp credits at ₹1.35/msg (never expires).',
  },
  wa_370: {
    id: 'wa_370',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+370 Wallet Messages',
    amount: 370,
    priceInr: 500,
    note: 'Popular ₹500 Prepaid WhatsApp Wallet top-up — ~370 marketing msgs (never expires).',
  },
  wa_740: {
    id: 'wa_740',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+740 Wallet Messages',
    amount: 740,
    priceInr: 1000,
    note: '₹1,000 festive Prepaid WhatsApp Wallet top-up — ~740 marketing msgs (never expires).',
  },
  wa_250: {
    id: 'wa_250',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+250 WhatsApp Campaigns',
    amount: 250,
    priceInr: 337.5,
    note: 'Adds 250 promotional, birthday & festival Meta Cloud credits (₹1.35/msg, never expires).',
  },
  wa_600: {
    id: 'wa_600',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+600 WhatsApp Campaigns',
    amount: 600,
    priceInr: 810,
    note: 'Adds 600 WhatsApp campaign credits (₹1.35/msg, never expires).',
  },
  wa_util_500: {
    id: 'wa_util_500',
    channel: 'whatsapp',
    creditChannel: 'wa_utility',
    label: '+500 OTP / Utility Credits',
    amount: 500,
    priceInr: 175,
    note: 'Adds 500 optional Meta utility/OTP credits (₹0.35/msg, only used if you turn OTP ON).',
  },
};

export function calculatePlanCheckout(tier: PlanTier, months: 1 | 3, db?: AppDb) {
  const planPrice = db ? getPlanConfig(db, tier).priceMonthlyInr : PLANS[tier].priceMonthlyInr;
  const baseTotal = planPrice * months;
  return {
    tier,
    months,
    baseTotal,
    setupFee: 0,
    setupFeeWaived: true,
    totalInr: baseTotal,
  };
}

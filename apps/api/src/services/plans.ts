import type { AppDb } from '../db/client.js';

export type PlanTier = 'test' | 'starter' | 'growth' | 'pro';
export type TopUpPackId = 'wa_250' | 'wa_600' | 'wa_util_500';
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

export const SETUP_FEE_INR = 750;

/**
 * Profitable 100% Meta WhatsApp Cloud API plan definitions.
 * Prices: ₹699 / ₹1,499 / ₹2,999 per month (+ internal ₹5 Test Pass).
 * Authoritative runtime caps live in DB table `plan_configs` (editable by Super-Admin).
 */
export const PLANS: Record<PlanTier, PlanDefinition> = {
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
      '5 WhatsApp Pass Receipts & OTPs/mo',
      'Zero setup fee',
    ],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    priceMonthlyInr: 699,
    setupFeeInr: SETUP_FEE_INR,
    hourlyBurstLimit: 40,
    limits: { whatsapp: 150 },
    creditCaps: { wa_marketing: 50, wa_utility: 100 },
    numberSupport: 'Shared or Meta-Verified',
    perks: [
      '50 WhatsApp Campaigns & Birthdays/mo',
      '100 WhatsApp Pass Receipts & OTPs/mo',
      '150 total official Meta Cloud msgs/mo',
      'Unlimited free QR scans & WhatsApp Community/Channel joins (₹0/msg)',
      '40 msgs/hr burst safety shield',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    priceMonthlyInr: 1499,
    featured: true,
    setupFeeInr: SETUP_FEE_INR,
    hourlyBurstLimit: 100,
    limits: { whatsapp: 400 },
    creditCaps: { wa_marketing: 150, wa_utility: 250 },
    numberSupport: 'Meta-Verified Own Number',
    perks: [
      '150 WhatsApp Campaigns & Birthdays/mo',
      '250 WhatsApp Pass Receipts & OTPs/mo',
      '400 total official Meta Cloud msgs/mo',
      'Unlimited free QR scans & WhatsApp Community/Channel joins (₹0/msg)',
      '100 msgs/hr burst safety shield',
      'Stamp card, 7d + morning birthdays & festivals',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthlyInr: 2999,
    setupFeeInr: SETUP_FEE_INR,
    hourlyBurstLimit: 250,
    limits: { whatsapp: 900 },
    creditCaps: { wa_marketing: 350, wa_utility: 550 },
    numberSupport: 'Priority Verified Hosting',
    perks: [
      '350 WhatsApp Campaigns & Birthdays/mo',
      '550 WhatsApp Pass Receipts & OTPs/mo',
      '900 total official Meta Cloud msgs/mo',
      'Unlimited free QR scans & WhatsApp Community/Channel joins (₹0/msg)',
      '250 msgs/hr priority velocity shield',
      'Dedicated Meta number health monitoring',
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
  wa_250: {
    id: 'wa_250',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+250 WhatsApp Campaigns',
    amount: 250,
    priceInr: 549,
    note: 'Adds 250 promotional, birthday & festival Meta Cloud credits and unlocks quota pause immediately.',
  },
  wa_600: {
    id: 'wa_600',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+600 WhatsApp Campaigns',
    amount: 600,
    priceInr: 1199,
    note: 'Best value for festive rushes — adds 600 WhatsApp campaign credits (carries over until used).',
  },
  wa_util_500: {
    id: 'wa_util_500',
    channel: 'whatsapp',
    creditChannel: 'wa_utility',
    label: '+500 Pass Receipts & OTPs',
    amount: 500,
    priceInr: 249,
    note: 'Adds 500 official Meta utility credits for instant QR pass confirmations and OTP verification.',
  },
};

export function calculatePlanCheckout(tier: PlanTier, months: 1 | 3, db?: AppDb) {
  const planPrice = db ? getPlanConfig(db, tier).priceMonthlyInr : PLANS[tier].priceMonthlyInr;
  const baseTotal = planPrice * months;
  const setupFeeWaived = months >= 3 || tier === 'test';
  const setupFee = setupFeeWaived ? 0 : SETUP_FEE_INR;
  return {
    tier,
    months,
    baseTotal,
    setupFee,
    setupFeeWaived,
    totalInr: baseTotal + setupFee,
  };
}

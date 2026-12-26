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
 * Smart 100% Meta WhatsApp Cloud API plan definitions.
 * Prices remain flat at ₹500 / ₹1,000 / ₹2,000 per month (+ internal ₹5 Test Pass).
 * Authoritative runtime caps live in DB table `plan_configs` (editable by Super-Admin).
 */
export const PLANS: Record<PlanTier, PlanDefinition> = {
  test: {
    id: 'test',
    name: 'Test Pass',
    priceMonthlyInr: 5,
    setupFeeInr: 0,
    hourlyBurstLimit: 30,
    limits: { whatsapp: 40 },
    creditCaps: { wa_marketing: 15, wa_utility: 25 },
    numberSupport: 'Shared Meta Cloud Sender',
    perks: [
      '₹5 live checkout & flow test',
      '15 WhatsApp Campaigns & Birthdays/mo',
      '25 WhatsApp Pass Receipts & OTPs/mo',
      'Zero setup fee',
    ],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    priceMonthlyInr: 500,
    setupFeeInr: SETUP_FEE_INR,
    hourlyBurstLimit: 60,
    limits: { whatsapp: 750 },
    creditCaps: { wa_marketing: 250, wa_utility: 500 },
    numberSupport: 'Shared or Meta-Verified',
    perks: [
      '250 WhatsApp Campaigns & Birthdays/mo',
      '500 WhatsApp Pass Receipts & OTPs/mo',
      '750 total official Meta Cloud msgs/mo',
      '60 msgs/hr burst safety shield',
      'Hard monthly cap + instant top-up unlock',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    priceMonthlyInr: 1000,
    featured: true,
    setupFeeInr: SETUP_FEE_INR,
    hourlyBurstLimit: 150,
    limits: { whatsapp: 1750 },
    creditCaps: { wa_marketing: 550, wa_utility: 1200 },
    numberSupport: 'Meta-Verified Own Number',
    perks: [
      '550 WhatsApp Campaigns & Birthdays/mo',
      '1,200 WhatsApp Pass Receipts & OTPs/mo',
      '1,750 total official Meta Cloud msgs/mo',
      '150 msgs/hr burst safety shield',
      'Connect your cafe Meta-verified number',
      'Stamp card, 7d + morning birthdays & festivals',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthlyInr: 2000,
    setupFeeInr: SETUP_FEE_INR,
    hourlyBurstLimit: 400,
    limits: { whatsapp: 3700 },
    creditCaps: { wa_marketing: 1200, wa_utility: 2500 },
    numberSupport: 'Priority Verified Hosting',
    perks: [
      '1,200 WhatsApp Campaigns & Birthdays/mo',
      '2,500 WhatsApp Pass Receipts & OTPs/mo',
      '3,700 total official Meta Cloud msgs/mo',
      '400 msgs/hr priority velocity shield',
      'Dedicated Meta number health monitoring',
      'Unlimited table QR analytics & Staff PIN mode',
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
    priceInr: 349,
    note: 'Adds 250 promotional, birthday & festival Meta Cloud credits and unlocks quota pause immediately.',
  },
  wa_600: {
    id: 'wa_600',
    channel: 'whatsapp',
    creditChannel: 'wa_marketing',
    label: '+600 WhatsApp Campaigns',
    amount: 600,
    priceInr: 749,
    note: 'Best value for festive rushes — adds 600 WhatsApp campaign credits (carries over until used).',
  },
  wa_util_500: {
    id: 'wa_util_500',
    channel: 'whatsapp',
    creditChannel: 'wa_utility',
    label: '+500 Pass Receipts & OTPs',
    amount: 500,
    priceInr: 149,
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

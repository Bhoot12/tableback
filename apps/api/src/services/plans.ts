import type { AppDb } from '../db/client.js';

export type PlanTier = 'test' | 'starter' | 'growth' | 'pro';
export type TopUpPackId = 'wa_250' | 'sms_500' | 'email_2000';
export type Channel = 'email' | 'whatsapp' | 'sms';
export type CreditChannel = 'wa_marketing' | 'wa_utility' | 'email' | 'sms';

export interface PlanConfigRow {
  tier: PlanTier;
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  emailCap: number;
  smsCap: number;
  updatedAt?: string;
}

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceMonthlyInr: number;
  featured?: boolean;
  limits: Record<Channel, number>;
  creditCaps: Record<CreditChannel, number>;
  perks: string[];
  setupFeeInr: number;
}

export const SETUP_FEE_INR = 750;

/**
 * Default centralized prepaid plan definitions.
 * Authoritative runtime caps live in the DB table `plan_configs` (editable by Super-Admin).
 */
export const PLANS: Record<PlanTier, PlanDefinition> = {
  test: {
    id: 'test',
    name: 'Test Pass',
    priceMonthlyInr: 5,
    setupFeeInr: 0,
    limits: { email: 20, whatsapp: 10, sms: 0 },
    creditCaps: { wa_marketing: 10, wa_utility: 10, email: 20, sms: 0 },
    perks: [
      '₹5 live checkout & flow test',
      '10 WhatsApp Marketing msgs/mo',
      '10 WhatsApp Utility receipts/mo',
      '20 Brevo Emails/mo',
      'Zero setup fee',
    ],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    priceMonthlyInr: 500,
    setupFeeInr: SETUP_FEE_INR,
    limits: { email: 500, whatsapp: 200, sms: 0 },
    creditCaps: { wa_marketing: 200, wa_utility: 300, email: 500, sms: 0 },
    perks: [
      '200 WhatsApp Marketing msgs/mo',
      '300 WhatsApp Utility receipts/mo',
      '500 Brevo Emails/mo',
      'SMS optional add-on (0 included)',
      'Table QR + Digital Scratch Card',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    priceMonthlyInr: 1000,
    featured: true,
    setupFeeInr: SETUP_FEE_INR,
    limits: { email: 1500, whatsapp: 450, sms: 0 },
    creditCaps: { wa_marketing: 450, wa_utility: 600, email: 1500, sms: 0 },
    perks: [
      '450 WhatsApp Marketing msgs/mo',
      '600 WhatsApp Utility receipts/mo',
      '1,500 Brevo Emails/mo',
      'SMS optional add-on (0 included)',
      'Stamp Card + Birthday & Festival Automation',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthlyInr: 2000,
    setupFeeInr: SETUP_FEE_INR,
    limits: { email: 3000, whatsapp: 1000, sms: 0 },
    creditCaps: { wa_marketing: 1000, wa_utility: 1500, email: 3000, sms: 0 },
    perks: [
      '1,000 WhatsApp Marketing msgs/mo',
      '1,500 WhatsApp Utility receipts/mo',
      '3,000 Brevo Emails/mo',
      'SMS optional add-on (0 included)',
      'Multi-table QR analytics & Staff PIN mode',
    ],
  },
};

export function listPlanConfigs(db: AppDb): PlanConfigRow[] {
  const rows = db
    .prepare(
      `SELECT tier, name, price_monthly_inr as priceMonthlyInr,
              wa_marketing_cap as waMarketingCap, wa_utility_cap as waUtilityCap,
              email_cap as emailCap, sms_cap as smsCap, updated_at as updatedAt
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
              email_cap as emailCap, sms_cap as smsCap, updated_at as updatedAt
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
    emailCap: fallback.creditCaps.email,
    smsCap: fallback.creditCaps.sms,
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
     SET name = ?, price_monthly_inr = ?, wa_marketing_cap = ?, wa_utility_cap = ?, email_cap = ?, sms_cap = ?, updated_at = ?
     WHERE tier = ?`
  ).run(
    patch.name ?? current.name,
    patch.priceMonthlyInr ?? current.priceMonthlyInr,
    patch.waMarketingCap ?? current.waMarketingCap,
    patch.waUtilityCap ?? current.waUtilityCap,
    patch.emailCap ?? current.emailCap,
    patch.smsCap ?? current.smsCap,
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
    label: '+250 WhatsApp Marketing Credits',
    amount: 250,
    priceInr: 350,
    note: 'Adds 250 prepaid WhatsApp Marketing credits immediately from our master Meta Cloud account.',
  },
  sms_500: {
    id: 'sms_500',
    channel: 'sms',
    creditChannel: 'sms',
    label: '+500 Indian DLT SMS Credits',
    amount: 500,
    priceInr: 220,
    note: 'Adds 500 prepaid DLT SMS credits (requires master SMS_PROVIDER configured).',
  },
  email_2000: {
    id: 'email_2000',
    channel: 'email',
    creditChannel: 'email',
    label: '+2,000 Brevo Email Credits',
    amount: 2000,
    priceInr: 99,
    note: 'Adds 2,000 prepaid transactional email credits immediately.',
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

export type PlanTier = 'starter' | 'growth' | 'pro';
export type TopUpPackId = 'wa_250' | 'sms_500' | 'email_2000';
export type Channel = 'email' | 'whatsapp' | 'sms';

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceMonthlyInr: number;
  featured?: boolean;
  limits: Record<Channel, number>;
  perks: string[];
  setupFeeInr: number;
}

export const SETUP_FEE_INR = 750;

export const PLANS: Record<PlanTier, PlanDefinition> = {
  starter: {
    id: 'starter',
    name: 'Starter',
    priceMonthlyInr: 500,
    setupFeeInr: SETUP_FEE_INR,
    limits: { email: 500, whatsapp: 0, sms: 0 },
    perks: [
      'Table QR + instant 1-visit coupon',
      '500 emails/mo (own Brevo or Gmail)',
      '₹0 WhatsApp Community + wa.me queue',
      '₹0 1-tap sms: SIM link queue',
      'Auto birthday email & 1 promo template/mo',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    priceMonthlyInr: 1000,
    featured: true,
    setupFeeInr: SETUP_FEE_INR,
    limits: { email: 2000, whatsapp: 150, sms: 0 },
    perks: [
      'Everything in Starter',
      '2,000 emails/mo hard cap',
      '150 WhatsApp API DMs/mo (hard stop)',
      'Digital Stamp Card toggle',
      'Win-Back automation (30 / 45 days)',
      '2 custom promo poster slots',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthlyInr: 2000,
    setupFeeInr: SETUP_FEE_INR,
    limits: { email: 5000, whatsapp: 800, sms: 1000 },
    perks: [
      'Everything in Growth',
      '5,000 emails/mo hard cap',
      '800 WhatsApp API DMs/mo (hard stop)',
      '1,000 Bulk DLT SMS/mo (hard stop)',
      'Table-level analytics & Cashier PIN role',
      'Monthly ROI Win Report (print/PDF)',
    ],
  },
};

export interface TopUpDefinition {
  id: TopUpPackId;
  channel: Channel;
  label: string;
  amount: number;
  priceInr: number;
  note: string;
}

export const TOPUP_PACKS: Record<TopUpPackId, TopUpDefinition> = {
  wa_250: {
    id: 'wa_250',
    channel: 'whatsapp',
    label: '+250 WhatsApp DM Cap',
    amount: 250,
    priceInr: 350,
    note: 'Portal quota upgrade. Meta bills actual delivery separately (~₹1.02/marketing msg incl. GST) under Tech Provider mode.',
  },
  sms_500: {
    id: 'sms_500',
    channel: 'sms',
    label: '+500 DLT SMS Cap',
    amount: 500,
    priceInr: 220,
    note: 'Unlocks extra monthly quota on your connected DLT route (Fast2SMS / MSG91).',
  },
  email_2000: {
    id: 'email_2000',
    channel: 'email',
    label: '+2,000 Email Cap',
    amount: 2000,
    priceInr: 99,
    note: 'Stacks onto your current month email allowance immediately.',
  },
};

export function calculatePlanCheckout(tier: PlanTier, months: 1 | 3) {
  const plan = PLANS[tier];
  const baseTotal = plan.priceMonthlyInr * months;
  const setupFeeWaived = months >= 3;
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

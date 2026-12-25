export type DashTab = 'home' | 'redeem' | 'customers' | 'marketing' | 'qr' | 'settings';

export interface GuestFormConfig {
  showName: boolean;
  requireName: boolean;
  showPhone: boolean;
  requirePhone: boolean;
  showBirthday: boolean;
  requireBirthday: boolean;
  showEmail: boolean;
  requireEmail: boolean;
  requirePhoneOtp: boolean;
  showWaJoin: boolean;
  requireWaJoin: boolean;
  customQuestionLabel: string;
  requireCustomQuestion: boolean;
  passTheme: 'warm_cream' | 'cute_pastel' | 'midnight_vip' | 'matcha_fresh' | 'jaipur_clay' | 'festive_gold';
  offerBadge: string;
  offerFinePrint: string;
  offerBannerUrl: string;
  socialLabel: string;
  socialUrl: string;
}

export interface OverviewResponse {
  cafe: {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    city: string;
    accentColor: string;
    logoInitials: string;
    logoUrl: string | null;
    coverImageUrl: string | null;
    ownerEmail: string;
    waCommunityUrl: string;
    guestFormConfig?: GuestFormConfig;
    standeeTheme?: string;
    plan_tier: 'test' | 'starter' | 'growth' | 'pro';
    plan_status: string;
    plan_expires_at: string;
    welcome_offer_title: string;
    welcome_offer_desc: string;
    stampCardEnabled: boolean;
    stamp_target: number;
    stamp_reward: string;
    autoFallbackEmail: boolean;
  };
  kpis: {
    totalGuests: number;
    optedInGuests: number;
    redeemedCount: number;
    todayScans: number;
    redeemedThisMonth: number;
    estRepeatVisits: number;
    repeatRevenueInr: number;
    tableScansThisWeek: number;
    deliveryHealth: number;
  };
  quota: {
    planTier: string;
    isExpired: boolean;
    daysUntilExpiry: number;
  };
  credits: {
    monthKey: string;
    waMarketingRemaining: number;
    waMarketingUsed: number;
    waMarketingCap: number;
    waUtilityRemaining: number;
    waUtilityUsed: number;
    waUtilityCap: number;
    emailRemaining: number;
    emailUsed: number;
    emailCap: number;
    smsRemaining: number;
    smsUsed: number;
    smsCap: number;
  } | null;
  smsConfigured: boolean;
  series: Array<{ date: string; scans: number; redemptions: number }>;
  upcomingBirthdays: Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    birthday: string;
    couponCode: string;
    daysAway: number;
  }>;
  topTables: Array<{ code: string; label: string; scans: number }>;
  recentRedemptions: Array<{
    couponCode: string;
    billAmount: number;
    customerName: string;
    createdAt: string;
  }>;
}

export interface CustomerItem {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  birthday: string | null;
  customAnswer?: string | null;
  tableCode: string | null;
  optIn: number;
  unsubscribedAt: string | null;
  couponCode: string;
  couponRedeemedAt: string | null;
  stampsCount: number;
  totalVisits: number;
  totalSpend: number;
  createdAt: string;
}

export interface PlanConfig {
  tier: 'test' | 'starter' | 'growth' | 'pro';
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  emailCap: number;
  smsCap: number;
}

export interface TopUpPack {
  id: 'wa_250' | 'sms_500' | 'email_2000';
  channel: 'whatsapp' | 'sms' | 'email';
  label: string;
  amount: number;
  priceInr: number;
  note: string;
}

export interface PaymentRow {
  id: string;
  invoiceNumber: string;
  kind: string;
  planTier: string | null;
  months: number;
  topupPack: string | null;
  amountInr: number;
  method: string;
  status: string;
  utrNumber: string | null;
  createdAt: string;
}

export interface OutboxRow {
  id: string;
  automationType: string | null;
  channel: string;
  recipient: string;
  status: string;
  reason: string | null;
  createdAt: string;
}

export function extractCode(raw: string): string {
  const up = raw.trim().toUpperCase();
  if (up.includes('CODE=')) return up.split('CODE=')[1].split('&')[0].trim();
  return up.replace(/\s+/g, '');
}

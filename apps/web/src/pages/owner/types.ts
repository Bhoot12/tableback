export type DashTab = 'home' | 'redeem' | 'customers' | 'marketing' | 'qr' | 'settings';

export interface GuestFormConfig {
  showName: boolean;
  requireName: boolean;
  showPhone: boolean;
  requirePhone: boolean;
  showBirthday: boolean;
  requireBirthday: boolean;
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
    ownerWhatsapp: string;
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
    waApiLocked?: boolean;
    waApiLockReason?: string | null;
    hourlyWaLimit?: number;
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
    apiLocked?: boolean;
    apiLockReason?: string | null;
    hourlyBurstLimit?: number;
  };
  credits: {
    monthKey: string;
    waMarketingRemaining: number;
    waMarketingUsed: number;
    waMarketingCap: number;
    waMarketingTopupRemaining?: number;
    waUtilityRemaining: number;
    waUtilityUsed: number;
    waUtilityCap: number;
    waUtilityTopupRemaining?: number;
  } | null;
  waStatus?: {
    mode: 'central' | 'embedded_signup' | 'dedicated';
    displayPhone: string;
    verificationStatus: string;
    qualityRating: string;
    creditLineAttached: boolean;
    globalPaused?: boolean;
  };
  series: Array<{ date: string; scans: number; redemptions: number }>;
  upcomingBirthdays: Array<{
    id: string;
    name: string;
    phone: string;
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
  tier: 'free_survival' | 'test' | 'starter' | 'growth' | 'pro';
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  hourlyBurstLimit?: number;
}

export interface TopUpPack {
  id: 'wa_25' | 'wa_75' | 'wa_370' | 'wa_740' | 'wa_250' | 'wa_600' | 'wa_util_500';
  channel: 'whatsapp';
  bucket: 'wa_marketing' | 'wa_utility';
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

export interface AutomationsConfig {
  welcomeEnabled: boolean;
  ownerConsentEnabled: boolean;
  bday7Enabled: boolean;
  bday7Template: string;
  bday7ImageUrl: string | null;
  bday0Enabled: boolean;
  bday0Template: string;
  bday0ImageUrl: string | null;
  winbackEnabled: boolean;
  winbackDays: 30 | 45;
  winbackTemplate: string;
  winbackImageUrl: string | null;
  communityPostText: string;
  communityPostImageUrl: string | null;
}

export function extractCode(raw: string): string {
  const up = raw.trim().toUpperCase();
  if (up.includes('CODE=')) return up.split('CODE=')[1].split('&')[0].trim();
  return up.replace(/\s+/g, '');
}

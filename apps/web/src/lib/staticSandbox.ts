/**
 * Full-parity static-host store (localStorage-backed) used ONLY when deployed on
 * Netlify without a live VITE_API_URL backend server. Mirrors every live API route,
 * validation check, and security rule (including Staff PIN rotation revocation,
 * Owner ID/PIN verification, discount math, and table scan persistence).
 */

import { ApiError } from './api';

const STORE_KEY = 'tableback_static_sandbox_v2';

interface SandboxCafe {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  city: string;
  accentColor: string;
  logoInitials: string;
  welcomeOfferTitle: string;
  welcomeOfferDesc: string;
  offerDiscountType: 'percent' | 'flat' | 'free_item';
  offerDiscountValue: number;
  offerMinBill: number;
  offerAudience: 'all' | 'first_time' | 'returning' | 'birthday';
  offerValidDays: number;
  couponPrefix: string;
  planTier: 'starter' | 'growth' | 'pro';
  planStatus: string;
  planExpiresAt: string;
  ownerEmail: string;
  ownerPin: string;
  cashierPin: string;
  staffPinVersion: number;
  stampCardEnabled: boolean;
  stampTarget: number;
  stampReward: string;
  waCommunityUrl: string;
  autoFallbackEmail: boolean;
  quotas: {
    email: { used: number; baseLimit: number; topup: number };
    whatsapp: { used: number; baseLimit: number; topup: number };
    sms: { used: number; baseLimit: number; topup: number };
  };
  channels: {
    waMode: string;
    waConnected: boolean;
    waTokenHint: string;
    emailMode: string;
    emailSender: string;
    emailConnected: boolean;
    emailSecretHint: string;
    smsMode: string;
    smsSenderId: string;
    smsEntityId: string;
    smsConnected: boolean;
  };
  automations: {
    welcomeEnabled: boolean;
    welcomeChannel: string;
    bday7Enabled: boolean;
    bday7Channel: string;
    bday0Enabled: boolean;
    bday0Channel: string;
    winbackEnabled: boolean;
    winbackDays: number;
    winbackChannel: string;
    autoFallbackEmail: boolean;
  };
}

interface SandboxCustomer {
  id: string;
  cafeId: string;
  name: string;
  phone: string;
  email: string | null;
  birthday: string | null;
  tableCode: string | null;
  optIn: number;
  unsubscribedAt: string | null;
  unsubscribeToken: string;
  couponCode: string;
  couponRedeemedAt: string | null;
  stampsCount: number;
  totalVisits: number;
  totalSpend: number;
  lastVisitAt: string;
  createdAt: string;
}

interface SandboxState {
  cafes: SandboxCafe[];
  customers: SandboxCustomer[];
  tables: Array<{ id: string; cafeId: string; code: string; label: string; scanCount: number }>;
  redemptions: Array<{ id: string; cafeId: string; customerName: string; couponCode: string; billAmount: number; createdAt: string }>;
  campaigns: Array<{ id: string; cafeId: string; cafeName: string; cafeSlug: string; planTier: string; title: string; channel: string; body: string; recipientCount: number; sentCount: number; blockedCount: number; status: string; createdAt: string }>;
  payments: Array<{ id: string; cafeId: string; cafeName: string; cafeSlug: string; invoiceNumber: string; kind: string; planTier: string | null; months: number; topupPack: string | null; amountInr: number; setupFeeWaived: number; method: string; status: string; utrNumber: string | null; screenshotNote: string | null; createdAt: string }>;
  logs: Array<{ id: string; cafeId: string; cafeSlug: string; channel: string; adapter: string; recipient: string; subject: string | null; body: string; htmlBody: string | null; smsCredits: number; status: string; createdAt: string }>;
  auditLogs: Array<{ id: string; actorRole: string; action: string; cafeSlug: string | null; createdAt: string }>;
  securityCodes: Array<{ cafeId: string; code: string; expiresAt: string; used: boolean }>;
}

const PLAN_PRICES = { starter: 500, growth: 1000, pro: 2000 } as const;
const PLAN_LIMITS = {
  starter: { email: 500, whatsapp: 0, sms: 0 },
  growth: { email: 2000, whatsapp: 150, sms: 0 },
  pro: { email: 5000, whatsapp: 800, sms: 1000 },
} as const;
const TOPUP_META: Record<string, { channel: 'whatsapp' | 'sms' | 'email'; amount: number; price: number }> = {
  wa_250: { channel: 'whatsapp', amount: 250, price: 350 },
  sms_500: { channel: 'sms', amount: 500, price: 220 },
  email_2000: { channel: 'email', amount: 2000, price: 99 },
};

function daysFromNow(n: number): string {
  return new Date(Date.now() + n * 86400 * 1000).toISOString();
}
function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86400 * 1000).toISOString();
}

function seedState(): SandboxState {
  const bdayToday = (() => {
    const d = new Date(Date.now() + 5.5 * 3600 * 1000);
    return `1995-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  })();

  const mkAuto = (bdayCh: string) => ({
    welcomeEnabled: true,
    welcomeChannel: 'email',
    bday7Enabled: true,
    bday7Channel: bdayCh,
    bday0Enabled: true,
    bday0Channel: bdayCh,
    winbackEnabled: true,
    winbackDays: 30,
    winbackChannel: 'email',
    autoFallbackEmail: true,
  });

  const cafes: SandboxCafe[] = [
    {
      id: 'cafe_brewbean',
      slug: 'brewbean',
      name: 'Brew & Bean Roasters',
      tagline: 'Small-batch pour-overs & sourdough toasts',
      city: 'Indiranagar, Bengaluru',
      accentColor: '#059669',
      logoInitials: 'BB',
      welcomeOfferTitle: '20% OFF your next visit',
      welcomeOfferDesc: 'Valid for 30 days · All customers',
      offerDiscountType: 'percent',
      offerDiscountValue: 20,
      offerMinBill: 0,
      offerAudience: 'all',
      offerValidDays: 30,
      couponPrefix: 'BRW',
      planTier: 'growth',
      planStatus: 'active',
      planExpiresAt: daysFromNow(24),
      ownerEmail: 'owner@brewandbean.in',
      ownerPin: '1234',
      cashierPin: '0000',
      staffPinVersion: 1,
      stampCardEnabled: true,
      stampTarget: 5,
      stampReward: 'Free iced pour-over',
      waCommunityUrl: 'https://chat.whatsapp.com/BrewBeanVIPIndiranagar',
      autoFallbackEmail: true,
      quotas: {
        email: { used: 640, baseLimit: 2000, topup: 0 },
        whatsapp: { used: 118, baseLimit: 150, topup: 0 },
        sms: { used: 0, baseLimit: 0, topup: 0 },
      },
      channels: { waMode: 'sandbox', waConnected: true, waTokenHint: '•••9a2f', emailMode: 'sandbox', emailSender: 'hello@brewandbean.in', emailConnected: true, emailSecretHint: '•••7c4d', smsMode: 'sim_tap', smsSenderId: '', smsEntityId: '', smsConnected: false },
      automations: mkAuto('whatsapp'),
    },
    {
      id: 'cafe_chaihub',
      slug: 'chaihub',
      name: 'Chai & Samosa Co.',
      tagline: 'Kadak masala chai & crispy bun maska',
      city: 'Koramangala, Bengaluru',
      accentColor: '#2563EB',
      logoInitials: 'CS',
      welcomeOfferTitle: '₹100 OFF your bill',
      welcomeOfferDesc: 'Min bill ₹300 · Valid for 30 days',
      offerDiscountType: 'flat',
      offerDiscountValue: 100,
      offerMinBill: 300,
      offerAudience: 'first_time',
      offerValidDays: 30,
      couponPrefix: 'CHA',
      planTier: 'starter',
      planStatus: 'active',
      planExpiresAt: daysFromNow(8),
      ownerEmail: 'owner@chaisamosaco.in',
      ownerPin: '2222',
      cashierPin: '0000',
      staffPinVersion: 1,
      stampCardEnabled: false,
      stampTarget: 5,
      stampReward: 'Free Kulhad Chai',
      waCommunityUrl: 'https://whatsapp.com/channel/ChaiSamosaCoBLR',
      autoFallbackEmail: true,
      quotas: {
        email: { used: 185, baseLimit: 500, topup: 0 },
        whatsapp: { used: 0, baseLimit: 0, topup: 0 },
        sms: { used: 0, baseLimit: 0, topup: 0 },
      },
      channels: { waMode: 'community', waConnected: false, waTokenHint: '', emailMode: 'sandbox', emailSender: 'hello@chaisamosaco.in', emailConnected: true, emailSecretHint: '•••1d8b', smsMode: 'sim_tap', smsSenderId: '', smsEntityId: '', smsConnected: false },
      automations: mkAuto('email'),
    },
    {
      id: 'cafe_crumbcrust',
      slug: 'crumbcrust',
      name: 'Crumb & Crust Studio',
      tagline: 'Artisan viennoiserie & espresso',
      city: 'Bandra West, Mumbai',
      accentColor: '#090B0E',
      logoInitials: 'CC',
      welcomeOfferTitle: 'Complimentary Butter Croissant',
      welcomeOfferDesc: 'Min bill ₹300 · Valid for 30 days',
      offerDiscountType: 'free_item',
      offerDiscountValue: 0,
      offerMinBill: 300,
      offerAudience: 'all',
      offerValidDays: 30,
      couponPrefix: 'CRB',
      planTier: 'pro',
      planStatus: 'active',
      planExpiresAt: daysFromNow(42),
      ownerEmail: 'owner@crumbcrust.in',
      ownerPin: '3333',
      cashierPin: '0000',
      staffPinVersion: 1,
      stampCardEnabled: true,
      stampTarget: 5,
      stampReward: 'Free Croissant & Latte',
      waCommunityUrl: 'https://chat.whatsapp.com/CrumbCrustBandra',
      autoFallbackEmail: true,
      quotas: {
        email: { used: 1120, baseLimit: 5000, topup: 0 },
        whatsapp: { used: 290, baseLimit: 800, topup: 0 },
        sms: { used: 410, baseLimit: 1000, topup: 0 },
      },
      channels: { waMode: 'sandbox', waConnected: true, waTokenHint: '•••4b2c', emailMode: 'sandbox', emailSender: 'bake@crumbcrust.in', emailConnected: true, emailSecretHint: '•••9e1a', smsMode: 'sandbox', smsSenderId: 'CRMBCR', smsEntityId: '1201159876543210', smsConnected: true },
      automations: mkAuto('whatsapp'),
    },
  ];

  const customers: SandboxCustomer[] = [
    { id: 'cust_1', cafeId: 'cafe_brewbean', name: 'Aarav Kulkarni', phone: '9845011201', email: 'aarav.k@gmail.com', birthday: bdayToday, tableCode: 'T04', optIn: 1, unsubscribedAt: null, unsubscribeToken: 'unsub_1', couponCode: 'BRW-101A', couponRedeemedAt: daysAgo(2), stampsCount: 3, totalVisits: 2, totalSpend: 1240, lastVisitAt: daysAgo(2), createdAt: daysAgo(15) },
    { id: 'cust_2', cafeId: 'cafe_brewbean', name: 'Meera Nair', phone: '9845011202', email: 'meera.nair@gmail.com', birthday: bdayToday, tableCode: 'T05', optIn: 1, unsubscribedAt: null, unsubscribeToken: 'unsub_2', couponCode: 'BRW-102A', couponRedeemedAt: null, stampsCount: 2, totalVisits: 1, totalSpend: 0, lastVisitAt: daysAgo(8), createdAt: daysAgo(12) },
    { id: 'cust_3', cafeId: 'cafe_brewbean', name: 'Rohan Deshmukh', phone: '9845011203', email: 'rohan.d@outlook.com', birthday: '1993-04-12', tableCode: 'T01', optIn: 1, unsubscribedAt: null, unsubscribeToken: 'unsub_3', couponCode: 'BRW-103A', couponRedeemedAt: daysAgo(5), stampsCount: 4, totalVisits: 3, totalSpend: 980, lastVisitAt: daysAgo(5), createdAt: daysAgo(20) },
    { id: 'cust_4', cafeId: 'cafe_brewbean', name: 'Ananya Iyer', phone: '9845011204', email: 'ananya.iyer@gmail.com', birthday: '1996-02-29', tableCode: 'COUNTER', optIn: 1, unsubscribedAt: null, unsubscribeToken: 'unsub_4', couponCode: 'BRW-104A', couponRedeemedAt: null, stampsCount: 1, totalVisits: 1, totalSpend: 0, lastVisitAt: daysAgo(35), createdAt: daysAgo(35) },
    { id: 'cust_5', cafeId: 'cafe_chaihub', name: 'Suresh Rao', phone: '9900011200', email: 'suresh@gmail.com', birthday: '1994-06-15', tableCode: 'COUNTER', optIn: 1, unsubscribedAt: null, unsubscribeToken: 'unsub_5', couponCode: 'CHA-201B', couponRedeemedAt: daysAgo(3), stampsCount: 1, totalVisits: 2, totalSpend: 320, lastVisitAt: daysAgo(3), createdAt: daysAgo(10) },
    { id: 'cust_6', cafeId: 'cafe_crumbcrust', name: 'Kabir Mehta', phone: '9820011201', email: 'kabir.m@gmail.com', birthday: '1992-08-21', tableCode: 'T02', optIn: 1, unsubscribedAt: null, unsubscribeToken: 'unsub_6', couponCode: 'CRB-301C', couponRedeemedAt: daysAgo(1), stampsCount: 4, totalVisits: 4, totalSpend: 1860, lastVisitAt: daysAgo(1), createdAt: daysAgo(25) },
  ];

  return {
    cafes,
    customers,
    tables: [
      { id: 't1', cafeId: 'cafe_brewbean', code: 'T01', label: 'Window Booth 1', scanCount: 42 },
      { id: 't2', cafeId: 'cafe_brewbean', code: 'T04', label: 'Espresso Bar Left', scanCount: 58 },
      { id: 't3', cafeId: 'cafe_brewbean', code: 'T05', label: 'Community Table', scanCount: 64 },
      { id: 't4', cafeId: 'cafe_brewbean', code: 'COUNTER', label: 'Billing Counter', scanCount: 49 },
      { id: 't5', cafeId: 'cafe_chaihub', code: 'T01', label: 'Front Bench', scanCount: 34 },
      { id: 't6', cafeId: 'cafe_crumbcrust', code: 'T02', label: 'Marble Bar', scanCount: 73 },
    ],
    redemptions: [
      { id: 'r1', cafeId: 'cafe_brewbean', customerName: 'Aarav Kulkarni', couponCode: 'BRW-101A', billAmount: 1240, createdAt: daysAgo(2) },
      { id: 'r2', cafeId: 'cafe_brewbean', customerName: 'Rohan Deshmukh', couponCode: 'BRW-103A', billAmount: 980, createdAt: daysAgo(5) },
      { id: 'r3', cafeId: 'cafe_chaihub', customerName: 'Suresh Rao', couponCode: 'CHA-201B', billAmount: 320, createdAt: daysAgo(3) },
      { id: 'r4', cafeId: 'cafe_crumbcrust', customerName: 'Kabir Mehta', couponCode: 'CRB-301C', billAmount: 1860, createdAt: daysAgo(1) },
    ],
    campaigns: [
      { id: 'cmp_1', cafeId: 'cafe_brewbean', cafeName: 'Brew & Bean Roasters', cafeSlug: 'brewbean', planTier: 'growth', title: 'Diwali Roast & Mithai Pairing', channel: 'whatsapp', body: 'Celebrate Diwali with 20% OFF!', recipientCount: 140, sentCount: 118, blockedCount: 0, status: 'COMPLETED', createdAt: daysAgo(18) },
      { id: 'cmp_2', cafeId: 'cafe_brewbean', cafeName: 'Brew & Bean Roasters', cafeSlug: 'brewbean', planTier: 'growth', title: 'Weekend Rain Pour-Over Special', channel: 'email', body: 'Drop in for a hot V60 and sourdough toast.', recipientCount: 220, sentCount: 220, blockedCount: 0, status: 'COMPLETED', createdAt: daysAgo(5) },
    ],
    payments: [
      { id: 'pay_pending_chai', cafeId: 'cafe_chaihub', cafeName: 'Chai & Samosa Co.', cafeSlug: 'chaihub', invoiceNumber: 'TB-202612-0201', kind: 'plan', planTier: 'growth', months: 3, topupPack: null, amountInr: 3000, setupFeeWaived: 1, method: 'upi_manual', status: 'PENDING_VERIFICATION', utrNumber: '421983746512', screenshotNote: 'Paid via PhonePe UPI from Kotak account', createdAt: daysAgo(1) },
      { id: 'pay_brw_1', cafeId: 'cafe_brewbean', cafeName: 'Brew & Bean Roasters', cafeSlug: 'brewbean', invoiceNumber: 'TB-202611-0101', kind: 'plan', planTier: 'growth', months: 1, topupPack: null, amountInr: 1000, setupFeeWaived: 0, method: 'razorpay', status: 'PAID', utrNumber: null, screenshotNote: null, createdAt: daysAgo(30) },
      { id: 'pay_crb_1', cafeId: 'cafe_crumbcrust', cafeName: 'Crumb & Crust Studio', cafeSlug: 'crumbcrust', invoiceNumber: 'TB-202610-0301', kind: 'plan', planTier: 'pro', months: 3, topupPack: null, amountInr: 6000, setupFeeWaived: 1, method: 'razorpay', status: 'PAID', utrNumber: null, screenshotNote: null, createdAt: daysAgo(45) },
    ],
    logs: [
      { id: 'm1', cafeId: 'cafe_brewbean', cafeSlug: 'brewbean', channel: 'whatsapp', adapter: 'sandbox', recipient: '9845011202', subject: null, body: 'Hi Meera! Celebrate Diwali at Brew & Bean with code BRW-102A.', htmlBody: null, smsCredits: 0, status: 'DELIVERED', createdAt: daysAgo(12) },
      { id: 'm2', cafeId: 'cafe_brewbean', cafeSlug: 'brewbean', channel: 'email', adapter: 'sandbox', recipient: 'aarav.k@gmail.com', subject: 'Weekend Rain Pour-Over Special', body: 'Hot V60 & toast at Brew & Bean Roasters.', htmlBody: null, smsCredits: 0, status: 'SANDBOX', createdAt: daysAgo(5) },
    ],
    auditLogs: [{ id: 'aud_1', actorRole: 'system', action: 'SANDBOX_INITIALIZED', cafeSlug: null, createdAt: new Date().toISOString() }],
    securityCodes: [],
  };
}

function load(): SandboxState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw) as SandboxState;
  } catch {
    // ignore
  }
  const initial = seedState();
  save(initial);
  return initial;
}

function save(state: SandboxState) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function parseToken(scope?: 'owner' | 'cashier' | 'admin'): { role: string; slug: string; pinVersion: number } {
  const tok = scope ? localStorage.getItem(`tb_token_${scope}`) || '' : '';
  if (tok.startsWith('static:')) {
    const parts = tok.split(':');
    return { role: parts[1] || '', slug: parts[2] || 'brewbean', pinVersion: Number(parts[3] || 1) };
  }
  return { role: '', slug: 'brewbean', pinVersion: 1 };
}

function buildQuota(c: SandboxCafe) {
  const mk = (ch: 'email' | 'whatsapp' | 'sms') => {
    const q = c.quotas[ch];
    const totalLimit = q.baseLimit + q.topup;
    return { used: q.used, baseLimit: q.baseLimit, topup: q.topup, totalLimit, remaining: Math.max(0, totalLimit - q.used) };
  };
  const expMs = new Date(c.planExpiresAt).getTime();
  return {
    monthKey: new Date().toISOString().slice(0, 7),
    planTier: c.planTier,
    planStatus: c.planStatus,
    planExpiresAt: c.planExpiresAt,
    isExpired: c.planStatus !== 'active' || expMs < Date.now(),
    daysUntilExpiry: Math.max(0, Math.ceil((expMs - Date.now()) / 86400000)),
    email: mk('email'),
    whatsapp: mk('whatsapp'),
    sms: mk('sms'),
  };
}

function fail(message: string, code: string, status: number): never {
  throw new ApiError(message, code, status);
}

export function handleStaticFallback<T>(path: string, method = 'GET', body?: unknown, scope?: 'owner' | 'cashier' | 'admin'): T {
  const s = load();
  const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const cleanPath = path.split('?')[0];
  const qs = new URLSearchParams(path.includes('?') ? path.split('?')[1] : '');

  // --- AUTH ---
  if (cleanPath === '/api/auth/cafe-login' && method === 'POST') {
    const slug = String(payload.slug || '').trim().toLowerCase();
    const role = String(payload.role || 'owner');
    const pin = String(payload.pin || '').trim();
    const cafe = s.cafes.find((c) => c.slug === slug);
    if (!cafe) fail('Business not found. Check your handle and try again.', 'CAFE_NOT_FOUND', 404);
    const expected = role === 'owner' ? cafe.ownerPin : cafe.cashierPin;
    if (pin !== expected) fail('Incorrect PIN. Please try again.', 'INVALID_PIN', 401);
    const token = `static:${role}:${cafe.slug}:${cafe.staffPinVersion}`;
    return { token, session: { role, cafeId: cafe.id, slug: cafe.slug, name: cafe.name } } as T;
  }

  if (cleanPath === '/api/auth/admin-login' && method === 'POST') {
    if (String(payload.email || '').toLowerCase() !== 'admin@tableback.in' || String(payload.password || '') !== 'TableBackAdmin@2026') {
      fail('Invalid admin email or password', 'INVALID_CREDENTIALS', 401);
    }
    return { token: 'static:admin:root:1', session: { role: 'admin', name: 'TableBack Founder', adminEmail: 'admin@tableback.in' } } as T;
  }

  // --- PUBLIC ---
  const pubMatch = cleanPath.match(/^\/api\/public\/([^/]+)(\/send-otp|\/signup|\/unsubscribe)?$/);
  if (pubMatch) {
    const slug = pubMatch[1].toLowerCase();
    const cafe = s.cafes.find((c) => c.slug === slug);
    if (!cafe) fail('Business page not found', 'CAFE_NOT_FOUND', 404);

    const isPlausiblePhone = (p: string) => {
      if (!/^[6-9]\d{9}$/.test(p)) return false;
      if (/^(\d)\1{9}$/.test(p)) return false;
      if (['9876543210', '9123456789', '8765432109', '7654321098', '6789012345'].includes(p)) return false;
      return true;
    };

    if (!pubMatch[2] && method === 'GET') {
      const tCode = qs.get('table')?.toUpperCase();
      if (tCode) {
        const tbl = s.tables.find((t) => t.cafeId === cafe.id && t.code === tCode);
        if (tbl) {
          tbl.scanCount += 1;
          save(s);
        }
      }
      return {
        cafe: {
          ...cafe,
          tableCode: tCode || null,
          isLeadCaptureOnly: cafe.planStatus !== 'active' || new Date(cafe.planExpiresAt).getTime() < Date.now(),
        },
      } as T;
    }

    if (pubMatch[2] === '/send-otp' && method === 'POST') {
      const phone = String(payload.phone || '').replace(/\D/g, '').slice(-10);
      if (!isPlausiblePhone(phone)) {
        fail('Please enter your real 10-digit Indian mobile number (fake/repeated numbers are blocked).', 'FAKE_OR_INVALID_PHONE', 422);
      }
      const otp = String(Math.floor(1000 + Math.random() * 9000));
      s.securityCodes.push({ cafeId: cafe.id, code: `${phone}:${otp}`, expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), used: false });
      save(s);
      return { ok: true, expiresInMinutes: 10, sandboxOtp: otp } as T;
    }

    if (pubMatch[2] === '/signup' && method === 'POST') {
      if (payload.optIn !== true) fail('Please agree to receive your reward pass.', 'OPT_IN_REQUIRED', 422);
      const name = String(payload.name || '').trim();
      if (name.length < 2) fail('Please enter your full name.', 'INVALID_NAME', 422);
      const phone = String(payload.phone || '').replace(/\D/g, '').slice(-10);
      if (!isPlausiblePhone(phone)) fail('Please enter a real 10-digit Indian mobile number (fake/repeated numbers are blocked).', 'INVALID_PHONE', 422);
      const email = String(payload.email || '').trim();
      if (!email || !email.includes('@')) fail('Please enter a valid email address.', 'INVALID_EMAIL', 422);
      const birthday = String(payload.birthday || '').trim();
      if (!birthday) fail('Please select your date of birth.', 'INVALID_BIRTHDAY', 422);

      if (payload.otpCode !== undefined) {
        const otpRow = s.securityCodes.find((x) => x.cafeId === cafe.id && x.code === `${phone}:${String(payload.otpCode).trim()}` && !x.used && new Date(x.expiresAt).getTime() >= Date.now());
        if (!otpRow) fail('Incorrect or expired 4-digit phone verification code.', 'INVALID_OTP', 401);
        otpRow.used = true;
      }

      const existing = s.customers.find((c) => c.cafeId === cafe.id && c.phone === phone);
      if (existing) {
        return {
          duplicate: true,
          message: 'Welcome back! Here is your existing pass and stamp progress.',
          pass: { name: existing.name, phone, couponCode: existing.couponCode, redeemed: !!existing.couponRedeemedAt, stampsCount: existing.stampsCount, stampTarget: cafe.stampTarget, stampReward: cafe.stampReward, stampCardEnabled: cafe.stampCardEnabled, unsubscribeToken: existing.unsubscribeToken },
        } as T;
      }
      const code = `${cafe.couponPrefix}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const cust: SandboxCustomer = {
        id: `cust_${Date.now()}`,
        cafeId: cafe.id,
        name,
        phone,
        email: payload.email ? String(payload.email) : null,
        birthday: payload.birthday ? String(payload.birthday) : null,
        tableCode: payload.tableCode ? String(payload.tableCode).toUpperCase() : null,
        optIn: 1,
        unsubscribedAt: null,
        unsubscribeToken: `unsub_${Date.now()}`,
        couponCode: code,
        couponRedeemedAt: null,
        stampsCount: 1,
        totalVisits: 1,
        totalSpend: 0,
        lastVisitAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      s.customers.unshift(cust);
      save(s);
      return {
        duplicate: false,
        message: 'Pass unlocked! Scratch below to reveal your code.',
        pass: { name: cust.name, phone, couponCode: code, redeemed: false, stampsCount: 1, stampTarget: cafe.stampTarget, stampReward: cafe.stampReward, stampCardEnabled: cafe.stampCardEnabled, unsubscribeToken: cust.unsubscribeToken },
      } as T;
    }

    if (pubMatch[2] === '/unsubscribe' && method === 'POST') {
      const token = String(payload.token || '');
      const cust = s.customers.find((c) => c.cafeId === cafe.id && c.unsubscribeToken === token);
      if (!cust) fail('Unsubscribe link not found or already used.', 'TOKEN_NOT_FOUND', 404);
      cust.optIn = 0;
      cust.unsubscribedAt = new Date().toISOString();
      save(s);
      return { ok: true, message: `You have been unsubscribed from ${cafe.name} messages.` } as T;
    }
  }

  // --- ROLE & SESSION RESOLUTION ---
  const tokInfo = parseToken(scope);
  const currentCafe = s.cafes.find((c) => c.slug === tokInfo.slug);

  // --- CASHIER / STAFF ---
  if (cleanPath.startsWith('/api/cashier/')) {
    if (!currentCafe) fail('Please sign in again.', 'UNAUTHORIZED', 401);
    if (tokInfo.role === 'cashier' && tokInfo.pinVersion !== currentCafe.staffPinVersion) {
      fail('The owner changed the Staff PIN. Please sign in again with the new PIN.', 'PIN_ROTATED', 401);
    }

    const lookupMatch = cleanPath.match(/^\/api\/cashier\/lookup\/(.+)$/);
    if (lookupMatch) {
      const raw = decodeURIComponent(lookupMatch[1]).toUpperCase();
      const code = raw.includes('CODE=') ? raw.split('CODE=')[1].split('&')[0] : raw.replace(/\s+/g, '');
      const cust = s.customers.find((c) => c.cafeId === currentCafe.id && c.couponCode === code);
      if (!cust) fail('Coupon code not found for this business.', 'COUPON_NOT_FOUND', 404);
      const ageDays = Math.floor((Date.now() - new Date(cust.createdAt).getTime()) / 86400000);
      return {
        coupon: {
          code: cust.couponCode,
          customerName: cust.name,
          phoneMasked: `•••••${cust.phone.slice(-4)}`,
          businessName: currentCafe.name,
          offerTitle: currentCafe.welcomeOfferTitle,
          discountType: currentCafe.offerDiscountType,
          discountValue: currentCafe.offerDiscountValue,
          minBill: currentCafe.offerMinBill,
          validDays: currentCafe.offerValidDays,
          isExpired: !cust.couponRedeemedAt && ageDays > currentCafe.offerValidDays,
          alreadyRedeemed: !!cust.couponRedeemedAt,
          redeemedAt: cust.couponRedeemedAt,
          stampsCount: cust.stampsCount,
          stampTarget: currentCafe.stampTarget,
          stampReward: currentCafe.stampReward,
          stampCardEnabled: currentCafe.stampCardEnabled,
        },
      } as T;
    }

    if (cleanPath === '/api/cashier/redeem' && method === 'POST') {
      const code = String(payload.code || '').toUpperCase().replace(/\s+/g, '');
      const bill = Math.max(0, Math.round(Number(payload.billAmount || 0)));
      const cust = s.customers.find((c) => c.cafeId === currentCafe.id && c.couponCode === code);
      if (!cust) fail('Coupon not found for this business.', 'COUPON_NOT_FOUND', 404);
      if (cust.couponRedeemedAt) fail('This coupon was already redeemed.', 'ALREADY_REDEEMED', 409);
      if (bill < currentCafe.offerMinBill) {
        fail(`Minimum bill of ₹${currentCafe.offerMinBill} required.`, 'MIN_BILL_NOT_MET', 422);
      }
      const discountAmount =
        currentCafe.offerDiscountType === 'percent'
          ? Math.round((bill * currentCafe.offerDiscountValue) / 100)
          : currentCafe.offerDiscountType === 'flat'
            ? Math.min(bill, currentCafe.offerDiscountValue)
            : 0;
      const netPayable = Math.max(0, bill - discountAmount);
      const now = new Date().toISOString();
      cust.couponRedeemedAt = now;
      cust.totalSpend += netPayable;
      cust.totalVisits += 1;
      if (payload.addStamp !== false) cust.stampsCount += 1;
      s.redemptions.unshift({ id: `r_${Date.now()}`, cafeId: currentCafe.id, customerName: cust.name, couponCode: code, billAmount: netPayable, createdAt: now });
      save(s);
      return { ok: true, redemption: { code, customerName: cust.name, billAmount: netPayable, originalBill: bill, discountAmount, newStampCount: cust.stampsCount, redeemedAt: now } } as T;
    }

    if (cleanPath === '/api/cashier/stamp' && method === 'POST') {
      const code = String(payload.code || '').toUpperCase().replace(/\s+/g, '');
      const cust = s.customers.find((c) => c.cafeId === currentCafe.id && c.couponCode === code);
      if (!cust) fail('Customer pass not found.', 'COUPON_NOT_FOUND', 404);
      const bill = Math.max(0, Math.round(Number(payload.billAmount || 0)));
      cust.stampsCount += 1;
      cust.totalVisits += 1;
      cust.totalSpend += bill;
      cust.lastVisitAt = new Date().toISOString();
      if (bill > 0) {
        s.redemptions.unshift({ id: `r_${Date.now()}`, cafeId: currentCafe.id, customerName: cust.name, couponCode: `${code}-STAMP`, billAmount: bill, createdAt: cust.lastVisitAt });
      }
      save(s);
      return { ok: true, customerName: cust.name, newStampCount: cust.stampsCount, billAmount: bill } as T;
    }
  }

  // --- OWNER ---
  if (cleanPath.startsWith('/api/owner/')) {
    if (!currentCafe) fail('Please sign in again.', 'UNAUTHORIZED', 401);

    if (cleanPath === '/api/owner/overview') {
      const custs = s.customers.filter((c) => c.cafeId === currentCafe.id);
      const reds = s.redemptions.filter((r) => r.cafeId === currentCafe.id);
      const tbls = s.tables.filter((t) => t.cafeId === currentCafe.id);
      return {
        cafe: { slug: currentCafe.slug, name: currentCafe.name, city: currentCafe.city, accent_color: currentCafe.accentColor, logo_initials: currentCafe.logoInitials, plan_tier: currentCafe.planTier, autoFallbackEmail: currentCafe.autoFallbackEmail },
        kpis: { totalGuests: custs.length, optedInGuests: custs.filter((c) => c.optIn === 1).length, redeemedCount: reds.length, repeatRevenueInr: reds.reduce((a, r) => a + r.billAmount, 0), tableScansThisWeek: tbls.reduce((a, t) => a + t.scanCount, 0), deliveryHealth: 99 },
        quota: buildQuota(currentCafe),
        series: Array.from({ length: 7 }).map((_, i) => ({ date: `${15 + i} Dec`, scans: 12 + i * 3, redemptions: 4 + (i % 4) })),
        upcomingBirthdays: custs.slice(0, 3).map((c, idx) => ({ id: c.id, name: c.name, phone: c.phone, couponCode: c.couponCode, daysAway: idx * 3 })),
        recentRedemptions: reds.slice(0, 4),
      } as T;
    }

    if (cleanPath === '/api/owner/offers' && method === 'GET') {
      return {
        offer: {
          welcomeOfferTitle: currentCafe.welcomeOfferTitle,
          welcomeOfferDesc: currentCafe.welcomeOfferDesc,
          discountType: currentCafe.offerDiscountType,
          discountValue: currentCafe.offerDiscountValue,
          minBill: currentCafe.offerMinBill,
          audience: currentCafe.offerAudience,
          validDays: currentCafe.offerValidDays,
          stampCardEnabled: currentCafe.stampCardEnabled,
          stampTarget: currentCafe.stampTarget,
          stampReward: currentCafe.stampReward,
        },
      } as T;
    }

    if (cleanPath === '/api/owner/offers' && method === 'PATCH') {
      const dt = (payload.discountType as SandboxCafe['offerDiscountType']) || 'percent';
      const dv = Math.max(0, Math.round(Number(payload.discountValue || 0)));
      if (dt === 'percent' && dv > 100) fail('Percentage cannot exceed 100%.', 'INVALID_PERCENT', 422);
      currentCafe.offerDiscountType = dt;
      currentCafe.offerDiscountValue = dv;
      currentCafe.offerMinBill = Math.max(0, Math.round(Number(payload.minBill || 0)));
      currentCafe.offerAudience = (payload.audience as SandboxCafe['offerAudience']) || 'all';
      currentCafe.offerValidDays = Math.max(1, Math.round(Number(payload.validDays || 30)));
      currentCafe.welcomeOfferTitle =
        dt === 'percent'
          ? `${dv}% OFF your next visit`
          : dt === 'flat'
            ? `₹${dv} OFF your bill`
            : String(payload.customLabel || 'Free welcome treat');
      currentCafe.welcomeOfferDesc = [
        currentCafe.offerMinBill > 0 ? `Min bill ₹${currentCafe.offerMinBill}` : '',
        `Valid for ${currentCafe.offerValidDays} days`,
      ].filter(Boolean).join(' · ');
      if (payload.stampCardEnabled !== undefined) currentCafe.stampCardEnabled = Boolean(payload.stampCardEnabled);
      if (payload.stampTarget !== undefined) currentCafe.stampTarget = Math.max(2, Number(payload.stampTarget));
      if (payload.stampReward !== undefined) currentCafe.stampReward = String(payload.stampReward);
      save(s);
      return { ok: true, offer: currentCafe } as T;
    }

    if (cleanPath === '/api/owner/security' && method === 'GET') {
      return {
        security: {
          slug: currentCafe.slug,
          name: currentCafe.name,
          ownerEmail: currentCafe.ownerEmail,
          staffPinVersion: currentCafe.staffPinVersion,
          staffCounterPath: `/c/${currentCafe.slug}/cashier`,
          guestPassPath: `/c/${currentCafe.slug}?table=T01`,
        },
      } as T;
    }

    if (cleanPath === '/api/owner/security/request-code' && method === 'POST') {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      s.securityCodes.push({ cafeId: currentCafe.id, code, expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), used: false });
      save(s);
      return { ok: true, expiresInMinutes: 10, sandboxCode: code } as T;
    }

    if (cleanPath === '/api/owner/security/owner-credentials' && method === 'PATCH') {
      const currentPin = String(payload.currentPin || '');
      const otpCode = String(payload.verificationCode || '').trim();
      const otp = s.securityCodes.find((x) => x.cafeId === currentCafe.id && x.code === otpCode && !x.used && new Date(x.expiresAt).getTime() >= Date.now());
      if (currentPin !== currentCafe.ownerPin && !otp) {
        fail('Enter your correct current PIN or a valid 6-digit verification code.', 'VERIFICATION_FAILED', 401);
      }
      if (otp) otp.used = true;
      if (payload.newSlug) {
        const nextSlug = String(payload.newSlug).toLowerCase().replace(/[^a-z0-9-]/g, '');
        if (nextSlug.length < 3) fail('Handle must be at least 3 characters.', 'INVALID_SLUG', 422);
        if (nextSlug !== currentCafe.slug && s.cafes.some((c) => c.slug === nextSlug)) {
          fail(`Handle "${nextSlug}" is already taken.`, 'SLUG_TAKEN', 409);
        }
        currentCafe.slug = nextSlug;
      }
      if (payload.newOwnerPin) {
        const np = String(payload.newOwnerPin).trim();
        if (np.length < 4) fail('Owner PIN/password must be at least 4 characters.', 'WEAK_PIN', 422);
        currentCafe.ownerPin = np;
      }
      if (payload.ownerEmail !== undefined) currentCafe.ownerEmail = String(payload.ownerEmail || '');
      save(s);
      return { ok: true, slug: currentCafe.slug, token: `static:owner:${currentCafe.slug}:${currentCafe.staffPinVersion}` } as T;
    }

    if (cleanPath === '/api/owner/security/staff-pin' && method === 'PATCH') {
      const np = String(payload.newStaffPin || '').trim();
      if (!/^\d{4,8}$/.test(np)) fail('Staff PIN must be 4 to 8 digits.', 'INVALID_PIN', 422);
      currentCafe.cashierPin = np;
      currentCafe.staffPinVersion += 1;
      save(s);
      return { ok: true, staffPinVersion: currentCafe.staffPinVersion, staffCounterPath: `/c/${currentCafe.slug}/cashier` } as T;
    }

    if (cleanPath === '/api/owner/customers') {
      const q = (qs.get('q') || '').toLowerCase();
      const filter = qs.get('filter') || 'all';
      const rows = s.customers.filter((c) => {
        if (c.cafeId !== currentCafe.id) return false;
        if (q && !`${c.name} ${c.phone} ${c.couponCode}`.toLowerCase().includes(q)) return false;
        if (filter === 'unused' && c.couponRedeemedAt) return false;
        if (filter === 'redeemed' && !c.couponRedeemedAt) return false;
        if (filter === 'opted_out' && c.optIn === 1 && !c.unsubscribedAt) return false;
        return true;
      });
      return { customers: rows } as T;
    }

    if (cleanPath === '/api/owner/outbox') {
      return { logs: s.logs.filter((l) => l.cafeId === currentCafe.id) } as T;
    }

    if (cleanPath === '/api/owner/tables' && method === 'GET') {
      return { cafe: currentCafe, tables: s.tables.filter((t) => t.cafeId === currentCafe.id) } as T;
    }
    if (cleanPath === '/api/owner/tables' && method === 'POST') {
      const code = String(payload.code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (!code) fail('Enter a table/counter code.', 'INVALID_CODE', 422);
      if (s.tables.some((t) => t.cafeId === currentCafe.id && t.code === code)) fail(`Table ${code} already exists.`, 'DUPLICATE_TABLE', 409);
      const t = { id: `t_${Date.now()}`, cafeId: currentCafe.id, code, label: String(payload.label || code), scanCount: 0 };
      s.tables.push(t);
      save(s);
      return { table: t } as T;
    }
    const delTbl = cleanPath.match(/^\/api\/owner\/tables\/(.+)$/);
    if (delTbl && method === 'DELETE') {
      s.tables = s.tables.filter((t) => !(t.cafeId === currentCafe.id && t.id === delTbl[1]));
      save(s);
      return { ok: true } as T;
    }

    if (cleanPath === '/api/owner/channels' && method === 'GET') {
      return { channels: { ...currentCafe.channels, waCommunityUrl: currentCafe.waCommunityUrl } } as T;
    }
    if (cleanPath === '/api/owner/channels' && method === 'PATCH') {
      if (payload.waCommunityUrl !== undefined) currentCafe.waCommunityUrl = String(payload.waCommunityUrl || '');
      if (payload.emailMode) currentCafe.channels.emailMode = String(payload.emailMode);
      if (payload.emailSender !== undefined) currentCafe.channels.emailSender = String(payload.emailSender || '');
      if (payload.smsMode) currentCafe.channels.smsMode = String(payload.smsMode);
      if (payload.smsSenderId !== undefined) currentCafe.channels.smsSenderId = String(payload.smsSenderId || '').toUpperCase();
      if (payload.smsEntityId !== undefined) currentCafe.channels.smsEntityId = String(payload.smsEntityId || '');
      save(s);
      return { ok: true } as T;
    }

    if (cleanPath === '/api/owner/automations' && method === 'GET') {
      return { automations: currentCafe.automations } as T;
    }
    if (cleanPath === '/api/owner/automations' && method === 'PATCH') {
      Object.assign(currentCafe.automations, payload);
      save(s);
      return { ok: true } as T;
    }
    if (cleanPath === '/api/owner/automations/run') {
      return { dryRun: true, referenceDateIST: new Date().toISOString().slice(0, 10), totalMatched: 1, sent: 0, fallbacks: 0, blocked: 0, items: [{ customerName: 'Aarav Kulkarni', type: 'BDAY_0', preferredChannel: 'whatsapp', message: `Happy Birthday Aarav from ${currentCafe.name}!`, status: 'DRY_RUN_MATCH' }] } as T;
    }

    if (cleanPath === '/api/owner/billing' && method === 'GET') {
      return {
        plans: [
          { id: 'starter', name: 'Starter', priceMonthlyInr: 500, perks: ['500 emails/mo', 'Free WA Community + wa.me', '1-tap SIM SMS queue'] },
          { id: 'growth', name: 'Growth', priceMonthlyInr: 1000, featured: true, perks: ['2,000 emails/mo', '150 WhatsApp API DMs/mo', 'Stamp Card + Win-Back'] },
          { id: 'pro', name: 'Pro', priceMonthlyInr: 2000, perks: ['5,000 emails/mo', '800 WhatsApp API DMs/mo', '1,000 Bulk DLT SMS/mo'] },
        ],
        topups: [
          { id: 'wa_250', label: '+250 WhatsApp DM Cap', priceInr: 350, note: 'Portal upgrade.' },
          { id: 'sms_500', label: '+500 DLT SMS Cap', priceInr: 220, note: 'Unlocks DLT quota.' },
          { id: 'email_2000', label: '+2,000 Email Cap', priceInr: 99, note: 'Stacks immediately.' },
        ],
        payments: s.payments.filter((p) => p.cafeId === currentCafe.id),
        upi: { upiId: 'tableback@upi', upiName: 'TableBack Payments' },
      } as T;
    }
    if (cleanPath === '/api/owner/billing/upi-submit' && method === 'POST') {
      const utr = String(payload.utrNumber || '').replace(/\D/g, '');
      if (utr.length !== 12) fail('Enter a valid 12-digit UTR number.', 'INVALID_UTR', 422);
      const months = Number(payload.months) === 3 ? 3 : 1;
      const tier = (payload.planTier as 'starter' | 'growth' | 'pro') || null;
      const topup = (payload.topupPack as string) || null;
      const amountInr = payload.kind === 'plan' && tier ? PLAN_PRICES[tier] * months + (months === 3 ? 0 : 750) : TOPUP_META[topup || '']?.price || 350;
      const inv = `TB-${new Date().toISOString().slice(0, 7).replace('-', '')}-${String(s.payments.length + 201)}`;
      s.payments.unshift({ id: `pay_${Date.now()}`, cafeId: currentCafe.id, cafeName: currentCafe.name, cafeSlug: currentCafe.slug, invoiceNumber: inv, kind: String(payload.kind || 'plan'), planTier: tier, months, topupPack: topup, amountInr, setupFeeWaived: months === 3 ? 1 : 0, method: 'upi_manual', status: 'PENDING_VERIFICATION', utrNumber: utr, screenshotNote: String(payload.screenshotNote || ''), createdAt: new Date().toISOString() });
      save(s);
      return { ok: true, invoiceNumber: inv, status: 'PENDING_VERIFICATION' } as T;
    }
    if (cleanPath === '/api/owner/billing/razorpay/order' && method === 'POST') {
      const months = Number(payload.months) === 3 ? 3 : 1;
      const tier = (payload.planTier as 'starter' | 'growth' | 'pro') || null;
      const topup = (payload.topupPack as string) || null;
      const amountInr = payload.kind === 'plan' && tier ? PLAN_PRICES[tier] * months + (months === 3 ? 0 : 750) : TOPUP_META[topup || '']?.price || 350;
      const inv = `TB-${new Date().toISOString().slice(0, 7).replace('-', '')}-${String(s.payments.length + 301)}`;
      const pid = `pay_${Date.now()}`;
      s.payments.unshift({ id: pid, cafeId: currentCafe.id, cafeName: currentCafe.name, cafeSlug: currentCafe.slug, invoiceNumber: inv, kind: String(payload.kind || 'plan'), planTier: tier, months, topupPack: topup, amountInr, setupFeeWaived: months === 3 ? 1 : 0, method: 'razorpay', status: 'PENDING_VERIFICATION', utrNumber: null, screenshotNote: null, createdAt: new Date().toISOString() });
      save(s);
      return { paymentId: pid, invoiceNumber: inv, amountInr } as T;
    }
    if (cleanPath === '/api/owner/billing/razorpay/verify' && method === 'POST') {
      const pay = s.payments.find((p) => p.id === payload.paymentId && p.cafeId === currentCafe.id);
      if (!pay) fail('Payment order not found.', 'PAYMENT_NOT_FOUND', 404);
      pay.status = 'PAID';
      if (pay.kind === 'plan' && pay.planTier) {
        const tier = pay.planTier as 'starter' | 'growth' | 'pro';
        currentCafe.planTier = tier;
        currentCafe.planExpiresAt = daysFromNow(pay.months * 30);
        currentCafe.quotas.email.baseLimit = PLAN_LIMITS[tier].email;
        currentCafe.quotas.whatsapp.baseLimit = PLAN_LIMITS[tier].whatsapp;
        currentCafe.quotas.sms.baseLimit = PLAN_LIMITS[tier].sms;
      } else if (pay.topupPack && TOPUP_META[pay.topupPack]) {
        const meta = TOPUP_META[pay.topupPack];
        currentCafe.quotas[meta.channel].topup += meta.amount;
      }
      save(s);
      return { ok: true, payment: pay, quota: buildQuota(currentCafe) } as T;
    }

    if (cleanPath === '/api/owner/campaigns/estimate') {
      const text = String(payload.body || '');
      const isUnicode = /[^\x20-\x7E\r\n]/.test(text);
      const single = isUnicode ? 70 : 160;
      const credits = text.length === 0 ? 0 : text.length <= single ? 1 : Math.ceil(text.length / (isUnicode ? 67 : 153));
      const ch = (payload.channel as 'email' | 'whatsapp' | 'sms') || 'whatsapp';
      const q = buildQuota(currentCafe)[ch];
      const recipientCount = s.customers.filter((c) => c.cafeId === currentCafe.id && c.optIn === 1 && !c.unsubscribedAt).length;
      const unitsPerGuest = ch === 'sms' ? Math.max(1, credits) : 1;
      const totalUnits = recipientCount * unitsPerGuest;
      return {
        recipientCount,
        unitsPerGuest,
        totalUnits,
        remainingQuota: q.remaining,
        totalLimit: q.totalLimit,
        usedQuota: q.used,
        wouldExceedCap: totalUnits > q.remaining,
        maxSendableGuests: Math.floor(q.remaining / unitsPerGuest),
        isExpired: buildQuota(currentCafe).isExpired,
        smsAnalysis: { encoding: isUnicode ? 'UNICODE' : 'GSM-7', length: text.length, credits, singleLimit: single, warning: null },
        dltPreview: text.replace(/\{\{.*?\}\}/g, '{#var#}'),
        promoWindow: { allowed: true, istFormatted: 'Live IST' },
      } as T;
    }
    if (cleanPath === '/api/owner/campaigns/send' && method === 'POST') {
      const ch = (payload.channel as 'email' | 'whatsapp' | 'sms') || 'whatsapp';
      const recipients = s.customers.filter((c) => c.cafeId === currentCafe.id && c.optIn === 1 && !c.unsubscribedAt);
      const q = buildQuota(currentCafe)[ch];
      const toSend = recipients.slice(0, q.remaining);
      if (toSend.length === 0) fail(`Your ${ch.toUpperCase()} monthly limit is full. Upgrade or add a top-up.`, 'CAP_EXCEEDED', 409);
      currentCafe.quotas[ch].used += toSend.length;
      const cmp = { id: `cmp_${Date.now()}`, cafeId: currentCafe.id, cafeName: currentCafe.name, cafeSlug: currentCafe.slug, planTier: currentCafe.planTier, title: String(payload.title || 'Offer'), channel: ch, body: String(payload.body || ''), recipientCount: recipients.length, sentCount: toSend.length, blockedCount: recipients.length - toSend.length, status: 'COMPLETED', createdAt: new Date().toISOString() };
      s.campaigns.unshift(cmp);
      toSend.forEach((r) => {
        s.logs.unshift({ id: `m_${Date.now()}_${r.id}`, cafeId: currentCafe.id, cafeSlug: currentCafe.slug, channel: ch, adapter: 'sandbox', recipient: ch === 'email' ? (r.email || r.phone) : r.phone, subject: cmp.title, body: cmp.body.replace(/\{\{name\}\}/g, r.name).replace(/\{\{code\}\}/g, r.couponCode).replace(/\{\{cafe\}\}/g, currentCafe.name), htmlBody: null, smsCredits: ch === 'sms' ? 1 : 0, status: 'SANDBOX', createdAt: new Date().toISOString() });
      });
      save(s);
      return { ok: true, campaign: cmp } as T;
    }
  }

  // --- ADMIN ---
  if (cleanPath === '/api/admin/overview') {
    const mrr = s.cafes.filter((c) => c.planStatus === 'active').reduce((a, c) => a + PLAN_PRICES[c.planTier], 0);
    return {
      kpis: { activeCafes: s.cafes.filter((c) => c.planStatus === 'active').length, totalCafes: s.cafes.length, mrrInr: mrr, pendingUpiCount: s.payments.filter((p) => p.status === 'PENDING_VERIFICATION').length, totalMessages: s.logs.length, nearCapCount: s.cafes.filter((c) => buildQuota(c).whatsapp.totalLimit > 0 && buildQuota(c).whatsapp.used / buildQuota(c).whatsapp.totalLimit >= 0.75).length },
      nearCapCafes: s.cafes.filter((c) => buildQuota(c).whatsapp.totalLimit > 0 && buildQuota(c).whatsapp.used / buildQuota(c).whatsapp.totalLimit >= 0.75).map((c) => ({ id: c.id, name: c.name, channel: 'whatsapp', used: c.quotas.whatsapp.used, limit: buildQuota(c).whatsapp.totalLimit })),
    } as T;
  }
  if (cleanPath === '/api/admin/cafes' && method === 'GET') {
    return {
      cafes: s.cafes.map((c) => {
        const custs = s.customers.filter((x) => x.cafeId === c.id);
        const reds = s.redemptions.filter((x) => x.cafeId === c.id);
        return { ...c, guests: custs.length, optedIn: custs.filter((x) => x.optIn === 1).length, redemptionsCount: reds.length, repeatRevenueInr: reds.reduce((a, r) => a + r.billAmount, 0), campaignCount: s.campaigns.filter((x) => x.cafeId === c.id).length, monthlyPriceInr: PLAN_PRICES[c.planTier], quota: buildQuota(c), channels: { wa: c.channels.waMode, email: c.channels.emailMode, sms: c.channels.smsMode } };
      }),
    } as T;
  }
  if (cleanPath === '/api/admin/cafes' && method === 'POST') {
    const tier = (payload.planTier as 'starter' | 'growth' | 'pro') || 'growth';
    const lim = PLAN_LIMITS[tier];
    const slug = String(payload.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!slug || s.cafes.some((c) => c.slug === slug)) fail('Slug is invalid or already taken.', 'SLUG_TAKEN', 409);
    const cafe: SandboxCafe = {
      id: `cafe_${Date.now()}`, slug, name: String(payload.name || 'New Business'), tagline: 'Welcome', city: String(payload.city || 'India'), accentColor: '#059669', logoInitials: String(payload.name || 'NB').slice(0, 2).toUpperCase(), welcomeOfferTitle: '20% OFF your next visit', welcomeOfferDesc: 'Valid for 30 days', offerDiscountType: 'percent', offerDiscountValue: 20, offerMinBill: 0, offerAudience: 'all', offerValidDays: 30, couponPrefix: slug.slice(0, 3).toUpperCase(), planTier: tier, planStatus: 'active', planExpiresAt: daysFromNow(30), ownerEmail: '', ownerPin: String(payload.ownerPin || '1234'), cashierPin: String(payload.cashierPin || '0000'), staffPinVersion: 1, stampCardEnabled: true, stampTarget: 5, stampReward: 'Free treat', waCommunityUrl: '', autoFallbackEmail: true, quotas: { email: { used: 0, baseLimit: lim.email, topup: 0 }, whatsapp: { used: 0, baseLimit: lim.whatsapp, topup: 0 }, sms: { used: 0, baseLimit: lim.sms, topup: 0 } }, channels: { waMode: 'community', waConnected: false, waTokenHint: '', emailMode: 'sandbox', emailSender: '', emailConnected: false, emailSecretHint: '', smsMode: 'sim_tap', smsSenderId: '', smsEntityId: '', smsConnected: false }, automations: { welcomeEnabled: true, welcomeChannel: 'email', bday7Enabled: true, bday7Channel: 'email', bday0Enabled: true, bday0Channel: 'email', winbackEnabled: false, winbackDays: 30, winbackChannel: 'email', autoFallbackEmail: true },
    };
    s.cafes.unshift(cafe);
    save(s);
    return { ok: true, cafe } as T;
  }
  const admCafeMatch = cleanPath.match(/^\/api\/admin\/cafes\/([^/]+)(\/action|\/impersonate)?$/);
  if (admCafeMatch) {
    const cafe = s.cafes.find((c) => c.id === admCafeMatch[1]);
    if (!cafe) fail('Business not found', 'CAFE_NOT_FOUND', 404);
    if (admCafeMatch[2] === '/impersonate') return { ok: true, token: `static:owner:${cafe.slug}:${cafe.staffPinVersion}`, slug: cafe.slug } as T;
    if (admCafeMatch[2] === '/action') {
      const act = String(payload.action);
      if (act === 'suspend') cafe.planStatus = 'suspended';
      if (act === 'activate') cafe.planStatus = 'active';
      if (act === 'extend_30d') cafe.planExpiresAt = daysFromNow(30);
      if (act === 'grant_topup') cafe.quotas.whatsapp.topup += 250;
      save(s);
      return { ok: true } as T;
    }
    if (method === 'PATCH' && payload.planTier) {
      cafe.planTier = payload.planTier as 'starter' | 'growth' | 'pro';
      save(s);
      return { ok: true } as T;
    }
    if (method === 'DELETE') {
      s.cafes = s.cafes.filter((c) => c.id !== admCafeMatch[1]);
      save(s);
      return { ok: true } as T;
    }
  }
  if (cleanPath === '/api/admin/campaigns') return { campaigns: s.campaigns } as T;
  if (cleanPath === '/api/admin/payments/pending') return { payments: s.payments } as T;
  const payMatch = cleanPath.match(/^\/api\/admin\/payments\/([^/]+)\/(approve|reject)$/);
  if (payMatch) {
    const p = s.payments.find((x) => x.id === payMatch[1]);
    if (p) {
      p.status = payMatch[2] === 'approve' ? 'PAID' : 'REJECTED';
      if (payMatch[2] === 'approve') {
        const cafe = s.cafes.find((c) => c.id === p.cafeId);
        if (cafe && p.planTier) {
          cafe.planTier = p.planTier as 'starter' | 'growth' | 'pro';
          cafe.planExpiresAt = daysFromNow(p.months * 30);
        }
      }
      save(s);
    }
    return { ok: true, payment: p } as T;
  }
  if (cleanPath === '/api/admin/system') {
    return {
      runtime: { nodeEnv: 'netlify-static-sandbox', demoMode: true, dbEngine: 'Browser localStorage (switch via VITE_API_URL)', uptimeSeconds: 1, port: 443 },
      integrations: { metaWhatsApp: false, razorpay: false, razorpayWebhook: false, supabaseUrl: false, platformUpiId: 'tableback@upi' },
      tables: { cafes: s.cafes.length, customers: s.customers.length, redemptions: s.redemptions.length, campaigns: s.campaigns.length, message_logs: s.logs.length, payments: s.payments.length, audit_logs: s.auditLogs.length, cafe_tables: s.tables.length },
    } as T;
  }
  if (cleanPath === '/api/admin/logs') return { auditLogs: s.auditLogs, messageLogs: s.logs } as T;
  if (cleanPath === '/api/admin/run-all-automations') {
    return { ok: true, dryRun: true, results: s.cafes.map((c) => ({ slug: c.slug, name: c.name, totalMatched: 1, sent: 0 })) } as T;
  }

  return { ok: true } as T;
}

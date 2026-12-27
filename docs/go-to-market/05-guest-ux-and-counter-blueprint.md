# TableBack Engineering UX & Counter Blueprint (V4.3 — Zero-Drift Final Spec Lock)

> **Status: PRE-LAUNCH STAGING — ZERO `₹1` UPI & ZERO REAL-CUSTOMER DATA UNTIL GATES 1–3 PASS.**
>
> This blueprint translates the frozen **Round-5 V4.3 Spec** into exact, drop-in changes mapped directly to TableBack's live repository (`apps/web`, `apps/api`, `node:sqlite` `DatabaseSync`, Express + Zod, React 18 + Vite + Tailwind + `qrcode.react` + `jsqr`). No stubs, no dual-price live leaks, no speculative changes outside V4.3 scope.

---

## 0. Single-Source-of-Truth Locked Constants

Create `apps/api/src/lib/verticals.ts` and mirror the exported types/presets in `apps/web/src/lib/verticals.ts` (shared constants; zero hardcoded vertical nouns in UI shells).

```ts
// apps/api/src/lib/verticals.ts
export type VerticalType =
  | 'cafe'
  | 'sweets_snacks'
  | 'gym'
  | 'corner_shop'
  | 'salon'
  | 'generic';

export type OtpMode = 'off' | 'on_high_value_reward_claim' | 'always';
export type PlanTier = 'free_survival' | 'starter' | 'growth' | 'pro';
export type SupportedLocale = 'en' | 'hinglish' | 'hi' | 'kn' | 'mr' | 'gu' | 'ta' | 'te';

export interface VerticalPreset {
  verticalType: VerticalType;
  verticalLabel: string;
  singularItemLabel: string;
  memberLabel: string;
  unitLabel: 'stamps' | 'check-ins' | 'visits';
  defaultLocale: 'en' | 'hinglish' | 'hi';
  optionalRegionalLocales: SupportedLocale[];
  billPresets: number[];
  defaultOtpMode: OtpMode;
  counterDefaultMode: 'scan' | 'type';
  rushStampOnlyDefault: boolean;
  defaultOfferBadge: string;
  defaultStampReward: string;
}

export const BILL_PRESETS: Record<Exclude<VerticalType, 'generic'>, number[]> = {
  cafe: [30, 50, 80, 110, 140, 160, 200],
  sweets_snacks: [30, 50, 100, 140, 250, 500],
  gym: [500, 1000, 1500, 3000, 4000, 12000],
  corner_shop: [20, 30, 40, 50, 60, 80, 100],
  salon: [150, 300, 500, 800, 1200],
};

export const VERTICAL_PRESETS: Record<VerticalType, VerticalPreset> = {
  cafe: {
    verticalType: 'cafe',
    verticalLabel: 'shop',
    singularItemLabel: 'drink',
    memberLabel: 'guest',
    unitLabel: 'stamps',
    defaultLocale: 'hi',
    optionalRegionalLocales: ['mr'],
    billPresets: BILL_PRESETS.cafe,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: true,
    defaultOfferBadge: 'Welcome reward',
    defaultStampReward: 'Free cup',
  },
  sweets_snacks: {
    verticalType: 'sweets_snacks',
    verticalLabel: 'shop',
    singularItemLabel: 'item',
    memberLabel: 'guest',
    unitLabel: 'stamps',
    defaultLocale: 'hi',
    optionalRegionalLocales: ['gu', 'mr'],
    billPresets: BILL_PRESETS.sweets_snacks,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: false,
    defaultOfferBadge: 'Welcome treat',
    defaultStampReward: 'Free snack',
  },
  gym: {
    verticalType: 'gym',
    verticalLabel: 'gym',
    singularItemLabel: 'check-in',
    memberLabel: 'member',
    unitLabel: 'check-ins',
    defaultLocale: 'en',
    optionalRegionalLocales: ['kn', 'hi'],
    billPresets: BILL_PRESETS.gym,
    defaultOtpMode: 'on_high_value_reward_claim',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: true,
    defaultOfferBadge: 'Streak perk',
    defaultStampReward: '1 DAY PASS',
  },
  corner_shop: {
    verticalType: 'corner_shop',
    verticalLabel: 'shop',
    singularItemLabel: 'item',
    memberLabel: 'regular',
    unitLabel: 'stamps',
    defaultLocale: 'hi',
    optionalRegionalLocales: ['mr', 'gu'],
    billPresets: BILL_PRESETS.corner_shop,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: true,
    defaultOfferBadge: 'Regular reward',
    defaultStampReward: 'Extra snack',
  },
  salon: {
    verticalType: 'salon',
    verticalLabel: 'salon',
    singularItemLabel: 'visit',
    memberLabel: 'client',
    unitLabel: 'visits',
    defaultLocale: 'en',
    optionalRegionalLocales: ['hi', 'ta', 'te'],
    billPresets: BILL_PRESETS.salon,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: false,
    defaultOfferBadge: 'Welcome reward',
    defaultStampReward: 'Free grooming perk',
  },
  generic: {
    verticalType: 'generic',
    verticalLabel: 'shop',
    singularItemLabel: 'visit',
    memberLabel: 'guest',
    unitLabel: 'stamps',
    defaultLocale: 'hi',
    optionalRegionalLocales: [],
    billPresets: [50, 100, 150, 250, 500],
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: false,
    defaultOfferBadge: 'Welcome reward',
    defaultStampReward: 'Free reward',
  },
};

export const LOCKED_ECONOMICS = {
  SETUP_FEE_INR: 0,
  FREE_SURVIVAL_MAX_ACTIVE_PASSES: 250,
  FREE_SURVIVAL_ARCHIVE_IDLE_DAYS: 90,
  PUBLIC_QR_DAILY_CAP_FREE_SURVIVAL: 40,
  PUBLIC_QR_DAILY_CAP_PAID: 150,
  CSV_IMPORT_BATCH_MAX_ROWS: 1000,
  IP_SIGNUP_LIMIT_PER_HOUR: 6,
  DEVICE_SIGNUP_LIMIT_PER_24H: 2,
  LOOKUP_LIMIT_PER_IP_15M: 5,
  LOOKUP_LIMIT_PER_PHONE_15M: 3,
  DATA_REQUEST_LIMIT_PER_IP_HOUR: 3,
  DATA_REQUEST_LIMIT_PER_PHONE_24H: 3,
  DAYS_1_7_PILOT_MSG_CAP: 5,
  STAFF_ANOMALY_HOURLY_STAMPS: 40,
  STAFF_ANOMALY_MEDIAN_MULTIPLIER: 3,
  GYM_DEFAULT_STREAK_COOLDOWN_HOURS: 12,
  OTP_UTILITY_BASE_INR: 0.35,
  OTP_UTILITY_GST_INCL_INR: 0.413,
  MARKETING_WALLET_BASE_INR: 1.35,
  MARKETING_WALLET_GST_INCL_INR: 1.593,
  META_MARKETING_COST_INR: 0.95,
  META_UTILITY_COST_INR: 0.14,
  PACK_25_MARKETING_BASE_INR: 33.75,
  PACK_25_MARKETING_GST_INCL_INR: 39.83,
  STARTER_L2_BONUS_CREDITS: 25, // max 75/60d -> 82.13% Unreg / 81.70% +GST / 80.59% stressed
  GROWTH_L2_BONUS_CREDITS: 50,  // max 150/60d -> 82.69% Unreg / 82.27% +GST / 81.19% stressed
  PRO_L2_BONUS_CREDITS: 75,     // max 325/60d -> 81.82% Unreg / 81.39% +GST / 80.25% stressed
} as const;
```

### Canonical `apps/api/src/lib/guestForm.ts` Replacement

Replaces the current `requirePhoneOtp: true`, `showBirthday: true`, `requireName: true`, and `requireWaJoin` behavior in `apps/api/src/lib/guestForm.ts`.

```ts
// apps/api/src/lib/guestForm.ts
import { z } from 'zod';
import type { OtpMode } from './verticals.js';

export type PassThemeId =
  | 'warm_cream'
  | 'cute_pastel'
  | 'midnight_vip'
  | 'matcha_fresh'
  | 'jaipur_clay'
  | 'festive_gold';

export interface GuestFormConfig {
  showName: boolean;
  requireName: boolean;
  showPhone: boolean;
  requirePhone: boolean;
  showBirthday: boolean;
  requireBirthday: boolean;
  requirePhoneOtp: boolean;
  otpMode: OtpMode;
  monthlyOtpBudgetCap: number;
  showWaJoin: boolean;
  requireWaJoin: boolean; // DEPRECATED & forced false server-side
  waLinkType: 'channel' | 'group';
  showPeekingBuddy: boolean;
  enableRevealCeremony: boolean;
  customQuestionLabel: string;
  requireCustomQuestion: boolean;
  passTheme: PassThemeId;
  offerBadge: string;
  offerFinePrint: string;
  offerBannerUrl: string;
  socialLabel: string;
  socialUrl: string;
}

export const DEFAULT_GUEST_FORM_CONFIG: GuestFormConfig = {
  showName: true,
  requireName: false,
  showPhone: true,
  requirePhone: true,
  showBirthday: false, // Stage 3 optional picker only
  requireBirthday: false,
  requirePhoneOtp: false, // ZERO OTP wall on walk-in scans
  otpMode: 'off', // 'on_high_value_reward_claim' for gym or perks >= ₹50 COGS
  monthlyOtpBudgetCap: 0, // optional wallet add-on @ ₹0.35 base / ₹0.413 incl. 18% GST
  showWaJoin: true, // strictly Stage 3 ONLY (post-pass)
  requireWaJoin: false, // forced false server-side
  waLinkType: 'channel',
  showPeekingBuddy: false,
  enableRevealCeremony: false,
  customQuestionLabel: '',
  requireCustomQuestion: false,
  passTheme: 'warm_cream',
  offerBadge: 'Welcome reward',
  offerFinePrint: '',
  offerBannerUrl: '',
  socialLabel: '',
  socialUrl: '',
};

export const guestFormConfigSchema = z.object({
  showName: z.boolean().default(true),
  requireName: z.boolean().default(false),
  showPhone: z.boolean().default(true),
  requirePhone: z.boolean().default(true),
  showBirthday: z.boolean().default(false),
  requireBirthday: z.boolean().default(false),
  requirePhoneOtp: z.boolean().default(false),
  otpMode: z.enum(['off', 'on_high_value_reward_claim', 'always']).default('off'),
  monthlyOtpBudgetCap: z.number().int().min(0).max(50000).default(0),
  showWaJoin: z.boolean().default(true),
  requireWaJoin: z.boolean().default(false),
  waLinkType: z.enum(['channel', 'group']).default('channel'),
  showPeekingBuddy: z.boolean().default(false),
  enableRevealCeremony: z.boolean().default(false),
  customQuestionLabel: z.string().trim().max(80).default(''),
  requireCustomQuestion: z.boolean().default(false),
  passTheme: z
    .enum(['warm_cream', 'cute_pastel', 'midnight_vip', 'matcha_fresh', 'jaipur_clay', 'festive_gold'])
    .default('warm_cream'),
  offerBadge: z.string().trim().max(40).default('Welcome reward'),
  offerFinePrint: z.string().trim().max(80).default(''),
  offerBannerUrl: z.string().max(1_500_000).default(''),
  socialLabel: z.string().trim().max(50).default(''),
  socialUrl: z.string().trim().max(300).default(''),
});

export function parseGuestFormConfig(raw: string | null | undefined): GuestFormConfig {
  if (!raw) return { ...DEFAULT_GUEST_FORM_CONFIG };
  try {
    const parsed = JSON.parse(raw);
    const result = guestFormConfigSchema.safeParse({
      ...DEFAULT_GUEST_FORM_CONFIG,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    });
    if (result.success) {
      // Hard server-side lock: requireWaJoin is permanently deprecated and forced false.
      return { ...result.data, requireWaJoin: false };
    }
  } catch {
    // fallback to defaults
  }
  return { ...DEFAULT_GUEST_FORM_CONFIG };
}
```

### Canonical Routing (`apps/web/src/App.tsx`)

Serve neutral `/p/:slug/...` routes for all verticals; keep `/c/:slug/...` redirecting/aliased for legacy printed QRs. Extract `UnsubscribePage` and `DataRequestPage` into their own lazy-loaded modules so `CustomerPassPage` stays strictly `<120 KB` gzip.

```tsx
// apps/web/src/App.tsx (public & mobile route tables)
const CustomerPassPage = lazy(() => import('./pages/CustomerPassPage').then((m) => ({ default: m.CustomerPassPage })));
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage').then((m) => ({ default: m.UnsubscribePage })));
const DataRequestPage = lazy(() => import('./pages/DataRequestPage').then((m) => ({ default: m.DataRequestPage })));
const CashierPage = lazy(() => import('./pages/CashierPage').then((m) => ({ default: m.CashierPage })));

// Inside <Routes> (APP_MODE === 'public'):
<Route path="/p/:slug" element={<CustomerPassPage />} />
<Route path="/p/:slug/unsubscribe" element={<UnsubscribePage />} />
<Route path="/p/:slug/data-request" element={<DataRequestPage />} />
<Route path="/p/:slug/cashier" element={<CashierPage />} />
<Route path="/p/:slug/owner/*" element={<OwnerDashboardPage />} />

// Legacy QR backwards-compatibility aliases:
<Route path="/q/:cafeSlug" element={<CustomerPassPage />} />
<Route path="/c/:slug" element={<Navigate to="/p/:slug" replace />} />
<Route path="/c/:slug/unsubscribe" element={<UnsubscribePage />} />
<Route path="/c/:slug/data-request" element={<DataRequestPage />} />
<Route path="/c/:slug/cashier" element={<CashierPage />} />
<Route path="/c/:slug/owner/*" element={<OwnerDashboardPage />} />
```

*(For `/c/:slug`, use a tiny `LegacyPassRedirect` component that calls `<Navigate to={`/p/${slug}${location.search}`} replace />` so query params like `?t=<hmac_date_salt>&table=4&recoveryToken=...` survive intact.)*

---

## 1. `apps/web/src/pages/CustomerPassPage.tsx` — Exact Changes

### 1.1 Bundle Budget & Patchy-4G Architecture (`<120 KB` gzip, `LCP <2.2s`, `CLS = 0`)

- **Remove** Stage 1 `h-36` hero banner and Stage 3 `h-24` banner above QR. Render only a crisp `40×40px` logo chip (`width={40} height={40}`, explicit dimensions, `CLS = 0`).
- **Remove** `PeekingCardBuddy` (`h-[104px]`) from Stage 1 and Stage 3 (`showPeekingBuddy: false` default; if owner toggles ON, render only a `<=40px` inline header icon chip).
- **Remove** desktop-only `onPointerMove` 3D tilt (`cardTilt`). Use clean flat ticket border (`border border-[#D7DDD5]`), subtle shadow, dashed ticket perforation.
- **Code-split** `GuestPassRevealCeremony` via `React.lazy()`:
  ```tsx
  const LazyRevealCeremony = React.lazy(() =>
    import('../components/GuestPassRevealCeremony').then((m) => ({ default: m.GuestPassRevealCeremony }))
  );
  ```
- **Default instant transition** (`enableRevealCeremony: false`): Stage 1 transitions immediately to Stage 3 live QR (`<=150ms` GPU `opacity + translateY(6px)` settle; `0ms` under `prefers-reduced-motion: reduce`). Mount `<LazyRevealCeremony />` **only** when the guest taps the quiet `"Play reveal"` link below the stamp card (never in header).
- **Remove** `MONTH_OPTIONS` native `<select>` / `<input type="date">` and unused mascot imports from initial chunk.
- **Patchy-4G fetch controller**:
  - `navigator.onLine` listener drives calm amber offline banner.
  - `2500ms` timer drives `"Slow network — still loading…"` hint while loading.
  - `8000ms` `AbortController` timeout aborts stalled requests and displays prominent `min-h-[48px]` **Retry** button.

### 1.2 Shared Utilities: CSPRNG Device Key, Draft Hygiene, Offline IndexedDB Mirror & Strict WA Allowlist

Create `apps/web/src/lib/passStorage.ts` and `apps/web/src/lib/waUrlAllowlist.ts`.

```ts
// apps/web/src/lib/passStorage.ts
export function getOrCreateDeviceKey(): string {
  const key = 'tb_device_key';
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[a-f0-9]{32}$/.test(existing)) return existing;
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(key, hex);
    return hex;
  } catch {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
}

export interface PassDraft {
  firstName: string;
  phoneDigits: string;
  customAnswer: string;
  locale: string;
  // EXPLICIT SECURITY RULE: NEVER store otpCode or honeypot values in tb_draft_${slug}!
}

export function saveDraft(slug: string, draft: PassDraft): void {
  try {
    sessionStorage.setItem(
      `tb_draft_${slug}`,
      JSON.stringify({
        firstName: draft.firstName.slice(0, 60),
        phoneDigits: draft.phoneDigits.replace(/\D/g, '').slice(0, 10),
        customAnswer: draft.customAnswer.slice(0, 120),
        locale: draft.locale,
      })
    );
  } catch {
    // ignore storage quota errors in restricted WebViews
  }
}

export function loadDraft(slug: string): PassDraft | null {
  try {
    const raw = sessionStorage.getItem(`tb_draft_${slug}`);
    if (!raw) return null;
    const p = JSON.parse(raw);
    return {
      firstName: typeof p?.firstName === 'string' ? p.firstName : '',
      phoneDigits: typeof p?.phoneDigits === 'string' ? p.phoneDigits.replace(/\D/g, '').slice(0, 10) : '',
      customAnswer: typeof p?.customAnswer === 'string' ? p.customAnswer : '',
      locale: typeof p?.locale === 'string' ? p.locale : '',
    };
  } catch {
    return null;
  }
}

export function clearDraft(slug: string): void {
  try {
    sessionStorage.removeItem(`tb_draft_${slug}`);
  } catch {
    // ignore
  }
}

// Dual localStorage + IndexedDB mirror for resilient offline pass retention
export interface CachedPassRecord<T> {
  pass: T;
  lastSyncedAt: string; // ISO string
}

const IDB_NAME = 'tableback_passes_v1';
const IDB_STORE = 'passes';

function openPassIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCachedPass<T>(slug: string, pass: T, lastSyncedAt = new Date().toISOString()): Promise<void> {
  const record: CachedPassRecord<T> = { pass, lastSyncedAt };
  const lsKey = `tb_guest_pass_${slug}`;
  try {
    localStorage.setItem(lsKey, JSON.stringify(record));
  } catch {
    // ignore
  }
  try {
    const db = await openPassIdb();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(record, lsKey);
  } catch {
    // IndexedDB unavailable in some WebViews — localStorage copy still intact
  }
}

export async function loadCachedPass<T>(slug: string): Promise<CachedPassRecord<T> | null> {
  const lsKey = `tb_guest_pass_${slug}`;
  try {
    const raw = localStorage.getItem(lsKey);
    if (raw) {
      const parsed = JSON.parse(raw) as CachedPassRecord<T>;
      if (parsed?.pass) return parsed;
    }
  } catch {
    // fall through to IndexedDB
  }
  try {
    const db = await openPassIdb();
    return await new Promise<CachedPassRecord<T> | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(lsKey);
      req.onsuccess = () => resolve((req.result as CachedPassRecord<T>) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function clearCachedPass(slug: string): Promise<void> {
  const lsKey = `tb_guest_pass_${slug}`;
  try {
    localStorage.removeItem(lsKey);
  } catch {
    // ignore
  }
  try {
    const db = await openPassIdb();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(lsKey);
  } catch {
    // ignore
  }
}
```

```ts
// apps/web/src/lib/waUrlAllowlist.ts (mirror identical logic on backend!)
export type WaAllowlistResult =
  | { allowed: false }
  | { allowed: true; waLinkType: 'channel' | 'group'; safeUrl: string };

export function parseAllowedWhatsAppUrl(rawUrl: string | null | undefined): WaAllowlistResult {
  if (!rawUrl || typeof rawUrl !== 'string') return { allowed: false };
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return { allowed: false };
    // Reject URL shorteners (bit.ly, tinyurl, t.co, wa.link, etc.) & redirect params
    if (
      parsed.searchParams.has('redirect') ||
      parsed.searchParams.has('url') ||
      parsed.searchParams.has('next')
    ) {
      return { allowed: false };
    }
    if (
      parsed.hostname === 'whatsapp.com' &&
      parsed.pathname.startsWith('/channel/') &&
      parsed.pathname.length > '/channel/'.length
    ) {
      return { allowed: true, waLinkType: 'channel', safeUrl: parsed.toString() };
    }
    if (parsed.hostname === 'chat.whatsapp.com' && parsed.pathname.length > 1) {
      return { allowed: true, waLinkType: 'group', safeUrl: parsed.toString() };
    }
    return { allowed: false };
  } catch {
    return { allowed: false };
  }
}
```

### 1.3 Accessibility, Typography, Color Contrast & Single-Button `56px` Header Locale Switcher

- **Hard typography floor**: ZERO `text-[10px]`, `text-[11px]`, or `text-xs` (`12px`) on any label, consent, badge, button, or helper.
  - Body / labels / consent / pills: `text-[15px]`–`text-[16px]`
  - Subtle `"Powered by TableBack"` brand footer ONLY: `text-[14px]`
  - Inputs / OTP box: `text-[16px]`–`text-[20px]` (prevents iOS auto-zoom)
  - `couponCode`: `text-[30px]`–`text-[34px] font-bold tabular-nums`
- **Contrast**: `#0D241C` (`15.6:1`) primary, `#2E3E37` (`10.2:1`) secondary on `#FFFFFF` / `#FAF7F0` cream surfaces.
- **Calm guidance banners**: `bg-[#FEF8EC] text-[#7A4B00] border border-[#F2DCB0]` instead of red error alerts for routine prompts (invalid phone format, slow network, already checked in today).
- **Touch floor**: EVERY interactive control (`button`, `a`, tab, checkbox row with `24×24px` box, Copy, Refresh, OTP, Save, Close, Privacy drawer trigger, Birthday Month pills) enforces **`min-h-[48px]`**.
- **Pinned `56px` Header** (`h-14`):
  - `40×40px` logo chip (`shrink-0`, explicit `width={40} height={40}`)
  - `{shopName}` (`flex-1 min-w-0 truncate font-semibold text-[16px] text-[#0D241C]`) — zero truncation for `"IronPulse Fitness"` or `"Vikram Sweets"` on `360px` phones.
  - Single compact dropdown button (`min-h-[48px] px-3 text-[15px] font-medium whitespace-nowrap shrink-0`): displays **`🌐 EN ▾`** or **`🌐 हिन्दी ▾`** or **`🌐 Hinglish ▾`**.
  - Smart default locale seeding: read `localStorage.getItem('tb_locale')`, else fall back to `shop.defaultLocale` (`'hi'` / `'hinglish'` for Hindi-belt shops, `'en'` for Bengaluru gyms).
  - Accessible popover sheet (`role="dialog"`, Escape closes, focus returns to trigger) listing full-width `min-h-[48px] text-[15px]` rows: **`English`** | **`Hinglish`** | **`हिन्दी`** + optional tenant regional pack (`kn` ಕನ್ನಡ | `mr` मराठी | `gu` ગુજરાતી | `ta` தமிழ் | `te` తెలుగు) alongside the mandatory Eighth Schedule EN+HI consent baseline. Persist choice to `localStorage.setItem('tb_locale', nextLocale)`.

### 1.4 Complete Pure Active-Locale Dictionary (`apps/web/src/lib/passI18n.ts`)

Zero mixed-script mashups. Zero `"PNG"`, `"VPC"`, or `"shared sender"` jargon anywhere.

```ts
// apps/web/src/lib/passI18n.ts
export type ActiveLocale = 'en' | 'hinglish' | 'hi';

export interface PassCopy {
  headerLocaleLabel: string;
  tabNewGuest: string;
  tabFindPass: string;
  noMinBill: string;
  validDays: (d: number) => string;
  onMinBill: (inr: number) => string;
  phoneLabel: string;
  phonePlaceholder: string;
  phoneFormatValid: string;
  phoneFormatInvalid: string;
  addNameTrigger: string;
  namePlaceholder: string;
  otpSend: string;
  otpPlaceholder: string;
  otpWaitHelper: (s: number) => string;
  rowA18Plus: string;
  gymMinorNote: string;
  rowBMarketing: (shopName: string) => string;
  privacyTrigger: string;
  claimCta: string;
  claimBusy: string;
  neutralRecoveryPrompt: string;
  playRevealLink: string;
  skipRevealBtn: string;
  statusReady: string;
  statusUsed: string;
  statusExpired: string;
  verifiedAtCounter: string;
  showQrHelper: string;
  copyBtn: string;
  copiedBtn: string;
  progressLabel: (curr: number, goal: number, unit: string, reward: string) => string;
  savePassPhoto: string;
  savedToast: string;
  closeBtn: string;
  longPressSave: string;
  openInBrowserHint: string;
  canvasCounterHint: string;
  bdayChip: string;
  bdayHelper: string;
  bdaySave: string;
  bdaySkip: string;
  monthsShort: string[];
  waRecoveryBtn: string;
  waRecoverySteps: string;
  counterRecoveryBtn: string;
  otpRecoveryBtn: string;
  newGuestFallbackBtn: string;
  slowNetwork: string;
  offlineBanner: string;
  offlineCachedPill: (hhmm: string) => string;
  retryBtn: string;
  loadError: (shopName: string) => string;
  linkInvalid: (verticalLabel: string) => string;
  waOptionalHelper: string;
  waChannelBadge: string;
  waWarmLine: string;
  waMuteNote: string;
  waFollowChannel: string;
  waCopyLink: string;
  waCopyHelper: string;
  waCopyToast: string;
  waOpenedState: string;
  waGroupWarning: string;
  waOpenGroup: string;
  offersLabel: string;
  offersOn: string;
  offersOff: string;
  offersReassurance: (shopName: string) => string;
  clearDeviceTitle: string;
  clearDeviceBody: (shopName: string) => string;
  clearDeviceBtn: string;
  requestDataDeletionBtn: string;
  keepPassBtn: string;
  unsubTitle: (shopName: string) => string;
  unsubShopBtn: (shopName: string) => string;
  unsubAllBtn: string;
  unsubConfirmed: string;
}

export const PASS_COPY: Record<ActiveLocale, PassCopy> = {
  en: {
    headerLocaleLabel: 'EN',
    tabNewGuest: 'New guest',
    tabFindPass: 'Find my pass',
    noMinBill: 'No min bill',
    validDays: (d) => `Valid ${d} days`,
    onMinBill: (inr) => `on ₹${inr}+ bill`,
    phoneLabel: '10-digit mobile number',
    phonePlaceholder: '98765 43210',
    phoneFormatValid: 'Valid 10-digit format',
    phoneFormatInvalid: 'Please enter a valid 10-digit Indian mobile number.',
    addNameTrigger: '+ Add name (optional)',
    namePlaceholder: 'First name (e.g. Priya)',
    otpSend: 'Send 4-digit OTP',
    otpPlaceholder: 'Enter 4-digit OTP',
    otpWaitHelper: (s) => `Wait ${s}s before asking for a new code.`,
    rowA18Plus: 'I am 18+ years old',
    gymMinorNote: 'Ages 16–17: parent approval at front desk (do not submit via QR).',
    rowBMarketing: (s) => `Optional: WhatsApp offers from ${s}. STOP / STOP ALL anytime.`,
    privacyTrigger: 'Privacy & DPDP rights',
    claimCta: 'Claim my reward pass',
    claimBusy: 'Creating pass…',
    neutralRecoveryPrompt: 'If a pass already exists for this number, pick a quick way to open it:',
    playRevealLink: 'Play reveal',
    skipRevealBtn: 'Open pass now',
    statusReady: 'Ready to use',
    statusUsed: 'Already used',
    statusExpired: 'Expired',
    verifiedAtCounter: 'Verified at counter',
    showQrHelper: 'Show this QR at the counter',
    copyBtn: 'Copy',
    copiedBtn: 'Copied!',
    progressLabel: (c, g, u, r) => `${c} / ${g} ${u} · Next: ${r}`,
    savePassPhoto: 'Save pass photo',
    savedToast: 'Saved! Check Gallery or Downloads',
    closeBtn: 'Close',
    longPressSave: 'Long-press image to save to Gallery',
    openInBrowserHint: 'Open in Chrome / Safari to keep your pass saved',
    canvasCounterHint: 'Show this at counter',
    bdayChip: 'Add birthday for a treat (optional)',
    bdayHelper: 'Pick month & day — no birth year needed.',
    bdaySave: 'Save birthday',
    bdaySkip: 'Skip',
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    waRecoveryBtn: 'Open pass via WhatsApp (₹0)',
    waRecoverySteps: 'Step 1: Tap Send in WhatsApp. Step 2: Tap the reply link (valid 15 min).',
    counterRecoveryBtn: 'Ask at counter (last 4 digits)',
    otpRecoveryBtn: 'Get 4-digit OTP',
    newGuestFallbackBtn: 'Entered a new number? Tap New guest',
    slowNetwork: 'Slow network — still loading…',
    offlineBanner: 'No internet — showing your saved pass.',
    offlineCachedPill: (t) => `Offline copy · last synced ${t}`,
    retryBtn: 'Retry',
    loadError: (s) => `Couldn't reach ${s}. Check internet and tap Retry.`,
    linkInvalid: (v) => `This ${v} link is incomplete or paused. Ask at the counter.`,
    waOptionalHelper: 'Optional · Pass is already saved here — come back to Chrome anytime.',
    waChannelBadge: 'WhatsApp Channel · Number hidden from followers',
    waWarmLine: 'Offers arrive here — no spam, leave anytime.',
    waMuteNote: 'Mute or unfollow anytime inside WhatsApp.',
    waFollowChannel: 'Follow Channel',
    waCopyLink: 'Copy link',
    waCopyHelper: 'No WhatsApp? Tap Copy link',
    waCopyToast: "Link copied — paste in WhatsApp if it didn't open",
    waOpenedState: 'Opened in WhatsApp — tap to rejoin',
    waGroupWarning: 'Optional Group · Other members or admins can see your phone number — never required for your pass.',
    waOpenGroup: 'Open Group',
    offersLabel: 'WhatsApp offers',
    offersOn: 'ON',
    offersOff: 'OFF',
    offersReassurance: (s) => `Reply STOP anytime for ${s} (or STOP ALL for all shops using TableBack) — stamps stay valid.`,
    clearDeviceTitle: 'Clear pass from this phone?',
    clearDeviceBody: (s) => `Removes only the copy on this phone — your stamps & records stay with ${s}.`,
    clearDeviceBtn: 'Clear from phone',
    requestDataDeletionBtn: 'Request data deletion',
    keepPassBtn: 'Keep pass',
    unsubTitle: (s) => `Stop WhatsApp offers from ${s}?`,
    unsubShopBtn: (s) => `Stop ${s} offers`,
    unsubAllBtn: 'Stop ALL shops using TableBack',
    unsubConfirmed: 'Done. Promotional messages stopped. Your pass & stamps stay valid — we never silently re-enable them.',
  },
  hinglish: {
    headerLocaleLabel: 'Hinglish',
    tabNewGuest: 'Naye guest',
    tabFindPass: 'Mera pass dhoondho',
    noMinBill: 'No min bill',
    validDays: (d) => `${d} din valid`,
    onMinBill: (inr) => `₹${inr}+ bill pe`,
    phoneLabel: '10-digit mobile number',
    phonePlaceholder: '98765 43210',
    phoneFormatValid: '10-digit number format sahi hai',
    phoneFormatInvalid: 'Sahi 10-digit mobile number daalein.',
    addNameTrigger: '+ Naam jodein (zaroori nahi)',
    namePlaceholder: 'Aapka naam (jaise Priya)',
    otpSend: '4-digit OTP bhejo',
    otpPlaceholder: '4-digit OTP daalein',
    otpWaitHelper: (s) => `Naya code ${s} second mein milega.`,
    rowA18Plus: 'Main 18 saal se upar hoon',
    gymMinorNote: '16–17 saal: counter pe maa-baap ki manzoori zaroori hai (QR se na bharein).',
    rowBMarketing: (s) => `Optional: ${s} ke WhatsApp offers. Kabhi bhi STOP / STOP ALL bhejo.`,
    privacyTrigger: 'Privacy aur data rights',
    claimCta: 'Mera reward pass lo',
    claimBusy: 'Pass ban raha hai…',
    neutralRecoveryPrompt: 'Agar is number ka pass pehle se hai, toh neeche se kholo:',
    playRevealLink: 'Animation dekho',
    skipRevealBtn: 'Seedha pass kholo',
    statusReady: 'Use ke liye ready',
    statusUsed: 'Use ho chuka',
    statusExpired: 'Time khatam',
    verifiedAtCounter: 'Counter pe verify hua',
    showQrHelper: 'Counter pe yeh QR dikhao',
    copyBtn: 'Copy',
    copiedBtn: 'Copy ho gaya!',
    progressLabel: (c, g, u, r) => `${c} / ${g} ${u} · Agla: ${r}`,
    savePassPhoto: 'Pass photo save karo',
    savedToast: 'Save ho gaya! Gallery ya Downloads mein dekho',
    closeBtn: 'Band karo',
    longPressSave: 'Image ko daba kar rakhein — save ho jayega',
    openInBrowserHint: 'Pass hamesha saved rakhne ke liye Chrome mein kholo',
    canvasCounterHint: 'Counter pe yeh photo dikhao',
    bdayChip: 'Birthday jodo — treat ke liye (zaroori nahi)',
    bdayHelper: 'Sirf month aur date — saal zaroori nahi.',
    bdaySave: 'Save karo',
    bdaySkip: 'Chhodo',
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    waRecoveryBtn: 'WhatsApp se pass kholo (₹0)',
    waRecoverySteps: 'Step 1: WhatsApp mein green Send arrow dabao. Step 2: Reply link se pass kholo (15 min valid).',
    counterRecoveryBtn: 'Counter pe last 4 digit batao',
    otpRecoveryBtn: '4-digit OTP mangao',
    newGuestFallbackBtn: 'Naya number hai? Naye guest dabao',
    slowNetwork: 'Network slow hai — load ho raha hai…',
    offlineBanner: 'Internet nahi hai — saved pass dikh raha hai.',
    offlineCachedPill: (t) => `Offline copy · last sync ${t}`,
    retryBtn: 'Retry',
    loadError: (s) => `${s} connect nahi hua. Internet check karke Retry dabao.`,
    linkInvalid: (v) => `Yeh ${v} link adhoora ya band hai. Counter pe poochh lo.`,
    waOptionalHelper: 'Optional · Pass yahan saved hai — kabhi bhi Chrome mein wapas aao.',
    waChannelBadge: 'WhatsApp Channel · Followers ko number nahi dikhta',
    waWarmLine: 'Offers yahan milenge — koi spam nahi, jab chaho chhodo.',
    waMuteNote: 'WhatsApp mein kabhi bhi mute ya unfollow karo.',
    waFollowChannel: 'Channel follow karo',
    waCopyLink: 'Link copy karo',
    waCopyHelper: 'WhatsApp nahi? Link copy dabao',
    waCopyToast: 'Link copy ho gaya — WhatsApp mein paste karo',
    waOpenedState: 'WhatsApp khul gaya — wapas join karne ke liye tap karo',
    waGroupWarning: 'Optional Group · Doosre log ya admins aapka number dekh sakte hain — pass ke liye zaroori nahi.',
    waOpenGroup: 'Group kholo',
    offersLabel: 'WhatsApp offers',
    offersOn: 'CHALU',
    offersOff: 'BAND',
    offersReassurance: (s) => `STOP se sirf ${s} band (STOP ALL se TableBack ki saari dukaanon ke liye) — stamps valid rahenge.`,
    clearDeviceTitle: 'Is phone se pass hatayein?',
    clearDeviceBody: (s) => `Sirf is phone ki copy hategi — ${s} ke paas aapke stamps safe rahenge.`,
    clearDeviceBtn: 'Phone se hatao',
    requestDataDeletionBtn: 'Pura data hatayein',
    keepPassBtn: 'Pass rakho',
    unsubTitle: (s) => `${s} ke WhatsApp offers band karein?`,
    unsubShopBtn: (s) => `${s} offers band karo`,
    unsubAllBtn: 'TableBack ki saari dukaanon ke offers band karo',
    unsubConfirmed: 'Ho gaya. Promo messages band ho gaye. Aapka pass aur stamps valid rahenge — bina permission dobara chalu nahi hoga.',
  },
  hi: {
    headerLocaleLabel: 'हिन्दी',
    tabNewGuest: 'नए ग्राहक',
    tabFindPass: 'मेरा पास खोजें',
    noMinBill: 'न्यूनतम बिल नहीं',
    validDays: (d) => `${d} दिन वैध`,
    onMinBill: (inr) => `₹${inr}+ बिल पर`,
    phoneLabel: '10 अंकों का मोबाइल नंबर',
    phonePlaceholder: '98765 43210',
    phoneFormatValid: '10 अंकों का सही फ़ॉर्मेट',
    phoneFormatInvalid: 'कृपया सही 10 अंकों का मोबाइल नंबर डालें।',
    addNameTrigger: '+ नाम जोड़ें (वैकल्पिक)',
    namePlaceholder: 'पहला नाम (जैसे प्रिया)',
    otpSend: '4 अंकों का OTP भेजें',
    otpPlaceholder: '4 अंकों का OTP डालें',
    otpWaitHelper: (s) => `नया कोड ${s} सेकंड में मिलेगा।`,
    rowA18Plus: 'मेरी उम्र 18+ है',
    gymMinorNote: '16–17 वर्ष: काउंटर पर माता-पिता की मंजूरी जरूरी है (QR से न भरें)।',
    rowBMarketing: (s) => `वैकल्पिक: ${s} के WhatsApp ऑफ़र। कभी भी STOP / STOP ALL भेजें।`,
    privacyTrigger: 'गोपनीयता और DPDP अधिकार',
    claimCta: 'मेरा रिवॉर्ड पास लें',
    claimBusy: 'पास बन रहा है…',
    neutralRecoveryPrompt: 'यदि इस नंबर का पास पहले से है, तो नीचे से खोलें:',
    playRevealLink: 'एनिमेशन देखें',
    skipRevealBtn: 'सीधा पास खोलें',
    statusReady: 'तैयार',
    statusUsed: 'इस्तेमाल हो चुका',
    statusExpired: 'समय समाप्त',
    verifiedAtCounter: 'काउंटर पर सत्यापित',
    showQrHelper: 'काउंटर पर यह QR दिखाएं',
    copyBtn: 'कॉपी',
    copiedBtn: 'कॉपी हो गया!',
    progressLabel: (c, g, u, r) => `${c} / ${g} ${u} · अगला: ${r}`,
    savePassPhoto: 'पास फ़ोटो सेव करें',
    savedToast: 'सेव हो गया! गैलरी या डाउनलोड फ़ोल्डर देखें',
    closeBtn: 'बंद करें',
    longPressSave: 'सेव करने के लिए इमेज को दबाकर रखें',
    openInBrowserHint: 'पास सुरक्षित रखने के लिए Chrome / Safari में खोलें',
    canvasCounterHint: 'काउंटर पर यह फ़ोटो दिखाएं',
    bdayChip: 'जन्मदिन जोड़ें (वैकल्पिक)',
    bdayHelper: 'केवल महीना और तारीख़ — वर्ष ज़रूरी नहीं।',
    bdaySave: 'सेव करें',
    bdaySkip: 'छोड़ें',
    monthsShort: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
    waRecoveryBtn: 'WhatsApp से पास खोलें (₹0)',
    waRecoverySteps: 'चरण 1: WhatsApp में हरा Send बटन दबाएं। चरण 2: उत्तर लिंक से पास खोलें (15 मिनट वैध)।',
    counterRecoveryBtn: 'काउंटर पर अंतिम 4 अंक बताएं',
    otpRecoveryBtn: '4 अंकों का OTP मंगाएं',
    newGuestFallbackBtn: 'नया नंबर है? नए ग्राहक दबाएं',
    slowNetwork: 'नेटवर्क धीमा है — लोड हो रहा है…',
    offlineBanner: 'इंटरनेट नहीं है — सहेजा गया पास दिख रहा है।',
    offlineCachedPill: (t) => `ऑफ़लाइन कॉपी · अंतिम सिंक ${t}`,
    retryBtn: 'पुनः प्रयास करें',
    loadError: (s) => `${s} से कनेक्शन नहीं हुआ। इंटरनेट जांचकर पुनः प्रयास करें।`,
    linkInvalid: (v) => `यह ${v} लिंक अधूरा या बंद है। काउंटर पर पूछें।`,
    waOptionalHelper: 'वैकल्पिक · पास यहां सहेजा है — कभी भी Chrome में वापस आएं।',
    waChannelBadge: 'WhatsApp चैनल · फ़ॉलोअर्स को नंबर नहीं दिखता',
    waWarmLine: 'ऑफ़र यहां मिलेंगे — कोई स्पैम नहीं, कभी भी छोड़ें।',
    waMuteNote: 'WhatsApp में कभी भी म्यूट या अनफ़ॉलो करें।',
    waFollowChannel: 'चैनल फ़ॉलो करें',
    waCopyLink: 'लिंक कॉपी करें',
    waCopyHelper: 'WhatsApp नहीं है? लिंक कॉपी करें',
    waCopyToast: 'लिंक कॉपी हो गया — WhatsApp में पेस्ट करें',
    waOpenedState: 'WhatsApp खुल गया — पुनः खोलने के लिए टैप करें',
    waGroupWarning: 'वैकल्पिक ग्रुप · अन्य सदस्य या एडमिन आपका नंबर देख सकते हैं — पास के लिए अनिवार्य नहीं।',
    waOpenGroup: 'ग्रुप खोलें',
    offersLabel: 'WhatsApp ऑफ़र',
    offersOn: 'चालू',
    offersOff: 'बंद',
    offersReassurance: (s) => `${s} के लिए STOP (TableBack की सभी दुकानों के लिए STOP ALL) भेजें — स्टैम्प वैध रहेंगे।`,
    clearDeviceTitle: 'इस फ़ोन से पास हटाएं?',
    clearDeviceBody: (s) => `केवल इस फ़ोन की कॉपी हटेगी — ${s} के पास आपके स्टैम्प सुरक्षित रहेंगे।`,
    clearDeviceBtn: 'फ़ोन से हटाएं',
    requestDataDeletionBtn: 'पूरा डेटा हटाएं',
    keepPassBtn: 'पास रखें',
    unsubTitle: (s) => `${s} के WhatsApp ऑफ़र बंद करें?`,
    unsubShopBtn: (s) => `${s} ऑफ़र बंद करें`,
    unsubAllBtn: 'TableBack की सभी दुकानों के ऑफ़र बंद करें',
    unsubConfirmed: 'हो गया। प्रमोशनल संदेश बंद कर दिए गए हैं। आपका पास और स्टैम्प वैध रहेंगे — बिना अनुमति दोबारा चालू नहीं होंगे।',
  },
};
```

### 1.5 Stage 1 Pixel Budget (`360×560` Android Chrome: `~468–498px` Default, 1-Flick Worst Case)

| Block | Target Height | Exact Implementation |
|---|---|---|
| Pinned Header | `56px` | `40×40` logo chip + `{shopName}` (`flex-1 min-w-0 truncate`) + `min-h-[48px]` `🌐 हिन्दी ▾` / `🌐 EN ▾` |
| Offer Bar | `~82px` | `offerTitle` (default `<=35`, max `60` chars, 2 lines max) + bold `minBill` pill + `validDays` pill + `0–2` structured chips (`Dine-in only`, `4–7 PM`, `1/visit`) + `14px–15px` `offerFinePrint` (max `80` chars) |
| Tabs | `48px` | `New guest` \| `Find my pass` (`min-h-[48px]`) |
| Inputs | `~88px` | Primary `10-digit mobile` (`inputMode="numeric"`, `text-[18px]`, auto-strips `+91`/spaces/dashes on paste) + invisible honeypot `website_url` (`tabIndex={-1}`, `autoComplete="off"`, `aria-hidden="true"`, offscreen) + optional collapsed `+ Add name` (shown open only when `requireName: true`) |
| Consent Rows + Drawer | `~104px` | Row A (`min-h-[48px]`, `24×24px` unchecked box, DPDP §9 `18+`, Gym-only 16–17 line when `verticalType === 'gym'`) + Row B (`min-h-[48px]`, `24×24px` **strictly UNCHECKED** box, `STOP / STOP ALL` parity) + `Privacy & DPDP rights` drawer trigger (`min-h-[48px]`) |
| Primary CTA | `48px` | **Normal document flow** (NOT sticky over checkboxes!). Scroll-into-view via `visualViewport` resize + `focusin`. `Enter`/Done key submits cleanly and **never** auto-triggers hidden OTP. |

#### Phone Paste Sanitizer & Unbundled Consent State
```tsx
// Replace old `const [optIn, setOptIn] = useState(true);`
const [ageConfirmed18Plus, setAgeConfirmed18Plus] = useState(false);
const [marketingOptIn, setMarketingOptIn] = useState(false); // STRICTLY UNCHECKED
const [honeypot, setHoneypot] = useState(''); // NEVER persisted in tb_draft_${slug}
const [neutralRecovery, setNeutralRecovery] = useState<{ methods: string[] } | null>(null);

function sanitizeIndianMobileInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
}
```

#### Bilingual EN+HI Eighth Schedule Privacy & DPDP Rights Drawer Trigger & Content
- Trigger button MUST be **`min-h-[48px]`** (upgraded from 44px per final UX review).
- Drawer displays plain-language EN + HI notice (zero internal DB column names like `phone_hmac` or `pepper_version` — uses `"encrypted opt-out tokens"`):
  - Names `{shopName}` as **Data Fiduciary**, TableBack (`[LEGAL_ENTITY_NAME — Gate 3]`) as **Data Processor**.
  - Explicitly scopes **`"90 days idle → 30-day warning (Days 91–120) → 60-day CSV grace (Days 121–180) → erasure"`** strictly to an **inactive shop account** (`0` logins/stamps), NOT an individual guest who visits quarterly or festival-to-festival.
  - Active-shop guest retention: up to **`24 months` post-last-visit** (annual Gym members through **`membershipExpiryDate + 90 days`** unless erased sooner).
  - Post-erasure keeps only encrypted opt-out tokens (DPDP Rules 2025 Rule 6) + CGST §36 72-month tax invoices.
  - Withdrawal (`STOP` / `BAND` / `रोको` or `STOP ALL` / `UNSUBSCRIBE` / `SAB BAND` / `सभी बंद` or `/p/${slug}/unsubscribe`), §11–§14 rights + clickable `<Link to={`/p/${slug}/data-request`}>` (never raw URL text), Grievance Officer (`48h ack / 30d resolution`), **prompt erasure of false 18+ self-declarations in BOTH EN and HI**, `/privacy-policy`, and DPB complaint right.

#### `POST /signup` Submission (Zero Mid-Form `window.open`, `Idempotency-Key`, Neutral Duplicate UI)
```tsx
async function handleClaimSubmit(e: React.FormEvent) {
  e.preventDefault();
  if (!isPlausibleFormat(phoneDigits)) {
    setBanner({ tone: 'amber', text: copy.phoneFormatInvalid });
    return;
  }
  if (!ageConfirmed18Plus) {
    setBanner({ tone: 'amber', text: copy.rowA18Plus });
    return;
  }
  // NOTE: marketingOptIn blocker DELETED! Pass MUST issue when marketingOptIn === false.
  setSubmitting(true);
  try {
    const idempotencyKey = crypto.randomUUID();
    const res = await fetchWithTimeout(
      `/api/public/${encodeURIComponent(slug)}/signup`,
      {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          name: showNameInput ? firstName.trim() : '',
          phone: phoneDigits,
          ageConfirmed18Plus: true,
          marketingOptIn, // REAL boolean — never hardcoded true!
          noticeVersion: 'dpdp-v1.1',
          noticeLocale: locale,
          deviceKey: getOrCreateDeviceKey(),
          tableCode: searchParams.get('table') || undefined,
          lobbyToken: searchParams.get('t') || undefined,
          website_url: honeypot,
          ...(otpVisible && otpCode ? { otpCode } : {}),
        }),
      },
      8000
    );

    const data = await res.json();
    if (!res.ok) {
      setBanner({ tone: 'amber', text: data?.error?.message || copy.loadError(shop.name) });
      return;
    }

    // Neutral duplicate-phone response (NEVER shows "Pass created!" or leaks PII/tokens!)
    if (data.status === 'recovery_options') {
      setActiveTab('find');
      setNeutralRecovery({ methods: data.recoveryMethods || ['wa_magic_link', 'counter_last4'] });
      return;
    }

    clearDraft(slug);
    const nowIso = new Date().toISOString();
    await saveCachedPass(slug, data.pass, nowIso);
    setLastSyncedAt(nowIso);
    setPass(data.pass);
    setStage('pass'); // Instant Stage 3 (<=150ms settle; 0ms reduced-motion)
  } catch {
    setBanner({ tone: 'amber', text: copy.loadError(shop.name) });
  } finally {
    setSubmitting(false);
  }
}
```

#### `recoveryToken` URL Scrub on Mount
```tsx
useEffect(() => {
  const rawToken = searchParams.get('recoveryToken');
  if (!rawToken) return;
  // Scrub token from address bar immediately before network call
  const cleanUrl = new URL(window.location.href);
  cleanUrl.searchParams.delete('recoveryToken');
  window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);

  void exchangeRecoveryToken(slug, rawToken);
}, [slug]);
```

### 1.6 Stage 3 Layout, Dynamic QR, `shortOfferStamp()`, Sticky Padding & Birthday Picker

- **Container bottom padding (standardized everywhere)**: `pb-[calc(88px+env(safe-area-inset-bottom))]` so the sticky `min-h-[48px]` `"Save pass photo"` button NEVER overlaps the stamp bar, WhatsApp Channel card, preferences toggle, or `"Request data deletion"` button.
- **Dynamic QR sizing**:
  ```tsx
  const [qrSize, setQrSize] = useState(() =>
    typeof window !== 'undefined' && window.innerHeight < 680 ? 176 : 208
  );
  // Wrapper uses responsive clamp:
  // style={{ width: 'clamp(168px, 46vw, 208px)', height: 'clamp(168px, 46vw, 208px)' }}
  <QRCodeSVG
    value={buildQrPayload(slug, pass.couponCode)} // https://<host>/p/${slug}?SHOP=${slug}&CODE=${pass.couponCode}
    size={qrSize}
    level="M"
    className="h-full w-full"
  />
  ```
- **Extended Multi-Vertical `shortOfferStamp()`**:
  ```ts
  export function shortOfferStamp(title: string): string {
    const t = title.toUpperCase();
    if (/\b1\s*DAY\s*PASS\b|\bGUEST\s*PASS\b/.test(t)) return '1 DAY PASS';
    if (/\bFREE\s*PT\b|\bPERSONAL\s*TRAIN/.test(t)) return 'FREE PT';
    if (/\bSTREAK\b/.test(t)) return 'STREAK PERK';
    if (/\bRENEWAL\b/.test(t)) return 'RENEWAL PERK';
    if (/\bSAMOSA\b/.test(t)) return 'FREE SAMOSA';
    if (/\bCHAI\b|\bTEA\b/.test(t)) return 'FREE CHAI';
    if (/\bTREAT\b|\bMITHAI\b|\bSWEET\b/.test(t)) return 'FREE TREAT';
    const pct = t.match(/(\d{1,2})\s*%/);
    if (pct) return `${pct[1]}% OFF`;
    const inr = t.match(/₹\s*(\d{1,4})/);
    if (inr) return `₹${inr[1]} OFF`;
    return 'REWARD';
  }
  ```
- **Progressive Stage 3 Birthday Picker (NO `<input type="date">`, NO birth year)**:
  - Collapsed `min-h-[48px]` chip opens a **3×4 grid of `min-h-[48px]` localized Month buttons** + 2-digit Day numeric input (`inputMode="numeric"`, `text-[18px]`, clamped `1–DAYS_IN_MONTH[month]` with Feb max `29`).
- **One-glance Stage 3 vertical order**:
  1. `56px` pinned header (`40px` logo + `{shopName}` + `🌐 EN/हिन्दी ▾`)
  2. Status pill (`Ready to use` / `Already used` / `Expired` + optional `Verified at counter` only when `phoneVerifiedMethod !== 'none'`) + `offerTitle` + `minBill` pill + `validDays` pill + structured chips + `offerFinePrint`
  3. Dynamic QR + huge `30–34px` tabular `couponCode` + `min-h-[48px]` Copy button
  4. Dynamic progress bar: `copy.progressLabel(pass.stampsCount, pass.stampTarget, shop.unitLabel, pass.stampReward)`
  5. Quiet `"Play reveal"` link (below progress bar, lazy-mounts `GuestPassRevealCeremony`)
  6. Optional Stage 3 Birthday chip (3×4 Month grid + Day)
  7. Optional Stage 3 WhatsApp Channel-vs-Group card (rendered ONLY if `parseAllowedWhatsAppUrl(shop.waCommunityUrl).allowed === true`)
  8. Preferences card: `WhatsApp offers: ON / OFF` (`min-h-[48px]` toggle), `"Clear pass from this phone"` (`POST /logout`), clickable `min-h-[48px]` `<Link to={`/p/${slug}/data-request`}>` `"Request data deletion"`
  9. Sticky bottom `min-h-[48px]` **`"Save pass photo"`** button (with safe-area inset)

### 1.7 Stage 3 Post-Pass WhatsApp Channel vs Group Card (Zero Mid-Form Redirect)

- **Removed completely** from Stage 1. Zero `window.open()` before pass claim.
- Auto-saves pass to `localStorage` + `IndexedDB` **before** navigating.
- Strict allowlist check via `parseAllowedWhatsAppUrl(shop.waCommunityUrl)`; invalid/shortener/bare-`/channel/` URLs **silently hide** the card.
- Rename `joinedWa` → `waLinkOpened`. Remove fake green `"Joined"` checkmark and `WA_SPARKLES` confetti burst!
- Render real `<a href={wa.safeUrl} target="_blank" rel="noopener noreferrer" onClick={handleWaTap}>` (`min-h-[48px]`) plus `Copy link` button (`min-h-[48px]`) + helper `"No WhatsApp? Tap Copy link"`.
- `waLinkType === 'channel'`: green badge (`#0D241C` on `#E6F5EC`, contrast `>10:1`) `"WhatsApp Channel · Number hidden from followers"` (never overclaims `"hidden from everyone"` — Meta mutual-contact caveat noted in owner modal).
- `waLinkType === 'group'`: amber pre-tap warning (`#7A4B00` on `#FEF8EC`) `"Optional Group · Other members or admins can see your phone number — never required for your pass."`
- Post-tap state logs `POST /api/public/:slug/wa-link-tap` (logged strictly as `"link tapped"`, never `"joined"`) and shows calm neutral copy `"Opened in WhatsApp — tap to rejoin"`.
- Owner Setup Hard Warning Modal (in `OwnerQrAndSettingsTabs.tsx`): triggers whenever an owner saves a `chat.whatsapp.com/...` URL, distinguishing Channel vs Community announcement group, flagging female/all member phone exposure for gyms/salons/mixed retail, and stating the Meta `₹0/msg` current-policy caveat.

### 1.8 High-DPI `780×1180` Pass Photo Canvas + In-App WebView Preview + `AbortError`-Silent Share

```ts
// apps/web/src/lib/savePassPhoto.ts
import { PASS_COPY, type ActiveLocale } from './passI18n';

const IN_APP_WEBVIEW_RE = /(wv|FBAN|FBAV|Instagram|Line|MiuiBrowser|WhatsApp)/i;

export function isInAppWebView(ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''): boolean {
  return IN_APP_WEBVIEW_RE.test(ua);
}

export interface PassPhotoInput {
  locale: ActiveLocale;
  shopName: string;
  offerTitle: string;
  offerMinBill: number;
  offerValidDays: number;
  restrictionChips: string[]; // max 2
  offerFinePrint: string;     // max 80 chars
  guestName?: string;         // optional
  couponCode: string;
  expiresAtLabel: string;
  qrSvgElement: SVGSVGElement;
  // EXPLICIT SECURITY RULE: phone number is NOT accepted into this function signature!
}

export async function renderPassPhotoBlob(input: PassPhotoInput): Promise<{ blob: Blob; dataUrl: string }> {
  const copy = PASS_COPY[input.locale];
  const W = 780;
  const H = 1180;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Background cream card
  ctx.fillStyle = '#FAF7F0';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 32, 32, W - 64, H - 64, 32);
  ctx.fill();
  ctx.strokeStyle = '#D7DDD5';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Shop header
  ctx.fillStyle = '#0D241C';
  ctx.font = '700 36px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(input.shopName.slice(0, 36), W / 2, 108);

  // Active-locale counter instruction
  ctx.fillStyle = '#2E3E37';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(copy.canvasCounterHint, W / 2, 150);

  // Offer title (wrap max 2 lines)
  ctx.fillStyle = '#0D241C';
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  const yAfterTitle = drawWrappedText(ctx, input.offerTitle.slice(0, 60), W / 2, 224, W - 128, 42, 2);

  // Pills: minBill + validDays + up to 2 chips
  const minBillText = input.offerMinBill > 0 ? copy.onMinBill(input.offerMinBill) : copy.noMinBill;
  const validDaysText = copy.validDays(input.offerValidDays);
  const pills = [minBillText, validDaysText, ...input.restrictionChips.slice(0, 2)];
  drawPillRow(ctx, pills, W / 2, yAfterTitle + 28);

  // Fine print (<=80 chars)
  if (input.offerFinePrint) {
    ctx.fillStyle = '#2E3E37';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    drawWrappedText(ctx, input.offerFinePrint.slice(0, 80), W / 2, yAfterTitle + 104, W - 140, 30, 2);
  }

  // Crisp >=360px QR rendered from live SVG element
  const qrImg = await svgElementToImage(input.qrSvgElement, 380);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, (W - 416) / 2, 468, 416, 416, 24);
  ctx.fill();
  ctx.strokeStyle = '#D7DDD5';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.drawImage(qrImg, (W - 380) / 2, 486, 380, 380);

  // Huge tabular couponCode (NO 10-digit mobile number ever printed!)
  ctx.fillStyle = '#0D241C';
  ctx.font = '800 54px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(input.couponCode, W / 2, 956);

  // Optional guest name & expiry
  ctx.fillStyle = '#2E3E37';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  const metaLine = [input.guestName?.trim(), input.expiresAtLabel].filter(Boolean).join('  ·  ');
  if (metaLine) ctx.fillText(metaLine, W / 2, 1018);

  // Brand footer (14px-equivalent proportional)
  ctx.fillStyle = '#2E3E37';
  ctx.font = '500 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Powered by TableBack', W / 2, 1098);

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png')
  );
  return { blob, dataUrl: canvas.toDataURL('image/png') };
}

export async function handleSavePassPhoto(
  input: PassPhotoInput,
  callbacks: {
    openWebViewPreview: (dataUrl: string) => void;
    showToast: (msg: string) => void;
  }
): Promise<void> {
  const copy = PASS_COPY[input.locale];
  const { blob, dataUrl } = await renderPassPhotoBlob(input);
  const fileName = `tableback-pass-${input.couponCode.replace(/[^A-Z0-9-]/gi, '')}.png`;

  // 1. In-app WebView (WhatsApp, IG, FB, Lens, MIUI) -> straight to inline preview sheet
  if (isInAppWebView()) {
    callbacks.openWebViewPreview(dataUrl);
    return;
  }

  // 2. Native Web Share (silently ignore AbortError on cancel — zero error, zero false "Saved!")
  const pngFile = new File([blob], fileName, { type: 'image/png' });
  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [pngFile] })) {
    try {
      await navigator.share({ files: [pngFile], title: input.shopName });
      return;
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return;
      // fall through to <a download> on non-abort share error
    }
  }

  // 3. Fallback <a download> with honest toast
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  callbacks.showToast(copy.savedToast);
}
```

*(Inline WebView PNG preview sheet: `fixed inset-0 z-50 bg-[#0D241C]/95 flex flex-col`, top bar with `min-h-[48px] px-4 text-[15px]` Close button `copy.closeBtn`, scrollable centered `<img src={previewDataUrl} />`, instruction `copy.longPressSave`, subtle hint `copy.openInBrowserHint`.)*

### 1.9 Offline Cached-Pass Retention Rule

- On mount, hydrate immediately (`<100ms`) from `loadCachedPass(slug)` if present.
- Perform background refresh via `GET /api/public/${slug}/pass` (`credentials: 'include'`, `x-pass-token` header if in cached pass).
- **NEVER wipe cached pass** on `5xx`, network error, `8000ms` timeout, offline, or a **single transient `404`**. Instead render cached pass with calm amber pill `copy.offlineCachedPill(formatHHmm(lastSyncedAt))` + `min-h-[48px]` **Retry** button.
- **Clear cached pass ONLY** on:
  1. Confirmed `"Use a different number"` / `"Clear pass from this phone"` dialog calling `POST /api/public/${slug}/logout`, OR
  2. Signed HTTP `410 GONE` erasure response.

---

## 2. `apps/web/src/pages/CashierPage.tsx` — Exact Changes

### 2.1 Default Instant Scan Mode, Dynamic Vertical Presets & Solo-Owner Toggle

- **Change initial state**: `const [mode, setMode] = useState<'scan' | 'type'>('scan');` (replaces `'type'`). Keep 1-tap `Code / Phone` fallback tab (`min-h-[48px]`).
- **Delete** hardcoded `const BILL_PRESETS = [200, 350, 500, 800, 1200];`. Load canonical `cafeMeta.billPresets` from `GET /api/cashier/me`:
  - `cafe`: `[30, 50, 80, 110, 140, 160, 200]`
  - `sweets_snacks`: `[30, 50, 100, 140, 250, 500]`
  - `gym`: `[500, 1000, 1500, 3000, 4000, 12000]`
  - `corner_shop`: `[20, 30, 40, 50, 60, 80, 100]`
  - `salon`: `[150, 300, 500, 800, 1200]`
- **Backwards-compatible QR payload parser**:
  ```ts
  export function extractLookupQuery(raw: string): string {
    const cleaned = raw.trim();
    try {
      if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
        const u = new URL(cleaned);
        const code = u.searchParams.get('CODE');
        if (code) return code.trim().toUpperCase();
      }
    } catch {
      // fall through
    }
    const upper = cleaned.toUpperCase();
    if (upper.includes('CODE=')) {
      return upper.split('CODE=')[1].split('&')[0].trim();
    }
    return upper.replace(/\s+/g, '');
  }
  ```
  *(Supports both new `&SHOP=<slug>&CODE=<code>` and legacy `&CAFE=<slug>&CODE=<code>`.)*
- **Single-Phone Solo-Owner Toggle** (top bar right next to Logout):
  - `min-h-[48px]` button toggles **`"Show Shop QR"` ↔ `"Back to Stamp"`** (`showShopQr` modal renders full-screen shop QR `https://<host>/p/${slug}` for literal `₹0.00` cash!).

### 2.2 Mandatory `phoneLast4` Verification on ALL Redemptions + Collision Disambiguation

- Display **`••••{lookup.phoneLast4}`** prominently beside the Redeem button on **every** redemption (Cafe, Sweets `₹5`/`₹8` micro-perks, Corner Shop, Salon, Gym — `₹0` cost, `0.2s` glance).
- In search results / multiple `last4` collisions, render disambiguation badge:
  - Masked first name (`P***`), plus `planTier` (Gym) or `lastCheckInAt` relative label — **NEVER** full 10-digit phone number for Staff PIN!
- **Big `min-h-[52px]` `+1 Visit Stamp Only (skip bill ₹)` button**: enabled on **valid/active passes too** (decoupled from `billIsEntered`!).
- **Single-use atomic redemption**: backend updates `WHERE status = 'active'`; UI disables button while in flight and handles `409 ALREADY_REDEEMED` cleanly with calm amber banner.

### 2.3 Staff-PIN Privacy & Anomaly Alerting

- Update `RecentActivity` interface: `todayCollectedInr?: number | null;` (optional; backend omits it completely for `role === 'cashier'`).
- In `CashierPage.tsx`, render **only** `todayCount` (`"{count} actions today"`) when `sessionRole === 'cashier'`. Revenue (`todayCollectedInr`), billing, GST, and full customer lists are strictly Owner-PIN only.
- When `sessionRole === 'owner'` and `recent.anomalyAlerts.length > 0`, render a calm amber anomaly alert strip:
  - `"Staff PIN #{pinId} recorded {count} stamps/hr (above 40/hr or 3× 7d median) — review recent activity."`

### 2.4 Gym Peak-Hour Controls (`verticalType === 'gym'` Strictly Gated!)

Hide ALL of the following whenever `cafeMeta.verticalType !== 'gym'`:
- **12h streak cooldown calm banner**: when `POST /api/cashier/stamp` returns HTTP `409` / code `STREAK_COOLDOWN_ACTIVE`, display calm amber info `bg-[#FEF8EC] text-[#7A4B00]`: **`"Already checked in today · 1 streak punch/day"`** (never red error).
- **1-tap renewal auto-extension buttons** bound directly to Gym presets:
  - **`+1 Month`** (`₹1,500`) → sets `billAmount = '1500'` and `extendMonths = 1`
  - **`+3 Months`** (`₹4,000`) → sets `billAmount = '4000'` and `extendMonths = 3`
  - **`+12 Months`** (`₹12,000`) → sets `billAmount = '12000'` and `extendMonths = 12`
  - Server computes new `membershipExpiryDate` from `max(today, currentExpiry)`.
- **1-tap 5-min single-use Counter Handoff QR** (`POST /api/cashier/handoff-token`, available for all verticals when guest needs phone recovery at counter): renders QR for `https://<host>/p/${slug}?recoveryToken=${raw}`, 5-minute countdown timer, single-use.
- **Gym-only UI gating**: rotating lobby QR toggle, `membershipExpiryDate`, `planTier`, front-desk 16–17 parent-approval (`VPC`) entry, and multi-shift PIN analytics appear **only** when `verticalType === 'gym'`.

### 2.5 Free Survival Mode (`planTier === 'free_survival'`) Hint & GP Tracker

- Show `"Repeat Visits & Est. Extra GP"` widget (Owner PIN only) using editable `avgBillInr` (seeded `60`), `grossMarginPct` (seeded `40`), `perkCogsInr` (seeded `4`–`6`), counting **visit `#2+` and coded redemptions ONLY** (never 1st-time walk-ins!), labeled `"Estimated extra profit (approx.)"`.
- If shop hits `250 active passes` and all 250 are active `<90d` regulars (nothing auto-archivable), show calm 1-line hint: `"All 250 slots are active regulars — archive low-activity passes manually to free a slot, or upgrade to Starter only when spare profit covers it."`

---

## 3. Routes `/p/:slug/unsubscribe` & `/p/:slug/data-request`

### 3.1 `apps/web/src/pages/UnsubscribePage.tsx` (`/p/:slug/unsubscribe`)

- **Zero-mutation `GET`**: Loading `/p/:slug/unsubscribe?token=...` ONLY calls `GET /api/public/:slug/unsubscribe?token=...` (reads shop name, `verticalLabel`, and valid-token status). WhatsApp / iMessage / Slack link-preview prefetchers CANNOT unsubscribe anyone!
- **Mutation strictly on `POST` confirm** (or RFC-8058 `List-Unsubscribe-Post` directly to API).
- **UI**: `56px` pinned header with single `min-h-[48px]` locale switcher (`EN | Hinglish | हिन्दी`), zero hardcoded `'cafe'`, `15px–16px` typography floor, `#0D241C` / `#2E3E37` contrast.
- Two clear `min-h-[48px]` buttons:
  1. `copy.unsubShopBtn(shop.name)` → `POST /api/public/${slug}/unsubscribe` `{ token, scope: 'shop' }`
  2. `copy.unsubAllBtn` (`"Stop ALL shops using TableBack"`) → `POST /api/public/${slug}/unsubscribe` `{ token, scope: 'global' }` (writes server-peppered `HMAC-SHA256(pepper[vCurr], e164_phone)` under active `pepper_version` to `global_wa_suppressions`).
- Confirmation copy confirms transactional pass & stamps stay intact and will never be silently re-enabled.

### 3.2 `apps/web/src/pages/DataRequestPage.tsx` (`/p/:slug/data-request`)

- **Authentication gate**: Requires ONE of:
  1. Verified `HttpOnly` `tb_pass_${slug}` cookie or `x-pass-token` header,
  2. 15-min single-use WhatsApp magic link (`recoveryToken` scrubbed via `window.history.replaceState()`), OR
  3. Staff-PIN in-person counter verification session.
  If unauthenticated, redirect inline to the 2-step phone-only recovery options card (`wa.me` magic link / Counter last-4).
- **4 DPDP §11–§14 Request Options** (`min-h-[48px]` radio/button cards):
  1. `"Get a copy (Access)"` (`access`)
  2. `"Fix my details (Correction)"` (`correction`)
  3. `"Delete my data (Erasure)"` (`erasure`)
  4. `"Add a nominee (Nomination)"` (`nomination` — collects minimal `nomineeName` + `nomineeContact` only, encrypted at rest).
- **Clarity line**: `"Clear pass from this device removes only this phone's copy — use this form to request shop-held data erasure."`
- **Confirmation**: `"Ticket #{ticketId} received · Ack within 48h, resolved within 30 days via Grievance Officer."`

---

## 4. Backend Routes: `public.ts`, `cashier.ts`, `phoneHmac.ts` & `webhooks.ts`

### 4.1 Server-Peppered Phone HMAC Helper (`apps/api/src/lib/phoneHmac.ts`)

```ts
// apps/api/src/lib/phoneHmac.ts
import crypto from 'node:crypto';

export interface PepperRing {
  currentVersion: number;
  previousVersion: number | null;
  peppers: Map<number, string>;
}

export function loadPepperRing(): PepperRing {
  const currentVersion = Number(process.env.WA_SUPPRESSION_PEPPER_VERSION || '1');
  const previousVersionRaw = process.env.WA_SUPPRESSION_PEPPER_PREV_VERSION;
  const previousVersion = previousVersionRaw ? Number(previousVersionRaw) : null;

  const peppers = new Map<number, string>();
  for (const [k, v] of Object.entries(process.env)) {
    const m = k.match(/^WA_SUPPRESSION_PEPPER_V(\d+)$/);
    if (m && v && v.length >= 32) {
      peppers.set(Number(m[1]), v);
    }
  }

  // Dev/test fallback only — production MUST provide >=32-byte env peppers
  if (peppers.size === 0) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('WA_SUPPRESSION_PEPPER_V<N> must be configured (>=32 chars) in production');
    }
    peppers.set(1, 'dev-only-pepper-v1-do-not-use-in-production-32bytes');
  }

  if (!peppers.has(currentVersion)) {
    throw new Error(`Missing pepper secret for active WA_SUPPRESSION_PEPPER_VERSION=${currentVersion}`);
  }
  return { currentVersion, previousVersion, peppers };
}

export function toE164Indian(phone10: string): string {
  const digits = phone10.replace(/\D/g, '').slice(-10);
  return `+91${digits}`;
}

export function computePhoneHmac(e164Phone: string, version: number, ring = loadPepperRing()): string {
  const secret = ring.peppers.get(version);
  if (!secret) throw new Error(`Unknown pepper_version ${version}`);
  return crypto.createHmac('sha256', secret).update(e164Phone, 'utf8').digest('hex');
}

export function getActiveSuppressionTuples(e164Phone: string, ring = loadPepperRing()): {
  vCurr: number;
  hmacCurr: string;
  vPrev: number;
  hmacPrev: string;
} {
  const vCurr = ring.currentVersion;
  const hmacCurr = computePhoneHmac(e164Phone, vCurr, ring);
  // If no previous pepper is active, repeat current tuple so parameterized IN ((?,?),(?,?)) stays valid in SQLite & PG.
  const vPrev =
    ring.previousVersion && ring.peppers.has(ring.previousVersion)
      ? ring.previousVersion
      : vCurr;
  const hmacPrev = vPrev === vCurr ? hmacCurr : computePhoneHmac(e164Phone, vPrev, ring);
  return { vCurr, hmacCurr, vPrev, hmacPrev };
}
```

### 4.2 Strict Backend WhatsApp Allowlist (`apps/api/src/lib/securityHelpers.ts`)

Replace `isValidWhatsAppUrl` in `apps/api/src/lib/securityHelpers.ts` with:

```ts
export function classifyAllowedWhatsAppUrl(
  rawUrl: string | null | undefined
): { allowed: false } | { allowed: true; waLinkType: 'channel' | 'group'; safeUrl: string } {
  if (!rawUrl || !rawUrl.trim()) return { allowed: false };
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return { allowed: false };
    if (
      parsed.searchParams.has('redirect') ||
      parsed.searchParams.has('url') ||
      parsed.searchParams.has('next')
    ) {
      return { allowed: false };
    }
    if (
      parsed.hostname === 'whatsapp.com' &&
      parsed.pathname.startsWith('/channel/') &&
      parsed.pathname.length > '/channel/'.length
    ) {
      return { allowed: true, waLinkType: 'channel', safeUrl: parsed.toString() };
    }
    if (parsed.hostname === 'chat.whatsapp.com' && parsed.pathname.length > 1) {
      return { allowed: true, waLinkType: 'group', safeUrl: parsed.toString() };
    }
    return { allowed: false };
  } catch {
    return { allowed: false };
  }
}

export function isValidWhatsAppUrl(url: string | null | undefined): boolean {
  if (!url || !url.trim()) return true; // empty allowed when clearing setting
  return classifyAllowedWhatsAppUrl(url).allowed;
}
```

### 4.3 Persistent SQL Rate Limiter & CSRF Guard (`apps/api/src/lib/guards.ts`)

```ts
// apps/api/src/lib/guards.ts
import type { Request, Response, NextFunction } from 'express';
import type { AppDb } from '../db/client.js';
import { apiError } from './auth.js';

export function checkSqlRateLimit(
  db: AppDb,
  bucketKey: string,
  windowSeconds: number,
  maxCount: number
): { allowed: boolean; retryAfterSec: number } {
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = Math.floor(nowSec / windowSeconds) * windowSeconds;

  db.prepare(`
    INSERT INTO rate_limits (bucket_key, window_start, count)
    VALUES (?, ?, 1)
    ON CONFLICT(bucket_key, window_start)
    DO UPDATE SET count = count + 1
  `).run(bucketKey, windowStart);

  const row = db
    .prepare('SELECT count FROM rate_limits WHERE bucket_key = ? AND window_start = ?')
    .get(bucketKey, windowStart) as { count: number };

  if (row.count > maxCount) {
    return { allowed: false, retryAfterSec: Math.max(1, windowStart + windowSeconds - nowSec) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function requireSameOriginIfCookieAuth(req: Request, res: Response, next: NextFunction): void {
  const hasCookieAuth = Boolean(req.headers.cookie && req.headers.cookie.includes('tb_pass_'));
  if (!hasCookieAuth) {
    next();
    return;
  }
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site') {
    apiError(res, 403, 'CSRF_BLOCKED', 'Cross-site cookie mutation rejected');
    return;
  }
  const origin = String(req.headers.origin || '');
  const host = String(req.headers.host || '');
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host && !allowedOrigins.includes(origin)) {
        apiError(res, 403, 'CSRF_BLOCKED', 'Origin mismatch on cookie-authenticated mutation');
        return;
      }
    } catch {
      apiError(res, 403, 'CSRF_BLOCKED', 'Invalid Origin header');
      return;
    }
  }
  next();
}
```

### 4.4 `apps/api/src/routes/public.ts` — Complete Route Contract & Key Handlers

1. **DELETE** in-memory `ipSignupTracker` `Map` and `namesRoughlyMatch()`. Replace with `checkSqlRateLimit()`.
2. **UNMOUNT / return `401`** on legacy `GET /:slug/pass/:phone` (and remove `?name=` verification entirely).
3. **`GET /:slug/meta`** (or shop info route): returns `verticalType`, `verticalLabel`, `unitLabel`, `defaultLocale`, `optionalRegionalLocales`, `waLinkType`, safe `waCommunityUrl` (null if non-allowlisted), `guestFormConfig` (`requireWaJoin: false`), `offerMinBill`, `offerValidDays`, `offerFinePrint`, `planTier`.
4. **`POST /:slug/signup`**:
   - Schema replaces `optIn: z.literal(true)` with:
     ```ts
     const signupSchema = z.object({
       name: z.string().trim().max(60).optional().default(''),
       phone: z.string().trim().min(10).max(20),
       birthday: z.string().trim().max(10).optional(),
       customAnswer: z.string().trim().max(120).optional(),
       ageConfirmed18Plus: z.literal(true),
       marketingOptIn: z.boolean().default(false),
       noticeVersion: z.string().trim().max(24).default('dpdp-v1.1'),
       noticeLocale: z.string().trim().max(12).default('en'),
       deviceKey: z.string().trim().max(64).optional(),
       tableCode: z.string().trim().max(24).optional(),
       lobbyToken: z.string().trim().max(128).optional(),
       website_url: z.string().max(200).optional().default(''), // honeypot
       otpCode: z.string().trim().max(6).optional(),
     });
     ```
   - **Honeypot**: if `website_url.trim().length > 0`, return uniform HTTP 200 `{ ok: true, status: 'recovery_options', recoveryMethods: ['wa_magic_link', 'counter_last4'] }` without DB write.
   - **`Idempotency-Key` 24h dedupe**: check `idempotency_keys` before creating pass; return stored `{ response_status, response_json }` on retry.
   - **Anti-abuse SQL rate limits**:
     - `6 / hr / IP / shop` (`signup:ip:${cafe.id}:${ip}`)
     - `2 / 24h / device / shop` (`signup:dev:${cafe.id}:${deviceKey}`)
     - Daily public QR signup cap: `40/day` for `free_survival` | `150/day` for paid tiers (CSV imports are strictly exempt with a separate `1,000 rows/batch` audit cap!).
     - Optional rotating lobby QR token (`?t=<hmac_date_salt>`, default ON toggle for Gyms when `rotating_lobby_qr_enabled === 1`).
   - **Delete `WA_JOIN_REQUIRED`** checks completely.
   - **CRITICAL Duplicate-Phone Neutrality Lock**:
     ```ts
     const neutralRecoveryPayload = {
       ok: true,
       status: 'recovery_options' as const,
       recoveryMethods: buildRecoveryMethods(cafe, formCfg), // ['wa_magic_link', 'counter_last4', ...(otpEnabled ? ['otp'] : [])]
     };

     if (existing) {
       // NEVER return duplicate: true, PII, couponCode, passToken, unsubscribeToken, or overwrite consent/profile!
       res.status(200).json(neutralRecoveryPayload);
       return;
     }
     ```
   - **Free Survival `#251` Zero-Cliff Overflow** (`cafe.plan_tier === 'free_survival'`):
     - Count active non-archived passes (`archived_at IS NULL`). If `>= 250`, auto-archive oldest zero-repeat / `0`-active-stamp passes inactive `>90 days` (`archived_at = now`). If all `250` are genuinely active `<90d` regulars, return HTTP `409` `ACTIVE_SLOTS_FULL` with calm message prompting manual owner archive or voluntary upgrade.
   - **Insert defaults on new browser claim**:
     - `phone_verified_method = otpVerified ? 'otp' : 'none'`
     - `has_staff_stamp = 0`
     - `wa_marketing_eligible = otpVerified ? 1 : 0`
     - `age_confirmed_18_plus = 1`
     - `is_minor_vpc = 0`
     - `marketing_opt_in = parsed.data.marketingOptIn ? 1 : 0`
     - `marketing_opt_in_at = parsed.data.marketingOptIn ? now : null`
     - `notice_version = parsed.data.noticeVersion`, `notice_locale = parsed.data.noticeLocale`
     - `pepper_version = ring.currentVersion`, `phone_hmac = computePhoneHmac(toE164Indian(phone), ring.currentVersion, ring)`
   - **Set `HttpOnly` cookie**:
     ```ts
     res.cookie(`tb_pass_${slug}`, passToken, {
       httpOnly: true,
       sameSite: 'lax',
       secure: process.env.NODE_ENV === 'production',
       path: `/api/public/${slug}`,
       maxAge: 365 * 24 * 60 * 60 * 1000,
     });
     ```
   - **QR-scan receipts OFF (Gate 2)**: Do NOT call `sendGuardedWhatsApp` on signup (`0` credits, `₹0`). Return `delivery: { attempted: false, channel: 'none', status: 'NOT_SENT', detail: 'Saved below' }`.

5. **Unmounted legacy phone endpoint**:
   ```ts
   router.get('/:slug/pass/:phone', (_req, res) => {
     apiError(res, 401, 'PASS_TOKEN_REQUIRED', 'Direct phone pass lookup is disabled. Use authenticated pass session or recovery.');
   });
   ```

6. **Authenticated pass read `GET /:slug/pass`**:
   - Reads `x-pass-token` header OR `req.cookies['tb_pass_' + slug]`.
   - Verifies via `verifyPassToken()` using **`crypto.timingSafeEqual`**.
   - Returns `401` if missing/invalid; returns `410 GONE` if signed erasure completed; returns full pass JSON when valid.

7. **Phone-only lookup `POST /:slug/pass/lookup`**:
   - Accepts `{ phone }` ONLY (no name field!).
   - SQL rate limits: `5 / 15 min / IP`, `3 / 15 min / phone`.
   - Returns **exact same uniform neutral HTTP 200** `{ ok: true, status: 'recovery_options', recoveryMethods }` regardless of whether the phone exists!

8. **Atomic single-use recovery token exchange `POST /:slug/pass/recover`**:
   ```ts
   const tokenHash = crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
   const nowIso = new Date().toISOString();
   const row = db.prepare(`
     SELECT id, cafe_id, customer_id, source FROM recovery_tokens
     WHERE token_hash = ? AND cafe_id = ? AND consumed_at IS NULL AND expires_at > ?
   `).get(tokenHash, cafe.id, nowIso) as { id: string; cafe_id: string; customer_id: string; source: string } | undefined;
   if (!row) {
     apiError(res, 401, 'INVALID_OR_EXPIRED_TOKEN', 'This recovery link has expired or was already used.');
     return;
   }
   const upd = db.prepare(`
     UPDATE recovery_tokens SET consumed_at = ?
     WHERE id = ? AND consumed_at IS NULL AND expires_at > ?
   `).run(nowIso, row.id, nowIso);
   if (upd.changes !== 1) {
     apiError(res, 401, 'TOKEN_ALREADY_USED', 'This recovery link was already used.');
     return;
   }
   db.prepare('DELETE FROM recovery_tokens WHERE id = ?').run(row.id);
   // Load customer, mint passToken, set HttpOnly tb_pass_${slug} cookie, return pass JSON
   ```

9. **`POST /:slug/logout`** (CSRF-guarded):
   ```ts
   res.clearCookie(`tb_pass_${slug}`, {
     httpOnly: true,
     sameSite: 'lax',
     secure: process.env.NODE_ENV === 'production',
     path: `/api/public/${slug}`,
   });
   res.json({ ok: true });
   ```

10. **`POST /:slug/preferences`** (authenticated + CSRF-guarded):
    - `OFF → ON`: sets `marketing_opt_in = 1`, logs **fresh** `marketing_opt_in_at = now`, `notice_version`, `notice_locale`, clears `wa_suppressed_at` (shop-level only; never removes `global_wa_suppressions`!).
    - `ON → OFF`: sets `marketing_opt_in = 0`, `wa_suppressed_at = now`, `unsubscribed_at = now`.

11. **`GET /:slug/unsubscribe` (ZERO mutation!) & `POST /:slug/unsubscribe` (confirm + RFC-8058)**:
    - `GET`: looks up `unsubscribe_token` read-only and returns `{ ok: true, shopName, verticalLabel }`. Zero `UPDATE` / `INSERT` / `DELETE`.
    - `POST`: supports `{ token, scope: 'shop' | 'global' }` AND RFC-8058 form body `List-Unsubscribe=One-Click`.
      - When `scope === 'global'`: writes `(ring.currentVersion, computePhoneHmac(e164, ring.currentVersion))` into `global_wa_suppressions` with `reason = 'unsubscribe_global'`, `source = 'web_unsubscribe'`. Also sets `marketing_opt_in = 0, wa_suppressed_at = now` on the shop row.

12. **`POST /:slug/data-request`** (authenticated via pass cookie/token, recovery link, or Staff-PIN + CSRF-guarded; SQL rate limit `3/hr/IP`, `3/24h/phone`):
    - Accepts `requestType: 'access' | 'correction' | 'erasure' | 'nomination'`, optional `details`, optional encrypted `nomineeName` + `nomineeContact` (minimal fields only).
    - Persists `data_requests` row with `sla_ack_due_at = now + 48h`, `sla_resolve_due_at = now + 30d`. Returns `{ ok: true, ticketId, ackHours: 48, resolveDays: 30 }`.

13. **`POST /:slug/wa-link-tap`**: logs honest `wa_link_taps` (`wa_link_type`, `created_at`) — never sets `joinedWa` or `marketing_opt_in`.

### 4.5 `apps/api/src/routes/cashier.ts` — Exact Changes

- **`GET /me`**: include `verticalType`, `verticalLabel`, `unitLabel`, `defaultLocale`, `billPresets`, `counterDefaultMode`, `rushStampOnlyDefault`, `minHoursBetweenStreakPunches`, `planTier`, `rotatingLobbyQrEnabled`.
- **`GET /search` & `POST /lookup`**:
  - Always include `phoneLast4` (`phone.slice(-4)` for real phones, `'WA'` for legacy `wa_*`).
  - Collision tie-breakers: `maskedName` (`${name.slice(0,1)}***`), `planTier`, `lastCheckInAt`. **Never** return raw 10-digit phone to Staff PIN.
- **`GET /recent`**:
  - Compute `todayCollectedInr` **only** when `normalizeRole(req.session!.role) === 'cafe_owner'`. **Strip/omit `todayCollectedInr` completely** for `role === 'cashier'`!
  - Return `anomalyAlerts` strictly for `cafe_owner`.
- **`POST /stamp`**:
  - Log `staff_pin_id = req.session!.staffPinId || req.session!.role`.
  - On first real Staff-PIN action for a customer (`has_staff_stamp = 0`), set `has_staff_stamp = 1`, `phone_verified_method = 'staff_pin'`, `wa_marketing_eligible = 1` (if `is_minor_vpc === 0`).
  - **Gym `12h` streak cooldown** (`cafe.vertical_type === 'gym'`): reject duplicate streak punch within `min_hours_between_streak_punches` (default `12h`) OR same IST calendar day with HTTP `409`, code `STREAK_COOLDOWN_ACTIVE`, message `"Already checked in today · 1 streak punch/day"`.
  - **Staff-PIN anomaly audit**: count stamps for `staff_pin_id` in last `60 min` and last `24h`. If `hourlyCount > 40` OR `dailyCount > 3 * rolling7dMedian`, insert `owner_alerts` row (`severity = 'warn'`, `code = 'STAFF_STAMP_ANOMALY'`).
- **`POST /redeem`**:
  - Atomic `UPDATE qr_passes SET status = 'redeemed', redeemed_at = ? WHERE id = ? AND cafe_id = ? AND status = 'active'` (and primary customer update `WHERE id = ? AND cafe_id = ? AND coupon_redeemed_at IS NULL`).
  - Log `staff_pin_id`.
  - Flip `has_staff_stamp = 1`, `wa_marketing_eligible = 1` (if `is_minor_vpc === 0`).
  - Optional Gym `extendMonths: z.enum(['1', '3', '12']).optional()`: validate preset binding (`1→₹1,500`, `3→₹4,000`, `12→₹12,000` when provided) and atomically extend `membership_expiry_date` from `max(today, currentExpiry)`.
- **`POST /handoff-token`**:
  - Generates `raw = crypto.randomBytes(24).toString('base64url')`, stores `token_hash = SHA-256(raw)`, `expires_at = now + 5m`, `source = 'cashier_handoff'`, `issued_by_pin_id = staffPinId`.
  - Returns `{ handoffUrl: `${PUBLIC_WEB_ORIGIN}/p/${slug}?recoveryToken=${raw}`, expiresInSeconds: 300 }`.

### 4.6 `apps/api/src/routes/webhooks.ts` & `services/whatsappGateway.ts` — Gate 2 Safety

- **Automated Meta webhook failed-send reversal** (`POST /api/webhooks/meta`): on `statuses[].status === 'failed'`, look up `message_logs` by `provider_message_id` idempotently (`status != 'FAILED_REFUNDED'`), call `refundCreditAtomic()`, update `message_logs.status = 'FAILED_REFUNDED'`, and record `errorCode`/`errorDetail` (48h manual reconciliation backup only).
- **Inbound WhatsApp message handlers**:
  - `'HI'` / `'VERIFY <slug>'`: sets `phone_verified_method = 'inbound_wa'`, sets `wa_marketing_eligible = 1` **ONLY if `marketing_opt_in = 1` and `age_confirmed_18_plus = 1` and `is_minor_vpc = 0`**, **NEVER** flips `marketing_opt_in` to `1`!
  - `'PASS <slug>'`: mints 15-min single-use SHA-256-hashed `recovery_tokens` row (`₹0` Meta customer-service window; enabled on `free_survival` too!) and replies with `https://<host>/p/${slug}?recoveryToken=${raw}`.
  - `'STOP'` / `'BAND'` / `'रोको'`: sets `marketing_opt_in = 0, wa_suppressed_at = now` for that shop.
  - `'STOP ALL'` / `'UNSUBSCRIBE'` / `'SAB BAND'` / `'सभी बंद'`: writes `(ring.currentVersion, computePhoneHmac(e164, ring.currentVersion))` to `global_wa_suppressions` (`reason = 'stop_all'`, `source = 'wa_inbound'`).

---

## 5. Database Migrations (`apps/api/src/db/client.ts` + PG Parity)

### 5.1 New Tables (Idempotent SQLite DDL — Mirror in `supabase/` for Postgres)

```sql
-- 1. Rotation-Safe Global WhatsApp Suppression Table (DPDP Rules 2025 Rule 6)
-- NO unsalted SHA-256! Stores server-peppered HMAC-SHA256(pepper[v], e164_phone).
CREATE TABLE IF NOT EXISTS global_wa_suppressions (
  pepper_version INTEGER NOT NULL DEFAULT 1,
  phone_hmac TEXT NOT NULL,
  suppressed_at TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('stop_all', 'unsubscribe_global', 'abuse')),
  source TEXT NOT NULL,
  PRIMARY KEY (pepper_version, phone_hmac)
);

-- 2. Persistent SQL Rate Limiter (replaces in-memory ipSignupTracker Map)
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (bucket_key, window_start)
);

-- 3. 24-Hour Idempotency-Key Deduplication (POST /signup & sensitive mutations)
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT NOT NULL,
  route TEXT NOT NULL,
  cafe_id TEXT NOT NULL,
  response_status INTEGER NOT NULL,
  response_json TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (key, route, cafe_id)
);

-- 4. Single-Use SHA-256 Hashed Recovery Tokens (15m WA magic link / 5m Staff-PIN handoff QR)
CREATE TABLE IF NOT EXISTS recovery_tokens (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL CHECK (source IN ('wa_magic_link', 'cashier_handoff')),
  issued_by_pin_id TEXT,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL
);

-- 5. DPDP §11–§14 Data Requests (48h ack / 30d resolution SLA; encrypted minimal nominee)
CREATE TABLE IF NOT EXISTS data_requests (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL CHECK (request_type IN ('access', 'correction', 'erasure', 'nomination')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved', 'rejected')),
  details TEXT,
  nominee_name_enc TEXT,
  nominee_contact_enc TEXT,
  auth_method TEXT NOT NULL CHECK (auth_method IN ('pass_session', 'wa_magic_link', 'staff_pin_desk')),
  sla_ack_due_at TEXT NOT NULL,
  sla_resolve_due_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT
);

-- 6. Owner Anomaly Alerts (Staff-PIN >40 stamps/hr or >3x 7d rolling median)
CREATE TABLE IF NOT EXISTS owner_alerts (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  staff_pin_id TEXT,
  code TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'warn',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  dismissed_at TEXT
);

-- 7. Honest WhatsApp Channel/Group Link Taps (never logged as "joined")
CREATE TABLE IF NOT EXISTS wa_link_taps (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
  wa_link_type TEXT NOT NULL CHECK (wa_link_type IN ('channel', 'group')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_recovery_tokens_expires ON recovery_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_idempotency_expires ON idempotency_keys(expires_at);
CREATE INDEX IF NOT EXISTS idx_data_requests_cafe ON data_requests(cafe_id, status);
CREATE INDEX IF NOT EXISTS idx_owner_alerts_cafe ON owner_alerts(cafe_id, dismissed_at);
CREATE INDEX IF NOT EXISTS idx_customers_hmac ON customers(pepper_version, phone_hmac);
```

### 5.2 Idempotent Column Migrations (`safeAddColumn` in `initSchema`)

```ts
// cafes (multi-vertical & Free Survival GP tracker)
safeAddColumn('cafes', 'vertical_type', "TEXT NOT NULL DEFAULT 'cafe'");
safeAddColumn('cafes', 'vertical_label', "TEXT NOT NULL DEFAULT 'shop'");
safeAddColumn('cafes', 'singular_item_label', "TEXT NOT NULL DEFAULT 'item'");
safeAddColumn('cafes', 'member_label', "TEXT NOT NULL DEFAULT 'guest'");
safeAddColumn('cafes', 'unit_label', "TEXT NOT NULL DEFAULT 'stamps'");
safeAddColumn('cafes', 'default_locale', "TEXT NOT NULL DEFAULT 'hi'");
safeAddColumn('cafes', 'bill_presets_json', 'TEXT');
safeAddColumn('cafes', 'counter_default_mode', "TEXT NOT NULL DEFAULT 'scan'");
safeAddColumn('cafes', 'rush_stamp_only_default', 'INTEGER NOT NULL DEFAULT 1');
safeAddColumn('cafes', 'min_hours_between_streak_punches', 'INTEGER NOT NULL DEFAULT 12');
safeAddColumn('cafes', 'rotating_lobby_qr_enabled', 'INTEGER NOT NULL DEFAULT 0');
safeAddColumn('cafes', 'avg_bill_inr', 'INTEGER NOT NULL DEFAULT 60');
safeAddColumn('cafes', 'gross_margin_pct', 'INTEGER NOT NULL DEFAULT 40');
safeAddColumn('cafes', 'perk_cogs_inr', 'INTEGER NOT NULL DEFAULT 4');

// customers (DPDP consent, 4-path eligibility, minor lock, HMAC rotation, Gym, CSV audit)
safeAddColumn('customers', 'age_confirmed_18_plus', 'INTEGER NOT NULL DEFAULT 0');
safeAddColumn('customers', 'marketing_opt_in', 'INTEGER NOT NULL DEFAULT 0');
safeAddColumn('customers', 'marketing_opt_in_at', 'TEXT');
safeAddColumn('customers', 'notice_version', "TEXT NOT NULL DEFAULT 'dpdp-v1.1'");
safeAddColumn('customers', 'notice_locale', "TEXT NOT NULL DEFAULT 'en'");
safeAddColumn('customers', 'phone_verified_method', "TEXT NOT NULL DEFAULT 'none'");
safeAddColumn('customers', 'has_staff_stamp', 'INTEGER NOT NULL DEFAULT 0');
safeAddColumn('customers', 'wa_marketing_eligible', 'INTEGER NOT NULL DEFAULT 0');
safeAddColumn('customers', 'is_minor_vpc', 'INTEGER NOT NULL DEFAULT 0');
safeAddColumn('customers', 'pepper_version', 'INTEGER NOT NULL DEFAULT 1');
safeAddColumn('customers', 'phone_hmac', 'TEXT');
safeAddColumn('customers', 'plan_tier', 'TEXT');
safeAddColumn('customers', 'membership_expiry_date', 'TEXT');
safeAddColumn('customers', 'last_check_in_at', 'TEXT');
safeAddColumn('customers', 'last_streak_punch_at', 'TEXT');
safeAddColumn('customers', 'consent_basis', 'TEXT'); // 'explicit_wa_opt_in' | 'contractual_utility_only'
safeAddColumn('customers', 'import_source', 'TEXT');
safeAddColumn('customers', 'attested_by_owner_id', 'TEXT');
safeAddColumn('customers', 'attested_at', 'TEXT');
safeAddColumn('customers', 'proof_ref', 'TEXT');
safeAddColumn('customers', 'parent_name_enc', 'TEXT');
safeAddColumn('customers', 'parent_contact_enc', 'TEXT');
safeAddColumn('customers', 'vpc_verified_by', 'TEXT');
safeAddColumn('customers', 'vpc_date', 'TEXT');
safeAddColumn('customers', 'archived_at', 'TEXT');

// redemptions (Staff-PIN audit)
safeAddColumn('redemptions', 'staff_pin_id', 'TEXT');
```

### 5.3 Mandatory Rotation-Safe `v1 → v2` Tuple Lookup SQL Guard

> **CRITICAL:** Use this exact predicate on **EVERY** outbound paid Marketing send (`BIRTHDAY`, `WINBACK_30D`, `ABSENT_14D`, `PROMO_CAMPAIGN`, Selective Picker). **NEVER** write `g.pepper_version = customers.pepper_version` or version-less `g.phone_hmac = customers.phone_hmac` — both silently bypass `STOP ALL` opt-outs during pepper rotation!

```sql
-- Compute in Node via getActiveSuppressionTuples(toE164Indian(customer.phone)):
--   :vCurr    = active pepper version (e.g. 2)
--   :hmacCurr = HMAC-SHA256(WA_SUPPRESSION_PEPPER_V2, e164_phone)
--   :vPrev    = previous retained pepper version (e.g. 1; repeat :vCurr/:hmacCurr if none active)
--   :hmacPrev = HMAC-SHA256(WA_SUPPRESSION_PEPPER_V1, e164_phone)
SELECT c.id, c.name, c.phone, c.coupon_code
FROM customers c
WHERE c.cafe_id = :cafeId
  AND c.archived_at IS NULL
  AND c.wa_marketing_eligible = 1
  AND c.marketing_opt_in = 1
  AND c.age_confirmed_18_plus = 1
  AND c.is_minor_vpc = 0
  AND c.wa_suppressed_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM global_wa_suppressions g
    WHERE (g.pepper_version, g.phone_hmac) IN ((:vCurr, :hmacCurr), (:vPrev, :hmacPrev))
  );
```

*(Note: write ALL new `STOP ALL` / `unsubscribe_global` suppressions strictly under `:vCurr`.)*

---

## 6. CI Vertical-Noun Lint Gate

Add `scripts/ci-vertical-noun-lint.mjs` and wire it into `package.json` (`"lint:vertical-nouns": "node scripts/ci-vertical-noun-lint.mjs"`) and GitHub Actions CI.

```js
// scripts/ci-vertical-noun-lint.mjs
import fs from 'node:fs';
import path from 'node:path';

const TARGET_FILES = [
  'apps/web/src/pages/CustomerPassPage.tsx',
  'apps/web/src/pages/UnsubscribePage.tsx',
  'apps/web/src/pages/DataRequestPage.tsx',
  'apps/web/src/pages/CashierPage.tsx',
  'apps/web/src/lib/passI18n.ts',
  'apps/web/src/lib/savePassPhoto.ts',
  'apps/api/src/routes/public.ts',
  'apps/api/src/routes/cashier.ts',
];

// Hard-banned vertical nouns inside guest-facing strings, JSX text, error messages, & consent copy
const BANNED_RE = /\b(cafe|coffee|chai|mithai|samosa)\b/i;

// Exact technical DB identifiers allowed until column rename migration
const ALLOWED_IDENTIFIERS = [
  'cafe_id',
  'cafeId',
  'cafeMeta',
  'cafeSlug',
  'cafe_owner',
  'cafe_channels',
  'cafe_quotas',
  'cafe_tables',
  'CAFE=',      // legacy QR parser backwards-compat
  'CAFE_NOT_FOUND',
  'CAFE_SUSPENDED',
];

let violations = 0;

for (const rel of TARGET_FILES) {
  const abs = path.resolve(process.cwd(), rel);
  if (!fs.existsSync(abs)) continue;
  const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;
    let scrubbed = line;
    for (const allow of ALLOWED_IDENTIFIERS) {
      scrubbed = scrubbed.split(allow).join('');
    }
    // Check quoted strings & JSX text nodes for hardcoded vertical nouns
    const match = scrubbed.match(BANNED_RE);
    if (match) {
      console.error(`VIOLATION ${rel}:${idx + 1} -> hardcoded vertical noun "${match[0]}": ${trimmed}`);
      violations += 1;
    }
  });
}

if (violations > 0) {
  console.error(`\nVertical-noun lint failed with ${violations} violation(s). Use {verticalLabel} / {shopName} / {unitLabel} instead.`);
  process.exit(1);
}
console.log('Vertical-noun lint passed (0 hardcoded cafe/coffee/chai/mithai/samosa literals in shared UI/routes).');
```

```yaml
# .github/workflows/ci-v43-gates.yml
name: TableBack V4.3 Gates
on: [pull_request, push]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: node scripts/ci-vertical-noun-lint.mjs
      - run: npm run build
      - run: npm --workspace apps/api run test
      - run: npx playwright test e2e/customer-pass-v43.spec.ts
```

---

## 7. Pre-UPI QA, Regression Tests & Gate 1–3 Checklist

### 7.1 Mandatory Vitest Security & Regression Suite (`apps/api/tests/v43-security-regression.test.ts`)

```ts
// Summary of required assertions (ALL must pass before Gate 1 merges)
import { describe, it, expect } from 'vitest';
import { computePhoneHmac, toE164Indian, getActiveSuppressionTuples } from '../src/lib/phoneHmac.js';

describe('V4.3 Security & Anti-Abuse Regression Suite', () => {
  it('blocks outbound Marketing send on v2 after STOP ALL recorded under v1', () => {
    // 1. Insert global_wa_suppressions row with pepper_version = 1, phone_hmac = HMAC(v1, +919820112233)
    // 2. Rotate active env pepper to WA_SUPPRESSION_PEPPER_VERSION = 2 (prev = 1)
    // 3. Create eligible customer on pepper_version = 2 with identical phone
    // 4. Execute outbound Marketing SQL with tuple IN ((:vCurr, :hmacCurr), (:vPrev, :hmacPrev))
    // 5. Assert customer row is EXCLUDED (length === 0)
  });

  it('returns 401 on legacy GET /api/public/:slug/pass/:phone and ignores ?name=', async () => {
    // Assert HTTP 401; assert no passToken / couponCode / unsubscribeToken minted
  });

  it('returns uniform neutral HTTP 200 recovery_options on duplicate POST /signup without overwriting profile', async () => {
    // Assert no duplicate: true, no PII, no couponCode, no passToken, no marketing_opt_in overwrite
  });

  it('blocks outbound paid sends for is_minor_vpc = 1 rows', async () => {
    // Assert excluded by SQL guard even when wa_marketing_eligible = 1 & marketing_opt_in = 1
  });

  it('clears HttpOnly tb_pass_<slug> cookie on POST /api/public/:slug/logout', async () => {
    // Assert Set-Cookie expires/clears tb_pass_<slug>
  });

  it('hashes recoveryToken with SHA-256 at rest and enforces atomic single-use consumption', async () => {
    // Assert raw token not stored; second concurrent consume returns 401
  });

  it('performs zero DB mutation on GET /api/public/:slug/unsubscribe', async () => {
    // Assert marketing_opt_in remains 1 and wa_suppressed_at remains NULL after GET
  });

  it('logs fresh marketing_opt_in_at, notice_version, notice_locale on POST /preferences OFF -> ON', async () => {
    // Assert timestamp strictly newer, version & locale updated
  });

  it('strips todayCollectedInr from GET /api/cashier/recent for Staff PIN role', async () => {
    // Assert 'todayCollectedInr' in res.body === false for role === 'cashier'
  });

  it('dedupes repeated POST /signup with identical Idempotency-Key within 24h', async () => {
    // Assert identical response payload & single customers row created
  });

  it('triggers owner_alerts anomaly when Staff PIN exceeds 40 stamps/hr', async () => {
    // Assert alert row created with code = 'STAFF_STAMP_ANOMALY'
  });

  it('enforces 12h Gym streak cooldown returning 409 STREAK_COOLDOWN_ACTIVE', async () => {
    // Assert calm message 'Already checked in today · 1 streak punch/day'
  });

  it('exempts owner-attested DPDP CSV import from 150/day public QR cap up to 1,000 rows/batch', async () => {
    // Assert 160 CSV rows succeed with consent_basis & audit fields persisted
  });

  it('charges 0 credits on QR signup (QR receipts OFF) and auto-reverses failed Meta webhook status', async () => {
    // Assert tenant_quotas unchanged on signup; failed webhook status flips message_logs to FAILED_REFUNDED and credits +1
  });
});
```

### 7.2 Playwright + `@axe-core/playwright` Slow-4G Mobile Spec (`e2e/customer-pass-v43.spec.ts`)

Run against both **`360×560`** and **`360×640`** viewports with Chrome DevTools Slow-4G throttling (`1.6 Mbps` down, `750 kbps` up, `150ms` RTT):

1. **Bundle & LCP Gate**: assert initial `/p/:slug` JS gzip `< 120 KB`, `LCP < 2.2s`, `CLS === 0`, zero `PeekingCardBuddy` / `h-36` hero banner on Stage 1.
2. **Header Collision Gate**: load `"IronPulse Fitness"` (`en`) and `"Vikram Sweets"` (`hi`) at `360px`; assert `header.height === 56`, `{shopName}` `scrollWidth <= clientWidth`, locale button `>=48px` height, popover rows `>=48px`.
3. **Worst-Case Offer + Numeric Keyboard Open**: 60-char 2-line `offerTitle` + `minBill` pill + `validDays` pill + 2 chips + 80-char `offerFinePrint`; focus mobile input; verify CTA stays reachable (1-flick max, not occluded by sticky element).
4. **Unbundled DPDP & Zero OTP Default**: verify Row A and Row B both start **unchecked**, submit succeeds with Row B unchecked, zero OTP wall, zero mid-form `window.open()`.
5. **Accessibility (`axe-core`)**: zero WCAG 2.2 AA contrast violations, zero controls `<48px` height, zero text `<15px` (except `14px` `"Powered by TableBack"` footer), Privacy drawer trigger `>=48px`.
6. **Stage 3 Fit & Birthday Grid**: verify `pb-[calc(88px+env(safe-area-inset-bottom))]` keeps WhatsApp card, preferences toggle, and `"Request data deletion"` above the sticky `"Save pass photo"` button; verify 3×4 Birthday Month pills all `>=48px` and no `<input type="date">`.
7. **In-App WebView PNG Preview**: emulate WhatsApp UA (`Mozilla/5.0 ... WhatsApp/2.24`), click `"Save pass photo"`, assert inline PNG preview modal opens with `>=48px` Close button, decode canvas/image check confirming zero 10-digit mobile number printed.
8. **`AbortError`-Silent Share**: mock `navigator.share` rejecting with `new DOMException('cancel', 'AbortError')`; assert zero error toast and zero false `"Saved!"` toast.
9. **URL Scrub & Offline Cache Retention**: navigate with `?recoveryToken=...`, assert `window.location.search` immediately stripped; intercept `GET /api/public/:slug/pass` returning `500`, then `404`, then abort timeout — assert cached pass stays visible with `"Offline copy · last synced"` pill and `Retry` button.
10. **WhatsApp Channel vs Group Allowlist**: verify `https://whatsapp.com/channel/abc123` renders green `"Number hidden from followers"` badge, `https://chat.whatsapp.com/xyz` renders amber warning, `https://whatsapp.com/channel/` and `https://bit.ly/foo` silently hide the card.

### 7.3 Final Gate 1–3 Pre-UPI Sign-Off Checklist

- [ ] **Gate 1 — Code Merge, Security & Mobile QA (Before ANY real guest scan)**
  - [ ] All V4.3 changes merged: `CustomerPassPage.tsx`, `CashierPage.tsx`, `UnsubscribePage.tsx`, `DataRequestPage.tsx`, `guestForm.ts`, `verticals.ts`, `phoneHmac.ts`, `public.ts`, `cashier.ts`, `webhooks.ts`, `db/client.ts`
  - [ ] Composite PK `(pepper_version, phone_hmac)` on `global_wa_suppressions` + rotation-safe tuple lookup SQL live
  - [ ] `SETUP_FEE_INR = 0`, Selective Customer Picker + permanent 25-msg pack (`₹33.75` base / `₹39.83` incl. 18% GST), Days 1–7 5-msg cap + pre-GST early-unlock toggle live
  - [ ] `node scripts/ci-vertical-noun-lint.mjs` exits `0`
  - [ ] Vitest security & regression suite passes (incl. rolling `v1 → v2` pepper-rotation `STOP ALL` test)
  - [ ] Playwright + axe-core `360×560` & `360×640` Slow-4G passes (`<120 KB` gzip, `LCP <2.2s`, WebView PNG preview, `AbortError`-silent share, offline cache retention)
  - [ ] Live Sweets & Namkeen demo sandbox URL published (`[30, 50, 100, 140, 250, 500]`, `phoneLast4` on all redemptions, `🌐 हिन्दी ▾` default)
  - [ ] `TableBack.apk v3.0` SHA-256 checksum published

- [ ] **Gate 2 — Live Meta Cost Safety (Before wallet/auto-send)**
  - [ ] QR-scan welcome receipts verified **OFF** (`0` credits / `₹0` wallet)
  - [ ] Automated Meta webhook failed-send reversal verified live (`48h` manual backup only)
  - [ ] Single locked optional OTP / Utility rate verified at **`₹0.35/msg base` (`₹0.413/msg` incl. 18% GST)** across all screens & wallet packs (`50u`, `100u`, `250u`)

- [ ] **Gate 3 — Razorpay KYC, Rule 4 Pages & Written CA RCM/GST Sign-Off (Before `₹1` UPI)**
  - [ ] Written CA certification under CGST §24(iii) / IGST §5(3) (Meta Ireland, Render, Netlify) locks **EXACTLY ONE** fixed GST price, confirmed SAC (`998314` / `998315` / `998319`), and wallet top-up GST timing (advance receipt voucher vs tax invoice) — **zero dual "OR" templates live**
  - [ ] All entity placeholders replaced with verified values (`[LEGAL_ENTITY_NAME]`, `[CIN/LLPIN]`, `[REGISTERED_ADDRESS]`, `[SUPPORT_PHONE]`, `[SUPPORT_EMAIL]`, `[WORKING_HOURS]`, `[GRIEVANCE_OFFICER_NAME/EMAIL/PHONE]`)
  - [ ] 6 non-login-gated HTTPS pages live: About/Contact, Terms & Conditions (incl. voluntary-termination `₹0.00`-fee 100% pro-rata refund & equal uncapped negligence indemnity on `₹0` Survival), Privacy Policy, Refund & Cancellation, Digital Delivery Policy, Pricing
  - [ ] Pre-Launch Staging Banner kept visible until every Gate 1–3 checkbox above is checked off

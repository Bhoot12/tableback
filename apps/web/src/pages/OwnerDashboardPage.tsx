import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';
import {
  Home,
  ScanLine,
  Users,
  Gift,
  Receipt,
  LogOut,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Camera,
  CameraOff,
  Download,
  Search,
  Calendar,
  ExternalLink,
  Printer,
  Copy,
  Check,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import {
  apiFetch,
  ApiError,
  csvUrl,
  formatInr,
  formatShortDate,
  getSessionSlug,
  getToken,
  setToken,
} from '../lib/api';

type DashTab = 'home' | 'redeem' | 'customers' | 'offers' | 'billing';

interface OverviewResponse {
  cafe: {
    id: string;
    slug: string;
    name: string;
    city: string;
    plan_tier: 'starter' | 'growth' | 'pro';
    plan_status: string;
    plan_expires_at: string;
    welcome_offer_title: string;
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
  upcomingBirthdays: Array<{ id: string; name: string; phone: string; birthday: string; daysAway: number }>;
  recentRedemptions: Array<{ couponCode: string; billAmount: number; customerName: string; createdAt: string }>;
}

interface CustomerItem {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  birthday: string | null;
  optIn: number;
  unsubscribedAt: string | null;
  couponCode: string;
  couponRedeemedAt: string | null;
  totalVisits: number;
  createdAt: string;
}

interface CouponLookup {
  code: string;
  customerName: string;
  phoneMasked: string;
  offerTitle: string;
  discountType: 'percent' | 'flat' | 'free_item';
  discountValue: number;
  minBill: number;
  isExpired?: boolean;
  alreadyRedeemed: boolean;
  redeemedAt: string | null;
}

interface PlanConfig {
  tier: 'test' | 'starter' | 'growth' | 'pro';
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  emailCap: number;
  smsCap: number;
}

interface PaymentRow {
  id: string;
  invoiceNumber: string;
  kind: string;
  planTier: string | null;
  months: number;
  amountInr: number;
  method: string;
  status: string;
  utrNumber: string | null;
  createdAt: string;
}

interface OutboxRow {
  id: string;
  automationType: string;
  channel: string;
  recipient: string;
  status: string;
  reason: string | null;
  createdAt: string;
}

const NAV_ITEMS: Array<{ id: DashTab; label: string; icon: LucideIcon }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'redeem', label: 'Redeem', icon: ScanLine },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'offers', label: 'Offers & Festivals', icon: Gift },
  { id: 'billing', label: 'Billing & Quotas', icon: Receipt },
];

function extractCode(raw: string): string {
  const up = raw.trim().toUpperCase();
  if (up.includes('CODE=')) return up.split('CODE=')[1].split('&')[0].trim();
  return up.replace(/\s+/g, '');
}

function nextMonthResetLabel(): string {
  const d = new Date();
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  return next.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const OwnerDashboardPage: React.FC = () => {
  const { slug: paramSlug } = useParams();
  const navigate = useNavigate();

  const [authed, setAuthed] = useState(() => Boolean(getToken('owner')));
  const [loginSlug, setLoginSlug] = useState(paramSlug || getSessionSlug('owner') || '');
  const [loginPin, setLoginPin] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<DashTab>('home');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [overviewError, setOverviewError] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedQr, setCopiedQr] = useState(false);

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    window.setTimeout(() => setToast(null), 3200);
  };

  const loadOverview = async () => {
    setOverviewError('');
    try {
      const res = await apiFetch<OverviewResponse>('/api/owner/overview?range=30', { scope: 'owner' });
      setOverview(res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToken('owner', null);
        setAuthed(false);
      } else {
        setOverviewError(err instanceof ApiError ? err.message : 'Could not load dashboard.');
      }
    }
  };

  useEffect(() => {
    if (authed) loadOverview();
  }, [authed, tab]);

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiFetch<{ token: string; session: { slug: string; name: string } }>(
        '/api/auth/cafe-login',
        {
          method: 'POST',
          body: JSON.stringify({ slug: loginSlug.trim().toLowerCase(), role: 'owner', pin: loginPin }),
        }
      );
      setToken('owner', res.token, res.session.slug, res.session.name);
      setAuthed(true);
      setLoginPin('');
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Invalid cafe handle or PIN.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setToken('owner', null);
    setAuthed(false);
    navigate('/');
  };

  if (!authed) {
    return (
      <div className="paper-grain flex min-h-screen items-center justify-center bg-[#FAF7F2] px-5 text-[#1F1A17]">
        <div className="tb-card w-full max-w-sm p-7 sm:p-8">
          <BrandLogo size="sm" subtext="Owner Counter" />
          <h1 className="font-display mt-6 text-2xl font-semibold">Owner sign in</h1>
          <p className="mt-1 text-xs text-[#6B6056]">
            Enter your cafe handle and Owner PIN to manage passes, quotas, and billing.
          </p>

          {authError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B24334]/25 bg-[#FAECEA] px-3 py-2.5 text-xs text-[#B24334]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleOwnerLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Cafe handle</label>
              <input
                className="tb-input"
                placeholder="e.g. roast-and-grain"
                value={loginSlug}
                onChange={(e) => setLoginSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Owner PIN</label>
              <input
                type="password"
                inputMode="numeric"
                className="tb-input tabular-nums"
                placeholder="4–8 digits"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                required
              />
            </div>
            <button type="submit" disabled={authBusy} className="tb-btn-primary w-full py-3 text-sm">
              {authBusy ? 'Signing in…' : 'Open dashboard'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#6B6056]">
            New cafe?{' '}
            <Link to="/" className="font-medium text-[#966F2F] hover:underline">
              Create account on home page
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const qrUrl = overview ? `${window.location.origin}/q/${overview.cafe.slug}` : '';

  const copyQrUrl = async () => {
    if (!qrUrl) return;
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopiedQr(true);
      window.setTimeout(() => setCopiedQr(false), 1800);
    } catch {
      flash('Could not copy link — select it manually.', 'err');
    }
  };

  return (
    <div className="paper-grain min-h-screen bg-[#FAF7F2] pb-20 text-[#1F1A17] lg:flex lg:pb-0">
      {/* Desktop Calm Sidebar (5 items) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[#E6DFD3] lg:bg-white lg:px-5 lg:py-6">
        <div>
          <Link to="/" className="inline-block">
            <BrandLogo size="sm" subtext={overview?.cafe.name || 'Owner Dashboard'} />
          </Link>

          <nav className="mt-8 space-y-1" aria-label="Owner navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                    active
                      ? 'bg-[#F7F1E3] text-[#1F1A17]'
                      : 'text-[#6B6056] hover:bg-[#FAF7F2] hover:text-[#1F1A17]'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] ${active ? 'text-[#B58A42]' : 'text-[#6B6056]'}`}
                    strokeWidth={1.75}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#E6DFD3] pt-4">
          {overview && (
            <Link
              to={`/q/${overview.cafe.slug}`}
              target="_blank"
              className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#1F1A17] transition hover:bg-[#F3EEE5]"
            >
              <span>Guest QR page</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#6B6056]" strokeWidth={1.75} />
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#6B6056] transition hover:bg-[#FAECEA] hover:text-[#B24334]"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        {/* Mobile Top Bar */}
        <header className="flex items-center justify-between border-b border-[#E6DFD3] bg-white px-5 py-3.5 lg:hidden">
          <BrandLogo size="sm" subtext={overview?.cafe.name} />
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-2 text-[#6B6056] hover:bg-[#F3EEE5]"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        <main className="mx-auto max-w-5xl px-5 py-6 sm:px-8 sm:py-8">
          {toast && (
            <div
              className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
                toast.type === 'ok'
                  ? 'border-[#2D6A4F]/25 bg-[#EAF3EE] text-[#2D6A4F]'
                  : 'border-[#B24334]/25 bg-[#FAECEA] text-[#B24334]'
              }`}
            >
              {toast.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              )}
              <span>{toast.text}</span>
            </div>
          )}

          {overviewError && (
            <div className="mb-5 rounded-xl border border-[#B24334]/25 bg-[#FAECEA] p-4 text-sm text-[#B24334]">
              {overviewError}
            </div>
          )}

          {tab === 'home' && (
            <HomeTab
              overview={overview}
              qrUrl={qrUrl}
              copiedQr={copiedQr}
              onCopyQr={copyQrUrl}
              onRedeemClick={() => setTab('redeem')}
              onBillingClick={() => setTab('billing')}
              onOffersClick={() => setTab('offers')}
              onFlash={flash}
            />
          )}
          {tab === 'redeem' && <RedeemTab onRedeemed={loadOverview} onFlash={flash} />}
          {tab === 'customers' && <CustomersTab onFlash={flash} />}
          {tab === 'offers' && (
            <OffersFestivalsTab cafeName={overview?.cafe.name || 'Your Cafe'} onFlash={flash} />
          )}
          {tab === 'billing' && (
            <BillingQuotasTab overview={overview} onUpdated={loadOverview} onFlash={flash} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav Bar (5 items, one-handed) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#E6DFD3] bg-white px-1 py-2 lg:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium transition ${
                active ? 'text-[#966F2F]' : 'text-[#6B6056]'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2 : 1.75} />
              <span className="truncate">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

/* ---------------- HOME TAB ---------------- */
const HomeTab: React.FC<{
  overview: OverviewResponse | null;
  qrUrl: string;
  copiedQr: boolean;
  onCopyQr: () => void;
  onRedeemClick: () => void;
  onBillingClick: () => void;
  onOffersClick: () => void;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ overview, qrUrl, copiedQr, onCopyQr, onRedeemClick, onBillingClick, onOffersClick, onFlash }) => {
  const [dryRunResult, setDryRunResult] = useState<{ eligibleCount: number; sendDateIST: string } | null>(null);
  const [dryRunBusy, setDryRunBusy] = useState(false);

  if (!overview) {
    return (
      <div className="space-y-5">
        <div className="h-24 animate-pulse rounded-2xl bg-[#F3EEE5]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#F3EEE5]" />
          ))}
        </div>
        <div className="h-52 animate-pulse rounded-2xl bg-[#F3EEE5]" />
      </div>
    );
  }

  const credits = overview.credits;
  const resetDate = nextMonthResetLabel();

  const quotaBars = [
    {
      label: 'WhatsApp Marketing',
      remaining: credits?.waMarketingRemaining ?? 0,
      cap: Math.max(1, credits?.waMarketingCap ?? 200),
      rawCap: credits?.waMarketingCap ?? 0,
    },
    {
      label: 'WhatsApp Utility',
      remaining: credits?.waUtilityRemaining ?? 0,
      cap: Math.max(1, credits?.waUtilityCap ?? 300),
      rawCap: credits?.waUtilityCap ?? 0,
    },
    {
      label: 'Brevo Email',
      remaining: credits?.emailRemaining ?? 0,
      cap: Math.max(1, credits?.emailCap ?? 500),
      rawCap: credits?.emailCap ?? 0,
    },
    {
      label: 'SMS',
      remaining: credits?.smsRemaining ?? 0,
      cap: Math.max(1, credits?.smsCap ?? 0),
      rawCap: credits?.smsCap ?? 0,
    },
  ];

  const runBirthdayDryRun = async () => {
    setDryRunBusy(true);
    try {
      const res = await apiFetch<{ eligibleCount: number; sendDateIST: string }>(
        '/api/owner/automations/dry-run',
        { method: 'POST', scope: 'owner', body: JSON.stringify({}) }
      );
      setDryRunResult(res);
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Preview failed.', 'err');
    } finally {
      setDryRunBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Quick Action */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1F1A17]">
            {overview.cafe.name}
          </h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            {overview.cafe.city} · {overview.cafe.plan_tier.charAt(0).toUpperCase() + overview.cafe.plan_tier.slice(1)} plan
            {overview.quota.isExpired
              ? ' (expired)'
              : ` · ${overview.quota.daysUntilExpiry} days left`}
          </p>
        </div>
        <button
          type="button"
          onClick={onRedeemClick}
          className="tb-btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:w-auto"
        >
          <ScanLine className="h-4 w-4" strokeWidth={1.75} />
          Redeem a Pass
        </button>
      </div>

      {/* Max 3 Calm KPI Numerals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="tb-card p-6">
          <p className="text-xs font-medium text-[#6B6056]">Today’s QR scans</p>
          <p className="font-display tabular-nums mt-2 text-4xl font-semibold text-[#1F1A17]">
            {overview.kpis.todayScans.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="tb-card p-6">
          <p className="text-xs font-medium text-[#6B6056]">Redeemed this month</p>
          <p className="font-display tabular-nums mt-2 text-4xl font-semibold text-[#1F1A17]">
            {overview.kpis.redeemedThisMonth.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="tb-card p-6">
          <p className="text-xs font-medium text-[#6B6056]">Est. repeat visits</p>
          <p className="font-display tabular-nums mt-2 text-4xl font-semibold text-[#1F1A17]">
            {overview.kpis.estRepeatVisits.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Horizontal Prepaid Quota Bars + Compact Counter QR */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="tb-card p-6 lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-[#1F1A17]">Prepaid message quotas</h2>
            <p className="text-xs text-[#6B6056]">Next monthly reset: {resetDate}</p>
          </div>
          <div className="mt-5 space-y-4">
            {quotaBars.map((q) => {
              const pct = q.rawCap > 0 ? Math.min(100, Math.round((q.remaining / q.cap) * 100)) : 0;
              const low = q.rawCap > 0 && pct <= 20;
              return (
                <div key={q.label}>
                  <div className="mb-1.5 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-[#1F1A17]">{q.label}</span>
                    <span className={`tabular-nums text-xs font-semibold ${low ? 'text-[#B26A27]' : 'text-[#6B6056]'}`}>
                      {q.rawCap === 0
                        ? '0 included'
                        : `${q.remaining.toLocaleString('en-IN')} left of ${q.rawCap.toLocaleString('en-IN')}`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EEE5]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        low ? 'bg-[#B26A27]' : q.rawCap === 0 ? 'bg-[#D8CEBF]' : 'bg-[#2D6A4F]'
                      }`}
                      style={{ width: `${q.rawCap === 0 ? 0 : pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onBillingClick}
              className="text-xs font-semibold text-[#966F2F] hover:underline"
            >
              Manage plan &amp; top-ups
            </button>
          </div>
        </div>

        {/* Counter QR quick share */}
        <div className="tb-card flex flex-col items-center justify-between p-6 text-center lg:col-span-4">
          <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3">
            {qrUrl && <QRCodeSVG value={qrUrl} size={116} fgColor="#1F1A17" bgColor="#FAF7F2" />}
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-[#1F1A17]">Counter QR link</p>
            <p className="mt-0.5 truncate text-xs text-[#6B6056]">/q/{overview.cafe.slug}</p>
          </div>
          <div className="mt-4 flex w-full gap-2">
            <button
              type="button"
              onClick={onCopyQr}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-xs font-medium text-[#1F1A17] hover:border-[#B58A42]"
            >
              {copiedQr ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" strokeWidth={1.75} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
              {copiedQr ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-xs font-medium text-[#1F1A17] hover:border-[#B58A42]"
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
              Print
            </button>
          </div>
        </div>
      </div>

      {/* ONE Compact "Up Next" Strip */}
      <div className="tb-inset flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#B58A42]" strokeWidth={1.75} />
          <div className="text-sm">
            <p className="font-semibold text-[#1F1A17]">
              Up next: {overview.upcomingBirthdays.length} birthday
              {overview.upcomingBirthdays.length === 1 ? '' : 's'} in the next 7 days
            </p>
            <p className="mt-0.5 text-xs text-[#6B6056]">
              {!overview.smsConfigured
                ? 'SMS needs DLT setup on the platform side. WhatsApp and email run normally.'
                : dryRunResult
                  ? `Dry-run for ${dryRunResult.sendDateIST}: ${dryRunResult.eligibleCount} message(s) queued.`
                  : 'Run a quick dry-run to preview today’s scheduled sends without spending credits.'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={dryRunBusy}
            onClick={runBirthdayDryRun}
            className="rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
          >
            {dryRunBusy ? 'Checking…' : 'Dry-run preview'}
          </button>
          <button
            type="button"
            onClick={onOffersClick}
            className="text-xs font-medium text-[#966F2F] hover:underline"
          >
            Edit copy
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- REDEEM TAB ---------------- */
const RedeemTab: React.FC<{
  onRedeemed: () => void;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ onRedeemed, onFlash }) => {
  const [codeInput, setCodeInput] = useState('');
  const [lookup, setLookup] = useState<CouponLookup | null>(null);
  const [lookupErr, setLookupErr] = useState('');
  const [billAmount, setBillAmount] = useState('500');
  const [busy, setBusy] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraErr, setCameraErr] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const performLookup = async (raw: string) => {
    const clean = extractCode(raw);
    if (clean.length < 3) {
      setLookupErr('Enter the pass code shown on the guest’s phone.');
      return;
    }
    setLookupErr('');
    setLookup(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ coupon: CouponLookup }>(
        `/api/cashier/lookup/${encodeURIComponent(clean)}`,
        { scope: 'owner' }
      );
      setLookup(res.coupon);
      setCodeInput(res.coupon.code);
      stopCamera();
    } catch (err) {
      setLookupErr(
        err instanceof ApiError
          ? err.status === 404
            ? 'Code not found for this cafe. Check for typos or confirm the guest scanned your QR.'
            : err.message
          : 'Could not verify code.'
      );
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setCameraErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
        const scan = () => {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (!video || !canvas || !streamRef.current) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(img.data, img.width, img.height);
              if (decoded?.data) {
                performLookup(decoded.data);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(scan);
        };
        rafRef.current = requestAnimationFrame(scan);
      }, 150);
    } catch {
      setCameraErr('Camera access denied. Use the manual code box below.');
    }
  };

  const handleRedeem = async () => {
    if (!lookup) return;
    setBusy(true);
    try {
      await apiFetch('/api/cashier/redeem', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ code: lookup.code, billAmount: Number(billAmount) || 0, addStamp: true }),
      });
      onFlash(`Redeemed ${lookup.code} for ${lookup.customerName}.`);
      setLookup({ ...lookup, alreadyRedeemed: true, redeemedAt: new Date().toISOString() });
      onRedeemed();
    } catch (err) {
      setLookupErr(err instanceof ApiError ? err.message : 'Redemption failed.');
    } finally {
      setBusy(false);
    }
  };

  const isInvalid = lookup && (lookup.alreadyRedeemed || lookup.isExpired);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Redeem a pass</h1>
        <p className="mt-1 text-sm text-[#6B6056]">
          Scan the guest’s QR code or enter the pass code below.
        </p>
      </div>

      {/* Camera Scanner */}
      <div className="tb-card p-5">
        {cameraActive ? (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#1F1A17]">
              <video ref={videoRef} playsInline muted className="h-60 w-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
            </div>
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6DFD3] bg-white py-2.5 text-sm font-medium text-[#1F1A17]"
            >
              <CameraOff className="h-4 w-4" strokeWidth={1.75} />
              Close camera
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={startCamera}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] py-3.5 text-sm font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
          >
            <Camera className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
            Open QR camera scanner
          </button>
        )}
        {cameraErr && <p className="mt-2.5 text-xs text-[#B24334]">{cameraErr}</p>}

        {/* Big Manual Code Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLookup(codeInput);
          }}
          className="mt-5 space-y-3 border-t border-[#E6DFD3] pt-5"
        >
          <label className="block text-xs font-medium text-[#6B6056]">Or enter code manually</label>
          <div className="flex gap-2">
            <input
              className="tb-input tabular-nums text-center text-xl font-semibold uppercase tracking-[0.14em]"
              placeholder="ROA-123"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            />
            <button type="submit" disabled={busy} className="tb-btn-espresso shrink-0 px-5 text-sm">
              Check
            </button>
          </div>
        </form>
      </div>

      {/* Feedback Banner */}
      {lookupErr && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#B24334]/25 bg-[#FAECEA] p-5 text-[#B24334]">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} />
          <div>
            <p className="text-sm font-semibold">Cannot redeem</p>
            <p className="mt-0.5 text-xs">{lookupErr}</p>
          </div>
        </div>
      )}

      {lookup && (
        <div
          className={`rounded-2xl border p-6 ${
            isInvalid
              ? 'border-[#B24334]/25 bg-[#FAECEA]'
              : 'border-[#2D6A4F]/25 bg-[#EAF3EE]'
          }`}
        >
          <div className="flex items-start gap-3">
            {isInvalid ? (
              <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#B24334]" strokeWidth={1.75} />
            ) : (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#2D6A4F]" strokeWidth={1.75} />
            )}
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold ${isInvalid ? 'text-[#B24334]' : 'text-[#2D6A4F]'}`}>
                {lookup.alreadyRedeemed
                  ? 'Already used'
                  : lookup.isExpired
                    ? 'Expired pass'
                    : 'Valid — ready to redeem'}
              </p>
              <p className="font-display mt-1 text-2xl font-semibold text-[#1F1A17]">
                {lookup.offerTitle}
              </p>
              <p className="mt-1 text-xs text-[#6B6056]">
                {lookup.customerName} ({lookup.phoneMasked}) · Code {lookup.code}
                {lookup.minBill > 0 ? ` · Min bill ${formatInr(lookup.minBill)}` : ''}
              </p>
            </div>
          </div>

          {!isInvalid && (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                type="number"
                min="0"
                className="tb-input tabular-nums sm:w-44"
                placeholder="Bill ₹"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                aria-label="Bill amount in rupees"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleRedeem}
                className="flex-1 rounded-xl bg-[#2D6A4F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#24553F] disabled:opacity-60"
              >
                {busy ? 'Marking…' : 'Valid — Mark Redeemed'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- CUSTOMERS TAB ---------------- */
const CustomersTab: React.FC<{ onFlash: (msg: string, type?: 'ok' | 'err') => void }> = ({ onFlash }) => {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'bday_month' | 'unused' | 'redeemed'>('all');

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (query.trim()) qs.set('q', query.trim());
      if (filter !== 'all') qs.set('filter', filter);
      const res = await apiFetch<{ customers: CustomerItem[] }>(
        `/api/owner/customers?${qs.toString()}`,
        { scope: 'owner' }
      );
      setCustomers(res.customers);
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not load customers.', 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(load, 200);
    return () => window.clearTimeout(t);
  }, [query, filter]);

  const exportCsv = async () => {
    try {
      const token = getToken('owner');
      const res = await fetch(csvUrl('/api/owner/customers/export.csv'), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tableback-customers.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      onFlash('Could not export CSV right now.', 'err');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Customers</h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            {customers.length.toLocaleString('en-IN')} guest{customers.length === 1 ? '' : 's'} shown
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-xs font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
          Export CSV
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8276]" strokeWidth={1.75} />
          <input
            className="tb-input pl-10"
            placeholder="Search by name, mobile, or code"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'bday_month', label: 'Birthday month' },
            { id: 'unused', label: 'Pass unused' },
            { id: 'redeemed', label: 'Redeemed' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as typeof filter)}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                filter === f.id
                  ? 'border-[#B58A42] bg-[#F7F1E3] text-[#1F1A17]'
                  : 'border-[#E6DFD3] bg-white text-[#6B6056] hover:text-[#1F1A17]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="tb-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-xs font-medium text-[#6B6056]">
                <th className="px-5 py-3">Guest</th>
                <th className="px-5 py-3">Mobile</th>
                <th className="px-5 py-3">Birthday</th>
                <th className="px-5 py-3">Pass code</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Visits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#6B6056]">
                    Loading customers…
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-[#6B6056]">
                    No guests match yet. Share your counter QR to collect your first scan.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const optedIn = c.optIn === 1 && !c.unsubscribedAt;
                  return (
                    <tr key={c.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#1F1A17]">{c.name}</p>
                        {c.email && <p className="text-xs text-[#6B6056]">{c.email}</p>}
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-[#6B6056]">+91 {c.phone}</td>
                      <td className="tabular-nums px-5 py-3.5 text-[#6B6056]">{c.birthday || '—'}</td>
                      <td className="tabular-nums px-5 py-3.5 font-medium text-[#1F1A17]">
                        {c.couponCode}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            optedIn
                              ? 'bg-[#EAF3EE] text-[#2D6A4F]'
                              : 'bg-[#F3EEE5] text-[#6B6056]'
                          }`}
                        >
                          {optedIn ? 'Opted in' : 'Opted out'}
                        </span>
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right font-medium text-[#1F1A17]">
                        {c.totalVisits || 1}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ---------------- OFFERS & FESTIVALS TAB ---------------- */
const OffersFestivalsTab: React.FC<{
  cafeName: string;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ cafeName, onFlash }) => {
  const [discountType, setDiscountType] = useState<'percent' | 'flat' | 'free_item'>('percent');
  const [discountValue, setDiscountValue] = useState(20);
  const [customLabel, setCustomLabel] = useState('Free dessert on your next visit');
  const [minBill, setMinBill] = useState(0);
  const [validDays, setValidDays] = useState(30);

  const [bday7Enabled, setBday7Enabled] = useState(true);
  const [bday7Template, setBday7Template] = useState('Your birthday is coming up, {{name}}! Celebrate at {{cafe}} with code {{code}}.');
  const [bday0Enabled, setBday0Enabled] = useState(true);
  const [bday0Template, setBday0Template] = useState('Happy Birthday {{name}}! Enjoy a treat on us at {{cafe}} today. Show code {{code}}.');

  const [festivals, setFestivals] = useState<Array<{ id: string; name: string; mmdd: string; messageTemplate: string }>>([]);
  const [selectedFests, setSelectedFests] = useState<string[]>([]);
  const [previewChannel, setPreviewChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch<{ offer: { discountType: 'percent' | 'flat' | 'free_item'; discountValue: number; welcomeOfferTitle: string; minBill: number; validDays: number } }>('/api/owner/offers', { scope: 'owner' }),
      apiFetch<{ automations: { bday7Enabled: boolean; bday7Template: string; bday0Enabled: boolean; bday0Template: string } }>('/api/owner/automations', { scope: 'owner' }),
      apiFetch<{ available: typeof festivals; selected: string[] }>('/api/owner/festivals', { scope: 'owner' }),
    ])
      .then(([o, a, f]) => {
        setDiscountType(o.offer.discountType || 'percent');
        setDiscountValue(o.offer.discountValue ?? 20);
        if (o.offer.discountType === 'free_item') setCustomLabel(o.offer.welcomeOfferTitle);
        setMinBill(o.offer.minBill ?? 0);
        setValidDays(o.offer.validDays ?? 30);
        setBday7Enabled(Boolean(a.automations.bday7Enabled));
        if (a.automations.bday7Template) setBday7Template(a.automations.bday7Template);
        setBday0Enabled(Boolean(a.automations.bday0Enabled));
        if (a.automations.bday0Template) setBday0Template(a.automations.bday0Template);
        setFestivals(f.available || []);
        setSelectedFests(f.selected || []);
      })
      .catch(() => onFlash('Could not load saved offer settings.', 'err'));
  }, []);

  const toggleFest = (id: string) => {
    setSelectedFests((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        apiFetch('/api/owner/offers', {
          method: 'PATCH',
          scope: 'owner',
          body: JSON.stringify({
            discountType,
            discountValue: Number(discountValue) || 0,
            customLabel,
            minBill: Number(minBill) || 0,
            audience: 'all',
            validDays: Number(validDays) || 30,
          }),
        }),
        apiFetch('/api/owner/automations', {
          method: 'PATCH',
          scope: 'owner',
          body: JSON.stringify({
            bday7Enabled,
            bday7Template,
            bday0Enabled,
            bday0Template,
          }),
        }),
        apiFetch('/api/owner/festivals', {
          method: 'PUT',
          scope: 'owner',
          body: JSON.stringify({ selected: selectedFests }),
        }),
      ]);
      onFlash('Offers, birthday wishes, and festival toggles saved.');
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Save failed.', 'err');
    } finally {
      setSaving(false);
    }
  };

  const sampleText = bday0Template
    .replace(/\{\{name\}\}/g, 'Ananya')
    .replace(/\{\{cafe\}\}/g, cafeName)
    .replace(/\{\{code\}\}/g, 'TBK-482');

  const offerPreview =
    discountType === 'percent'
      ? `${discountValue}% OFF your next visit`
      : discountType === 'flat'
        ? `${formatInr(discountValue)} OFF your bill`
        : customLabel;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Offers &amp; Festivals</h1>
        <p className="mt-1 text-sm text-[#6B6056]">
          Update your welcome pass, birthday wishes, and Indian festival invites in one place.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="tb-card space-y-6 p-6 lg:col-span-7">
          {/* Welcome Offer */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Welcome QR offer</h2>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'percent', label: '% Off' },
                { id: 'flat', label: 'Flat ₹ Off' },
                { id: 'free_item', label: 'Free item' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDiscountType(opt.id as typeof discountType)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    discountType === opt.id
                      ? 'border-[#B58A42] bg-[#F7F1E3] text-[#1F1A17]'
                      : 'border-[#E6DFD3] bg-white text-[#6B6056]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {discountType === 'free_item' ? (
              <input
                className="tb-input"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Free pastry on your next visit"
              />
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs text-[#6B6056]">
                    {discountType === 'percent' ? 'Percent' : 'Amount ₹'}
                  </span>
                  <input
                    type="number"
                    className="tb-input tabular-nums"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-[#6B6056]">Min bill ₹</span>
                  <input
                    type="number"
                    className="tb-input tabular-nums"
                    value={minBill}
                    onChange={(e) => setMinBill(Number(e.target.value))}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-[#6B6056]">Valid days</span>
                  <input
                    type="number"
                    className="tb-input tabular-nums"
                    value={validDays}
                    onChange={(e) => setValidDays(Number(e.target.value))}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Birthday Copy */}
          <div className="space-y-4 border-t border-[#E6DFD3] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Birthday automation</h2>
            <div className="space-y-2">
              <label className="flex items-center justify-between text-sm font-medium text-[#1F1A17]">
                <span>7 days before birthday</span>
                <input
                  type="checkbox"
                  checked={bday7Enabled}
                  onChange={(e) => setBday7Enabled(e.target.checked)}
                  className="h-4 w-4 accent-[#B58A42]"
                />
              </label>
              <textarea
                rows={2}
                className="tb-input text-sm"
                value={bday7Template}
                onChange={(e) => setBday7Template(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="flex items-center justify-between text-sm font-medium text-[#1F1A17]">
                <span>On birthday</span>
                <input
                  type="checkbox"
                  checked={bday0Enabled}
                  onChange={(e) => setBday0Enabled(e.target.checked)}
                  className="h-4 w-4 accent-[#B58A42]"
                />
              </label>
              <textarea
                rows={2}
                className="tb-input text-sm"
                value={bday0Template}
                onChange={(e) => setBday0Template(e.target.value)}
              />
            </div>
          </div>

          {/* Festival Toggles */}
          <div className="space-y-3 border-t border-[#E6DFD3] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Indian festivals</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {festivals.map((f) => {
                const active = selectedFests.includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleFest(f.id)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                      active
                        ? 'border-[#2D6A4F] bg-[#EAF3EE] text-[#2D6A4F]'
                        : 'border-[#E6DFD3] bg-white text-[#6B6056]'
                    }`}
                  >
                    <span>{f.name}</span>
                    <span className="tabular-nums opacity-80">{f.mmdd}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" disabled={saving} className="tb-btn-primary w-full py-3 text-sm">
            {saving ? 'Saving changes…' : 'Save offers & schedule'}
          </button>
        </form>

        {/* Live Phone-Frame Preview */}
        <div className="lg:col-span-5">
          <div className="tb-card sticky top-6 p-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-[#1F1A17]">Guest message preview</p>
              <div className="flex rounded-lg bg-[#F3EEE5] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewChannel('whatsapp')}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    previewChannel === 'whatsapp' ? 'bg-white text-[#1F1A17]' : 'text-[#6B6056]'
                  }`}
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewChannel('email')}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    previewChannel === 'email' ? 'bg-white text-[#1F1A17]' : 'text-[#6B6056]'
                  }`}
                >
                  Email
                </button>
              </div>
            </div>

            <div className="mx-auto max-w-[290px] rounded-[28px] border-[5px] border-[#1F1A17] bg-[#FAF7F2] p-4">
              <div className="mx-auto mb-4 h-1 w-14 rounded-full bg-[#D8CEBF]" />
              {previewChannel === 'whatsapp' ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-[#E6DFD3] pb-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2D6A4F] text-[10px] font-semibold text-white">
                      {cafeName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#1F1A17]">{cafeName}</p>
                      <p className="text-[10px] text-[#6B6056]">Verified business template</p>
                    </div>
                  </div>
                  <div className="rounded-2xl rounded-tl-sm border border-[#E6DFD3] bg-white p-3.5 text-xs leading-relaxed text-[#1F1A17]">
                    <p>{sampleText}</p>
                    <p className="mt-2 font-semibold text-[#966F2F]">{offerPreview}</p>
                    <p className="mt-2 text-[10px] text-[#6B6056]">Reply STOP to opt out</p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E6DFD3] bg-white p-4 text-left">
                  <p className="text-[10px] font-medium text-[#6B6056]">
                    From: {cafeName} via TableBack
                  </p>
                  <p className="font-display mt-1 text-base font-semibold text-[#1F1A17]">
                    A treat from {cafeName}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#6B6056]">{sampleText}</p>
                  <div className="mt-3 rounded-lg bg-[#F7F1E3] px-3 py-2 text-center text-xs font-semibold text-[#966F2F]">
                    {offerPreview}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- BILLING & QUOTAS TAB ---------------- */
const BillingQuotasTab: React.FC<{
  overview: OverviewResponse | null;
  onUpdated: () => void;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ overview, onUpdated, onFlash }) => {
  const [plans, setPlans] = useState<PlanConfig[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [outbox, setOutbox] = useState<OutboxRow[]>([]);
  const [upiId, setUpiId] = useState('tableback@upi');
  const [selectedTier, setSelectedTier] = useState<'test' | 'starter' | 'growth' | 'pro'>('growth');
  const [months, setMonths] = useState<1 | 3>(1);
  const [utr, setUtr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [b, o] = await Promise.all([
        apiFetch<{ plans: PlanConfig[]; payments: PaymentRow[]; upi: { upiId: string } }>('/api/owner/billing', { scope: 'owner' }),
        apiFetch<{ logs: OutboxRow[] }>('/api/owner/outbox', { scope: 'owner' }),
      ]);
      setPlans(b.plans || []);
      setPayments(b.payments || []);
      setUpiId(b.upi?.upiId || 'tableback@upi');
      setOutbox(o.logs || []);
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not load billing.', 'err');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{12}$/.test(utr.trim())) {
      onFlash('Enter the exact 12-digit UPI UTR reference number.', 'err');
      return;
    }
    setBusy(true);
    try {
      await apiFetch('/api/owner/billing/upi-submit', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ kind: 'plan', planTier: selectedTier, months, utrNumber: utr.trim() }),
      });
      setUtr('');
      onFlash('UPI payment submitted. Your plan activates once approved by TableBack.');
      await load();
      onUpdated();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Submission failed.', 'err');
    } finally {
      setBusy(false);
    }
  };

  const triggerRazorpay = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<{ invoiceNumber: string; amountInr: number }>('/api/owner/billing/razorpay/order', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ kind: 'plan', planTier: selectedTier, months }),
      });
      onFlash(`Order ${res.invoiceNumber} created for ${formatInr(res.amountInr)}. Complete checkout to activate.`);
      load();
    } catch (err) {
      onFlash(
        err instanceof ApiError ? err.message : 'Razorpay checkout unavailable — use manual UPI below.',
        'err'
      );
    } finally {
      setBusy(false);
    }
  };

  const activePlan = plans.find((p) => p.tier === selectedTier);
  const baseAmt = (activePlan?.priceMonthlyInr || 1000) * months;
  const setupFee = months >= 3 || selectedTier === 'test' ? 0 : 750;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Billing &amp; Quotas</h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            {overview
              ? `${overview.cafe.plan_tier.toUpperCase()} plan · ${overview.quota.daysUntilExpiry} day(s) remaining in cycle`
              : 'Loading subscription details…'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2 text-xs font-semibold text-[#1F1A17]"
        >
          <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
          Print invoice summary
        </button>
      </div>

      {/* Upgrade / Renew */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="tb-card p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-semibold text-[#1F1A17]">Renew or switch plan</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {plans.map((p) => (
              <button
                key={p.tier}
                type="button"
                onClick={() => setSelectedTier(p.tier)}
                className={`rounded-xl border p-4 text-left transition ${
                  selectedTier === p.tier
                    ? 'border-[#B58A42] bg-[#F7F1E3]'
                    : 'border-[#E6DFD3] bg-white hover:border-[#D8CEBF]'
                }`}
              >
                <p className="text-sm font-semibold text-[#1F1A17]">{p.name}</p>
                <p className="font-display tabular-nums mt-1 text-2xl font-semibold text-[#1F1A17]">
                  {formatInr(p.priceMonthlyInr)}
                </p>
                <p className="tabular-nums mt-1 text-[11px] text-[#6B6056]">
                  {p.waMarketingCap} Mkt · {p.waUtilityCap} Util · {p.emailCap} Email
                </p>
              </button>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setMonths(1)}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
                months === 1 ? 'border-[#1F1A17] bg-[#1F1A17] text-[#FAF7F2]' : 'border-[#E6DFD3] bg-white text-[#6B6056]'
              }`}
            >
              1 month
            </button>
            <button
              type="button"
              onClick={() => setMonths(3)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold ${
                months === 3 ? 'border-[#1F1A17] bg-[#1F1A17] text-[#FAF7F2]' : 'border-[#E6DFD3] bg-white text-[#6B6056]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B58A42]" strokeWidth={1.75} />
              3 months (setup waived)
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#E6DFD3] pt-4 text-sm">
            <span className="text-[#6B6056]">
              Total ({formatInr(baseAmt)} {setupFee > 0 ? `+ ${formatInr(setupFee)} setup` : '· setup waived'})
            </span>
            <span className="font-display tabular-nums text-2xl font-semibold text-[#1F1A17]">
              {formatInr(baseAmt + setupFee)}
            </span>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={triggerRazorpay}
            className="tb-btn-primary mt-4 w-full py-3 text-sm"
          >
            Pay online via Razorpay
          </button>
        </div>

        {/* Manual UPI Submit */}
        <form onSubmit={submitUpi} className="tb-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A17]">Pay by UPI</h2>
            <p className="mt-1 text-xs text-[#6B6056]">
              Send {formatInr(baseAmt + setupFee)} to the UPI ID below, then enter your 12-digit UTR number for verification.
            </p>
            <div className="tb-inset mt-4 px-4 py-3 text-center">
              <p className="text-[11px] text-[#6B6056]">TableBack UPI ID</p>
              <p className="tabular-nums mt-0.5 text-base font-semibold text-[#1F1A17]">{upiId}</p>
            </div>
            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">12-digit UTR number</span>
              <input
                className="tb-input tabular-nums"
                placeholder="432109876543"
                value={utr}
                onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                required
              />
            </label>
          </div>
          <button type="submit" disabled={busy} className="tb-btn-espresso mt-4 w-full py-3 text-sm">
            {busy ? 'Submitting…' : 'Submit UTR for approval'}
          </button>
        </form>
      </div>

      {/* Invoices / Payment History */}
      <div className="tb-card overflow-hidden">
        <div className="border-b border-[#E6DFD3] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Invoice history</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                <th className="px-5 py-2.5 font-medium">Invoice</th>
                <th className="px-5 py-2.5 font-medium">Plan</th>
                <th className="px-5 py-2.5 font-medium">Amount</th>
                <th className="px-5 py-2.5 font-medium">Method</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#6B6056]">
                    No payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="tabular-nums px-5 py-3 font-medium text-[#1F1A17]">{p.invoiceNumber}</td>
                    <td className="px-5 py-3 text-[#6B6056]">{p.planTier || p.kind} ({p.months}m)</td>
                    <td className="tabular-nums px-5 py-3 font-semibold text-[#1F1A17]">{formatInr(p.amountInr)}</td>
                    <td className="px-5 py-3 text-[#6B6056]">{p.method}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-medium ${
                          p.status === 'APPROVED' || p.status === 'PAID'
                            ? 'bg-[#EAF3EE] text-[#2D6A4F]'
                            : p.status === 'REJECTED'
                              ? 'bg-[#FAECEA] text-[#B24334]'
                              : 'bg-[#FBF2E6] text-[#B26A27]'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="tabular-nums px-5 py-3 text-[#6B6056]">{formatShortDate(p.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transparent Send Log */}
      <div className="tb-card overflow-hidden">
        <div className="border-b border-[#E6DFD3] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Recent delivery log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                <th className="px-5 py-2.5 font-medium">Channel</th>
                <th className="px-5 py-2.5 font-medium">Recipient</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 font-medium">Detail</th>
                <th className="px-5 py-2.5 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {outbox.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#6B6056]">
                    No outbound messages logged yet.
                  </td>
                </tr>
              ) : (
                outbox.slice(0, 20).map((m) => (
                  <tr key={m.id}>
                    <td className="px-5 py-3 uppercase text-[#6B6056]">{m.channel}</td>
                    <td className="tabular-nums px-5 py-3 text-[#1F1A17]">{m.recipient}</td>
                    <td className="px-5 py-3 font-medium text-[#1F1A17]">{m.status}</td>
                    <td className="max-w-xs truncate px-5 py-3 text-[#6B6056]">{m.reason || '—'}</td>
                    <td className="tabular-nums px-5 py-3 text-[#6B6056]">{formatShortDate(m.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

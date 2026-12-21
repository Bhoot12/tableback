import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Home,
  Send,
  Users,
  QrCode,
  Settings,
  Menu,
  X,
  Moon,
  Sun,
  MessageCircle,
  Smartphone,
  ArrowRight,
  LogOut,
  Tag,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, getSessionSlug, getToken, setToken } from '../lib/api';
import { CampaignsTab, QRStudioTab } from './owner/OwnerTabsPart1';
import { AutomationsTab, ChannelsTab, BillingTab, CustomersOutboxTab } from './owner/OwnerTabsPart2';
import { OffersTab, SecurityTab } from './owner/OwnerOffersAndSecurity';
import { SetupGuide } from '../components/SetupGuide';

type OwnerTab = 'home' | 'offers' | 'send' | 'customers' | 'qr' | 'settings';
type SettingsSub = 'security' | 'auto' | 'connect' | 'billing' | 'help';

interface OverviewData {
  cafe: {
    slug: string;
    name: string;
    city: string;
    accent_color: string;
    logo_initials: string;
    plan_tier: string;
    autoFallbackEmail: boolean;
  };
  kpis: {
    totalGuests: number;
    optedInGuests: number;
    redeemedCount: number;
    repeatRevenueInr: number;
    tableScansThisWeek: number;
    deliveryHealth: number;
  };
  quota: {
    planTier: string;
    isExpired: boolean;
    daysUntilExpiry: number;
    email: { used: number; totalLimit: number; remaining: number };
    whatsapp: { used: number; totalLimit: number; remaining: number };
    sms: { used: number; totalLimit: number; remaining: number };
  };
  upcomingBirthdays: Array<{ id: string; name: string; phone: string; couponCode: string; daysAway: number }>;
  recentRedemptions: Array<{ couponCode: string; billAmount: number; customerName: string; createdAt: string }>;
}

export const OwnerDashboardPage: React.FC = () => {
  const { slug = 'brewbean' } = useParams();
  const normalizedSlug = slug.toLowerCase();
  const [authed, setAuthed] = useState(
    () => Boolean(getToken('owner')) && getSessionSlug('owner') === normalizedSlug
  );
  const [pin, setPin] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<OwnerTab>('home');
  const [settingsSub, setSettingsSub] = useState<SettingsSub>('security');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [dark, setDark] = useState(false);
  const [overview, setOverview] = useState<OverviewData | null>(null);

  useEffect(() => {
    setAuthed(Boolean(getToken('owner')) && getSessionSlug('owner') === normalizedSlug);
  }, [normalizedSlug]);

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  };

  const loadOverview = () => {
    apiFetch<OverviewData>(`/api/owner/overview?range=30`, { scope: 'owner' })
      .then((res) => setOverview(res))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setToken('owner', null);
          setAuthed(false);
        }
      });
  };

  useEffect(() => {
    if (authed) loadOverview();
  }, [authed, tab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiFetch<{ token: string; session?: { slug: string } }>('/api/auth/cafe-login', {
        method: 'POST',
        body: JSON.stringify({ slug: normalizedSlug, role: 'owner', pin }),
      });
      setToken('owner', res.token, res.session?.slug || normalizedSlug);
      setAuthed(true);
      setPin('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Incorrect PIN');
    }
  };

  const openBilling = () => {
    setSettingsSub('billing');
    setTab('settings');
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="tb-card w-full max-w-sm p-7">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-pine text-sm font-bold text-white">
              TB
            </div>
            <h1 className="font-display text-2xl font-bold text-ink">Owner Login</h1>
            <p className="mt-1 text-xs text-muted">Enter your 4-digit PIN to open your dashboard</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              required
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className="w-full rounded-xl border border-border bg-canvas px-4 py-3 text-center font-mono text-2xl tracking-[0.45em] text-ink outline-none focus:border-pine"
            />
            {authError && <p className="rounded-lg bg-brick-soft px-3 py-2 text-center text-xs text-brick">{authError}</p>}
            <button type="submit" className="h-11 w-full rounded-xl bg-pine text-sm font-bold text-white hover:bg-pine-hover">
              Open My Dashboard
            </button>
          </form>
          <p className="mt-4 text-center text-[11px] text-muted">
            Store handle: <code className="font-mono font-semibold text-ink">{normalizedSlug}</code>
          </p>
          <div className="mt-3 text-center">
            <Link to="/" className="text-xs text-muted hover:text-ink">← Back to Home</Link>
          </div>
        </div>
      </div>
    );
  }

  // Clean 6 simple tabs — zero developer jargon!
  const navItems: Array<{ id: OwnerTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'offers', label: 'Offers', icon: Tag },
    { id: 'send', label: 'Send Offer', icon: Send },
    { id: 'customers', label: 'My Customers', icon: Users },
    { id: 'qr', label: 'QR Code', icon: QrCode },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const bizName = overview?.cafe.name || slug;

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Simple Left Sidebar (Desktop) */}
      <aside className="no-print hidden w-[220px] shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-border px-5">
          <div className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-xs font-bold text-white">
            {overview?.cafe.logo_initials || 'TB'}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-ink">{bizName}</div>
            <div className="text-[11px] capitalize text-muted">{overview?.quota.planTier || 'growth'} plan</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active ? 'bg-pine-soft text-pine font-semibold' : 'text-muted hover:bg-linen hover:text-ink'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-border p-3 text-xs">
          <Link
            to={`/c/${slug}/cashier`}
            className="flex h-9 items-center justify-center rounded-xl border border-border bg-canvas font-semibold text-ink hover:border-pine"
          >
            Counter PIN Mode
          </Link>
          <div className="flex gap-1.5">
            <button
              onClick={toggleDark}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border text-muted hover:text-ink"
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {dark ? 'Light' : 'Dark'}
            </button>
            <button
              onClick={() => {
                setToken('owner', null);
                setAuthed(false);
              }}
              className="flex h-9 flex-1 items-center justify-center gap-1 rounded-xl border border-border text-muted hover:text-brick"
            >
              <LogOut className="h-3.5 w-3.5" /> Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Mobile Header */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
          <div className="truncate font-display text-base font-bold text-ink">{bizName}</div>
          <div className="flex items-center gap-2">
            <button onClick={toggleDark} className="rounded-lg border border-border p-2 text-muted" aria-label="Toggle theme">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button onClick={() => setMobileMenu(!mobileMenu)} className="rounded-lg border border-border p-2">
              {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mobileMenu && (
          <div className="no-print space-y-1 border-b border-border bg-surface p-3 lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setMobileMenu(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  tab === item.id ? 'bg-pine-soft text-pine' : 'text-muted'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </div>
        )}

        <main className="mx-auto w-full max-w-5xl flex-1 p-5 pb-20 lg:p-8">
          {/* HOME TAB — Ultra-simple, readable in 2 seconds */}
          {tab === 'home' && overview && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                    Hello, {bizName}
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    Here is how your customers are coming back.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setTab('qr')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:border-pine"
                  >
                    <QrCode className="h-4 w-4 text-pine" /> Get QR Code
                  </button>
                  <button
                    onClick={() => setTab('send')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-pine px-4 text-xs font-bold text-white hover:bg-pine-hover"
                  >
                    <Send className="h-4 w-4" /> Send an Offer
                  </button>
                </div>
              </div>

              {overview.quota.isExpired && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brick/40 bg-brick-soft px-4 py-3 text-xs text-brick">
                  <span>Your plan has ended. Renew anytime to keep sending messages.</span>
                  <button onClick={openBilling} className="rounded-lg bg-brick px-3 py-1.5 font-bold text-white">
                    Renew Plan
                  </button>
                </div>
              )}

              {/* 3 Big Clear Numbers */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="tb-card p-6">
                  <div className="text-xs font-medium text-muted">Repeat Sales Tracked</div>
                  <div className="font-display mt-2 text-3xl font-bold tabular-nums text-pine">
                    {formatInr(overview.kpis.repeatRevenueInr)}
                  </div>
                  <div className="mt-1 text-xs text-muted">from {overview.kpis.redeemedCount} coupon visits</div>
                </div>
                <div className="tb-card p-6">
                  <div className="text-xs font-medium text-muted">Total Customers Saved</div>
                  <div className="font-display mt-2 text-3xl font-bold tabular-nums text-ink">
                    {overview.kpis.totalGuests}
                  </div>
                  <div className="mt-1 text-xs text-muted">scanned your QR stand</div>
                </div>
                <div className="tb-card p-6">
                  <div className="text-xs font-medium text-muted">Messages Left This Month</div>
                  <div className="font-display mt-2 text-3xl font-bold tabular-nums text-ink">
                    {overview.quota.whatsapp.remaining + overview.quota.email.remaining}
                  </div>
                  <button onClick={openBilling} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-pine hover:underline">
                    {overview.quota.whatsapp.remaining} WhatsApp · {overview.quota.email.remaining} Email →
                  </button>
                </div>
              </div>

              {/* 2 Simple Action Lists */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="tb-panel">
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                      <h2 className="text-sm font-bold text-ink">Birthdays Coming Up</h2>
                      <p className="text-xs text-muted">Tap once to send a warm wish</p>
                    </div>
                  </div>
                  <div className="divide-y divide-border px-5">
                    {overview.upcomingBirthdays.length === 0 ? (
                      <p className="py-6 text-xs text-muted">No birthdays in the next 10 days.</p>
                    ) : (
                      overview.upcomingBirthdays.slice(0, 4).map((b) => (
                        <div key={b.id} className="flex items-center justify-between gap-2 py-3.5 text-xs">
                          <div>
                            <div className="font-semibold text-ink">{b.name}</div>
                            <div className="text-muted">
                              {b.daysAway === 0 ? 'Today!' : `In ${b.daysAway} days`}
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            <a
                              href={`https://wa.me/91${b.phone}?text=${encodeURIComponent(`Happy Birthday ${b.name.split(' ')[0]}! Show ${b.couponCode} at ${bizName} for a special treat.`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-pine px-2.5 text-[11px] font-semibold text-white"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> Wish
                            </a>
                            <a
                              href={`sms:+91${b.phone}?body=${encodeURIComponent(`Happy Birthday ${b.name.split(' ')[0]}! Drop by ${bizName} with ${b.couponCode} for a treat.`)}`}
                              className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-canvas px-2 text-ink"
                              title="Send normal SMS"
                            >
                              <Smartphone className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="tb-panel">
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                      <h2 className="text-sm font-bold text-ink">Latest Visits</h2>
                      <p className="text-xs text-muted">Recent bills redeemed at counter</p>
                    </div>
                    <button onClick={() => setTab('customers')} className="inline-flex items-center gap-1 text-xs font-semibold text-pine hover:underline">
                      See all <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="divide-y divide-border px-5">
                    {overview.recentRedemptions.length === 0 ? (
                      <p className="py-6 text-xs text-muted">No coupons redeemed yet.</p>
                    ) : (
                      overview.recentRedemptions.slice(0, 4).map((r, i) => (
                        <div key={i} className="flex items-center justify-between py-3.5 text-xs">
                          <div>
                            <div className="font-semibold text-ink">{r.customerName}</div>
                            <div className="font-mono text-[10px] text-muted">{r.couponCode}</div>
                          </div>
                          <span className="font-mono text-sm font-bold text-pine">{formatInr(r.billAmount)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'offers' && <OffersTab businessName={bizName} />}
          {tab === 'send' && <CampaignsTab cafeName={bizName} onJumpBilling={openBilling} />}
          {tab === 'customers' && <CustomersOutboxTab />}
          {tab === 'qr' && <QRStudioTab />}

          {tab === 'settings' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">Settings</h2>
                <p className="mt-1 text-sm text-muted">Manage your login &amp; staff PIN, automatic wishes, connected accounts, and plan.</p>
              </div>
              <div className="flex flex-wrap gap-2 border-b border-border pb-3">
                {[
                  { id: 'security', label: 'Login & Staff PIN' },
                  { id: 'auto', label: 'Auto Messages' },
                  { id: 'connect', label: 'Connect WhatsApp / Email' },
                  { id: 'billing', label: 'Plan & Payments' },
                  { id: 'help', label: 'How to Use' },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSettingsSub(s.id as SettingsSub)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                      settingsSub === s.id
                        ? 'bg-ink text-canvas'
                        : 'border border-border bg-surface text-muted hover:text-ink'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              {settingsSub === 'security' && (
                <SecurityTab
                  onSlugChanged={(updatedSlug) => {
                    window.location.href = `/c/${updatedSlug}/owner`;
                  }}
                />
              )}
              {settingsSub === 'auto' && <AutomationsTab />}
              {settingsSub === 'connect' && <ChannelsTab />}
              {settingsSub === 'billing' && <BillingTab />}
              {settingsSub === 'help' && (
                <SetupGuide
                  storageKey={`tb_owner_guide_${slug}`}
                  heading={`Quick Guide for ${bizName}`}
                  subtitle="4 easy steps to get customers coming back automatically."
                  steps={[
                    { id: 's1', title: 'Print your QR Code standee', detail: 'Open QR Code tab and print or save your standee for the billing counter.', actionLabel: 'Open QR Code', onAction: () => setTab('qr') },
                    { id: 's2', title: 'Connect your WhatsApp or Email', detail: 'Use your own WhatsApp Business number or free Brevo email account.', actionLabel: 'Connect Now', onAction: () => setSettingsSub('connect') },
                    { id: 's3', title: 'Give staff your Counter PIN', detail: 'Staff use /c/' + slug + '/cashier (PIN 0000 in demo) to verify coupons without seeing your customer list.' },
                    { id: 's4', title: 'Post your first offer', detail: 'Pick a ready message, add a photo if you like, and tap Send Message.', actionLabel: 'Send Offer', onAction: () => setTab('send') },
                  ]}
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

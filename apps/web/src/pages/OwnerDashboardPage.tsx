import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Home,
  ScanLine,
  Users,
  Gift,
  QrCode,
  Settings,
  LogOut,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  Sparkles,
  Smartphone,
  Copy,
  Check,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { OwnerGuideModal } from '../components/QuickGuideModal';
import {
  apiFetch,
  ApiError,
  getSessionSlug,
  getToken,
  setToken,
} from '../lib/api';
import type { DashTab, OverviewResponse } from './owner/types';
import { OwnerOverviewTab } from './owner/OwnerOverviewTab';
import { OwnerCustomersTab, OwnerRedeemTab } from './owner/OwnerRedeemAndGuests';
import { OwnerMarketingTab } from './owner/OwnerMarketingTabs';
import { OwnerQrStudioTab, OwnerSettingsAndBillingTab } from './owner/OwnerQrAndSettingsTabs';

const NAV_ITEMS: Array<{ id: DashTab; label: string; shortLabel: string; icon: LucideIcon }> = [
  { id: 'home', label: 'Overview', shortLabel: 'Home', icon: Home },
  { id: 'redeem', label: 'Redeem Desk', shortLabel: 'Redeem', icon: ScanLine },
  { id: 'customers', label: 'Guests', shortLabel: 'Guests', icon: Users },
  { id: 'marketing', label: 'Offers & Campaigns', shortLabel: 'Offers', icon: Gift },
  { id: 'qr', label: 'Tables & QR', shortLabel: 'QR', icon: QrCode },
  { id: 'settings', label: 'Branding & Billing', shortLabel: 'Setup', icon: Settings },
];

export const OwnerDashboardPage: React.FC = () => {
  const { slug: paramSlug } = useParams();
  const navigate = useNavigate();
  const normalizedParamSlug = paramSlug?.toLowerCase() || '';

  const [authed, setAuthed] = useState(() => {
    const hasTok = Boolean(getToken('owner'));
    if (!hasTok) return false;
    if (normalizedParamSlug && getSessionSlug('owner') !== normalizedParamSlug) return false;
    return true;
  });

  const [loginSlug, setLoginSlug] = useState(normalizedParamSlug || getSessionSlug('owner') || '');
  const [loginPin, setLoginPin] = useState('');
  const [loginRole, setLoginRole] = useState<'owner' | 'cashier'>('owner');
  const [showPin, setShowPin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<DashTab>('home');
  const [subTab, setSubTab] = useState<string | undefined>(undefined);
  const [guideOpen, setGuideOpen] = useState(false);
  const [range, setRange] = useState<'7' | '30' | '90'>('30');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [overviewError, setOverviewError] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedHandle, setCopiedHandle] = useState(false);

  useEffect(() => {
    if (normalizedParamSlug && getSessionSlug('owner') && getSessionSlug('owner') !== normalizedParamSlug) {
      setAuthed(false);
      setLoginSlug(normalizedParamSlug);
    }
  }, [normalizedParamSlug]);

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    window.setTimeout(() => setToast(null), 3800);
  };

  const loadOverview = async (targetRange = range) => {
    setOverviewError('');
    try {
      const res = await apiFetch<OverviewResponse>(`/api/owner/overview?range=${targetRange}`, { scope: 'owner' });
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
    if (authed) loadOverview(range);
  }, [authed, range]);

  const closeTour = () => {
    setGuideOpen(false);
    try {
      localStorage.setItem('tb_owner_tour_seen', '1');
    } catch {
      // ignore
    }
  };

  const navigateTo = (nextTab: DashTab, nextSub?: string, instant = false) => {
    setTab(nextTab);
    setSubTab(nextSub);
    window.scrollTo({ top: 0, behavior: instant ? 'auto' : 'smooth' });
  };

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiFetch<{ token: string; session: { slug: string; name: string } }>(
        '/api/auth/cafe-login',
        {
          method: 'POST',
          body: JSON.stringify({ slug: loginSlug.trim().toLowerCase(), role: loginRole, pin: loginPin }),
        }
      );
      if (loginRole === 'cashier') {
        setToken('cashier', res.token, res.session.slug, res.session.name);
        setLoginPin('');
        navigate(`/c/${res.session.slug}/cashier`);
        return;
      }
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
      // ignore network error
    }
    setToken('owner', null);
    setAuthed(false);
    navigate('/');
  };

  if (!authed) {
    return (
      <div className="paper-grain flex min-h-screen items-center justify-center bg-[#F6F8F7] px-5 text-[#0D241C]">
        <div className="tb-card w-full max-w-sm overflow-hidden border-[#D7DDD5]">
          <div className="h-1 w-full bg-[#0D241C]" aria-hidden="true" />
          <div className="p-7 sm:p-8">
          <Link to="/">
            <BrandLogo size="sm" subtext="Owner Counter" />
          </Link>
          <h1 className="font-display mt-6 text-2xl font-normal">
            {loginRole === 'owner' ? 'Owner sign in' : 'Staff counter sign in'}
          </h1>
          <p className="mt-1 text-xs text-[#465850]">
            {loginRole === 'owner'
              ? 'Enter your cafe handle and Owner PIN to manage passes, photos, campaigns, and billing.'
              : 'Enter your cafe handle and Staff PIN to verify guest passes and add visit stamps.'}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EEF1EC] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthError('');
                setLoginRole('owner');
              }}
              className={`rounded-lg py-2 transition ${
                loginRole === 'owner' ? 'bg-white text-[#0D241C] shadow-sm' : 'text-[#465850]'
              }`}
            >
              Owner
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthError('');
                setLoginRole('cashier');
              }}
              className={`rounded-lg py-2 transition ${
                loginRole === 'cashier' ? 'bg-white text-[#0D241C] shadow-sm' : 'text-[#465850]'
              }`}
            >
              Staff Counter
            </button>
          </div>

          {authError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#C62828]/25 bg-[#FEECEC] px-3 py-2.5 text-xs text-[#C62828]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleOwnerLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#465850]">Cafe handle</label>
              <input
                className="tb-input"
                placeholder="e.g. your-cafe-name"
                value={loginSlug}
                onChange={(e) => setLoginSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#465850]">
                {loginRole === 'owner' ? 'Owner PIN' : 'Staff PIN'}
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  className="tb-input tabular-nums pr-10"
                  placeholder="4–8 digits"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#465850] hover:text-[#0D241C]"
                  aria-label="Toggle PIN visibility"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={authBusy} className="tb-btn-primary w-full py-3 text-sm">
              {authBusy ? 'Signing in…' : loginRole === 'owner' ? 'Open dashboard' : 'Open Staff Counter'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#465850]">
            New cafe?{' '}
            <Link to="/" className="font-medium text-[#BC3F1E] hover:underline">
              Create account on home page
            </Link>
          </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="paper-grain min-h-screen bg-[#F6F8F7] pb-20 text-[#0D241C] lg:flex lg:pb-0">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[#D7DDD5] lg:bg-white lg:px-5 lg:py-6">
        <div>
          <Link to="/" className="inline-block">
            <BrandLogo size="sm" subtext={overview?.cafe.name || 'Owner Dashboard'} />
          </Link>

          <nav className="mt-7 space-y-1" aria-label="Owner navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tour={`nav-${item.id}`}
                  onClick={() => navigateTo(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                    active
                      ? 'bg-[#FDF0EB] text-[#0D241C]'
                      : 'text-[#465850] hover:bg-[#F6F8F7] hover:text-[#0D241C]'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] ${active ? 'text-[#D94F2A]' : 'text-[#465850]'}`}
                    strokeWidth={1.75}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#D7DDD5] pt-4">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-[#D94F2A]/35 bg-[#FDF0EB] px-3 py-2 text-xs font-semibold text-[#BC3F1E] transition hover:border-[#D94F2A]"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              Interactive Tour
            </span>
          </button>
          {overview && (
            <>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(overview.cafe.slug).catch(() => {});
                  setCopiedHandle(true);
                  setTimeout(() => setCopiedHandle(false), 1800);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[#D7DDD5] bg-[#F6F8F7] px-3 py-2 text-xs text-[#0D241C] transition hover:border-[#D94F2A]"
                title="Copy login handle"
              >
                <span className="truncate">
                  <span className="text-[#465850]">Handle:</span>{' '}
                  <strong className="font-semibold">{overview.cafe.slug}</strong>
                </span>
                {copiedHandle ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#146C43]" strokeWidth={2} />
                ) : (
                  <Copy className="h-3.5 w-3.5 shrink-0 text-[#465850]" strokeWidth={1.75} />
                )}
              </button>
              <Link
                to={`/q/${overview.cafe.slug}`}
                target="_blank"
                className="flex items-center justify-between rounded-xl bg-[#F6F8F7] px-3 py-2 text-xs font-medium text-[#0D241C] transition hover:bg-[#EEF1EC]"
              >
                <span>Guest QR page</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#465850]" strokeWidth={1.75} />
              </Link>
              <Link
                to={`/c/${overview.cafe.slug}/cashier`}
                target="_blank"
                className="flex items-center justify-between rounded-xl bg-[#F6F8F7] px-3 py-2 text-xs font-medium text-[#0D241C] transition hover:bg-[#EEF1EC]"
              >
                <span>Staff Counter Mode</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#465850]" strokeWidth={1.75} />
              </Link>
              <a
                href="/TableBack.apk"
                download
                className="flex items-center justify-between rounded-xl bg-[#F6F8F7] px-3 py-2 text-xs font-medium text-[#0D241C] transition hover:bg-[#EEF1EC]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-[#D94F2A]" strokeWidth={1.75} />
                  Android App (.apk)
                </span>
              </a>
            </>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#465850] transition hover:bg-[#FEECEC] hover:text-[#C62828]"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        {/* Mobile Top Bar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-[#D7DDD5] bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
          <BrandLogo size="sm" subtext={overview?.cafe.name} />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D94F2A]/35 bg-[#FDF0EB] px-2.5 py-1.5 text-xs font-semibold text-[#BC3F1E]"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              Tour
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg p-2 text-[#465850] hover:bg-[#EEF1EC]"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          {toast && (
            <div
              className={`no-print mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
                toast.type === 'ok'
                  ? 'border-[#146C43]/25 bg-[#E8F6EE] text-[#146C43]'
                  : 'border-[#C62828]/25 bg-[#FEECEC] text-[#C62828]'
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
            <div className="no-print mb-5 rounded-xl border border-[#C62828]/25 bg-[#FEECEC] p-4 text-sm text-[#C62828]">
              {overviewError}
            </div>
          )}

          {tab === 'home' && (
            <OwnerOverviewTab
              overview={overview}
              range={range}
              onRangeChange={setRange}
              onNavigate={navigateTo}
              onOpenGuide={() => setGuideOpen(true)}
              onFlash={flash}
            />
          )}
          {tab === 'redeem' && (
            <OwnerRedeemTab
              cafeSlug={overview?.cafe.slug || ''}
              onRedeemed={() => loadOverview(range)}
              onFlash={flash}
            />
          )}
          {tab === 'customers' && <OwnerCustomersTab onFlash={flash} />}
          {tab === 'marketing' && (
            <OwnerMarketingTab
              overview={overview}
              initialSub={subTab}
              onUpdated={() => loadOverview(range)}
              onFlash={flash}
            />
          )}
          {tab === 'qr' && <OwnerQrStudioTab overview={overview} onFlash={flash} />}
          {tab === 'settings' && (
            <OwnerSettingsAndBillingTab
              overview={overview}
              initialSub={subTab}
              onUpdated={() => loadOverview(range)}
              onFlash={flash}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="no-print fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#D7DDD5] bg-white px-1 py-2 lg:hidden"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium transition ${
                active ? 'text-[#BC3F1E]' : 'text-[#465850]'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2 : 1.75} />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <OwnerGuideModal
        open={guideOpen}
        onClose={closeTour}
        onJump={(nextTab, nextSub) => navigateTo(nextTab, nextSub, true)}
      />
    </div>
  );
};

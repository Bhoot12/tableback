import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Menu,
  X,
} from 'lucide-react';
import { CityAutocompleteInput } from '../components/CityAutocompleteInput';
import { apiFetch, ApiError, formatInr, setToken } from '../lib/api';
import {
  FaqSection,
  FinalCtaSection,
  HeroSection,
  LandingFooter,
  TableBackMark,
} from './landing/LandingSections';
import { VideoWalkthroughSection } from './landing/VideoWalkthroughSection';
import {
  EditorialSpreadsSection,
  HonestComparisonSection,
  ProductScreensSection,
  VerticalPlaybooksSection,
} from './landing/EditorialSpreads';
import { VerticalTickerStrip } from './landing/CreativeWidgets';

interface PlanRow {
  tier: 'test' | 'starter' | 'growth' | 'pro';
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  hourlyBurstLimit?: number;
}

const FALLBACK_TIERS: PlanRow[] = [
  { tier: 'starter', name: 'Starter', priceMonthlyInr: 699, waMarketingCap: 50, waUtilityCap: 100, hourlyBurstLimit: 40 },
  { tier: 'growth', name: 'Growth', priceMonthlyInr: 1499, waMarketingCap: 150, waUtilityCap: 250, hourlyBurstLimit: 100 },
  { tier: 'pro', name: 'Pro', priceMonthlyInr: 2999, waMarketingCap: 350, waUtilityCap: 550, hourlyBurstLimit: 250 },
];

const PLAN_FIT: Record<string, string> = {
  starter: 'Independent salons, coffee bars, bakeries, and boutique studios under 25 scans a day.',
  growth: 'Busy restaurants, multi-chair salons, spas, and clinics handling 25 to 60 scans a day.',
  pro: 'High-volume venues, clinics, fitness studios, and retail stores above 60 scans a day.',
};

const NAV_LINKS = [
  { href: '#verticals', label: 'Businesses' },
  { href: '#walkthrough', label: 'Walkthrough' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#product-screens', label: 'Screens' },
  { href: '#plans', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

function previewSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'your-business'
  );
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<PlanRow[]>(FALLBACK_TIERS);
  const [plansLoading, setPlansLoading] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);

  const [authModal, setAuthModal] = useState<'none' | 'signup' | 'login'>('none');
  const [businessName, setBusinessName] = useState('');
  const [city, setCity] = useState('');
  const [ownerPin, setOwnerPin] = useState('');
  const [cashierPin, setCashierPin] = useState('');
  const [offerTitle, setOfferTitle] = useState('20% off your next visit');
  const [waLink, setWaLink] = useState('');
  const [loginSlug, setLoginSlug] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginRole, setLoginRole] = useState<'owner' | 'cashier'>('owner');
  const [showPin, setShowPin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState('');

  const openSignup = () => {
    setMobileNav(false);
    setAuthErr('');
    setAuthModal('signup');
  };

  const openLogin = (role: 'owner' | 'cashier' = 'owner') => {
    setMobileNav(false);
    setAuthErr('');
    setLoginRole(role);
    setAuthModal('login');
  };

  useEffect(() => {
    setPlansLoading(true);
    apiFetch<{ plans: PlanRow[] }>('/api/public/plans')
      .then((res) => {
        const filtered = (res.plans || []).filter((p) => p.tier !== 'test');
        setPlans(filtered.length > 0 ? filtered : FALLBACK_TIERS);
      })
      .catch(() => {
        setPlans(FALLBACK_TIERS);
      })
      .finally(() => setPlansLoading(false));
  }, []);

  useEffect(() => {
    if (authModal === 'none' && !mobileNav) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAuthModal('none');
        setMobileNav(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModal, mobileNav]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    if (businessName.trim().length < 2) {
      setAuthErr('Enter your business name.');
      return;
    }
    if (city.trim().length < 2) {
      setAuthErr('Enter your city or neighbourhood.');
      return;
    }
    if (!/^\d{4,8}$/.test(ownerPin) || !/^\d{4,8}$/.test(cashierPin)) {
      setAuthErr('Both Owner PIN and Staff PIN must be 4 to 8 digits.');
      return;
    }
    if (ownerPin === cashierPin) {
      setAuthErr('Choose a different PIN for staff so owner billing stays private.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await apiFetch<{ token: string; cafe: { slug: string; name: string } }>(
        '/api/auth/register-shop',
        {
          method: 'POST',
          body: JSON.stringify({
            name: businessName.trim(),
            city: city.trim(),
            ownerPin,
            cashierPin,
            welcomeOfferTitle: offerTitle.trim() || '20% off your next visit',
            waCommunityUrl: waLink.trim() || undefined,
          }),
        }
      );
      setToken('owner', res.token, res.cafe.slug, res.cafe.name);
      navigate('/dashboard');
    } catch (err) {
      setAuthErr(err instanceof ApiError ? err.message : 'Could not create your business account right now.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    const slug = loginSlug.trim().toLowerCase();
    if (!slug) {
      setAuthErr('Enter your business handle.');
      return;
    }
    if (!/^\d{4,12}$/.test(loginPin)) {
      setAuthErr('Enter your 4 to 8 digit PIN.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await apiFetch<{ token: string; session: { slug: string; name: string } }>(
        '/api/auth/cafe-login',
        {
          method: 'POST',
          body: JSON.stringify({ slug, role: loginRole, pin: loginPin }),
        }
      );
      setToken(loginRole, res.token, res.session.slug, res.session.name);
      if (loginRole === 'cashier') {
        navigate(`/c/${res.session.slug}/cashier`);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setAuthErr(err instanceof ApiError ? err.message : 'Sign-in failed. Check your handle and PIN.');
    } finally {
      setAuthBusy(false);
    }
  };

  const displayPlans = plans.length > 0 ? plans : FALLBACK_TIERS;

  return (
    <div className="tb-home min-h-screen">
      {/* Sticky Header + Live Reading Progress Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D7DDD5] bg-[#F7F8F6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5 sm:px-8">
          <a href="#product" aria-label="TableBack home" className="shrink-0">
            <TableBackMark size="md" />
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#465850] transition hover:text-[#0D241C]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-5 lg:flex">
            <button
              type="button"
              onClick={() => openLogin('owner')}
              className="text-sm font-semibold text-[#0D241C] transition hover:text-[#D94F2A]"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={openSignup}
              className="home-btn-spruce px-4 py-2 text-sm"
            >
              Create your account
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileNav((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D7DDD5] bg-white text-[#0D241C] transition hover:border-[#0D241C] lg:hidden"
            aria-label={mobileNav ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileNav}
            aria-controls="mobile-nav-panel"
          >
            {mobileNav ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
          </button>
        </div>

        {mobileNav && (
          <nav
            id="mobile-nav-panel"
            aria-label="Mobile navigation"
            className="border-t border-[#D7DDD5] bg-[#F7F8F6] px-6 pb-6 pt-3 lg:hidden"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileNav(false)}
                    className="block rounded-xl px-3 py-2.5 text-[15px] font-medium text-[#0D241C] transition hover:bg-[#EEF1EC]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-[#D7DDD5] pt-4">
              <button
                type="button"
                onClick={() => openLogin('owner')}
                className="home-btn-ghost w-full py-3 text-sm"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={openSignup}
                className="home-btn-spruce w-full py-3 text-sm"
              >
                Create your account
              </button>
            </div>
          </nav>
        )}
      </header>

      <main>
        <HeroSection onSignup={openSignup} />
        <VerticalTickerStrip />
        <VerticalPlaybooksSection onSignup={openSignup} />
        <VideoWalkthroughSection />
        <EditorialSpreadsSection />
        <ProductScreensSection />
        <HonestComparisonSection />

        {/* Pricing Ledger over Porcelain Mineral Linen Backdrop */}
        <section
          id="plans"
          aria-labelledby="plans-heading"
          className="relative scroll-mt-20 overflow-hidden border-t border-[#D7DDD5] bg-[#F7F8F6]"
        >
          <img
            src="/images/v4-bg-mineral-linen.jpg"
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60"
          />

          <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-[13px] font-medium text-[#465850]">
                  Prepaid monthly plans
                </p>
                <h2
                  id="plans-heading"
                  className="font-editorial mt-2 text-3xl font-extrabold leading-[1.08] text-[#0D241C] sm:text-[46px]"
                >
                  Flat pricing. Pay via Razorpay or UPI.
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#465850]">
                  Every plan includes unlimited QR scans, unlimited WhatsApp Community and Channel growth (₹0/msg forever), 3-second Counter Mode, the Android counter APK, and bundled Meta WhatsApp Cloud credits for 1-to-1 birthdays, receipts, and win-backs.
                </p>
              </div>
              <p className="text-[13px] font-medium text-[#465850] md:text-right">
                Switch plans or pause anytime
              </p>
            </div>

            {plansLoading ? (
              <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-96 animate-pulse rounded-2xl bg-[#EEF1EC]" />
                ))}
              </div>
            ) : (
              <div className="mt-12 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
                {displayPlans.map((plan) => {
                  const popular = plan.tier === 'growth';
                  const burstLimit =
                    plan.hourlyBurstLimit ||
                    (plan.tier === 'pro' ? 250 : plan.tier === 'growth' ? 100 : 40);
                  return (
                    <div
                      key={plan.tier}
                      className={`flex flex-col justify-between rounded-2xl bg-white p-7 transition sm:p-8 ${
                        popular
                          ? 'border-2 border-[#0D241C] shadow-[0_24px_56px_-28px_rgba(13,36,28,0.28)]'
                          : 'border border-[#D7DDD5] shadow-[0_14px_36px_-26px_rgba(13,36,28,0.16)]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xl font-bold tracking-tight text-[#0D241C]">
                            {plan.name}
                          </h3>
                          {popular && (
                            <span className="rounded-full bg-[#FDF0EB] px-3 py-1 text-[12px] font-semibold text-[#BC3F1E]">
                              Recommended
                            </span>
                          )}
                        </div>

                        <div className="mt-5 flex items-baseline gap-1.5">
                          <span className="tabular-nums text-4xl font-bold tracking-tight text-[#0D241C]">
                            {formatInr(plan.priceMonthlyInr)}
                          </span>
                          <span className="text-sm text-[#465850]">/ month</span>
                        </div>
                        <p className="mt-3 text-[13px] leading-relaxed text-[#465850]">
                          {PLAN_FIT[plan.tier] || 'Prepaid monthly plan'}
                        </p>

                        <dl className="mt-7 divide-y divide-[#EEF1EC] border-t border-[#D7DDD5] text-sm">
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#465850]">Total WhatsApp msgs</dt>
                            <dd className="tabular-nums font-bold text-[#146C43]">
                              {(plan.waMarketingCap + plan.waUtilityCap).toLocaleString('en-IN')} / mo
                            </dd>
                          </div>
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#465850]">Campaigns</dt>
                            <dd className="tabular-nums font-semibold text-[#0D241C]">
                              {plan.waMarketingCap.toLocaleString('en-IN')} / mo
                            </dd>
                          </div>
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#465850]">Pass receipts</dt>
                            <dd className="tabular-nums font-semibold text-[#0D241C]">
                              {plan.waUtilityCap.toLocaleString('en-IN')} / mo
                            </dd>
                          </div>
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#465850]">Hourly burst limit</dt>
                            <dd className="tabular-nums font-semibold text-[#465850]">
                              {burstLimit.toLocaleString('en-IN')} / hr
                            </dd>
                          </div>
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#465850]">WhatsApp Community growth</dt>
                            <dd className="font-semibold text-[#146C43]">Unlimited (₹0/msg)</dd>
                          </div>
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#465850]">Meta Cloud setup</dt>
                            <dd className="font-semibold text-[#146C43]">Included</dd>
                          </div>
                        </dl>
                      </div>

                      <button
                        type="button"
                        onClick={openSignup}
                        className={`mt-8 w-full py-3 text-sm ${
                          popular ? 'home-btn-primary' : 'home-btn-spruce'
                        }`}
                      >
                        Start with {plan.name}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="mt-8 border-t border-[#D7DDD5] pt-5 text-[13px] text-[#465850]">
              Your WhatsApp Community and Channel stay unlimited and free forever (₹0/msg). Bundled Meta Cloud credits pause strictly at your monthly cap with zero overage bills. Need more 1-to-1 sends? Add instant top-ups anytime: +250 Campaigns (₹549), +600 Campaigns (₹1,199), or +500 Pass Receipts (₹249).
            </p>
          </div>
        </section>

        <FaqSection onSignup={openSignup} />
        <FinalCtaSection onSignup={openSignup} onLogin={() => openLogin('owner')} />
      </main>

      <LandingFooter
        onLoginOwner={() => openLogin('owner')}
        onLoginCashier={() => openLogin('cashier')}
      />

      {/* Multi-Vertical Signup / Login Modal */}
      {authModal !== 'none' && (
        <div
          className="home-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0D241C]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={authModal === 'signup' ? 'Create business account' : 'Sign in to TableBack'}
          onClick={() => setAuthModal('none')}
        >
          <div
            className="home-modal-panel relative w-full max-w-md rounded-2xl border border-[#D7DDD5] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setAuthModal('none')}
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#465850] transition hover:bg-[#EEF1EC] hover:text-[#0D241C]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div className="mb-5 flex gap-6 border-b border-[#D7DDD5] pb-3">
              <button
                type="button"
                onClick={() => {
                  setAuthErr('');
                  setAuthModal('signup');
                }}
                className={`border-b-2 pb-1 text-sm font-semibold transition ${
                  authModal === 'signup'
                    ? 'border-[#D94F2A] text-[#0D241C]'
                    : 'border-transparent text-[#465850] hover:text-[#0D241C]'
                }`}
              >
                New business
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthErr('');
                  setAuthModal('login');
                }}
                className={`border-b-2 pb-1 text-sm font-semibold transition ${
                  authModal === 'login'
                    ? 'border-[#D94F2A] text-[#0D241C]'
                    : 'border-transparent text-[#465850] hover:text-[#0D241C]'
                }`}
              >
                Sign in
              </button>
            </div>

            {authErr && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#B24334]/25 bg-[#FAECEA] px-3.5 py-2.5 text-xs text-[#B24334]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>{authErr}</span>
              </div>
            )}

            {authModal === 'signup' ? (
              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#465850]">
                    Business name
                  </label>
                  <input
                    className="home-input"
                    placeholder="e.g. Studio Kora Salon or Roast & Grain"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    required
                  />
                  {businessName.trim() && (
                    <p className="mt-1 text-[11px] text-[#465850]">
                      Your QR pass link:{' '}
                      <strong className="text-[#BC3F1E]">/q/{previewSlug(businessName)}</strong>
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#465850]">
                    City or neighbourhood
                  </label>
                  <CityAutocompleteInput
                    placeholder="e.g. Indiranagar, Bengaluru"
                    value={city}
                    onChange={setCity}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#465850]">
                    First welcome offer
                  </label>
                  <input
                    className="home-input"
                    placeholder="20% off your next visit"
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#465850]">
                    WhatsApp Channel or Group link{' '}
                    <span className="font-normal text-[#6E8077]">(optional)</span>
                  </label>
                  <input
                    className="home-input text-xs"
                    placeholder="https://whatsapp.com/channel/..."
                    value={waLink}
                    onChange={(e) => setWaLink(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#465850]">
                      Owner PIN
                    </label>
                    <input
                      className="home-input tabular-nums"
                      inputMode="numeric"
                      type={showPin ? 'text' : 'password'}
                      placeholder="4 to 8 digits"
                      value={ownerPin}
                      onChange={(e) => setOwnerPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#465850]">
                      Staff PIN
                    </label>
                    <input
                      className="home-input tabular-nums"
                      inputMode="numeric"
                      type={showPin ? 'text' : 'password'}
                      placeholder="Different PIN"
                      value={cashierPin}
                      onChange={(e) => setCashierPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      required
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#465850]">
                  <input
                    type="checkbox"
                    checked={showPin}
                    onChange={(e) => setShowPin(e.target.checked)}
                    className="accent-[#D94F2A]"
                  />
                  Show PINs while typing
                </label>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="home-btn-primary w-full py-3 text-sm"
                >
                  {authBusy ? 'Creating account...' : 'Create account and open dashboard'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#EEF1EC] p-1">
                  <button
                    type="button"
                    onClick={() => setLoginRole('owner')}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      loginRole === 'owner' ? 'bg-white text-[#0D241C] shadow-sm' : 'text-[#465850]'
                    }`}
                  >
                    Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginRole('cashier')}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      loginRole === 'cashier' ? 'bg-white text-[#0D241C] shadow-sm' : 'text-[#465850]'
                    }`}
                  >
                    Counter staff
                  </button>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#465850]">
                    Business handle
                  </label>
                  <input
                    className="home-input"
                    placeholder="e.g. studio-kora-salon"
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
                      className="home-input tabular-nums pr-10"
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      placeholder="Enter PIN"
                      value={loginPin}
                      onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#465850]"
                      aria-label="Toggle PIN visibility"
                    >
                      {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="home-btn-spruce w-full py-3 text-sm"
                >
                  {authBusy ? 'Signing in...' : 'Sign in'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

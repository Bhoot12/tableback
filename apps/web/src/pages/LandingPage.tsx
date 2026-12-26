import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CityAutocompleteInput } from '../components/CityAutocompleteInput';
import { PeekingCardBuddy } from '../components/PeekingCardBuddy';
import { apiFetch, ApiError, formatInr, setToken } from '../lib/api';
import {
  FaqSection,
  FinalCtaSection,
  HeroSection,
  LandingFooter,
} from './landing/LandingSections';
import { VideoWalkthroughSection } from './landing/VideoWalkthroughSection';
import {
  EditorialSpreadsSection,
  HonestComparisonSection,
  ProductScreensSection,
} from './landing/EditorialSpreads';
import {
  HandwrittenSideNote,
  HospitalityMarquee,
  ScrollReadingBar,
  ScrollReveal,
} from './landing/CreativeWidgets';

interface PlanRow {
  tier: 'test' | 'starter' | 'growth' | 'pro';
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  hourlyBurstLimit?: number;
}

const FALLBACK_TIERS: PlanRow[] = [
  { tier: 'starter', name: 'Starter', priceMonthlyInr: 500, waMarketingCap: 250, waUtilityCap: 500, hourlyBurstLimit: 60 },
  { tier: 'growth', name: 'Growth', priceMonthlyInr: 1000, waMarketingCap: 550, waUtilityCap: 1200, hourlyBurstLimit: 150 },
  { tier: 'pro', name: 'Pro', priceMonthlyInr: 2000, waMarketingCap: 1200, waUtilityCap: 2500, hourlyBurstLimit: 400 },
];

const PLAN_FIT: Record<string, string> = {
  starter: 'Small coffee bars and bakeries under 25 table scans a day.',
  growth: 'Busy neighbourhood cafes handling 25 to 60 scans a day.',
  pro: 'High-volume outlets and multi-floor restaurants above 60 scans a day.',
};

const NAV_LINKS = [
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
      .slice(0, 32) || 'your-cafe'
  );
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<PlanRow[]>(FALLBACK_TIERS);
  const [plansLoading, setPlansLoading] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);

  const [authModal, setAuthModal] = useState<'none' | 'signup' | 'login'>('none');
  const [cafeName, setCafeName] = useState('');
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
    if (cafeName.trim().length < 2) {
      setAuthErr('Enter your cafe name.');
      return;
    }
    if (city.trim().length < 2) {
      setAuthErr('Enter your city or neighbourhood.');
      return;
    }
    if (!/^\d{4,8}$/.test(ownerPin) || !/^\d{4,8}$/.test(cashierPin)) {
      setAuthErr('Both Owner PIN and Counter Staff PIN must be 4 to 8 digits.');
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
            name: cafeName.trim(),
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
      setAuthErr(err instanceof ApiError ? err.message : 'Could not create your cafe account right now.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    const slug = loginSlug.trim().toLowerCase();
    if (!slug) {
      setAuthErr('Enter your cafe handle.');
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
    <div className="min-h-screen bg-[#FBF9F5] text-[#14110E]">
      {/* Sticky Header + Live Reading Progress Bar */}
      <header className="sticky top-0 z-30 border-b border-[#14110E]/10 bg-[#FBF9F5]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5 sm:px-8">
          <a href="#product" aria-label="TableBack home" className="shrink-0">
            <BrandLogo size="md" />
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#5C534A] transition hover:text-[#14110E]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <button
              type="button"
              onClick={() => openLogin('owner')}
              className="text-sm font-semibold text-[#14110E] transition hover:text-[#A5611E]"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={openSignup}
              className="tb-btn-espresso rounded-xl px-4 py-2 text-sm"
            >
              Set up your cafe
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileNav((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#14110E]/15 bg-white text-[#14110E] transition hover:border-[#C87A2B] md:hidden"
            aria-label={mobileNav ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileNav}
            aria-controls="mobile-nav-panel"
          >
            {mobileNav ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
          </button>
        </div>

        <ScrollReadingBar />

        {mobileNav && (
          <nav
            id="mobile-nav-panel"
            aria-label="Mobile navigation"
            className="border-t border-[#14110E]/10 bg-[#FBF9F5] px-6 pb-6 pt-3 md:hidden"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileNav(false)}
                    className="block rounded-xl px-3 py-2.5 text-[15px] font-medium text-[#14110E] transition hover:bg-[#F3EDE3]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-[#14110E]/10 pt-4">
              <button
                type="button"
                onClick={() => openLogin('owner')}
                className="w-full rounded-xl border border-[#14110E]/15 bg-white py-3 text-sm font-semibold text-[#14110E]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={openSignup}
                className="tb-btn-espresso w-full rounded-xl py-3 text-sm"
              >
                Set up your cafe
              </button>
            </div>
          </nav>
        )}
      </header>

      <main>
        <HeroSection onSignup={openSignup} />
        <HospitalityMarquee />
        <VideoWalkthroughSection />
        <EditorialSpreadsSection />
        <ProductScreensSection />
        <HonestComparisonSection />

        {/* Architectural Pricing Section over Generated Sunlit Botanical Plaster Backdrop + Peeking Teddy Cub */}
        <section
          id="plans"
          aria-labelledby="plans-heading"
          className="relative scroll-mt-20 overflow-hidden border-b border-[#14110E]/10 bg-[#FBF9F5]"
        >
          <img
            src="/images/bg-sunlit-plaster.jpg"
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-75"
          />

          <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
            <ScrollReveal>
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div className="max-w-xl">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#A5611E]">
                    Prepaid monthly plans
                  </p>
                  <h2
                    id="plans-heading"
                    className="font-display mt-2 text-3xl font-bold tracking-tight text-[#14110E] sm:text-[42px]"
                  >
                    Flat pricing. Pay via Razorpay or UPI.
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#5C534A]">
                    Every plan includes branded table QR standees, Counter Mode, Android APK, and 100% official Meta WhatsApp Cloud credits — zero extra Meta bills, hard monthly caps, and instant top-ups when you need more.
                  </p>
                </div>
                <HandwrittenSideNote text="Switch or pause anytime!" direction="down-left" />
              </div>
            </ScrollReveal>

            {plansLoading ? (
              <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-96 animate-pulse rounded-2xl bg-[#F3EDE3]" />
                ))}
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 items-end gap-6 md:grid-cols-3">
                {displayPlans.map((plan) => {
                  const popular = plan.tier === 'growth';
                  return (
                    <div key={plan.tier} className="flex flex-col">
                      {/* Cute Peeking Teddy Cub perched right over the Growth tier! */}
                      {popular && (
                        <div className="mx-auto w-60">
                          <PeekingCardBuddy
                            character="bear"
                            mood="happy"
                            bubbleText="Most popular!"
                            className="h-[96px]"
                          />
                        </div>
                      )}

                      <div
                        className={`flex flex-1 flex-col justify-between rounded-2xl border p-7 shadow-[0_24px_55px_-30px_rgba(20,17,14,0.2)] transition sm:p-8 ${
                          popular
                            ? 'border-[#C87A2B] bg-white ring-2 ring-[#C87A2B]/20'
                            : 'border-[#14110E]/10 bg-white/95 backdrop-blur-sm'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-2xl font-bold text-[#14110E]">
                              {plan.name}
                            </h3>
                            {popular && (
                              <span className="rounded-full bg-[#FDF4E8] px-3 py-1 text-xs font-bold text-[#A5611E]">
                                Recommended
                              </span>
                            )}
                          </div>

                          <div className="mt-5 flex items-baseline gap-1.5">
                            <span className="font-display tabular-nums text-4xl font-bold text-[#14110E]">
                              {formatInr(plan.priceMonthlyInr)}
                            </span>
                            <span className="text-sm text-[#5C534A]">/ month</span>
                          </div>
                          <p className="mt-2.5 text-xs leading-relaxed text-[#5C534A]">
                            {PLAN_FIT[plan.tier] || 'Prepaid monthly plan'}
                          </p>

                          <dl className="mt-7 divide-y divide-[#14110E]/10 border-t border-[#14110E]/10 text-sm">
                            <div className="flex items-center justify-between py-3">
                              <dt className="text-[#5C534A]">Total WhatsApp msgs</dt>
                              <dd className="tabular-nums font-bold text-[#1B5E43]">
                                {(plan.waMarketingCap + plan.waUtilityCap).toLocaleString('en-IN')} / mo
                              </dd>
                            </div>
                            <div className="flex items-center justify-between py-3">
                              <dt className="text-[#5C534A]">WhatsApp campaigns</dt>
                              <dd className="tabular-nums font-bold text-[#14110E]">
                                {plan.waMarketingCap.toLocaleString('en-IN')} / mo
                              </dd>
                            </div>
                            <div className="flex items-center justify-between py-3">
                              <dt className="text-[#5C534A]">WhatsApp pass receipts</dt>
                              <dd className="tabular-nums font-bold text-[#14110E]">
                                {plan.waUtilityCap.toLocaleString('en-IN')} / mo
                              </dd>
                            </div>
                            <div className="flex items-center justify-between py-3">
                              <dt className="text-[#5C534A]">Burst safety shield</dt>
                              <dd className="tabular-nums font-semibold text-[#5C534A]">
                                {(plan.hourlyBurstLimit || (plan.tier === 'pro' ? 400 : plan.tier === 'growth' ? 150 : 60)).toLocaleString('en-IN')} / hr
                              </dd>
                            </div>
                            <div className="flex items-center justify-between py-3">
                              <dt className="text-[#5C534A]">Meta Cloud onboarding</dt>
                              <dd className="font-semibold text-[#1B5E43]">Included</dd>
                            </div>
                          </dl>
                        </div>

                        <button
                          type="button"
                          onClick={openSignup}
                          className={`mt-8 w-full rounded-xl py-3 text-sm ${
                            popular ? 'tb-btn-primary' : 'tb-btn-espresso'
                          }`}
                        >
                          Start with {plan.name}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <FaqSection onSignup={openSignup} />
        <FinalCtaSection onSignup={openSignup} onLogin={() => openLogin('owner')} />
      </main>

      <LandingFooter
        onLoginOwner={() => openLogin('owner')}
        onLoginCashier={() => openLogin('cashier')}
      />

      {/* Cafe Signup / Login Modal */}
      {authModal !== 'none' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14110E]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={authModal === 'signup' ? 'Create cafe account' : 'Sign in to TableBack'}
          onClick={() => setAuthModal('none')}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-[#E5DDD0] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setAuthModal('none')}
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#5C534A] transition hover:bg-[#F3EDE3] hover:text-[#14110E]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div className="mb-5 flex gap-5 border-b border-[#E5DDD0] pb-3">
              <button
                type="button"
                onClick={() => {
                  setAuthErr('');
                  setAuthModal('signup');
                }}
                className={`border-b-2 pb-1 text-sm font-semibold transition ${
                  authModal === 'signup'
                    ? 'border-[#C87A2B] text-[#14110E]'
                    : 'border-transparent text-[#5C534A]'
                }`}
              >
                New cafe
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthErr('');
                  setAuthModal('login');
                }}
                className={`border-b-2 pb-1 text-sm font-semibold transition ${
                  authModal === 'login'
                    ? 'border-[#C87A2B] text-[#14110E]'
                    : 'border-transparent text-[#5C534A]'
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
                  <label className="mb-1.5 block text-xs font-medium text-[#5C534A]">Cafe name</label>
                  <input
                    className="tb-input"
                    placeholder="e.g. Third Wave Coffee"
                    value={cafeName}
                    onChange={(e) => setCafeName(e.target.value)}
                    required
                  />
                  {cafeName.trim() && (
                    <p className="mt-1 text-[11px] text-[#5C534A]">
                      Your guest QR link: <strong className="text-[#A5611E]">/q/{previewSlug(cafeName)}</strong>
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5C534A]">City or neighbourhood</label>
                  <CityAutocompleteInput
                    placeholder="e.g. Indiranagar, Bengaluru"
                    value={city}
                    onChange={setCity}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5C534A]">First welcome offer</label>
                  <input
                    className="tb-input"
                    placeholder="20% off your next visit"
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5C534A]">
                    WhatsApp Channel / Group link <span className="font-normal text-[#8E8276]">(optional)</span>
                  </label>
                  <input
                    className="tb-input text-xs"
                    placeholder="https://whatsapp.com/channel/..."
                    value={waLink}
                    onChange={(e) => setWaLink(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5C534A]">Owner PIN</label>
                    <input
                      className="tb-input tabular-nums"
                      inputMode="numeric"
                      type={showPin ? 'text' : 'password'}
                      placeholder="4 to 8 digits"
                      value={ownerPin}
                      onChange={(e) => setOwnerPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5C534A]">Staff PIN</label>
                    <input
                      className="tb-input tabular-nums"
                      inputMode="numeric"
                      type={showPin ? 'text' : 'password'}
                      placeholder="Different PIN"
                      value={cashierPin}
                      onChange={(e) => setCashierPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      required
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#5C534A]">
                  <input type="checkbox" checked={showPin} onChange={(e) => setShowPin(e.target.checked)} className="accent-[#C87A2B]" />
                  Show PINs while typing
                </label>
                <button type="submit" disabled={authBusy} className="tb-btn-primary w-full rounded-xl py-3 text-sm">
                  {authBusy ? 'Creating cafe...' : 'Create Cafe & Open Dashboard'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F3EDE3] p-1">
                  <button
                    type="button"
                    onClick={() => setLoginRole('owner')}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      loginRole === 'owner' ? 'bg-white text-[#14110E] shadow-sm' : 'text-[#5C534A]'
                    }`}
                  >
                    Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginRole('cashier')}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      loginRole === 'cashier' ? 'bg-white text-[#14110E] shadow-sm' : 'text-[#5C534A]'
                    }`}
                  >
                    Counter staff
                  </button>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5C534A]">Cafe handle</label>
                  <input
                    className="tb-input"
                    placeholder="e.g. your-cafe-name"
                    value={loginSlug}
                    onChange={(e) => setLoginSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5C534A]">
                    {loginRole === 'owner' ? 'Owner PIN' : 'Staff PIN'}
                  </label>
                  <div className="relative">
                    <input
                      className="tb-input tabular-nums pr-10"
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
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C534A]"
                      aria-label="Toggle PIN visibility"
                    >
                      {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={authBusy} className="tb-btn-espresso w-full rounded-xl py-3 text-sm">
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

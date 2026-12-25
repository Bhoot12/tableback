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

interface PlanRow {
  tier: 'test' | 'starter' | 'growth' | 'pro';
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  emailCap: number;
  smsCap: number;
}

const FALLBACK_TIERS: PlanRow[] = [
  { tier: 'starter', name: 'Starter', priceMonthlyInr: 500, waMarketingCap: 200, waUtilityCap: 300, emailCap: 500, smsCap: 0 },
  { tier: 'growth', name: 'Growth', priceMonthlyInr: 1000, waMarketingCap: 450, waUtilityCap: 600, emailCap: 1500, smsCap: 0 },
  { tier: 'pro', name: 'Pro', priceMonthlyInr: 2000, waMarketingCap: 1000, waUtilityCap: 1500, emailCap: 3000, smsCap: 0 },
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
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1A17]">
      {/* Crisp Architectural Header */}
      <header className="sticky top-0 z-30 border-b border-[#1F1A17]/10 bg-[#FAF7F2]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5 sm:px-8">
          <a href="#product" aria-label="TableBack home" className="shrink-0">
            <BrandLogo size="md" />
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#5E544B] transition hover:text-[#1F1A17]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <button
              type="button"
              onClick={() => openLogin('owner')}
              className="text-sm font-medium text-[#1F1A17] transition hover:text-[#966F2F]"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={openSignup}
              className="tb-btn-espresso rounded-lg px-4 py-2 text-sm"
            >
              Set up your cafe
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileNav((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#1F1A17]/15 bg-white text-[#1F1A17] transition hover:border-[#B58A42] md:hidden"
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
            className="border-t border-[#1F1A17]/10 bg-[#FAF7F2] px-6 pb-6 pt-3 md:hidden"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileNav(false)}
                    className="block rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#1F1A17] transition hover:bg-[#F3EEE5]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-[#1F1A17]/10 pt-4">
              <button
                type="button"
                onClick={() => openLogin('owner')}
                className="w-full rounded-lg border border-[#1F1A17]/15 bg-white py-3 text-sm font-semibold text-[#1F1A17]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={openSignup}
                className="tb-btn-espresso w-full rounded-lg py-3 text-sm"
              >
                Set up your cafe
              </button>
            </div>
          </nav>
        )}
      </header>

      <main>
        <HeroSection onSignup={openSignup} />
        <VideoWalkthroughSection />
        <EditorialSpreadsSection />
        <ProductScreensSection />
        <HonestComparisonSection />

        {/* Architectural Hairline Pricing Section (No glowing SaaS card cliché) */}
        <section
          id="plans"
          aria-labelledby="plans-heading"
          className="scroll-mt-20 border-b border-[#1F1A17]/10 bg-[#FAF7F2]"
        >
          <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl">
                <h2
                  id="plans-heading"
                  className="font-display text-3xl font-medium tracking-tight text-[#1F1A17] sm:text-4xl"
                >
                  Flat monthly plans. Pay via Razorpay or UPI.
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#5E544B]">
                  Every plan includes branded table QR standees, Counter Mode, Android APK, and bundled WhatsApp and Brevo email credits. No annual lock-in and no extra Meta API bills.
                </p>
              </div>
              <p className="text-xs font-medium text-[#6B6056]">
                All prices in INR &middot; Switch tiers anytime
              </p>
            </div>

            {plansLoading ? (
              <div className="mt-10 grid grid-cols-1 gap-px border-y border-[#1F1A17]/12 bg-[#1F1A17]/12 md:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-96 animate-pulse bg-[#F3EEE5]" />
                ))}
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 divide-y divide-[#1F1A17]/12 border-y border-[#1F1A17]/15 md:grid-cols-3 md:divide-x md:divide-y-0">
                {displayPlans.map((plan) => {
                  const popular = plan.tier === 'growth';
                  return (
                    <div
                      key={plan.tier}
                      className={`flex flex-col justify-between p-7 sm:p-8 ${
                        popular ? 'bg-[#F3EEE5]/75' : 'bg-[#FAF7F2]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-2xl font-medium text-[#1F1A17]">
                            {plan.name}
                          </h3>
                          {popular && (
                            <span className="text-xs font-semibold text-[#966F2F]">
                              Most cafes start here
                            </span>
                          )}
                        </div>

                        <div className="mt-5 flex items-baseline gap-1.5">
                          <span className="font-display tabular-nums text-4xl font-medium text-[#1F1A17]">
                            {formatInr(plan.priceMonthlyInr)}
                          </span>
                          <span className="text-sm text-[#6B6056]">/ month</span>
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-[#5E544B]">
                          {PLAN_FIT[plan.tier] || 'Prepaid monthly plan'}
                        </p>

                        <dl className="mt-7 divide-y divide-[#1F1A17]/10 border-t border-[#1F1A17]/10 text-sm">
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#5E544B]">WhatsApp campaigns</dt>
                            <dd className="tabular-nums font-semibold text-[#1F1A17]">
                              {plan.waMarketingCap.toLocaleString('en-IN')} / mo
                            </dd>
                          </div>
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#5E544B]">WhatsApp pass receipts</dt>
                            <dd className="tabular-nums font-semibold text-[#1F1A17]">
                              {plan.waUtilityCap.toLocaleString('en-IN')} / mo
                            </dd>
                          </div>
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#5E544B]">Brevo emails</dt>
                            <dd className="tabular-nums font-semibold text-[#1F1A17]">
                              {plan.emailCap.toLocaleString('en-IN')} / mo
                            </dd>
                          </div>
                          <div className="flex items-center justify-between py-3">
                            <dt className="text-[#5E544B]">Indian DLT SMS</dt>
                            <dd className="tabular-nums text-[#5E544B]">
                              {plan.smsCap > 0
                                ? `${plan.smsCap.toLocaleString('en-IN')} / mo`
                                : 'Optional add-on'}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <button
                        type="button"
                        onClick={openSignup}
                        className={`mt-8 w-full rounded-lg py-3 text-sm ${
                          popular ? 'tb-btn-primary' : 'tb-btn-espresso'
                        }`}
                      >
                        Start with {plan.name}
                      </button>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={authModal === 'signup' ? 'Create cafe account' : 'Sign in to TableBack'}
          onClick={() => setAuthModal('none')}
        >
          <div
            className="relative w-full max-w-md rounded-xl border border-[#E6DFD3] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setAuthModal('none')}
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#6B6056] transition hover:bg-[#F3EEE5] hover:text-[#1F1A17]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div className="mb-5 flex gap-5 border-b border-[#E6DFD3] pb-3">
              <button
                type="button"
                onClick={() => {
                  setAuthErr('');
                  setAuthModal('signup');
                }}
                className={`border-b-2 pb-1 text-sm font-semibold transition ${
                  authModal === 'signup'
                    ? 'border-[#B58A42] text-[#1F1A17]'
                    : 'border-transparent text-[#6B6056]'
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
                    ? 'border-[#B58A42] text-[#1F1A17]'
                    : 'border-transparent text-[#6B6056]'
                }`}
              >
                Sign in
              </button>
            </div>

            {authErr && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#B24334]/25 bg-[#FAECEA] px-3.5 py-2.5 text-xs text-[#B24334]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>{authErr}</span>
              </div>
            )}

            {authModal === 'signup' ? (
              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Cafe name</label>
                  <input
                    className="tb-input"
                    placeholder="e.g. Third Wave Coffee"
                    value={cafeName}
                    onChange={(e) => setCafeName(e.target.value)}
                    required
                  />
                  {cafeName.trim() && (
                    <p className="mt-1 text-[11px] text-[#6B6056]">
                      Your guest QR link: <strong className="text-[#966F2F]">/q/{previewSlug(cafeName)}</strong>
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">City or neighbourhood</label>
                  <CityAutocompleteInput
                    placeholder="e.g. Indiranagar, Bengaluru"
                    value={city}
                    onChange={setCity}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">First welcome offer</label>
                  <input
                    className="tb-input"
                    placeholder="20% off your next visit"
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">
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
                    <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Owner PIN</label>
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
                    <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Staff PIN</label>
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
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#6B6056]">
                  <input type="checkbox" checked={showPin} onChange={(e) => setShowPin(e.target.checked)} className="accent-[#B58A42]" />
                  Show PINs while typing
                </label>
                <button type="submit" disabled={authBusy} className="tb-btn-primary w-full rounded-lg py-3 text-sm">
                  {authBusy ? 'Creating cafe...' : 'Create Cafe & Open Dashboard'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F3EEE5] p-1">
                  <button
                    type="button"
                    onClick={() => setLoginRole('owner')}
                    className={`rounded-md py-2 text-xs font-semibold transition ${
                      loginRole === 'owner' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
                    }`}
                  >
                    Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginRole('cashier')}
                    className={`rounded-md py-2 text-xs font-semibold transition ${
                      loginRole === 'cashier' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
                    }`}
                  >
                    Counter staff
                  </button>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Cafe handle</label>
                  <input
                    className="tb-input"
                    placeholder="e.g. your-cafe-name"
                    value={loginSlug}
                    onChange={(e) => setLoginSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">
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
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6056]"
                      aria-label="Toggle PIN visibility"
                    >
                      {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={authBusy} className="tb-btn-espresso w-full rounded-lg py-3 text-sm">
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

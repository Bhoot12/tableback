import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  X,
  AlertCircle,
  Eye,
  EyeOff,
  Menu,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CityAutocompleteInput } from '../components/CityAutocompleteInput';
import { apiFetch, ApiError, formatInr, setToken } from '../lib/api';
import {
  AudiencesSection,
  BuiltForStrip,
  FaqSection,
  FeaturesSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  LandingFooter,
  ProblemSolutionSection,
} from './landing/LandingSections';
import { VideoWalkthroughSection } from './landing/VideoWalkthroughSection';
import { RoiCalculatorSection } from './landing/RoiCalculatorSection';
import {
  CampaignSpecimensSection,
  ComparisonSection,
  FormatPlaybooksSection,
} from './landing/PlaybooksAndComparison';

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

const PLAN_FOOTFALL_NOTE: Record<string, string> = {
  starter: 'Best for cozy coffee bars & bakeries under 25 table scans/day',
  growth: 'Best for busy neighborhood cafes doing 25 to 60 scans/day',
  pro: 'Best for high-footfall outlets & multi-floor restaurants (60+ scans/day)',
};

const NAV_LINKS = [
  { href: '#walkthrough', label: 'Guide' },
  { href: '#calculator', label: 'ROI' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#plans', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

const EVERY_PLAN_INCLUDES = [
  'Branded table QR standee studio',
  '3-second Counter Mode & Staff PIN',
  'Birthday & 30-day win-back automations',
  'Smart guest CRM & segments',
  'Android counter app (.apk)',
  'Prepaid Razorpay & UPI billing',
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
    <div className="paper-grain min-h-screen bg-[#FAF7F2] text-[#1F1A17]">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6DFD3]/80 bg-[#FAF7F2]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4 sm:px-8">
          <a href="#product" aria-label="TableBack home" className="shrink-0">
            <BrandLogo size="md" />
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#6B6056] transition hover:text-[#1F1A17]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-4 md:flex">
            <button
              type="button"
              onClick={() => openLogin('owner')}
              className="text-sm font-medium text-[#1F1A17] transition hover:text-[#966F2F]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={openSignup}
              className="tb-btn-espresso px-4 py-2 text-sm"
            >
              Start your cafe
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileNav((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6DFD3] bg-white text-[#1F1A17] transition hover:border-[#B58A42] md:hidden"
            aria-label={mobileNav ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNav}
            aria-controls="mobile-nav-panel"
          >
            {mobileNav ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
          </button>
        </div>

        {/* Mobile Dropdown Panel */}
        {mobileNav && (
          <nav
            id="mobile-nav-panel"
            aria-label="Mobile navigation"
            className="border-t border-[#E6DFD3] bg-[#FAF7F2] px-6 pb-6 pt-3 md:hidden"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileNav(false)}
                    className="block rounded-xl px-3 py-2.5 text-[15px] font-medium text-[#1F1A17] transition hover:bg-[#F3EEE5]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E6DFD3] pt-4">
              <button
                type="button"
                onClick={() => openLogin('owner')}
                className="w-full rounded-xl border border-[#E6DFD3] bg-white py-3 text-sm font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={openSignup}
                className="tb-btn-espresso w-full py-3 text-sm"
              >
                Start your cafe
              </button>
            </div>
          </nav>
        )}
      </header>

      <main>
        <HeroSection onSignup={openSignup} />
        <BuiltForStrip />
        <VideoWalkthroughSection onSignup={openSignup} />
        <ProblemSolutionSection />
        <RoiCalculatorSection onSignup={openSignup} />
        <HowItWorksSection />
        <CampaignSpecimensSection />
        <FeaturesSection />
        <FormatPlaybooksSection />
        <ComparisonSection />
        <AudiencesSection />

        {/* Transparent Flat Monthly Plans */}
        <section
          id="plans"
          aria-labelledby="plans-heading"
          className="scroll-mt-24 mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24"
        >
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#966F2F]">
              Simple prepaid pricing
            </p>
            <h2
              id="plans-heading"
              className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
            >
              Flat monthly plans with WhatsApp and email credits built in
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
              Pay upfront via Razorpay or UPI with no annual contracts. Every plan bundles official WhatsApp and Brevo email credits so cafe owners never receive surprise API bills.
            </p>
          </div>

          {plansLoading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="tb-card h-96 animate-pulse bg-[#F3EEE5]" />
              ))}
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {displayPlans.map((plan) => {
                const featured = plan.tier === 'growth';
                const footfallNote = PLAN_FOOTFALL_NOTE[plan.tier];
                return (
                  <div
                    key={plan.tier}
                    className={`flex flex-col justify-between rounded-2xl border p-7 transition ${
                      featured
                        ? 'border-[#B58A42] bg-[#1F1A17] text-[#FAF7F2] shadow-[0_20px_50px_-24px_rgba(31,26,23,0.55)] ring-1 ring-[#B58A42]/40'
                        : 'tb-card-hover border-[#E6DFD3] bg-white text-[#1F1A17]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`font-display text-2xl font-semibold ${
                            featured ? 'text-[#FAF7F2]' : 'text-[#1F1A17]'
                          }`}
                        >
                          {plan.name}
                        </h3>
                        {featured && (
                          <span className="rounded-full bg-[#B58A42]/20 px-3 py-1 text-xs font-semibold text-[#E5C687]">
                            Most popular
                          </span>
                        )}
                      </div>
                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span
                          className={`font-display tabular-nums text-4xl font-semibold ${
                            featured ? 'text-[#FAF7F2]' : 'text-[#1F1A17]'
                          }`}
                        >
                          {formatInr(plan.priceMonthlyInr)}
                        </span>
                        <span className={`text-sm ${featured ? 'text-[#D8CEBF]' : 'text-[#6B6056]'}`}>
                          / month
                        </span>
                      </div>
                      {footfallNote && (
                        <p className={`mt-2 text-xs leading-relaxed ${featured ? 'text-[#D8CEBF]' : 'text-[#6B6056]'}`}>
                          {footfallNote}
                        </p>
                      )}

                      <ul
                        className={`mt-6 space-y-3 border-t pt-6 text-sm ${
                          featured ? 'border-[#FAF7F2]/15 text-[#FAF7F2]' : 'border-[#E6DFD3] text-[#1F1A17]'
                        }`}
                      >
                        <li className="flex items-center justify-between gap-2">
                          <span className={featured ? 'text-[#D8CEBF]' : 'text-[#6B6056]'}>
                            WhatsApp Campaigns
                          </span>
                          <span className="tabular-nums font-semibold">
                            {plan.waMarketingCap.toLocaleString('en-IN')} / mo
                          </span>
                        </li>
                        <li className="flex items-center justify-between gap-2">
                          <span className={featured ? 'text-[#D8CEBF]' : 'text-[#6B6056]'}>
                            WhatsApp Pass Receipts
                          </span>
                          <span className="tabular-nums font-semibold">
                            {plan.waUtilityCap.toLocaleString('en-IN')} / mo
                          </span>
                        </li>
                        <li className="flex items-center justify-between gap-2">
                          <span className={featured ? 'text-[#D8CEBF]' : 'text-[#6B6056]'}>
                            Brevo Email Delivery
                          </span>
                          <span className="tabular-nums font-semibold">
                            {plan.emailCap.toLocaleString('en-IN')} / mo
                          </span>
                        </li>
                        <li className="flex items-center justify-between gap-2">
                          <span className={featured ? 'text-[#D8CEBF]' : 'text-[#6B6056]'}>
                            Indian DLT SMS
                          </span>
                          <span
                            className={`tabular-nums font-medium ${
                              featured ? 'text-[#D8CEBF]' : 'text-[#6B6056]'
                            }`}
                          >
                            {plan.smsCap > 0
                              ? `${plan.smsCap.toLocaleString('en-IN')} / mo`
                              : 'Optional add-on'}
                          </span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={openSignup}
                      className={`mt-8 w-full py-3 text-sm ${
                        featured ? 'tb-btn-primary' : 'tb-btn-espresso'
                      }`}
                    >
                      Choose {plan.name}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Every Plan Includes */}
          <div className="mt-12 border-t border-[#E6DFD3] pt-8 text-center">
            <p className="text-xs font-semibold text-[#966F2F]">
              Included across every plan
            </p>
            <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-[#1F1A17]">
              {EVERY_PLAN_INCLUDES.map((feature) => (
                <li key={feature} className="inline-flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#2D6A4F]" strokeWidth={2.25} />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <FaqSection />
        <FinalCtaSection onSignup={openSignup} onLogin={() => openLogin('owner')} />
      </main>

      <LandingFooter
        onLoginOwner={() => openLogin('owner')}
        onLoginCashier={() => openLogin('cashier')}
      />

      {/* Frictionless Cafe Signup / Login Modal */}
      {authModal !== 'none' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={authModal === 'signup' ? 'Create cafe account' : 'Sign in to TableBack'}
          onClick={() => setAuthModal('none')}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-[#E6DFD3] bg-white p-6 sm:p-8"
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

            <div className="mb-5 flex gap-4 border-b border-[#E6DFD3] pb-3">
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
                Log in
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
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Cafe name</label>
                  <input
                    className="tb-input"
                    placeholder="e.g. Roast & Grain"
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
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">City or area</label>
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
                <button type="submit" disabled={authBusy} className="tb-btn-primary w-full py-3 text-sm">
                  {authBusy ? 'Creating cafe...' : 'Create Cafe & Open Dashboard'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F3EEE5] p-1">
                  <button
                    type="button"
                    onClick={() => setLoginRole('owner')}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      loginRole === 'owner' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
                    }`}
                  >
                    Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginRole('cashier')}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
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
                <button type="submit" disabled={authBusy} className="tb-btn-espresso w-full py-3 text-sm">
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

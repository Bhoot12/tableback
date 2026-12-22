import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  QrCode,
  CalendarHeart,
  RotateCcw,
  ShieldCheck,
  X,
  AlertCircle,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CuteCrewPullAnimation } from '../components/CuteCrewPullAnimation';
import { apiFetch, ApiError, formatInr, setToken } from '../lib/api';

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

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [plansError, setPlansError] = useState(false);
  const [plansLoading, setPlansLoading] = useState(true);
  const [previewToken, setPreviewToken] = useState(0);

  // Auth drawer/modal state
  const [authModal, setAuthModal] = useState<'none' | 'signup' | 'login'>('none');
  const [cafeName, setCafeName] = useState('');
  const [city, setCity] = useState('');
  const [ownerPin, setOwnerPin] = useState('');
  const [cashierPin, setCashierPin] = useState('');
  const [offerTitle, setOfferTitle] = useState('20% off your next visit');
  const [loginSlug, setLoginSlug] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginRole, setLoginRole] = useState<'owner' | 'cashier'>('owner');
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState('');

  useEffect(() => {
    setPlansLoading(true);
    setPlansError(false);
    apiFetch<{ plans: PlanRow[] }>('/api/public/plans')
      .then((res) => {
        if (Array.isArray(res.plans) && res.plans.length > 0) {
          setPlans(res.plans);
        } else {
          setPlans(FALLBACK_TIERS);
        }
      })
      .catch(() => {
        setPlansError(true);
      })
      .finally(() => setPlansLoading(false));
  }, []);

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

  const displayPlans = plans.length > 0 ? plans : plansError ? [] : FALLBACK_TIERS;

  return (
    <div className="paper-grain min-h-screen bg-[#FAF7F2] text-[#1F1A17]">
      {/* Minimal Header */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 sm:px-8">
        <BrandLogo size="md" />
        <nav className="flex items-center gap-3 sm:gap-5">
          <a
            href="#plans"
            className="hidden text-sm font-medium text-[#6B6056] transition hover:text-[#1F1A17] sm:inline"
          >
            Pricing
          </a>
          <Link
            to="/preview-animation"
            className="hidden text-sm font-medium text-[#6B6056] transition hover:text-[#1F1A17] sm:inline"
          >
            Pass preview
          </Link>
          <button
            type="button"
            onClick={() => {
              setAuthErr('');
              setAuthModal('login');
            }}
            className="text-sm font-medium text-[#1F1A17] transition hover:text-[#966F2F]"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthErr('');
              setAuthModal('signup');
            }}
            className="tb-btn-espresso px-4 py-2 text-sm"
          >
            Start your cafe
          </button>
        </nav>
      </header>

      {/* Hero Section */}
      <main>
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-8 sm:px-8 sm:pb-24 sm:pt-14">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#1F1A17] sm:text-5xl lg:text-[56px]">
                Bring every table guest back for a second cup.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#6B6056] sm:text-[17px]">
                Place one calm QR tent at your billing counter. Guests claim a reward pass in twenty seconds, and TableBack sends their birthday and festival invites automatically from one simple monthly plan.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setAuthErr('');
                    setAuthModal('signup');
                  }}
                  className="tb-btn-primary inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-[15px]"
                >
                  Create cafe account
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <a
                  href="#plans"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-5 py-3.5 text-sm font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
                >
                  View monthly plans
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#E6DFD3] pt-5 text-xs text-[#6B6056]">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#2D6A4F]" strokeWidth={2} />
                  No Meta or Brevo API bills
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#2D6A4F]" strokeWidth={2} />
                  Zero app download for guests
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#2D6A4F]" strokeWidth={2} />
                  Redeem in 3 seconds at billing
                </span>
              </div>
            </div>

            {/* Interactive Mini-Preview of Post-Scan Animation */}
            <div className="lg:col-span-6">
              <div className="tb-card p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#1F1A17]">What your guest sees after scanning</p>
                    <p className="text-xs text-[#6B6056]">Tap replay to watch the reward pass arrive.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewToken((n) => n + 1)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Replay
                  </button>
                </div>
                <CuteCrewPullAnimation
                  cafeName="Roast & Grain"
                  offerLabel="20% OFF"
                  stampStatus="READY"
                  codePreview="RGT-204"
                  compact
                  showReplay={false}
                  replayToken={previewToken}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Three Calm Pillars (No card soup) */}
        <section className="border-y border-[#E6DFD3] bg-[#F3EEE5]/60">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 py-16 sm:grid-cols-3 sm:px-8 sm:py-20">
            <div>
              <QrCode className="h-5 w-5 text-[#B58A42]" strokeWidth={1.75} />
              <h2 className="font-display mt-3 text-xl font-semibold text-[#1F1A17]">
                One counter scan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6B6056]">
                Guests enter their name, mobile number, and birthday day and month. No passwords, no OTP delays, no app store links.
              </p>
            </div>
            <div>
              <CalendarHeart className="h-5 w-5 text-[#B58A42]" strokeWidth={1.75} />
              <h2 className="font-display mt-3 text-xl font-semibold text-[#1F1A17]">
                Birthdays &amp; festivals
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6B6056]">
                Warm wishes go out 7 days before a guest’s birthday, on the day itself, and for the Indian festivals you switch on.
              </p>
            </div>
            <div>
              <ShieldCheck className="h-5 w-5 text-[#B58A42]" strokeWidth={1.75} />
              <h2 className="font-display mt-3 text-xl font-semibold text-[#1F1A17]">
                Zero API key setup
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6B6056]">
                TableBack runs WhatsApp Cloud and email delivery centrally. You never register Meta developer accounts or pay surprise messaging bills.
              </p>
            </div>
          </div>
        </section>

        {/* Transparent Flat Monthly Plans */}
        <section id="plans" className="mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl">
              Simple prepaid monthly plans
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
              Pay upfront via Razorpay or UPI. Every WhatsApp and email credit is included — zero hidden API charges for cafe owners.
            </p>
          </div>

          {plansLoading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="tb-card h-80 animate-pulse bg-[#F3EEE5]" />
              ))}
            </div>
          ) : plansError ? (
            <div className="mt-10 flex items-start gap-3 rounded-2xl border border-[#B24334]/25 bg-[#FAECEA] p-5 text-sm text-[#B24334]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <div>
                <p className="font-medium">Could not load live plan quotas from the server.</p>
                <p className="mt-1 text-xs text-[#6B6056]">
                  Refresh the page once the TableBack API is running.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {displayPlans.map((plan) => {
                const featured = plan.tier === 'growth';
                return (
                  <div
                    key={plan.tier}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-7 ${
                      featured ? 'border-[#B58A42] ring-1 ring-[#B58A42]/30' : 'border-[#E6DFD3]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-2xl font-semibold text-[#1F1A17]">
                          {plan.name}
                        </h3>
                        {featured && (
                          <span className="rounded-full bg-[#F7F1E3] px-3 py-1 text-xs font-medium text-[#966F2F]">
                            Most picked
                          </span>
                        )}
                      </div>
                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="font-display tabular-nums text-4xl font-semibold text-[#1F1A17]">
                          {formatInr(plan.priceMonthlyInr)}
                        </span>
                        <span className="text-sm text-[#6B6056]">/ month</span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#6B6056]">
                        Prepaid flat fee · zero hidden API bills
                      </p>

                      <ul className="mt-6 space-y-3 border-t border-[#E6DFD3] pt-6 text-sm text-[#1F1A17]">
                        <li className="flex items-center justify-between gap-2">
                          <span className="text-[#6B6056]">WhatsApp Marketing</span>
                          <span className="tabular-nums font-semibold">
                            {plan.waMarketingCap.toLocaleString('en-IN')} / mo
                          </span>
                        </li>
                        <li className="flex items-center justify-between gap-2">
                          <span className="text-[#6B6056]">WhatsApp Utility</span>
                          <span className="tabular-nums font-semibold">
                            {plan.waUtilityCap.toLocaleString('en-IN')} / mo
                          </span>
                        </li>
                        <li className="flex items-center justify-between gap-2">
                          <span className="text-[#6B6056]">Brevo Email</span>
                          <span className="tabular-nums font-semibold">
                            {plan.emailCap.toLocaleString('en-IN')} / mo
                          </span>
                        </li>
                        <li className="flex items-center justify-between gap-2">
                          <span className="text-[#6B6056]">Indian DLT SMS</span>
                          <span className="tabular-nums font-medium text-[#6B6056]">
                            {plan.smsCap > 0 ? `${plan.smsCap.toLocaleString('en-IN')} / mo` : '0 included (add-on)'}
                          </span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setAuthErr('');
                        setAuthModal('signup');
                      }}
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
        </section>
      </main>

      {/* Quiet Footer (zero admin links) */}
      <footer className="border-t border-[#E6DFD3] bg-[#FAF7F2]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-10 text-xs text-[#6B6056] sm:flex-row sm:items-center sm:px-8">
          <BrandLogo size="sm" />
          <div className="flex flex-wrap items-center gap-6">
            <a href="#plans" className="hover:text-[#1F1A17]">
              Pricing
            </a>
            <Link to="/preview-animation" className="hover:text-[#1F1A17]">
              Reward animation
            </Link>
            <button
              type="button"
              onClick={() => {
                setAuthErr('');
                setAuthModal('login');
              }}
              className="hover:text-[#1F1A17]"
            >
              Cafe login
            </button>
            <span>© {new Date().getFullYear()} TableBack</span>
          </div>
        </div>
      </footer>

      {/* Frictionless Cafe Signup / Login Modal */}
      {authModal !== 'none' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={authModal === 'signup' ? 'Create cafe account' : 'Sign in to TableBack'}
        >
          <div className="relative w-full max-w-md rounded-2xl border border-[#E6DFD3] bg-white p-6 sm:p-8">
            <button
              type="button"
              onClick={() => setAuthModal('none')}
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#6B6056] transition hover:bg-[#F3EEE5] hover:text-[#1F1A17]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div className="mb-5 flex gap-2 border-b border-[#E6DFD3] pb-3">
              <button
                type="button"
                onClick={() => {
                  setAuthErr('');
                  setAuthModal('signup');
                }}
                className={`text-sm font-semibold pb-1 border-b-2 transition ${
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
                className={`text-sm font-semibold pb-1 border-b-2 transition ${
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
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">City or area</label>
                  <input
                    className="tb-input"
                    placeholder="e.g. Indiranagar, Bengaluru"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Owner PIN</label>
                    <input
                      className="tb-input tabular-nums"
                      inputMode="numeric"
                      type="password"
                      placeholder="4–8 digits"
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
                      type="password"
                      placeholder="Different PIN"
                      value={cashierPin}
                      onChange={(e) => setCashierPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      required
                    />
                  </div>
                </div>
                <button type="submit" disabled={authBusy} className="tb-btn-primary w-full py-3 text-sm">
                  {authBusy ? 'Creating cafe…' : 'Open dashboard'}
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
                    placeholder="e.g. roast-and-grain"
                    value={loginSlug}
                    onChange={(e) => setLoginSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                    {loginRole === 'owner' ? 'Owner PIN' : 'Staff PIN'}
                  </label>
                  <input
                    className="tb-input tabular-nums"
                    type="password"
                    inputMode="numeric"
                    placeholder="Enter PIN"
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    required
                  />
                </div>
                <button type="submit" disabled={authBusy} className="tb-btn-espresso w-full py-3 text-sm">
                  {authBusy ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

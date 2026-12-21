import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Award, Gift, MessageCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ScratchCard } from '../components/ScratchCard';

interface CafePublic {
  slug: string;
  name: string;
  tagline: string;
  city: string;
  accentColor: string;
  logoInitials: string;
  welcomeOfferTitle: string;
  welcomeOfferDesc: string;
  stampCardEnabled: boolean;
  stampTarget: number;
  stampReward: string;
  waCommunityUrl: string | null;
  tableCode: string | null;
  isLeadCaptureOnly: boolean;
}

interface GuestPass {
  name: string;
  phone: string;
  couponCode: string;
  redeemed: boolean;
  stampsCount: number;
  stampTarget: number;
  stampReward: string;
  stampCardEnabled: boolean;
  unsubscribeToken: string;
}

export const CustomerPassPage: React.FC = () => {
  const { slug = 'shop' } = useParams();
  const [searchParams] = useSearchParams();
  const tableCode = searchParams.get('table') || '';

  const [cafe, setCafe] = useState<CafePublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Simple 2/3-step flow: details -> (wa_join if set) -> pass
  const [step, setStep] = useState<'details' | 'wa_join' | 'pass'>('details');
  const [pass, setPass] = useState<GuestPass | null>(null);
  const [duplicateMsg, setDuplicateMsg] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [email, setEmail] = useState('');
  const [waClicked, setWaClicked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    const qs = tableCode ? `?table=${encodeURIComponent(tableCode)}` : '';
    apiFetch<{ cafe: CafePublic }>(`/api/public/${slug}${qs}`)
      .then((res) => setCafe(res.cafe))
      .catch((err) => setError(err instanceof Error ? err.message : 'Shop page not found'))
      .finally(() => setLoading(false));
  }, [slug, tableCode]);

  const handleDetailsContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError('Please enter your real 10-digit Indian mobile number (starts with 6–9).');
      return;
    }
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (cafe?.waCommunityUrl) {
      setStep('wa_join');
      return;
    }
    await finalizeSignup(true);
  };

  const finalizeSignup = async (joinedWa: boolean) => {
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ duplicate: boolean; message: string; pass: GuestPass }>(
        `/api/public/${slug}/signup`,
        {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim(),
            birthday: birthday.trim(),
            tableCode: tableCode || undefined,
            joinedWaChannel: joinedWa,
            optIn: true,
          }),
        }
      );
      setPass(res.pass);
      if (res.duplicate) setDuplicateMsg(res.message);
      setStep('pass');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not unlock offer. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-sm text-slate-500">
        Loading shop offer...
      </div>
    );
  }

  if (!cafe) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center border border-slate-200 shadow-sm space-y-3">
          <h1 className="text-xl font-bold text-slate-900">Shop Not Found</h1>
          <p className="text-sm text-slate-600">
            {error || 'This QR code does not match any active shop.'}
          </p>
          <Link to="/" className="inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white">
            Go to TableBack Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 pb-12">
      <div className="mx-auto max-w-md space-y-4">
        <div className="overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-sm">
          {/* Shop Header */}
          <div className="bg-emerald-600 px-5 py-6 text-white text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-lg font-extrabold tracking-wide">
              {cafe.logoInitials || 'TB'}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">{cafe.name}</h1>
            <p className="text-xs text-emerald-100">{cafe.city}</p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              <Gift className="h-3.5 w-3.5 text-amber-300" />
              {cafe.welcomeOfferTitle}
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* Step Progress Dots */}
            {step !== 'pass' && (
              <div className="flex items-center justify-center gap-2 text-[11px] font-bold">
                <span className={step === 'details' ? 'text-emerald-700' : 'text-slate-400'}>
                  1. Your Details
                </span>
                {cafe.waCommunityUrl && (
                  <>
                    <span className="text-slate-300">→</span>
                    <span className={step === 'wa_join' ? 'text-emerald-700' : 'text-slate-400'}>
                      2. Join WhatsApp
                    </span>
                  </>
                )}
                <span className="text-slate-300">→</span>
                <span className="text-slate-400">Scratch Card</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            {/* STEP 1: SIMPLE DETAILS (No OTP roadblock) */}
            {step === 'details' && (
              <form onSubmit={handleDetailsContinue} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number (WhatsApp) *</label>
                  <div className="flex rounded-xl border border-slate-300 overflow-hidden focus-within:border-emerald-500">
                    <span className="inline-flex items-center bg-slate-50 px-3 text-sm font-semibold text-slate-600 border-r border-slate-300">
                      +91
                    </span>
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                      className="w-full px-3.5 py-2.5 text-sm font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Birthday <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      type="date"
                      value={birthday}
                      onChange={(e) => setBirthday(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                >
                  {submitting
                    ? 'Unlocking...'
                    : cafe.waCommunityUrl
                      ? 'Continue to Unlock Offer'
                      : 'Unlock My Scratch Card'}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Your details are shared only with {cafe.name}.
                </p>
              </form>
            )}

            {/* STEP 2: JOIN WHATSAPP CHANNEL / GROUP */}
            {step === 'wa_join' && cafe.waCommunityUrl && (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#0D6E4E]">
                  <MessageCircle className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">One Quick Step!</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Join <b>{cafe.name}</b> on WhatsApp to get future offers and unlock your scratch card now.
                  </p>
                </div>

                <a
                  href={cafe.waCommunityUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setWaClicked(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D6E4E] py-3.5 text-sm font-extrabold text-white shadow-sm hover:opacity-95"
                >
                  <MessageCircle className="h-5 w-5" />
                  Join {cafe.name} on WhatsApp
                </a>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => finalizeSignup(true)}
                  className="w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting
                    ? 'Unlocking your reward...'
                    : waClicked
                      ? 'I Joined — Reveal My Offer'
                      : 'Already Joined — Reveal My Offer'}
                </button>

                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  ← Back to edit details
                </button>
              </div>
            )}

            {/* STEP 3: SCRATCH CARD + QR PASS + STAMP CARD */}
            {step === 'pass' && pass && (
              <div className="space-y-4">
                {duplicateMsg && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-semibold text-amber-900">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                    <span>{duplicateMsg}</span>
                  </div>
                )}

                <div className="text-center">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    {pass.redeemed ? 'Offer Already Used' : 'Scratch Below to Reveal'}
                  </div>
                  <div className="text-sm font-semibold text-slate-700 mt-0.5">Hi {pass.name}!</div>
                </div>

                <ScratchCard
                  code={pass.couponCode}
                  offerTitle={cafe.welcomeOfferTitle}
                  accentColor={cafe.accentColor || '#059669'}
                />

                {/* QR Code for Staff Counter */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center space-y-2">
                  <div className="mx-auto inline-flex rounded-xl bg-white p-3 border border-slate-200 shadow-sm">
                    <QRCodeSVG
                      value={`TABLEBACK:${cafe.slug}:CODE=${pass.couponCode}`}
                      size={168}
                      level="M"
                    />
                  </div>
                  <div className="font-mono text-base font-extrabold tracking-widest text-slate-900">
                    {pass.couponCode}
                  </div>
                  <p className="text-xs text-slate-500">
                    Show this QR code to staff at the billing counter.
                  </p>
                </div>

                {/* Repeat-Visit Stamp Card */}
                {pass.stampCardEnabled && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
                      <span className="inline-flex items-center gap-1.5">
                        <Award className="h-4 w-4 text-emerald-700" />
                        Stamp Card ({pass.stampsCount}/{pass.stampTarget})
                      </span>
                      <span className="text-emerald-700">{pass.stampReward}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: pass.stampTarget }).map((_, i) => (
                        <div
                          key={i}
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ${
                            i < pass.stampsCount
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-emerald-200 text-emerald-300'
                          }`}
                        >
                          {i + 1}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {cafe.waCommunityUrl && (
                  <a
                    href={cafe.waCommunityUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0D6E4E] text-xs font-bold text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Open {cafe.name} WhatsApp Channel
                  </a>
                )}

                <div className="text-center">
                  <Link
                    to={`/c/${cafe.slug}/unsubscribe?t=${encodeURIComponent(pass.unsubscribeToken)}`}
                    className="text-[11px] text-slate-400 underline-offset-2 hover:underline"
                  >
                    Stop / Unsubscribe from messages
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-400">
          Powered by <Link to="/" className="font-bold text-slate-600 hover:underline">TableBack</Link>
        </p>
      </div>
    </div>
  );
};

export const UnsubscribePage: React.FC = () => {
  const { slug = 'shop' } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('t') || '';
  const [status, setStatus] = useState<'idle' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  const handleUnsub = async () => {
    try {
      const res = await apiFetch<{ message: string }>(`/api/public/${slug}/unsubscribe`, {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      setStatus('done');
      setMsg(res.message);
    } catch (err) {
      setStatus('error');
      setMsg(err instanceof Error ? err.message : 'Invalid link');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center border border-slate-200 shadow-sm space-y-3">
        <h1 className="text-xl font-bold text-slate-900">Manage Preferences</h1>
        {status === 'idle' && (
          <>
            <p className="text-sm text-slate-600">
              Stop receiving birthday wishes and promotional messages from this shop?
            </p>
            <button onClick={handleUnsub} className="h-10 w-full rounded-xl bg-red-600 text-sm font-bold text-white">
              Unsubscribe me
            </button>
          </>
        )}
        {status === 'done' && <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</div>}
        {status === 'error' && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{msg}</div>}
        <Link to={`/c/${slug}`} className="inline-block text-xs text-slate-500 underline">
          Return to pass
        </Link>
      </div>
    </div>
  );
};

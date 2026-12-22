import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
  Award,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, formatShortDate } from '../lib/api';
import { RandomCuteFriend3D } from '../components/RandomCuteFriend3D';

interface CafePublic {
  slug: string;
  name: string;
  tagline: string;
  city: string;
  accentColor: string;
  logoInitials: string;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  welcomeOfferTitle: string;
  welcomeOfferDesc: string;
  offerMinBill?: number;
  offerValidDays?: number;
  stampCardEnabled: boolean;
  stampTarget: number;
  stampReward: string;
  waCommunityUrl: string | null;
  tableCode: string | null;
  isLeadCaptureOnly: boolean;
}

interface DeliveryInfo {
  attempted: boolean;
  channel: 'email' | 'whatsapp' | 'none';
  status: 'SENT' | 'DELIVERED' | 'FAILED' | 'MISSING_CREDENTIAL' | 'QUOTA_EXHAUSTED' | 'NOT_SENT';
  detail: string;
}

interface GuestPass {
  name: string;
  phone: string;
  couponCode: string;
  redeemed: boolean;
  expiresAt?: string;
  stampsCount: number;
  stampTarget: number;
  stampReward: string;
  stampCardEnabled: boolean;
  unsubscribeToken: string;
}

const MONTHS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));

function formatIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)} ${digits.slice(5)}`;
}

function shortOfferStamp(title: string): string {
  const pct = title.match(/\d+%\s*OFF/i);
  if (pct) return pct[0].toUpperCase();
  const inr = title.match(/₹\s*\d+\s*OFF/i);
  if (inr) return inr[0].replace(/\s+/g, '').toUpperCase();
  return 'REWARD';
}

export const CustomerPassPage: React.FC = () => {
  const { cafeSlug, slug: legacySlug } = useParams();
  const slug = (cafeSlug || legacySlug || '').toLowerCase();
  const [searchParams] = useSearchParams();
  const tableCode = searchParams.get('table') || '';

  const [cafe, setCafe] = useState<CafePublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [stage, setStage] = useState<'form' | 'animating' | 'pass'>('form');
  const [replayToken, setReplayToken] = useState(0);
  const [pass, setPass] = useState<GuestPass | null>(null);
  const [delivery, setDelivery] = useState<DeliveryInfo | null>(null);
  const [duplicateNote, setDuplicateNote] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const [name, setName] = useState('');
  const [phoneRaw, setPhoneRaw] = useState('');
  const [bdayDay, setBdayDay] = useState('');
  const [bdayMonth, setBdayMonth] = useState('');
  const [email, setEmail] = useState('');
  const [optIn, setOptIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleAnimDone = useCallback(() => setStage('pass'), []);

  useEffect(() => {
    if (!slug) {
      setLoadError('Cafe link is incomplete.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    const qs = tableCode ? `?table=${encodeURIComponent(tableCode)}` : '';
    apiFetch<{ cafe: CafePublic }>(`/api/public/${encodeURIComponent(slug)}${qs}`)
      .then((res) => setCafe(res.cafe))
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Cafe page not found.'))
      .finally(() => setLoading(false));
  }, [slug, tableCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const digits = phoneRaw.replace(/\D/g, '');
    if (name.trim().length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setFormError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (!optIn) {
      setFormError('Please tick the box to receive your pass and cafe invites.');
      return;
    }

    const birthday = bdayMonth && bdayDay ? `${bdayMonth}-${bdayDay}` : '';

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        duplicate: boolean;
        message: string;
        delivery?: DeliveryInfo;
        pass: GuestPass;
      }>(`/api/public/${encodeURIComponent(slug)}/signup`, {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          phone: digits,
          email: email.trim(),
          birthday,
          tableCode: tableCode || undefined,
          optIn: true,
        }),
      });
      setPass(res.pass);
      setDelivery(
        res.delivery || {
          attempted: false,
          channel: 'none',
          status: 'NOT_SENT',
          detail: 'Saved below — screenshot anytime',
        }
      );
      setDuplicateNote(res.duplicate ? 'Welcome back — here is your existing reward pass.' : '');
      setStage('animating');
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not unlock your pass right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="paper-grain flex min-h-screen items-center justify-center bg-[#FAF7F2] px-5">
        <div className="w-full max-w-[390px] space-y-4">
          <div className="h-16 animate-pulse rounded-2xl bg-[#F3EEE5]" />
          <div className="h-80 animate-pulse rounded-2xl bg-[#F3EEE5]" />
        </div>
      </div>
    );
  }

  if (loadError || !cafe) {
    return (
      <div className="paper-grain flex min-h-screen items-center justify-center bg-[#FAF7F2] px-5">
        <div className="tb-card w-full max-w-[390px] p-7 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-[#B24334]" strokeWidth={1.75} />
          <h1 className="font-display mt-3 text-2xl font-semibold text-[#1F1A17]">Cafe not found</h1>
          <p className="mt-2 text-sm text-[#6B6056]">
            {loadError || 'This QR link does not match an active cafe page.'}
          </p>
          <Link to="/" className="tb-btn-espresso mt-6 inline-block px-5 py-2.5 text-sm">
            Back to TableBack
          </Link>
        </div>
      </div>
    );
  }

  const stampText = shortOfferStamp(cafe.welcomeOfferTitle);
  const deliveryPositive = delivery?.status === 'SENT' || delivery?.status === 'DELIVERED';
  const deliveryWarn = delivery?.status === 'FAILED' || delivery?.status === 'QUOTA_EXHAUSTED';

  return (
    <div className="paper-grain min-h-screen bg-[#FAF7F2] px-4 py-6 text-[#1F1A17] sm:py-10">
      <div className="mx-auto w-full max-w-[420px]">
        {/* Cafe Masthead with Uploaded Logo */}
        <header className="mb-5 flex items-center gap-3.5 px-1">
          {cafe.logoUrl ? (
            <img
              src={cafe.logoUrl}
              alt={cafe.name}
              className="h-12 w-12 shrink-0 rounded-xl border border-[#E6DFD3] bg-white object-cover"
            />
          ) : (
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-sm font-semibold text-[#FAF7F2]"
              style={{ backgroundColor: cafe.accentColor || '#1F1A17' }}
            >
              {cafe.logoInitials || cafe.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-display truncate text-2xl font-semibold leading-tight text-[#1F1A17]">
              {cafe.name}
            </h1>
            <p className="truncate text-xs text-[#6B6056]">
              {cafe.city}
              {tableCode ? ` · Table ${tableCode}` : ''}
            </p>
          </div>
        </header>

        {/* STAGE 1: 1-Screen Mobile Claim Form */}
        {stage === 'form' && (
          <div className="ticket-pass overflow-hidden">
            {cafe.coverImageUrl && (
              <div className="relative h-36 w-full overflow-hidden">
                <img src={cafe.coverImageUrl} alt={cafe.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1F1A17]/40 to-transparent" />
              </div>
            )}

            <div className="bg-[#F7F1E3] px-6 py-5">
              <p className="text-xs font-semibold text-[#966F2F]">Welcome reward</p>
              <p className="font-display mt-1 text-[26px] font-semibold leading-tight text-[#1F1A17]">
                {cafe.welcomeOfferTitle}
              </p>
              {cafe.welcomeOfferDesc && (
                <p className="mt-1 text-xs text-[#6B6056]">{cafe.welcomeOfferDesc}</p>
              )}
              {cafe.offerMinBill && cafe.offerMinBill > 0 ? (
                <p className="mt-1 text-[11px] font-medium text-[#966F2F]">
                  Valid on orders above {formatInr(cafe.offerMinBill)}
                </p>
              ) : null}
            </div>

            <div className="ticket-perforation px-6 pb-6 pt-5">
              {formError && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#B24334]/25 bg-[#FAECEA] px-3.5 py-2.5 text-xs text-[#B24334]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="guest-name" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                    Your name
                  </label>
                  <input
                    id="guest-name"
                    className="tb-input"
                    placeholder="Your full name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="guest-phone" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                    WhatsApp / Mobile
                  </label>
                  <div className="flex items-center rounded-xl border border-[#E6DFD3] bg-white focus-within:border-[#B58A42] focus-within:ring-[3px] focus-within:ring-[#F7F1E3]">
                    <span className="tabular-nums border-r border-[#E6DFD3] px-3 py-2.5 text-sm font-medium text-[#6B6056]">
                      +91
                    </span>
                    <input
                      id="guest-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      className="tabular-nums w-full bg-transparent px-3 py-2.5 text-[15px] text-[#1F1A17] placeholder:text-[#8E8276] focus:outline-none"
                      placeholder="10-digit mobile number"
                      value={phoneRaw}
                      onChange={(e) => setPhoneRaw(formatIndianMobile(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                    Birthday (for a birthday treat)
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      aria-label="Birthday day"
                      className="tb-input tabular-nums"
                      value={bdayDay}
                      onChange={(e) => setBdayDay(e.target.value)}
                    >
                      <option value="">Day</option>
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {Number(d)}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Birthday month"
                      className="tb-input"
                      value={bdayMonth}
                      onChange={(e) => setBdayMonth(e.target.value)}
                    >
                      <option value="">Month</option>
                      {MONTHS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="guest-email" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                    Email <span className="font-normal text-[#8E8276]">(optional, for a backup copy)</span>
                  </label>
                  <input
                    id="guest-email"
                    type="email"
                    autoComplete="email"
                    className="tb-input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-relaxed text-[#6B6056]">
                  <input
                    type="checkbox"
                    checked={optIn}
                    onChange={(e) => setOptIn(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D8CEBF] accent-[#B58A42]"
                  />
                  <span>
                    Send me this pass and occasional birthday or festival offers from {cafe.name}. I can opt out anytime.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="tb-btn-primary w-full py-3.5 text-[15px]"
                >
                  {submitting ? 'Unlocking your pass…' : 'Claim my reward pass'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* STAGE 2: Front-Facing 3D Celebration Friend */}
        {stage === 'animating' && pass && (
          <div className="tb-card p-6 text-center">
            <p className="font-display text-2xl font-semibold text-[#1F1A17]">Your pass is ready!</p>
            <p className="mt-1 text-xs text-[#6B6056]">
              {stampText} at {cafe.name}
            </p>
            <div className="mt-2">
              <RandomCuteFriend3D key={replayToken} loop={false} onComplete={handleAnimDone} />
            </div>
            <button
              type="button"
              onClick={() => setStage('pass')}
              className="mx-auto mt-1 block text-xs font-medium text-[#6B6056] underline-offset-4 hover:text-[#1F1A17] hover:underline"
            >
              Skip to pass
            </button>
          </div>
        )}

        {/* STAGE 3: Perforated Reward Pass Ticket */}
        {stage === 'pass' && pass && (
          <div className="space-y-4">
            {duplicateNote && (
              <div className="rounded-xl border border-[#B58A42]/30 bg-[#F7F1E3] px-4 py-2.5 text-center text-xs font-medium text-[#966F2F]">
                {duplicateNote}
              </div>
            )}

            <div className="ticket-pass overflow-hidden">
              {cafe.coverImageUrl && (
                <div className="h-24 w-full overflow-hidden">
                  <img src={cafe.coverImageUrl} alt="" className="h-full w-full object-cover" />
                </div>
              )}

              <div className="bg-[#F7F1E3] px-6 pb-5 pt-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#966F2F]">{cafe.name}</p>
                    <h2 className="font-display mt-1 text-2xl font-semibold leading-tight text-[#1F1A17]">
                      {cafe.welcomeOfferTitle}
                    </h2>
                    <p className="mt-1 text-xs text-[#6B6056]">Issued to {pass.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplayToken((n) => n + 1);
                      setStage('animating');
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E6DFD3] bg-white px-3 py-1.5 text-[11px] font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
                    title="Replay celebration"
                  >
                    <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                    Replay
                  </button>
                </div>

                {delivery && (
                  <div
                    className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                      deliveryPositive
                        ? 'bg-[#EAF3EE] text-[#2D6A4F]'
                        : deliveryWarn
                          ? 'bg-[#FBF2E6] text-[#B26A27]'
                          : 'border border-[#E6DFD3] bg-white text-[#6B6056]'
                    }`}
                  >
                    {deliveryPositive ? (
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>{delivery.detail}</span>
                  </div>
                )}
              </div>

              <div className="ticket-perforation px-6 py-6 text-center">
                <div className="mx-auto inline-flex rounded-2xl border border-[#E6DFD3] bg-white p-4">
                  <QRCodeSVG
                    value={`CODE=${pass.couponCode}&CAFE=${cafe.slug}`}
                    size={168}
                    level="M"
                    fgColor="#1F1A17"
                    bgColor="#FFFFFF"
                  />
                </div>

                <div className="mt-4">
                  <p className="text-xs text-[#6B6056]">Show this code at the billing counter</p>
                  <div className="mt-1.5 flex items-center justify-center gap-2">
                    <p className="tabular-nums font-display text-3xl font-semibold tracking-[0.06em] text-[#1F1A17]">
                      {pass.couponCode}
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(pass.couponCode).catch(() => {});
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      className="rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] p-1.5 text-[#6B6056] hover:border-[#B58A42] hover:text-[#1F1A17]"
                      aria-label="Copy pass code"
                    >
                      {copiedCode ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-[#6B6056]">
                    {pass.redeemed
                      ? 'Already redeemed'
                      : pass.expiresAt
                        ? `Valid until ${formatShortDate(pass.expiresAt)}`
                        : `Valid for ${cafe.offerValidDays || 30} days`}
                  </p>
                </div>

                {pass.stampCardEnabled && (
                  <div className="mt-5 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-4 py-3 text-left">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1F1A17]">
                        <Award className="h-3.5 w-3.5 text-[#B58A42]" strokeWidth={1.75} />
                        Visit stamps
                      </span>
                      <span className="tabular-nums text-[#6B6056]">
                        {pass.stampsCount} / {pass.stampTarget}
                      </span>
                    </div>
                    <div className="mt-2.5 flex gap-1.5">
                      {Array.from({ length: pass.stampTarget }, (_, idx) => (
                        <span
                          key={idx}
                          className={`h-2.5 flex-1 rounded-full ${
                            idx < pass.stampsCount ? 'bg-[#B58A42]' : 'bg-[#E6DFD3]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-[#6B6056]">Next reward: {pass.stampReward}</p>
                  </div>
                )}

                {cafe.waCommunityUrl && (
                  <a
                    href={cafe.waCommunityUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#2D6A4F]/30 bg-[#EAF3EE] px-4 py-2.5 text-xs font-semibold text-[#2D6A4F] transition hover:bg-[#DDECE4]"
                  >
                    Join {cafe.name} WhatsApp updates
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between px-2 text-[11px] text-[#6B6056]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" strokeWidth={1.75} />
                Powered by TableBack
              </span>
              <Link
                to={`/c/${cafe.slug}/unsubscribe?token=${encodeURIComponent(pass.unsubscribeToken)}`}
                className="hover:text-[#1F1A17] hover:underline"
              >
                Unsubscribe
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const UnsubscribePage: React.FC = () => {
  const { slug = '' } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  const confirm = async () => {
    setState('busy');
    try {
      const res = await apiFetch<{ message: string }>(`/api/public/${encodeURIComponent(slug)}/unsubscribe`, {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      setMsg(res.message);
      setState('done');
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Could not process unsubscribe link.');
      setState('error');
    }
  };

  return (
    <div className="paper-grain flex min-h-screen items-center justify-center bg-[#FAF7F2] px-5 text-[#1F1A17]">
      <div className="tb-card w-full max-w-sm p-7 text-center">
        <h1 className="font-display text-2xl font-semibold">Manage messages</h1>
        {state === 'done' ? (
          <p className="mt-3 rounded-xl bg-[#EAF3EE] p-3 text-sm text-[#2D6A4F]">{msg}</p>
        ) : state === 'error' ? (
          <p className="mt-3 rounded-xl bg-[#FAECEA] p-3 text-sm text-[#B24334]">{msg}</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-[#6B6056]">
              Confirm below to stop receiving offers and festival messages from this cafe.
            </p>
            <button
              type="button"
              disabled={state === 'busy' || !token}
              onClick={confirm}
              className="tb-btn-espresso mt-6 w-full py-3 text-sm"
            >
              {state === 'busy' ? 'Updating…' : 'Unsubscribe me'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

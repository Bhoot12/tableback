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
  RefreshCw,
  Search,
  Sparkles,
  MessageCircle,
  Heart,
  Download,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, formatShortDate } from '../lib/api';
import { getPassTheme } from '../lib/passThemes';
import { GuestPassRevealCeremony } from '../components/GuestPassRevealCeremony';
import { PeekingCardBuddy, type PeekingMood } from '../components/PeekingCardBuddy';
import { PremiumSelect } from '../components/PremiumSelect';

interface GuestFormConfig {
  showName: boolean;
  requireName: boolean;
  showPhone: boolean;
  requirePhone: boolean;
  showBirthday: boolean;
  requireBirthday: boolean;
  showEmail: boolean;
  requireEmail: boolean;
  requirePhoneOtp: boolean;
  showWaJoin: boolean;
  requireWaJoin: boolean;
  customQuestionLabel: string;
  requireCustomQuestion: boolean;
  passTheme: 'warm_cream' | 'cute_pastel' | 'midnight_vip' | 'matcha_fresh' | 'jaipur_clay' | 'festive_gold';
  offerBadge: string;
  offerFinePrint: string;
  offerBannerUrl: string;
  socialLabel: string;
  socialUrl: string;
}

const DEFAULT_FORM_CFG: GuestFormConfig = {
  showName: true,
  requireName: true,
  showPhone: true,
  requirePhone: true,
  showBirthday: true,
  requireBirthday: false,
  showEmail: true,
  requireEmail: false,
  requirePhoneOtp: true,
  showWaJoin: true,
  requireWaJoin: false,
  customQuestionLabel: '',
  requireCustomQuestion: false,
  passTheme: 'warm_cream',
  offerBadge: 'Welcome reward',
  offerFinePrint: '',
  offerBannerUrl: '',
  socialLabel: '',
  socialUrl: '',
};

function getOrCreateDeviceKey(): string {
  try {
    const existing = localStorage.getItem('tb_device_key');
    if (existing && existing.length >= 12) return existing;
    const generated = `dev_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
    localStorage.setItem('tb_device_key', generated);
    return generated;
  } catch {
    return `dev_fallback_${Date.now()}`;
  }
}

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
  guestFormConfig?: GuestFormConfig;
  otpDeliveryAvailable?: boolean;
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
  passToken?: string;
  isBonusVoucher?: boolean;
  isExpired?: boolean;
  redeemed: boolean;
  redeemedAt?: string | null;
  expiresAt?: string;
  totalVisits?: number;
  offerTitle?: string;
  offerMinBill?: number;
  stampsCount: number;
  stampTarget: number;
  stampReward: string;
  stampCardEnabled: boolean;
  unsubscribeToken: string;
}

const MONTH_OPTIONS = [
  { value: '', label: 'Month' },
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

const DAYS_PER_MONTH: Record<string, number> = {
  '01': 31, '02': 29, '03': 31, '04': 30, '05': 31, '06': 30,
  '07': 31, '08': 31, '09': 30, '10': 31, '11': 30, '12': 31,
};

function getDayOptionsForMonth(month: string) {
  const maxDay = DAYS_PER_MONTH[month] || 31;
  return [
    { value: '', label: 'Day' },
    ...Array.from({ length: maxDay }, (_, i) => ({
      value: String(i + 1).padStart(2, '0'),
      label: String(i + 1),
    })),
  ];
}

const WA_SPARKLES = [
  { wx: '-36px', wy: '-42px', wrot: '-20deg', color: '#25D366', kind: 'heart' },
  { wx: '34px', wy: '-46px', wrot: '24deg', color: '#B58A42', kind: 'spark' },
  { wx: '-16px', wy: '-58px', wrot: '-12deg', color: '#2D6A4F', kind: 'spark' },
  { wx: '18px', wy: '-56px', wrot: '16deg', color: '#25D366', kind: 'heart' },
  { wx: '-48px', wy: '-22px', wrot: '-30deg', color: '#B58A42', kind: 'spark' },
  { wx: '46px', wy: '-24px', wrot: '30deg', color: '#1D9A54', kind: 'heart' },
];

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

function savePassLocally(slug: string, pass: GuestPass) {
  try {
    localStorage.setItem(`tb_guest_pass_${slug}`, JSON.stringify(pass));
  } catch {
    // ignore storage errors
  }
}

function readSavedPass(slug: string): GuestPass | null {
  try {
    const raw = localStorage.getItem(`tb_guest_pass_${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestPass;
    if (parsed && parsed.phone && parsed.couponCode) return parsed;
    return null;
  } catch {
    return null;
  }
}

function clearSavedPass(slug: string) {
  try {
    localStorage.removeItem(`tb_guest_pass_${slug}`);
  } catch {
    // ignore
  }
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
  const [formMode, setFormMode] = useState<'new' | 'find'>('new');
  const [replayToken, setReplayToken] = useState(0);
  const [pass, setPass] = useState<GuestPass | null>(null);
  const [delivery, setDelivery] = useState<DeliveryInfo | null>(null);
  const [duplicateNote, setDuplicateNote] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [refreshingPass, setRefreshingPass] = useState(false);

  const [name, setName] = useState('');
  const [phoneRaw, setPhoneRaw] = useState('');
  const [findPhoneRaw, setFindPhoneRaw] = useState('');
  const [findEmail, setFindEmail] = useState('');
  const [findName, setFindName] = useState('');
  const [bdayDay, setBdayDay] = useState('');
  const [bdayMonth, setBdayMonth] = useState('');
  const [email, setEmail] = useState('');
  const [customAnswer, setCustomAnswer] = useState('');
  const [optIn, setOptIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [savingPassImg, setSavingPassImg] = useState(false);
  const passQrRef = React.useRef<HTMLDivElement | null>(null);

  // Connected peeking buddy reaction & 3D tactile QR pass tilt state
  const [passBuddyBurst, setPassBuddyBurst] = useState(0);
  const [passBuddyMsg, setPassBuddyMsg] = useState('Tap me!');
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  // WhatsApp Join interactive animation state
  const [joinedWa, setJoinedWa] = useState(false);
  const [waBurstKey, setWaBurstKey] = useState(0);

  // Mobile OTP state
  const [otpSending, setOtpSending] = useState(false);
  const [otpSentForPhone, setOtpSentForPhone] = useState('');
  const [otpMode, setOtpMode] = useState<'none' | 'sms' | 'whatsapp' | 'email' | 'pending_dlt' | 'failed'>('none');
  const [otpCode, setOtpCode] = useState('');
  const [otpHint, setOtpHint] = useState('');
  const [otpNote, setOtpNote] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);

  const handleAnimDone = useCallback(() => setStage('pass'), []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = window.setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [otpCooldown]);

  const refreshPassByPhone = useCallback(
    async (phone: string, showSpinner = false, auth?: { passToken?: string; code?: string }): Promise<GuestPass | null> => {
      if (!slug || !phone) return null;
      if (showSpinner) setRefreshingPass(true);
      try {
        const qs = new URLSearchParams();
        if (auth?.passToken) qs.set('passToken', auth.passToken);
        else if (auth?.code) qs.set('code', auth.code);
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        const res = await apiFetch<{ pass: GuestPass }>(
          `/api/public/${encodeURIComponent(slug)}/pass/${encodeURIComponent(phone)}${suffix}`
        );
        setPass(res.pass);
        savePassLocally(slug, res.pass);
        return res.pass;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404 && !showSpinner) {
          clearSavedPass(slug);
          setPass(null);
          setStage('form');
        }
        return null;
      } finally {
        if (showSpinner) setRefreshingPass(false);
      }
    },
    [slug]
  );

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
      .then((res) => {
        setCafe(res.cafe);
        const saved = readSavedPass(slug);
        if (saved) {
          setPass(saved);
          setStage('pass');
          refreshPassByPhone(saved.phone, false, { passToken: saved.passToken, code: saved.couponCode });
        }
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Cafe page not found.'))
      .finally(() => setLoading(false));
  }, [slug, tableCode, refreshPassByPhone]);

  // Clamp birthday day when month changes (e.g. Feb -> max 29)
  useEffect(() => {
    if (!bdayMonth || !bdayDay) return;
    const maxDay = DAYS_PER_MONTH[bdayMonth] || 31;
    if (Number(bdayDay) > maxDay) {
      setBdayDay(String(maxDay).padStart(2, '0'));
    }
  }, [bdayMonth, bdayDay]);

  const formCfg: GuestFormConfig = { ...DEFAULT_FORM_CFG, ...(cafe?.guestFormConfig || {}) };
  const phoneDigits = phoneRaw.replace(/\D/g, '');
  const phoneValid = /^[6-9]\d{9}$/.test(phoneDigits);
  const otpActiveForCurrentPhone = otpSentForPhone === phoneDigits && otpMode !== 'none';
  const otpMustSendFirst = Boolean(formCfg.requirePhoneOtp && cafe?.otpDeliveryAvailable && !otpActiveForCurrentPhone);
  const otpInputRequired =
    formCfg.requirePhoneOtp &&
    otpActiveForCurrentPhone &&
    (otpMode === 'sms' || otpMode === 'whatsapp' || otpMode === 'email' || Boolean(otpHint));

  const handleSendOtp = async () => {
    setFormError('');
    setOtpNote('');
    if (!phoneValid) {
      setFormError('Enter a valid 10-digit Indian mobile number first.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        otpMode: 'sms' | 'whatsapp' | 'email' | 'pending_dlt' | 'failed';
        sandboxOtp?: string;
        smsError?: string;
      }>(`/api/public/${encodeURIComponent(slug)}/send-otp`, {
        method: 'POST',
        body: JSON.stringify({ phone: phoneDigits, email: email.trim() }),
      });
      setOtpSentForPhone(phoneDigits);
      setOtpMode(res.otpMode);
      setOtpHint(res.sandboxOtp || '');
      setOtpCooldown(30);
      if (res.otpMode === 'sms') setOtpNote('4-digit OTP sent via SMS.');
      else if (res.otpMode === 'whatsapp') setOtpNote('4-digit OTP sent to your WhatsApp.');
      else if (res.otpMode === 'email') setOtpNote('4-digit OTP sent to your email.');
      else if (res.sandboxOtp) setOtpNote(`Dev verification code ready: ${res.sandboxOtp}`);
      else setOtpNote('Mobile checked — instant pass unlocked (SMS OTP activating soon).');
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not send OTP right now.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleJoinWhatsApp = () => {
    if (!cafe?.waCommunityUrl || !/^https:\/\//i.test(cafe.waCommunityUrl)) return;
    window.open(cafe.waCommunityUrl, '_blank', 'noopener,noreferrer');
    setJoinedWa(true);
    setWaBurstKey((k) => k + 1);
  };

  const handleSavePassImage = async () => {
    const svgEl = passQrRef.current?.querySelector('svg');
    if (!svgEl || !pass || !cafe) return;
    setSavingPassImg(true);
    try {
      const w = 780;
      const h = 1040;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E6DFD3';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(42, 42, w - 84, h - 84, 34);
      ctx.fill();
      ctx.stroke();

      const pt = getPassTheme(formCfg.passTheme);
      ctx.fillStyle = pt.canvasHeaderBg;
      ctx.beginPath();
      ctx.roundRect(44, 44, w - 88, 250, [32, 32, 0, 0]);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = pt.canvasBadgeColor;
      ctx.font = '700 24px system-ui, sans-serif';
      ctx.fillText(cafe.name, w / 2, 108, w - 140);
      ctx.fillStyle = pt.canvasTitleColor;
      ctx.font = '700 42px Georgia, serif';
      ctx.fillText(pass.offerTitle || cafe.welcomeOfferTitle, w / 2, 178, w - 140);
      ctx.fillStyle = pt.dark ? '#D8CEBF' : '#6B6056';
      ctx.font = '500 22px system-ui, sans-serif';
      ctx.fillText(`Issued to ${pass.name}`, w / 2, 232, w - 140);

      // Dashed perforation
      ctx.strokeStyle = '#D8CEBF';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(64, 294);
      ctx.lineTo(w - 64, 294);
      ctx.stroke();
      ctx.setLineDash([]);

      const svgXml = new XMLSerializer().serializeToString(svgEl);
      const blob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });
      if (qrImg) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#E6DFD3';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(w / 2 - 200, 340, 400, 400, 26);
        ctx.fill();
        ctx.stroke();
        ctx.drawImage(qrImg, w / 2 - 170, 370, 340, 340);
      }
      URL.revokeObjectURL(url);

      ctx.fillStyle = '#6B6056';
      ctx.font = '500 22px system-ui, sans-serif';
      ctx.fillText('SHOW THIS CODE AT BILLING', w / 2, 800);
      ctx.fillStyle = '#1F1A17';
      ctx.font = '700 58px Georgia, serif';
      ctx.fillText(pass.couponCode, w / 2, 875);

      if (pass.expiresAt) {
        ctx.fillStyle = '#6B6056';
        ctx.font = '500 22px system-ui, sans-serif';
        ctx.fillText(`Valid until ${formatShortDate(pass.expiresAt)}`, w / 2, 932);
      }

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `${cafe.slug}-pass-${pass.couponCode}.png`;
      a.click();
    } finally {
      setSavingPassImg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (formCfg.showName && formCfg.requireName && name.trim().length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    if (formCfg.showPhone && formCfg.requirePhone && !phoneValid) {
      setFormError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (formCfg.showPhone && phoneDigits.length > 0 && !phoneValid) {
      setFormError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (formCfg.showPhone && phoneValid && otpMustSendFirst) {
      await handleSendOtp();
      setFormError('We sent a 4-digit OTP to verify your mobile number. Enter it above to claim your pass.');
      return;
    }
    if (formCfg.showPhone && phoneValid && otpInputRequired && otpCode.trim().length < 4) {
      setFormError('Enter the 4-digit OTP code sent to verify your mobile number.');
      return;
    }
    if (formCfg.showBirthday && formCfg.requireBirthday && (!bdayMonth || !bdayDay)) {
      setFormError('Please select your birthday day and month.');
      return;
    }
    if (formCfg.showEmail && formCfg.requireEmail && !email.trim()) {
      setFormError('Please enter your email address.');
      return;
    }
    if (formCfg.customQuestionLabel && formCfg.requireCustomQuestion && !customAnswer.trim()) {
      setFormError(`Please answer: ${formCfg.customQuestionLabel}`);
      return;
    }
    if (cafe?.waCommunityUrl && formCfg.showWaJoin && formCfg.requireWaJoin && !joinedWa) {
      setFormError(`Please tap the WhatsApp button to join ${cafe.name} first.`);
      return;
    }
    if (!optIn) {
      setFormError('Please tick the box to receive your pass and cafe invites.');
      return;
    }

    const birthday = formCfg.showBirthday && bdayMonth && bdayDay ? `${bdayMonth}-${bdayDay}` : '';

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
          name: formCfg.showName ? name.trim() : '',
          phone: formCfg.showPhone ? phoneDigits : '',
          email: formCfg.showEmail ? email.trim() : '',
          birthday,
          customAnswer: formCfg.customQuestionLabel ? customAnswer.trim() : '',
          otpCode: formCfg.showPhone && otpActiveForCurrentPhone ? otpCode.trim() : '',
          deviceKey: !formCfg.showPhone && !formCfg.showEmail ? getOrCreateDeviceKey() : undefined,
          joinedWaChannel:
            cafe?.waCommunityUrl && formCfg.showWaJoin && (formCfg.requireWaJoin || joinedWa)
              ? joinedWa
              : undefined,
          tableCode: tableCode || undefined,
          optIn: true,
        }),
      });
      setPass(res.pass);
      savePassLocally(slug, res.pass);
      setDelivery(
        res.delivery || {
          attempted: false,
          channel: 'none',
          status: 'NOT_SENT',
          detail: 'Saved on this phone — revisit anytime',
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

  const handleFindPass = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const useEmailLookup = !formCfg.showPhone && formCfg.showEmail;
    let identifier = '';
    if (useEmailLookup) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(findEmail.trim())) {
        setFormError('Enter your registered email address.');
        return;
      }
      identifier = findEmail.trim().toLowerCase();
    } else {
      const digits = findPhoneRaw.replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(digits)) {
        setFormError('Enter your 10-digit Indian mobile number starting with 6–9.');
        return;
      }
      identifier = digits;
    }
    if (formCfg.showName && findName.trim().length < 2) {
      setFormError('Enter the first name you registered with so we can verify your pass.');
      return;
    }
    setSubmitting(true);
    try {
      const qs = findName.trim() ? `?name=${encodeURIComponent(findName.trim())}` : '';
      const res = await apiFetch<{ pass: GuestPass }>(
        `/api/public/${encodeURIComponent(slug)}/pass/${encodeURIComponent(identifier)}${qs}`
      );
      setPass(res.pass);
      savePassLocally(slug, res.pass);
      setDuplicateNote('');
      setDelivery({
        attempted: false,
        channel: 'none',
        status: 'NOT_SENT',
        detail: 'Saved on this phone — revisit anytime',
      });
      setStage('pass');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setFormError('No pass found for that mobile number yet. Switch to "New guest" to claim your welcome reward.');
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Could not look up your pass right now.');
      }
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
  const passTheme = getPassTheme(formCfg.passTheme);
  const activeBanner = formCfg.offerBannerUrl || cafe.coverImageUrl || null;
  const deliveryPositive = delivery?.status === 'SENT' || delivery?.status === 'DELIVERED';
  const deliveryWarn = delivery?.status === 'FAILED' || delivery?.status === 'QUOTA_EXHAUSTED';
  const stampRewardReady = Boolean(pass && pass.stampCardEnabled && pass.stampsCount >= pass.stampTarget);
  const useEmailFind = !formCfg.showPhone && formCfg.showEmail;

  // Compute live connected form buddy mood & warm reaction bubble as guest types
  const firstNameTyped = name.trim().split(/\s+/)[0] || '';
  const formBuddyMood: PeekingMood = submitting
    ? 'excited'
    : bdayMonth && bdayDay
      ? 'happy'
      : phoneValid
        ? 'happy'
        : name.trim().length > 0 || phoneDigits.length > 0
          ? 'typing'
          : 'idle';
  const formBuddyBubble = submitting
    ? 'Unsealing pass…'
    : formMode === 'find'
      ? 'Welcome back!'
      : bdayMonth && bdayDay
        ? 'Birthday treat!'
        : phoneValid
          ? firstNameTyped
            ? `Ready, ${firstNameTyped}!`
            : 'Number verified!'
          : firstNameTyped.length >= 2
            ? `Hi, ${firstNameTyped}!`
            : '';

  const handlePassPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setCardTilt({
      rx: (0.5 - py) * 5.5,
      ry: (px - 0.5) * 6.5,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const resetPassTilt = () => setCardTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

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

        {/* STAGE 1: 1-Screen Mobile Claim Form / Find Existing Pass */}
        {stage === 'form' && (
          <div>
            <PeekingCardBuddy
              character="bear"
              mood={formBuddyMood}
              bubbleText={formBuddyBubble}
              burstKey={phoneValid ? 1 : 0}
              className="h-[104px]"
            />
            <div className={`ticket-pass relative overflow-hidden ${passTheme.headerBorder}`}>
            {activeBanner && (
              <div className="relative h-36 w-full overflow-hidden">
                <img src={activeBanner} alt={cafe.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1F1A17]/40 to-transparent" />
              </div>
            )}

            <div className={`${passTheme.headerBg} px-6 py-5`}>
              <p className={`text-xs font-semibold ${passTheme.badgeClass}`}>
                {formCfg.offerBadge || 'Welcome reward'}
              </p>
              <p className={`font-display mt-1 text-[26px] font-semibold leading-tight ${passTheme.titleClass}`}>
                {cafe.welcomeOfferTitle}
              </p>
              {cafe.welcomeOfferDesc && (
                <p className={`mt-1 text-xs ${passTheme.subTextClass}`}>{cafe.welcomeOfferDesc}</p>
              )}
              {cafe.offerMinBill && cafe.offerMinBill > 0 ? (
                <p className={`mt-1 text-[11px] font-medium ${passTheme.accentTextClass}`}>
                  Valid on orders above {formatInr(cafe.offerMinBill)}
                </p>
              ) : null}
              {formCfg.offerFinePrint && (
                <p className={`mt-1 text-[11px] opacity-85 ${passTheme.subTextClass}`}>{formCfg.offerFinePrint}</p>
              )}
            </div>

            <div className="ticket-perforation px-6 pb-6 pt-5">
              {/* Toggle: New Guest vs Find My Pass */}
              <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3EEE5] p-1 text-xs font-semibold">
                {formCfg.socialUrl && /^https:\/\//i.test(formCfg.socialUrl) && (
                  <a
                    href={formCfg.socialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#B58A42]/40 bg-[#F7F1E3] px-4 py-2.5 text-xs font-semibold text-[#966F2F] transition hover:border-[#B58A42]"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.85} />
                    {formCfg.socialLabel || `Follow ${cafe.name}`}
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setFormMode('new');
                  }}
                  className={`rounded-lg py-2 transition ${
                    formMode === 'new' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
                  }`}
                >
                  New guest
                </button>
                {formCfg.socialUrl && /^https:\/\//i.test(formCfg.socialUrl) && (
                  <a
                    href={formCfg.socialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#B58A42]/40 bg-[#F7F1E3] px-4 py-2.5 text-xs font-semibold text-[#966F2F] transition hover:border-[#B58A42]"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.85} />
                    {formCfg.socialLabel || `Follow ${cafe.name}`}
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setFormMode('find');
                  }}
                  className={`rounded-lg py-2 transition ${
                    formMode === 'find' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
                  }`}
                >
                  Find my pass
                </button>
              </div>

              {formError && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#B24334]/25 bg-[#FAECEA] px-3.5 py-2.5 text-xs text-[#B24334]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{formError}</span>
                </div>
              )}

              {formMode === 'find' ? (
                <form onSubmit={handleFindPass} className="space-y-4">
                  <p className="text-xs leading-relaxed text-[#6B6056]">
                    Already claimed a pass at {cafe.name}? Enter your registered{' '}
                    {useEmailFind ? 'email address' : 'mobile number'} to reopen your QR code and visit stamps.
                  </p>
                  {formCfg.showName && (
                    <div>
                      <label htmlFor="find-name" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                        Your registered first name
                      </label>
                      <input
                        id="find-name"
                        type="text"
                        autoComplete="given-name"
                        className="tb-input"
                        placeholder="e.g. Ananya"
                        value={findName}
                        onChange={(e) => setFindName(e.target.value)}
                        required
                      />
                    </div>
                  )}
                  {useEmailFind ? (
                    <div>
                      <label htmlFor="find-email" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                        Registered email / Gmail
                      </label>
                      <input
                        id="find-email"
                        type="email"
                        autoComplete="email"
                        className="tb-input"
                        placeholder="you@gmail.com"
                        value={findEmail}
                        onChange={(e) => setFindEmail(e.target.value)}
                        required
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="find-phone" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                        Registered mobile number
                      </label>
                      <div className="flex items-center rounded-xl border border-[#E6DFD3] bg-white focus-within:border-[#B58A42] focus-within:ring-[3px] focus-within:ring-[#F7F1E3]">
                        <span className="tabular-nums border-r border-[#E6DFD3] px-3 py-2.5 text-sm font-medium text-[#6B6056]">
                          +91
                        </span>
                        <input
                          id="find-phone"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          className="tabular-nums w-full bg-transparent px-3 py-2.5 text-[15px] text-[#1F1A17] placeholder:text-[#8E8276] focus:outline-none"
                          placeholder="10-digit mobile number"
                          value={findPhoneRaw}
                          onChange={(e) => setFindPhoneRaw(formatIndianMobile(e.target.value))}
                          required
                        />
                      </div>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="tb-btn-espresso inline-flex w-full items-center justify-center gap-2 py-3.5 text-[15px]"
                  >
                    <Search className="h-4 w-4" strokeWidth={1.75} />
                    {submitting ? 'Looking up…' : 'Open my pass'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {formCfg.showName && (
                    <div>
                      <label htmlFor="guest-name" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                        Your name{' '}
                        {formCfg.requireName ? (
                          <span className="text-[#B24334]">*</span>
                        ) : (
                          <span className="font-normal text-[#8E8276]">(optional)</span>
                        )}
                      </label>
                      <input
                        id="guest-name"
                        className="tb-input"
                        placeholder="Your full name"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required={formCfg.requireName}
                      />
                    </div>
                  )}

                  {formCfg.showPhone && (
                    <div>
                      <label htmlFor="guest-phone" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                        WhatsApp / Mobile{' '}
                        {formCfg.requirePhone ? (
                          <span className="text-[#B24334]">*</span>
                        ) : (
                          <span className="font-normal text-[#8E8276]">(optional)</span>
                        )}
                      </label>
                      <div className="flex items-center gap-1 rounded-xl border border-[#E6DFD3] bg-white pr-1.5 focus-within:border-[#B58A42] focus-within:ring-[3px] focus-within:ring-[#F7F1E3]">
                        <span className="tabular-nums border-r border-[#E6DFD3] px-3 py-2.5 text-sm font-medium text-[#6B6056]">
                          +91
                        </span>
                        <input
                          id="guest-phone"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          className="tabular-nums min-w-0 flex-1 bg-transparent px-2.5 py-2.5 text-[15px] text-[#1F1A17] placeholder:text-[#8E8276] focus:outline-none"
                          placeholder="10-digit mobile"
                          value={phoneRaw}
                          onChange={(e) => {
                            const next = formatIndianMobile(e.target.value);
                            setPhoneRaw(next);
                            if (next.replace(/\D/g, '') !== otpSentForPhone) {
                              setOtpMode('none');
                              setOtpCode('');
                              setOtpHint('');
                              setOtpNote('');
                            }
                          }}
                          required={formCfg.requirePhone}
                        />
                        {formCfg.requirePhoneOtp && (
                          <button
                            type="button"
                            disabled={!phoneValid || otpSending || otpCooldown > 0}
                            onClick={handleSendOtp}
                            className="shrink-0 rounded-lg bg-[#F7F1E3] px-2.5 py-1.5 text-[11px] font-semibold text-[#966F2F] transition hover:bg-[#EFE4CC] disabled:opacity-45"
                          >
                            {otpSending
                              ? 'Sending…'
                              : otpCooldown > 0
                                ? `Resend ${otpCooldown}s`
                                : otpActiveForCurrentPhone
                                  ? 'Resend'
                                  : 'Send OTP'}
                          </button>
                        )}
                      </div>

                      {otpNote && (
                        <p
                          className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            otpInputRequired ? 'bg-[#F7F1E3] text-[#966F2F]' : 'bg-[#EAF3EE] text-[#2D6A4F]'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                          {otpNote}
                        </p>
                      )}

                      {otpInputRequired && (
                        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#B58A42]/30 bg-[#FAF7F2] px-3 py-2">
                          <span className="text-xs font-medium text-[#6B6056]">Enter OTP:</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            placeholder="4 digits"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            className="tabular-nums w-24 rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-center text-sm font-semibold tracking-[0.2em] text-[#1F1A17] focus:border-[#B58A42] focus:outline-none"
                            required
                          />
                          {otpHint && (
                            <button
                              type="button"
                              onClick={() => setOtpCode(otpHint)}
                              className="ml-auto rounded-lg bg-[#EAF3EE] px-2 py-1 text-[11px] font-semibold text-[#2D6A4F]"
                            >
                              Use {otpHint}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {formCfg.showBirthday && (
                    <div>
                      <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                        Birthday{' '}
                        {formCfg.requireBirthday ? (
                          <span className="text-[#B24334]">*</span>
                        ) : (
                          <span className="font-normal text-[#8E8276]">(for a birthday treat)</span>
                        )}
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        <PremiumSelect
                          ariaLabel="Birthday month"
                          value={bdayMonth}
                          onChange={setBdayMonth}
                          options={MONTH_OPTIONS}
                          placeholder="Month"
                        />
                        <PremiumSelect
                          ariaLabel="Birthday day"
                          value={bdayDay}
                          onChange={setBdayDay}
                          options={getDayOptionsForMonth(bdayMonth)}
                          placeholder="Day"
                        />
                      </div>
                    </div>
                  )}

                  {formCfg.showEmail && (
                    <div>
                      <label htmlFor="guest-email" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                        Email / Gmail{' '}
                        {formCfg.requireEmail ? (
                          <span className="text-[#B24334]">*</span>
                        ) : (
                          <span className="font-normal text-[#8E8276]">(optional, for backup copy)</span>
                        )}
                      </label>
                      <input
                        id="guest-email"
                        type="email"
                        autoComplete="email"
                        className="tb-input"
                        placeholder="you@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required={formCfg.requireEmail}
                      />
                    </div>
                  )}

                  {formCfg.customQuestionLabel && (
                    <div>
                      <label htmlFor="guest-custom" className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                        {formCfg.customQuestionLabel}{' '}
                        {formCfg.requireCustomQuestion ? (
                          <span className="text-[#B24334]">*</span>
                        ) : (
                          <span className="font-normal text-[#8E8276]">(optional)</span>
                        )}
                      </label>
                      <input
                        id="guest-custom"
                        type="text"
                        maxLength={160}
                        className="tb-input"
                        placeholder="Your answer"
                        value={customAnswer}
                        onChange={(e) => setCustomAnswer(e.target.value)}
                        required={formCfg.requireCustomQuestion}
                      />
                    </div>
                  )}

                  {/* Interactive WhatsApp Join Button with Cute Animation */}
                  {cafe.waCommunityUrl && formCfg.showWaJoin && (
                    <div
                      className={`relative rounded-2xl border p-3.5 transition ${
                        joinedWa
                          ? 'border-[#2D6A4F]/35 bg-[#EAF3EE]'
                          : 'border-[#25D366]/35 bg-[#F2FBF5]'
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#1F1A17]">
                          Get secret drops &amp; weekend offers
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            joinedWa
                              ? 'bg-[#2D6A4F] text-white'
                              : formCfg.requireWaJoin
                                ? 'bg-[#FBF2E6] text-[#B26A27]'
                                : 'bg-white text-[#2D6A4F]'
                          }`}
                        >
                          {joinedWa ? 'Joined!' : formCfg.requireWaJoin ? 'Required' : 'Recommended'}
                        </span>
                      </div>

                      <div className="relative">
                        {waBurstKey > 0 && (
                          <div key={waBurstKey} aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            {WA_SPARKLES.map((s, idx) => (
                              <span
                                key={idx}
                                className="anim-wa-sparkle absolute"
                                style={
                                  {
                                    '--wx': s.wx,
                                    '--wy': s.wy,
                                    '--wrot': s.wrot,
                                    color: s.color,
                                  } as React.CSSProperties
                                }
                              >
                                {s.kind === 'heart' ? (
                                  <Heart className="h-4 w-4 fill-current" />
                                ) : (
                                  <Sparkles className="h-4 w-4" />
                                )}
                              </span>
                            ))}
                          </div>
                        )}

                        <button
                          key={joinedWa ? `joined-${waBurstKey}` : 'join'}
                          type="button"
                          onClick={handleJoinWhatsApp}
                          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold transition ${
                            joinedWa
                              ? 'anim-wa-pop bg-[#2D6A4F] text-white shadow-sm'
                              : 'bg-[#25D366] text-[#0E2E19] shadow-sm hover:bg-[#20BD5A] active:scale-[0.98]'
                          }`}
                        >
                          {joinedWa ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.25} />
                              Joined {cafe.name} on WhatsApp!
                            </>
                          ) : (
                            <>
                              <MessageCircle className="h-4 w-4 shrink-0 fill-current/15" strokeWidth={2} />
                              Join {cafe.name} on WhatsApp
                              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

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
              )}
            </div>
            </div>
          </div>
        )}

        {/* STAGE 2: Wax-Sealed Cafe Envelope & Connected 4-Friend QR Pass Unboxing Ceremony */}
        {stage === 'animating' && pass && (
          <div className="tb-card tb-pass-enter overflow-hidden px-4 pb-5 pt-4 text-center">
            <GuestPassRevealCeremony
              key={replayToken}
              cafeName={cafe.name}
              guestName={pass.name}
              offerLabel={stampText}
              couponCode={pass.couponCode}
              loop={false}
              onComplete={handleAnimDone}
            />
            <button
              type="button"
              onClick={() => setStage('pass')}
              className="mx-auto mt-1 block text-xs font-medium text-[#6B6056] underline-offset-4 hover:text-[#1F1A17] hover:underline"
            >
              Open pass now
            </button>
          </div>
        )}

        {/* STAGE 3: Living Interactive Perforated QR Reward Pass Ticket */}
        {stage === 'pass' && pass && (
          <div className="tb-pass-enter space-y-4">
            {duplicateNote && (
              <div className="rounded-xl border border-[#B58A42]/30 bg-[#F7F1E3] px-4 py-2.5 text-center text-xs font-medium text-[#966F2F]">
                {duplicateNote}
              </div>
            )}

            {stampRewardReady && (
              <div className="flex items-start gap-3 rounded-2xl border border-[#B58A42] bg-[#F7F1E3] px-4 py-3.5 text-[#1F1A17]">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#966F2F]" strokeWidth={1.85} />
                <div>
                  <p className="text-sm font-semibold text-[#966F2F]">
                    Stamp Reward Ready!
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B6056]">
                    You’ve collected {pass.stampsCount}/{pass.stampTarget} stamps. Show this pass at the billing counter to claim <strong>{pass.stampReward}</strong>.
                  </p>
                </div>
              </div>
            )}

            <div>
              <PeekingCardBuddy
                character={stampRewardReady ? 'duck' : 'cat'}
                mood={stampRewardReady ? 'excited' : 'happy'}
                bubbleText={passBuddyMsg}
                burstKey={passBuddyBurst}
                className="h-[104px]"
              />

              <div
                onPointerMove={handlePassPointerMove}
                onPointerLeave={resetPassTilt}
                style={{
                  transform: cardTilt.active
                    ? `perspective(920px) rotateX(${cardTilt.rx.toFixed(2)}deg) rotateY(${cardTilt.ry.toFixed(2)}deg)`
                    : 'perspective(920px) rotateX(0deg) rotateY(0deg)',
                  transition: cardTilt.active
                    ? 'transform 90ms ease-out'
                    : 'transform 420ms cubic-bezier(0.23, 1, 0.32, 1)',
                }}
                className={`ticket-pass tb-foil-sweep relative overflow-hidden ${passTheme.headerBorder}`}
              >
                {/* Live warm specular foil reflection on pointer tilt */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
                  style={{
                    opacity: cardTilt.active ? 0.55 : 0,
                    background: `radial-gradient(circle at ${cardTilt.gx}% ${cardTilt.gy}%, rgba(255, 244, 212, 0.38), transparent 58%)`,
                  }}
                />
              {activeBanner && (
                <div className="h-24 w-full overflow-hidden">
                  <img src={activeBanner} alt="" className="h-full w-full object-cover" />
                </div>
              )}

              <div className={`${passTheme.headerBg} px-6 pb-5 pt-5`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className={`text-xs font-semibold ${passTheme.badgeClass}`}>
                      {cafe.name} · {formCfg.offerBadge || 'Welcome reward'}
                    </p>
                    <h2 className={`font-display mt-1 text-2xl font-semibold leading-tight ${passTheme.titleClass}`}>
                      {pass.offerTitle || cafe.welcomeOfferTitle}
                    </h2>
                    <p className={`mt-1 text-xs ${passTheme.subTextClass}`}>
                      Issued to {pass.name}
                      {pass.totalVisits && pass.totalVisits > 1 ? ` · ${pass.totalVisits} visits` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={refreshingPass}
                      onClick={() => {
                        setPassBuddyMsg('Refreshing…');
                        setPassBuddyBurst((n) => n + 1);
                        refreshPassByPhone(pass.phone, true, { passToken: pass.passToken, code: pass.couponCode }).then(() =>
                          setPassBuddyMsg('All synced!')
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
                      title="Refresh stamp & pass status"
                      aria-label="Refresh status"
                    >
                      <RefreshCw className={`h-3 w-3 ${refreshingPass ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplayToken((n) => n + 1);
                        setStage('animating');
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD3] bg-white px-3 py-1.5 text-[11px] font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
                      title="Replay celebration"
                    >
                      <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                      Replay
                    </button>
                  </div>
                </div>

                {pass.isBonusVoucher && (
                  <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#EAF3EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#2D6A4F]">
                    <Sparkles className="h-3 w-3" /> Fresh Special Voucher Unlocked
                  </p>
                )}

                {Number(pass.offerMinBill ?? cafe.offerMinBill ?? 0) > 0 && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#966F2F]">
                    Valid on orders above {formatInr(Number(pass.offerMinBill ?? cafe.offerMinBill ?? 0))}
                  </p>
                )}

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
                <div ref={passQrRef} className="tb-qr-pop mx-auto inline-flex rounded-2xl border border-[#E6DFD3] bg-white p-4 shadow-[0_12px_28px_-16px_rgba(31,26,23,0.22)]">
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
                        setPassBuddyMsg('Copied!');
                        setPassBuddyBurst((n) => n + 1);
                        setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      className="rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] p-1.5 text-[#6B6056] hover:border-[#B58A42] hover:text-[#1F1A17]"
                      aria-label="Copy pass code"
                    >
                      {copiedCode ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-[#6B6056]">
                    {pass.redeemed ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF3EE] px-2.5 py-0.5 font-semibold text-[#2D6A4F]">
                        {pass.redeemedAt ? `Welcome offer used on ${formatShortDate(pass.redeemedAt)}` : 'Already redeemed'}
                      </span>
                    ) : pass.isExpired || (pass.expiresAt && new Date(pass.expiresAt).getTime() < Date.now()) ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FAECEA] px-2.5 py-0.5 font-semibold text-[#B24334]">
                        Expired on {formatShortDate(pass.expiresAt)}
                      </span>
                    ) : pass.expiresAt ? (
                      `Valid until ${formatShortDate(pass.expiresAt)}`
                    ) : (
                      `Valid for ${cafe.offerValidDays || 30} days`
                    )}
                  </p>
                  <button
                    type="button"
                    disabled={savingPassImg}
                    onClick={async () => {
                      await handleSavePassImage();
                      setPassBuddyMsg('Saved!');
                      setPassBuddyBurst((n) => n + 1);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#966F2F]" strokeWidth={1.85} />
                    {savingPassImg ? 'Saving…' : 'Save pass to phone'}
                  </button>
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
                          style={{ animationDelay: `${160 + idx * 55}ms` }}
                          className={`tb-stamp-pop h-2.5 flex-1 rounded-full ${
                            idx < pass.stampsCount
                              ? 'bg-[#B58A42] shadow-[0_0_0_1px_rgba(181,138,66,0.3)]'
                              : 'bg-[#E6DFD3]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-[#6B6056]">
                      {stampRewardReady ? `Unlocked! Claim: ${pass.stampReward}` : `Next reward: ${pass.stampReward}`}
                    </p>
                  </div>
                )}

                {cafe.waCommunityUrl && (
                  <div className="relative mt-4">
                    {waBurstKey > 0 && (
                      <div key={`pass-burst-${waBurstKey}`} aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        {WA_SPARKLES.map((s, idx) => (
                          <span
                            key={idx}
                            className="anim-wa-sparkle absolute"
                            style={
                              {
                                '--wx': s.wx,
                                '--wy': s.wy,
                                '--wrot': s.wrot,
                                color: s.color,
                              } as React.CSSProperties
                            }
                          >
                            {s.kind === 'heart' ? (
                              <Heart className="h-4 w-4 fill-current" />
                            ) : (
                              <Sparkles className="h-4 w-4" />
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleJoinWhatsApp}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                        joinedWa
                          ? 'anim-wa-pop border border-[#2D6A4F]/30 bg-[#EAF3EE] text-[#2D6A4F]'
                          : 'bg-[#25D366] text-[#0E2E19] hover:bg-[#20BD5A]'
                      }`}
                    >
                      {joinedWa ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.25} />
                          Joined {cafe.name} on WhatsApp!
                        </>
                      ) : (
                        <>
                          <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />
                          Join {cafe.name} WhatsApp updates
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </>
                      )}
                    </button>
                  </div>
                )}

                {formCfg.socialUrl && /^https:\/\//i.test(formCfg.socialUrl) && (
                  <a
                    href={formCfg.socialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#B58A42]/40 bg-[#F7F1E3] px-4 py-2.5 text-xs font-semibold text-[#966F2F] transition hover:border-[#B58A42]"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.85} />
                    {formCfg.socialLabel || `Follow ${cafe.name}`}
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    clearSavedPass(slug);
                    setPass(null);
                    setDelivery(null);
                    setDuplicateNote('');
                    setFormError('');
                    setFormMode('find');
                    setStage('form');
                  }}
                  className="mt-4 text-xs font-medium text-[#6B6056] underline-offset-4 hover:text-[#1F1A17] hover:underline"
                >
                  Use a different number
                </button>
              </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-2 text-[11px] text-[#6B6056]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" strokeWidth={1.75} />
                Powered by TableBack
              </span>
              {pass.unsubscribeToken && (
                <Link
                  to={`/c/${cafe.slug}/unsubscribe?token=${encodeURIComponent(pass.unsubscribeToken)}`}
                  className="hover:text-[#1F1A17] hover:underline"
                >
                  Unsubscribe
                </Link>
              )}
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

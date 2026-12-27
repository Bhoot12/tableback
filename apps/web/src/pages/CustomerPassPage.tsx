import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  CheckCircle2,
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
  Download,
  Lock,
  AlertTriangle,
  CalendarHeart,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, formatShortDate } from '../lib/api';
import { getPassTheme } from '../lib/passThemes';
import { GuestPassRevealCeremony } from '../components/GuestPassRevealCeremony';
import { PremiumSelect } from '../components/PremiumSelect';

type Locale = 'en' | 'hinglish' | 'hi';

const COPY: Record<Locale, Record<string, string>> = {
  en: {
    newGuest: 'New guest',
    findPass: 'Find my pass',
    phoneLabel: 'WhatsApp / Mobile number',
    nameLabel: 'First name',
    optional: '(optional)',
    claimBtn: 'Get my reward pass',
    claiming: 'Unlocking your pass…',
    marketingLabel: 'Optional: Send me occasional WhatsApp offers & birthday perks from',
    marketingNote: 'Unticked by default. You can claim your pass without opting in. Reply STOP anytime.',
    savePhoto: 'Save pass photo',
    saving: 'Saving…',
    showAtBilling: 'Show this code at the billing counter',
    waChannelTitle: 'Join on WhatsApp (optional)',
    waChannelBadge: 'Phone number hidden',
    waChannelDesc: 'Get weekend offers & updates. Free to join, mute or leave anytime.',
    waGroupWarn: 'Note: In a WhatsApp Group, other members may see your phone number.',
    waJoinBtn: 'Join WhatsApp Channel',
    waGroupBtn: 'Join WhatsApp Group',
    waJoined: 'Opened WhatsApp link',
    bdayTitle: 'Want a birthday treat?',
    bdaySave: 'Save birthday',
    bdaySaved: 'Birthday saved!',
    replay: 'Replay',
    diffNum: 'Use a different number',
    unsubscribe: 'Unsubscribe',
    dataRequest: 'Privacy / Delete data',
    lookupHint: 'Enter the 10-digit mobile number you used earlier to reopen your pass.',
    openPassBtn: 'Open my pass',
    privacyLine: 'Pass saved on this phone — no app needed.',
  },
  hinglish: {
    newGuest: 'Naye guest',
    findPass: 'Mera pass khojo',
    phoneLabel: 'Aapka WhatsApp / Mobile number',
    nameLabel: 'Naam',
    optional: '(optional)',
    claimBtn: 'Mera reward pass lo',
    claiming: 'Pass ban raha hai…',
    marketingLabel: 'Optional: Mujhe occasional WhatsApp offers & birthday gift bhejein —',
    marketingNote: 'Ye optional hai. Bina tick kiye bhi pass milega. Kabhi bhi STOP bhej kar band karein.',
    savePhoto: 'Pass photo save karein',
    saving: 'Save ho raha hai…',
    showAtBilling: 'Billing counter pe yeh code dikhayein',
    waChannelTitle: 'WhatsApp par judein (optional)',
    waChannelBadge: 'Number hidden rahega',
    waChannelDesc: 'Naye offers aur updates yahin milenge. Koi spam nahi, kabhi bhi leave karein.',
    waGroupWarn: 'Dhyan dein: WhatsApp Group mein baaki members aapka number dekh sakte hain.',
    waJoinBtn: 'WhatsApp Channel join karein',
    waGroupBtn: 'WhatsApp Group join karein',
    waJoined: 'WhatsApp khul gaya',
    bdayTitle: 'Birthday treat chahiye?',
    bdaySave: 'Birthday save karein',
    bdaySaved: 'Birthday save ho gaya!',
    replay: 'Replay',
    diffNum: 'Dusra number use karein',
    unsubscribe: 'Unsubscribe',
    dataRequest: 'Data delete / Privacy',
    lookupHint: 'Apna purana 10-digit mobile number dalein aur pass dobara kholein.',
    openPassBtn: 'Mera pass kholein',
    privacyLine: 'Pass aapke phone pe saved hai — app install nahi chahiye.',
  },
  hi: {
    newGuest: 'नए ग्राहक',
    findPass: 'मेरा पास खोलें',
    phoneLabel: 'आपका व्हाट्सऐप / मोबाइल नंबर',
    nameLabel: 'नाम',
    optional: '(वैकल्पिक)',
    claimBtn: 'मेरा रिवॉर्ड पास पाएं',
    claiming: 'पास तैयार हो रहा है…',
    marketingLabel: 'वैकल्पिक: मुझे कभी-कभार व्हाट्सऐप ऑफर और जन्मदिन गिफ्ट भेजें —',
    marketingNote: 'बिना टिक किए भी आप पास ले सकते हैं। कभी भी STOP लिखकर बंद करें।',
    savePhoto: 'पास फोटो सेव करें',
    saving: 'सेव हो रहा है…',
    showAtBilling: 'बिलिंग काउंटर पर यह कोड दिखाएं',
    waChannelTitle: 'व्हाट्सऐप पर जुड़ें (वैकल्पिक)',
    waChannelBadge: 'आपका नंबर सुरक्षित (छिपा) रहेगा',
    waChannelDesc: 'नए ऑफर सीधे यहीं पाएं। कभी भी म्यूट या बाहर निकलें।',
    waGroupWarn: 'ध्यान दें: व्हाट्सऐप ग्रुप में अन्य सदस्य आपका नंबर देख सकते हैं।',
    waJoinBtn: 'व्हाट्सऐप चैनल से जुड़ें',
    waGroupBtn: 'व्हाट्सऐप ग्रुप से जुड़ें',
    waJoined: 'व्हाट्सऐप लिंक खुल गया',
    bdayTitle: 'जन्मदिन पर खास ऑफर चाहिए?',
    bdaySave: 'जन्मदिन सेव करें',
    bdaySaved: 'जन्मदिन सेव हो गया!',
    replay: 'रीप्ले',
    diffNum: 'दूसरा नंबर उपयोग करें',
    unsubscribe: 'मैसेज बंद करें',
    dataRequest: 'डेटा हटाएं / गोपनीयता',
    lookupHint: 'अपना पास दोबारा खोलने के लिए पुराना 10-अंकों का मोबाइल नंबर डालें।',
    openPassBtn: 'मेरा पास खोलें',
    privacyLine: 'पास आपके फोन पर सुरक्षित है — ऐप डाउनलोड ज़रूरी नहीं।',
  },
};

interface GuestFormConfig {
  showName: boolean;
  requireName: boolean;
  showPhone: boolean;
  requirePhone: boolean;
  showBirthday: boolean;
  requireBirthday: boolean;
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
  requireName: false,
  showPhone: true,
  requirePhone: true,
  showBirthday: false,
  requireBirthday: false,
  requirePhoneOtp: false,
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

interface BusinessPublic {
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
  waLinkKind?: 'channel' | 'community' | 'group';
  verticalType?: string;
  verticalLabel?: string;
  memberLabel?: string;
  unitLabel?: string;
  defaultLocale?: Locale;
  guestFormConfig?: GuestFormConfig;
  otpDeliveryAvailable?: boolean;
  tableCode: string | null;
  isLeadCaptureOnly: boolean;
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

  const [business, setBusiness] = useState<BusinessPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [locale, setLocale] = useState<Locale>('en');

  const [stage, setStage] = useState<'form' | 'animating' | 'pass'>('form');
  const [formMode, setFormMode] = useState<'new' | 'find'>('new');
  const [replayToken, setReplayToken] = useState(0);
  const [pass, setPass] = useState<GuestPass | null>(null);
  const [duplicateNote, setDuplicateNote] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [refreshingPass, setRefreshingPass] = useState(false);

  const [name, setName] = useState('');
  const [phoneRaw, setPhoneRaw] = useState('');
  const [findPhoneRaw, setFindPhoneRaw] = useState('');
  const [findName, setFindName] = useState('');
  const [bdayDay, setBdayDay] = useState('');
  const [bdayMonth, setBdayMonth] = useState('');
  const [bdaySaved, setBdaySaved] = useState(false);
  const [bdaySaving, setBdaySaving] = useState(false);
  const [customAnswer, setCustomAnswer] = useState('');
  // DPDP Act 2023: Marketing opt-in is strictly UNBUNDLED and UNTICKED by default!
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [savingPassImg, setSavingPassImg] = useState(false);
  const [joinedWa, setJoinedWa] = useState(false);
  const passQrRef = React.useRef<HTMLDivElement | null>(null);

  // Optional OTP state (only used when merchant explicitly enables OTP)
  const [otpSending, setOtpSending] = useState(false);
  const [otpSentForPhone, setOtpSentForPhone] = useState('');
  const [otpMode, setOtpMode] = useState<'none' | 'whatsapp' | 'failed'>('none');
  const [otpCode, setOtpCode] = useState('');
  const [otpHint, setOtpHint] = useState('');
  const [otpNote, setOtpNote] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);

  const t = COPY[locale];
  const handleAnimDone = useCallback(() => setStage('pass'), []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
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
      setLoadError('This QR reward link is incomplete.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    const qs = tableCode ? `?table=${encodeURIComponent(tableCode)}` : '';
    apiFetch<{ cafe: BusinessPublic }>(`/api/public/${encodeURIComponent(slug)}${qs}`)
      .then((res) => {
        setBusiness(res.cafe);
        if (res.cafe.defaultLocale && ['en', 'hinglish', 'hi'].includes(res.cafe.defaultLocale)) {
          setLocale(res.cafe.defaultLocale);
        }
        const saved = readSavedPass(slug);
        if (saved) {
          setPass(saved);
          setStage('pass');
          refreshPassByPhone(saved.phone, false, { passToken: saved.passToken, code: saved.couponCode });
        }
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Rewards page not found.'))
      .finally(() => setLoading(false));
  }, [slug, tableCode, refreshPassByPhone]);

  useEffect(() => {
    if (!bdayMonth || !bdayDay) return;
    const maxDay = DAYS_PER_MONTH[bdayMonth] || 31;
    if (Number(bdayDay) > maxDay) {
      setBdayDay(String(maxDay).padStart(2, '0'));
    }
  }, [bdayMonth, bdayDay]);

  const formCfg: GuestFormConfig = { ...DEFAULT_FORM_CFG, ...(business?.guestFormConfig || {}) };
  const phoneDigits = phoneRaw.replace(/\D/g, '');
  const phoneValid = /^[6-9]\d{9}$/.test(phoneDigits);
  const otpActiveForCurrentPhone = otpSentForPhone === phoneDigits && otpMode !== 'none';
  const otpMustSendFirst = Boolean(formCfg.requirePhoneOtp && business?.otpDeliveryAvailable && !otpActiveForCurrentPhone);
  const otpInputRequired =
    formCfg.requirePhoneOtp &&
    otpActiveForCurrentPhone &&
    (otpMode === 'whatsapp' || Boolean(otpHint));

  const isGroupLink =
    business?.waLinkKind === 'group' || Boolean(business?.waCommunityUrl?.includes('chat.whatsapp.com'));

  const handleSendOtp = async () => {
    setFormError('');
    setOtpNote('');
    if (!phoneValid) {
      setFormError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        otpMode: 'whatsapp' | 'failed';
        sandboxOtp?: string;
      }>(`/api/public/${encodeURIComponent(slug)}/send-otp`, {
        method: 'POST',
        body: JSON.stringify({ phone: phoneDigits }),
      });
      setOtpSentForPhone(phoneDigits);
      setOtpMode(res.otpMode);
      setOtpHint(res.sandboxOtp || '');
      setOtpCooldown(30);
      if (res.otpMode === 'whatsapp') setOtpNote('4-digit OTP sent on WhatsApp.');
      else if (res.sandboxOtp) setOtpNote(`Dev code: ${res.sandboxOtp}`);
      else setOtpNote('Number checked — instant pass unlocked.');
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not send OTP right now.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleJoinWhatsApp = () => {
    if (!business?.waCommunityUrl || !/^https:\/\//i.test(business.waCommunityUrl)) return;
    window.open(business.waCommunityUrl, '_blank', 'noopener,noreferrer');
    setJoinedWa(true);
  };

  const handleSavePassImage = async () => {
    const svgEl = passQrRef.current?.querySelector('svg');
    if (!svgEl || !pass || !business) return;
    setSavingPassImg(true);
    try {
      const w = 780;
      const h = 1040;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#F6F8F7';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#D7DDD5';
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
      ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(business.name, w / 2, 108, w - 140);
      ctx.fillStyle = pt.canvasTitleColor;
      ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(pass.offerTitle || business.welcomeOfferTitle, w / 2, 178, w - 140);
      ctx.fillStyle = pt.dark ? '#C6D0CA' : '#465850';
      ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`Issued to ${pass.name}`, w / 2, 232, w - 140);

      ctx.strokeStyle = '#C6D0CA';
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
        ctx.strokeStyle = '#D7DDD5';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(w / 2 - 200, 340, 400, 400, 26);
        ctx.fill();
        ctx.stroke();
        ctx.drawImage(qrImg, w / 2 - 170, 370, 340, 340);
      }
      URL.revokeObjectURL(url);

      ctx.fillStyle = '#465850';
      ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('SHOW THIS CODE AT BILLING', w / 2, 800);
      ctx.fillStyle = '#0D241C';
      ctx.font = '700 58px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(pass.couponCode, w / 2, 875);

      if (pass.expiresAt) {
        ctx.fillStyle = '#465850';
        ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(`Valid until ${formatShortDate(pass.expiresAt)}`, w / 2, 932);
      }

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `${business.slug}-pass-${pass.couponCode}.png`;
      a.click();
    } finally {
      setSavingPassImg(false);
    }
  };

  const handleSaveBirthday = async () => {
    if (!pass || !pass.passToken || !bdayMonth || !bdayDay) return;
    setBdaySaving(true);
    try {
      await apiFetch(`/api/public/${encodeURIComponent(slug)}/pass/${encodeURIComponent(pass.phone)}/birthday`, {
        method: 'PATCH',
        body: JSON.stringify({ birthday: `${bdayMonth}-${bdayDay}`, passToken: pass.passToken }),
      });
      setBdaySaved(true);
    } catch {
      // non-fatal
    } finally {
      setBdaySaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (formCfg.showName && formCfg.requireName && name.trim().length < 2) {
      setFormError('Please enter your first name.');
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
      setFormError('Enter the 4-digit OTP sent to your WhatsApp above.');
      return;
    }
    if (formCfg.showPhone && phoneValid && otpInputRequired && otpCode.trim().length < 4) {
      setFormError('Enter the 4-digit OTP code to verify your mobile number.');
      return;
    }
    if (formCfg.customQuestionLabel && formCfg.requireCustomQuestion && !customAnswer.trim()) {
      setFormError(`Please answer: ${formCfg.customQuestionLabel}`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        duplicate: boolean;
        message: string;
        pass: GuestPass;
      }>(`/api/public/${encodeURIComponent(slug)}/signup`, {
        method: 'POST',
        body: JSON.stringify({
          name: formCfg.showName ? name.trim() : '',
          phone: formCfg.showPhone ? phoneDigits : '',
          customAnswer: formCfg.customQuestionLabel ? customAnswer.trim() : '',
          otpCode: formCfg.showPhone && otpActiveForCurrentPhone ? otpCode.trim() : '',
          deviceKey: !formCfg.showPhone ? getOrCreateDeviceKey() : undefined,
          tableCode: tableCode || undefined,
          // Strictly unbundled & unticked by default! Never blocks pass claim!
          marketingOptIn,
        }),
      });
      setPass(res.pass);
      savePassLocally(slug, res.pass);
      setDuplicateNote(res.duplicate ? 'Welcome back — here is your existing reward pass.' : '');
      // Go STRAIGHT to the live QR pass with zero blocking reveal ceremony!
      setStage('pass');
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not unlock your pass right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFindPass = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const digits = findPhoneRaw.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setFormError('Enter your 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    setSubmitting(true);
    try {
      const qs = findName.trim() ? `?name=${encodeURIComponent(findName.trim())}` : '';
      const res = await apiFetch<{ pass: GuestPass }>(
        `/api/public/${encodeURIComponent(slug)}/pass/${encodeURIComponent(digits)}${qs}`
      );
      setPass(res.pass);
      savePassLocally(slug, res.pass);
      setDuplicateNote('');
      setStage('pass');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setFormError(`No pass found yet. Switch to "${t.newGuest}" to claim your welcome reward.`);
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Could not look up your pass right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] px-5">
        <div className="w-full max-w-[400px] space-y-4">
          <div className="h-14 animate-pulse rounded-2xl bg-[#EEF1EC]" />
          <div className="h-72 animate-pulse rounded-2xl bg-[#EEF1EC]" />
        </div>
      </div>
    );
  }

  if (loadError || !business) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] px-5">
        <div className="tb-card w-full max-w-[400px] p-7 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-[#C62828]" strokeWidth={1.75} />
          <h1 className="font-display mt-3 text-2xl font-bold text-[#0D241C]">Business not found</h1>
          <p className="mt-2 text-[15px] text-[#465850]">
            {loadError || 'This QR link does not match an active rewards page.'}
          </p>
          <Link to="/" className="tb-btn-espresso mt-6 inline-block min-h-[48px] px-5 py-3 text-[15px]">
            Back to TableBack
          </Link>
        </div>
      </div>
    );
  }

  const stampText = shortOfferStamp(business.welcomeOfferTitle);
  const passTheme = getPassTheme(formCfg.passTheme);
  const activeBanner = formCfg.offerBannerUrl || business.coverImageUrl || null;
  const stampRewardReady = Boolean(pass && pass.stampCardEnabled && pass.stampsCount >= pass.stampTarget);

  return (
    <div className="min-h-screen bg-[#F6F8F7] px-4 py-4 text-[#0D241C] sm:py-8">
      <div className="mx-auto w-full max-w-[420px]">
        {/* Compact Header + EN | Hinglish | हिन्दी toggle */}
        <header className="mb-3 flex items-center justify-between gap-3 px-0.5">
          <div className="flex min-w-0 items-center gap-3">
            {business.logoUrl ? (
              <img
                src={business.logoUrl}
                alt={business.name}
                className="h-11 w-11 shrink-0 rounded-xl border border-[#D7DDD5] bg-white object-cover"
              />
            ) : (
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-[#F6F8F7]"
                style={{ backgroundColor: business.accentColor || '#0D241C' }}
              >
                {business.logoInitials || business.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display truncate text-xl font-bold leading-tight text-[#0D241C]">
                {business.name}
              </h1>
              <p className="truncate text-[13px] text-[#465850]">
                {business.city}
                {tableCode ? ` · ${tableCode}` : ''}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Language"
            className="flex shrink-0 items-center rounded-lg border border-[#D7DDD5] bg-white p-0.5 text-[11px] font-semibold"
          >
            {(['en', 'hinglish', 'hi'] as Locale[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLocale(l)}
                className={`min-h-[30px] rounded-md px-2 transition ${
                  locale === l ? 'bg-[#0D241C] text-white' : 'text-[#465850] hover:text-[#0D241C]'
                }`}
              >
                {l === 'en' ? 'EN' : l === 'hinglish' ? 'Hing' : 'हिन्दी'}
              </button>
            ))}
          </div>
        </header>

        {/* STAGE 1: Fast, Above-the-Fold Mobile Claim Form (Zero OTP Wall, Zero Mid-Form WA Redirect) */}
        {stage === 'form' && (
          <div className={`ticket-pass relative overflow-hidden ${passTheme.headerBorder}`}>
            {activeBanner && (
              <div className="relative h-24 w-full overflow-hidden">
                <img src={activeBanner} alt={business.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D241C]/35 to-transparent" />
              </div>
            )}

            <div className={`${passTheme.headerBg} px-5 py-4`}>
              <p className={`text-[13px] font-semibold ${passTheme.badgeClass}`}>
                {formCfg.offerBadge || 'Welcome reward'}
              </p>
              <p className={`font-display mt-0.5 text-[24px] font-bold leading-tight ${passTheme.titleClass}`}>
                {business.welcomeOfferTitle}
              </p>
              {business.offerMinBill && business.offerMinBill > 0 ? (
                <p className={`mt-1 text-[13px] font-medium ${passTheme.accentTextClass}`}>
                  Valid on bills above {formatInr(business.offerMinBill)}
                </p>
              ) : null}
              {formCfg.offerFinePrint && (
                <p className={`mt-1 text-[13px] ${passTheme.subTextClass}`}>{formCfg.offerFinePrint}</p>
              )}
            </div>

            <div className="ticket-perforation px-5 pb-5 pt-4">
              <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EEF1EC] p-1 text-[14px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setFormMode('new');
                  }}
                  className={`min-h-[42px] rounded-lg transition ${
                    formMode === 'new' ? 'bg-white text-[#0D241C] shadow-sm' : 'text-[#465850]'
                  }`}
                >
                  {t.newGuest}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setFormMode('find');
                  }}
                  className={`min-h-[42px] rounded-lg transition ${
                    formMode === 'find' ? 'bg-white text-[#0D241C] shadow-sm' : 'text-[#465850]'
                  }`}
                >
                  {t.findPass}
                </button>
              </div>

              {formError && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#C62828]/25 bg-[#FEECEC] px-3.5 py-3 text-[14px] text-[#C62828]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{formError}</span>
                </div>
              )}

              {formMode === 'find' ? (
                <form onSubmit={handleFindPass} className="space-y-4">
                  <p className="text-[14px] leading-relaxed text-[#465850]">{t.lookupHint}</p>
                  <div>
                    <label htmlFor="find-phone" className="mb-1.5 block text-[14px] font-medium text-[#0D241C]">
                      {t.phoneLabel}
                    </label>
                    <div className="flex min-h-[50px] items-center rounded-xl border border-[#D7DDD5] bg-white focus-within:border-[#D94F2A] focus-within:ring-[3px] focus-within:ring-[#FDF0EB]">
                      <span className="tabular-nums border-r border-[#D7DDD5] px-3 py-3 text-[15px] font-medium text-[#465850]">
                        +91
                      </span>
                      <input
                        id="find-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        className="tabular-nums w-full bg-transparent px-3 py-3 text-[16px] text-[#0D241C] placeholder:text-[#64746C] focus:outline-none"
                        placeholder="10-digit mobile"
                        value={findPhoneRaw}
                        onChange={(e) => setFindPhoneRaw(formatIndianMobile(e.target.value))}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="find-name" className="mb-1.5 block text-[14px] font-medium text-[#0D241C]">
                      {t.nameLabel} <span className="font-normal text-[#64746C]">{t.optional}</span>
                    </label>
                    <input
                      id="find-name"
                      type="text"
                      autoComplete="given-name"
                      className="tb-input min-h-[48px] text-[15px]"
                      placeholder="e.g. Aarav"
                      value={findName}
                      onChange={(e) => setFindName(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="tb-btn-espresso inline-flex min-h-[50px] w-full items-center justify-center gap-2 py-3 text-[16px] font-semibold"
                  >
                    <Search className="h-4 w-4" strokeWidth={2} />
                    {submitting ? 'Looking up…' : t.openPassBtn}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {formCfg.showPhone && (
                    <div>
                      <label htmlFor="guest-phone" className="mb-1.5 block text-[14px] font-semibold text-[#0D241C]">
                        {t.phoneLabel} {formCfg.requirePhone && <span className="text-[#C62828]">*</span>}
                      </label>
                      <div className="flex min-h-[52px] items-center gap-1 rounded-xl border border-[#D7DDD5] bg-white pr-1.5 focus-within:border-[#D94F2A] focus-within:ring-[3px] focus-within:ring-[#FDF0EB]">
                        <span className="tabular-nums border-r border-[#D7DDD5] px-3 py-3 text-[15px] font-semibold text-[#465850]">
                          +91
                        </span>
                        <input
                          id="guest-phone"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          className="tabular-nums min-w-0 flex-1 bg-transparent px-2.5 py-3 text-[17px] font-medium text-[#0D241C] placeholder:text-[#64746C] focus:outline-none"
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
                            className="min-h-[40px] shrink-0 rounded-lg bg-[#FDF0EB] px-3 py-1.5 text-[12px] font-semibold text-[#BC3F1E] transition hover:bg-[#F9DDD2] disabled:opacity-45"
                          >
                            {otpSending
                              ? 'Sending…'
                              : otpCooldown > 0
                                ? `${otpCooldown}s`
                                : otpActiveForCurrentPhone
                                  ? 'Resend'
                                  : 'Send OTP'}
                          </button>
                        )}
                      </div>

                      {otpNote && (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#E8F6EE] px-3 py-1 text-[12px] font-medium text-[#146C43]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          {otpNote}
                        </p>
                      )}

                      {otpInputRequired && (
                        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#D94F2A]/30 bg-[#F6F8F7] px-3 py-2">
                          <span className="text-[14px] font-medium text-[#465850]">OTP:</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            placeholder="4 digits"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            className="tabular-nums min-h-[44px] w-24 rounded-lg border border-[#D7DDD5] bg-white px-2.5 text-center text-[16px] font-semibold tracking-[0.2em] text-[#0D241C] focus:border-[#D94F2A] focus:outline-none"
                            required
                          />
                          {otpHint && (
                            <button
                              type="button"
                              onClick={() => setOtpCode(otpHint)}
                              className="ml-auto min-h-[40px] rounded-lg bg-[#E8F6EE] px-3 text-[12px] font-semibold text-[#146C43]"
                            >
                              Use {otpHint}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {formCfg.showName && (
                    <div>
                      <label htmlFor="guest-name" className="mb-1.5 block text-[14px] font-medium text-[#0D241C]">
                        {t.nameLabel}{' '}
                        {formCfg.requireName ? (
                          <span className="text-[#C62828]">*</span>
                        ) : (
                          <span className="font-normal text-[#64746C]">{t.optional}</span>
                        )}
                      </label>
                      <input
                        id="guest-name"
                        className="tb-input min-h-[48px] text-[16px]"
                        placeholder="e.g. Priya"
                        autoComplete="given-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required={formCfg.requireName}
                      />
                    </div>
                  )}

                  {formCfg.customQuestionLabel && (
                    <div>
                      <label htmlFor="guest-custom" className="mb-1.5 block text-[14px] font-medium text-[#0D241C]">
                        {formCfg.customQuestionLabel}{' '}
                        {formCfg.requireCustomQuestion ? (
                          <span className="text-[#C62828]">*</span>
                        ) : (
                          <span className="font-normal text-[#64746C]">{t.optional}</span>
                        )}
                      </label>
                      <input
                        id="guest-custom"
                        type="text"
                        maxLength={160}
                        className="tb-input min-h-[48px] text-[15px]"
                        placeholder="Your answer"
                        value={customAnswer}
                        onChange={(e) => setCustomAnswer(e.target.value)}
                        required={formCfg.requireCustomQuestion}
                      />
                    </div>
                  )}

                  {/* Strictly UNBUNDLED & UNTICKED DPDP Act 2023 marketing consent */}
                  <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[#D7DDD5] bg-[#F7F8F6] p-3 text-[13px] leading-snug text-[#2F4139]">
                    <input
                      type="checkbox"
                      checked={marketingOptIn}
                      onChange={(e) => setMarketingOptIn(e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#D7DDD5] accent-[#D94F2A]"
                    />
                    <span>
                      <strong className="text-[#0D241C]">
                        {t.marketingLabel} {business.name}.
                      </strong>
                      <span className="mt-1 block text-[12px] text-[#465850]">{t.marketingNote}</span>
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="tb-btn-primary min-h-[52px] w-full py-3.5 text-[16px] font-bold"
                  >
                    {submitting ? t.claiming : t.claimBtn}
                  </button>

                  <p className="text-center text-[12px] text-[#465850]">
                    <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#146C43]" />
                    {t.privacyLine}
                  </p>
                </form>
              )}
            </div>
          </div>
        )}

        {/* OPTIONAL REPLAY ONLY (never auto-blocks QR pass on submit!) */}
        {stage === 'animating' && pass && (
          <div className="tb-card tb-pass-enter overflow-hidden px-4 pb-5 pt-4 text-center">
            <GuestPassRevealCeremony
              key={replayToken}
              cafeName={business.name}
              guestName={pass.name}
              offerLabel={stampText}
              couponCode={pass.couponCode}
              loop={false}
              onComplete={handleAnimDone}
            />
            <button
              type="button"
              onClick={() => setStage('pass')}
              className="mx-auto mt-2 min-h-[44px] px-4 text-[14px] font-semibold text-[#0D241C] underline underline-offset-4"
            >
              Back to pass
            </button>
          </div>
        )}

        {/* STAGE 3: Instant QR Pass + Post-Pass WhatsApp Channel/Group Invite + Optional Birthday */}
        {stage === 'pass' && pass && (
          <div className="tb-pass-enter space-y-4">
            {duplicateNote && (
              <div className="rounded-xl border border-[#D94F2A]/30 bg-[#FDF0EB] px-4 py-2.5 text-center text-[13px] font-medium text-[#BC3F1E]">
                {duplicateNote}
              </div>
            )}

            {stampRewardReady && (
              <div className="flex items-start gap-3 rounded-2xl border border-[#D94F2A] bg-[#FDF0EB] px-4 py-3.5 text-[#0D241C]">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#BC3F1E]" strokeWidth={1.85} />
                <div>
                  <p className="text-[15px] font-bold text-[#BC3F1E]">Stamp Reward Ready!</p>
                  <p className="mt-0.5 text-[13px] text-[#465850]">
                    {pass.stampsCount}/{pass.stampTarget} {business.unitLabel || 'stamps'} complete. Claim{' '}
                    <strong>{pass.stampReward}</strong> at billing.
                  </p>
                </div>
              </div>
            )}

            <div className={`ticket-pass relative overflow-hidden ${passTheme.headerBorder}`}>
              <div className={`${passTheme.headerBg} px-5 pb-4 pt-5`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className={`text-[13px] font-semibold ${passTheme.badgeClass}`}>
                      {business.name} · {formCfg.offerBadge || 'Welcome reward'}
                    </p>
                    <h2 className={`font-display mt-1 text-[23px] font-bold leading-tight ${passTheme.titleClass}`}>
                      {pass.offerTitle || business.welcomeOfferTitle}
                    </h2>
                    <p className={`mt-1 text-[13px] ${passTheme.subTextClass}`}>
                      Issued to {pass.name}
                      {pass.totalVisits && pass.totalVisits > 1 ? ` · ${pass.totalVisits} visits` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={refreshingPass}
                      onClick={() =>
                        refreshPassByPhone(pass.phone, true, { passToken: pass.passToken, code: pass.couponCode })
                      }
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[#D7DDD5] bg-white text-[#0D241C] transition hover:border-[#D94F2A]"
                      aria-label="Refresh pass status"
                    >
                      <RefreshCw className={`h-4 w-4 ${refreshingPass ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplayToken((n) => n + 1);
                        setStage('animating');
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#D7DDD5] bg-white px-3 text-[12px] font-semibold text-[#0D241C] transition hover:border-[#D94F2A]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {t.replay}
                    </button>
                  </div>
                </div>
              </div>

              <div className="ticket-perforation px-5 py-5 text-center">
                <div
                  ref={passQrRef}
                  className="mx-auto inline-flex rounded-2xl border border-[#D7DDD5] bg-white p-4 shadow-[0_12px_28px_-16px_rgba(13,36,28,0.2)]"
                >
                  <QRCodeSVG
                    value={`CODE=${pass.couponCode}&CAFE=${business.slug}`}
                    size={176}
                    level="M"
                    fgColor="#0D241C"
                    bgColor="#FFFFFF"
                  />
                </div>

                <div className="mt-4">
                  <p className="text-[13px] font-medium text-[#465850]">{t.showAtBilling}</p>
                  <div className="mt-1.5 flex items-center justify-center gap-2">
                    <p className="tabular-nums font-display text-3xl font-bold tracking-[0.06em] text-[#0D241C]">
                      {pass.couponCode}
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(pass.couponCode).catch(() => {});
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#D7DDD5] bg-[#F6F8F7] text-[#465850] hover:border-[#D94F2A]"
                      aria-label="Copy pass code"
                    >
                      {copiedCode ? <Check className="h-4 w-4 text-[#146C43]" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-2 text-[13px] text-[#465850]">
                    {pass.redeemed ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F6EE] px-3 py-1 font-semibold text-[#146C43]">
                        {pass.redeemedAt ? `Used on ${formatShortDate(pass.redeemedAt)}` : 'Already redeemed'}
                      </span>
                    ) : pass.isExpired || (pass.expiresAt && new Date(pass.expiresAt).getTime() < Date.now()) ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEECEC] px-3 py-1 font-semibold text-[#C62828]">
                        Expired on {formatShortDate(pass.expiresAt)}
                      </span>
                    ) : pass.expiresAt ? (
                      `Valid until ${formatShortDate(pass.expiresAt)}`
                    ) : (
                      `Valid for ${business.offerValidDays || 30} days`
                    )}
                  </p>

                  <button
                    type="button"
                    disabled={savingPassImg}
                    onClick={handleSavePassImage}
                    className="mt-3.5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#D7DDD5] bg-[#F6F8F7] px-4 py-2.5 text-[15px] font-semibold text-[#0D241C] transition hover:border-[#D94F2A]"
                  >
                    <Download className="h-4 w-4 text-[#BC3F1E]" strokeWidth={2} />
                    {savingPassImg ? t.saving : t.savePhoto}
                  </button>
                </div>

                {pass.stampCardEnabled && (
                  <div className="mt-5 rounded-xl border border-[#D7DDD5] bg-[#F6F8F7] px-4 py-3.5 text-left">
                    <div className="flex items-center justify-between text-[14px]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0D241C]">
                        <Award className="h-4 w-4 text-[#D94F2A]" strokeWidth={1.75} />
                        {business.unitLabel ? business.unitLabel.charAt(0).toUpperCase() + business.unitLabel.slice(1) : 'Visit stamps'}
                      </span>
                      <span className="tabular-nums font-semibold text-[#465850]">
                        {pass.stampsCount} / {pass.stampTarget}
                      </span>
                    </div>
                    <div className="mt-2.5 flex gap-1.5">
                      {Array.from({ length: pass.stampTarget }, (_, idx) => (
                        <span
                          key={idx}
                          className={`h-3 flex-1 rounded-full ${
                            idx < pass.stampsCount ? 'bg-[#D94F2A]' : 'bg-[#D7DDD5]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-[13px] text-[#465850]">
                      {stampRewardReady ? `Unlocked! Claim: ${pass.stampReward}` : `Next reward: ${pass.stampReward}`}
                    </p>
                  </div>
                )}

                {/* POST-PASS ONLY: Privacy-Aware WhatsApp Channel vs Group Card (NEVER mid-form!) */}
                {business.waCommunityUrl && formCfg.showWaJoin && (
                  <div
                    className={`mt-4 rounded-2xl border p-4 text-left ${
                      isGroupLink
                        ? 'border-amber-300 bg-amber-50/70'
                        : 'border-[#146C43]/30 bg-[#F2FBF5]'
                    }`}
                  >
                    <div className="mb-2.5 flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isGroupLink ? 'bg-amber-100 text-amber-800' : 'bg-[#E8F6EE] text-[#146C43]'
                          }`}
                        >
                          <MessageCircle className="h-4 w-4" strokeWidth={2} />
                        </div>
                        <div>
                          <p className="text-[14px] font-bold text-[#0D241C]">{t.waChannelTitle}</p>
                          <p className="mt-0.5 text-[13px] leading-snug text-[#465850]">{t.waChannelDesc}</p>
                        </div>
                      </div>
                    </div>

                    {isGroupLink ? (
                      <p className="mb-3 flex items-start gap-1.5 rounded-lg bg-amber-100/80 px-2.5 py-2 text-[12px] font-medium text-amber-900">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{t.waGroupWarn}</span>
                      </p>
                    ) : (
                      <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-[#146C43] border border-[#146C43]/20">
                        <Lock className="h-3.5 w-3.5" />
                        {t.waChannelBadge}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleJoinWhatsApp}
                      className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-semibold transition ${
                        joinedWa
                          ? 'border border-[#146C43]/30 bg-[#E8F6EE] text-[#146C43]'
                          : 'bg-[#146C43] text-white hover:bg-[#0F5132]'
                      }`}
                    >
                      {joinedWa ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          {t.waJoined}
                        </>
                      ) : (
                        <>
                          <MessageCircle className="h-4 w-4" />
                          {isGroupLink ? t.waGroupBtn : t.waJoinBtn}
                          <ExternalLink className="h-3.5 w-3.5 opacity-85" />
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Optional Post-Pass Birthday Add-on (keeps initial claim super fast!) */}
                {pass.passToken && !bdaySaved && (
                  <div className="mt-4 rounded-2xl border border-[#D7DDD5] bg-[#F7F8F6] p-4 text-left">
                    <p className="flex items-center gap-1.5 text-[14px] font-semibold text-[#0D241C]">
                      <CalendarHeart className="h-4 w-4 text-[#D94F2A]" />
                      {t.bdayTitle} <span className="text-[12px] font-normal text-[#465850]">{t.optional}</span>
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2.5">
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
                    {bdayMonth && bdayDay && (
                      <button
                        type="button"
                        disabled={bdaySaving}
                        onClick={handleSaveBirthday}
                        className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#0D241C] px-4 text-[14px] font-semibold text-white"
                      >
                        {bdaySaving ? 'Saving…' : t.bdaySave}
                      </button>
                    )}
                  </div>
                )}
                {bdaySaved && (
                  <p className="mt-3 rounded-xl bg-[#E8F6EE] px-3 py-2 text-[13px] font-medium text-[#146C43]">
                    {t.bdaySaved}
                  </p>
                )}

                {formCfg.socialUrl && /^https:\/\//i.test(formCfg.socialUrl) && (
                  <a
                    href={formCfg.socialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#D94F2A]/35 bg-[#FDF0EB] px-4 py-2.5 text-[14px] font-semibold text-[#BC3F1E]"
                  >
                    <Sparkles className="h-4 w-4" strokeWidth={1.85} />
                    {formCfg.socialLabel || `Follow ${business.name}`}
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    clearSavedPass(slug);
                    setPass(null);
                    setDuplicateNote('');
                    setFormError('');
                    setFormMode('find');
                    setStage('form');
                  }}
                  className="mt-4 min-h-[40px] text-[13px] font-medium text-[#465850] underline-offset-4 hover:text-[#0D241C] hover:underline"
                >
                  {t.diffNum}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-[#465850]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#146C43]" strokeWidth={1.75} />
                Powered by TableBack
              </span>
              <div className="flex items-center gap-3">
                <Link
                  to={`/p/${business.slug}/data-request`}
                  className="hover:text-[#0D241C] hover:underline"
                >
                  {t.dataRequest}
                </Link>
                {pass.unsubscribeToken && (
                  <Link
                    to={`/p/${business.slug}/unsubscribe?token=${encodeURIComponent(pass.unsubscribeToken)}`}
                    className="hover:text-[#0D241C] hover:underline"
                  >
                    {t.unsubscribe}
                  </Link>
                )}
              </div>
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
  const [businessName, setBusinessName] = useState('this business');
  const [msg, setMsg] = useState('');

  // Zero-mutation GET fetch to display business name safely (link scanners won't trigger opt-out!)
  useEffect(() => {
    if (!slug) return;
    apiFetch<{ businessName?: string }>(`/api/public/${encodeURIComponent(slug)}/unsubscribe?token=${encodeURIComponent(token)}`)
      .then((res) => {
        if (res.businessName) setBusinessName(res.businessName);
      })
      .catch(() => {});
  }, [slug, token]);

  const confirm = async (scope: 'shop' | 'all') => {
    setState('busy');
    try {
      const res = await apiFetch<{ message: string }>(`/api/public/${encodeURIComponent(slug)}/unsubscribe`, {
        method: 'POST',
        body: JSON.stringify({ token, scope }),
      });
      setMsg(res.message);
      setState('done');
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Could not process unsubscribe link.');
      setState('error');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] px-5 text-[#0D241C]">
      <div className="tb-card w-full max-w-sm p-7 text-center">
        <h1 className="font-display text-2xl font-bold">Manage messages</h1>
        {state === 'done' ? (
          <p className="mt-4 rounded-xl bg-[#E8F6EE] p-3.5 text-[14px] font-medium text-[#146C43]">{msg}</p>
        ) : state === 'error' ? (
          <p className="mt-4 rounded-xl bg-[#FEECEC] p-3.5 text-[14px] font-medium text-[#C62828]">{msg}</p>
        ) : (
          <>
            <p className="mt-2 text-[15px] leading-relaxed text-[#465850]">
              Stop promotional WhatsApp offers from <strong>{businessName}</strong>, or opt out across all TableBack merchants.
            </p>
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={state === 'busy' || !token}
                onClick={() => confirm('shop')}
                className="tb-btn-espresso min-h-[48px] w-full py-3 text-[15px] font-semibold"
              >
                {state === 'busy' ? 'Updating…' : `Unsubscribe from ${businessName}`}
              </button>
              <button
                type="button"
                disabled={state === 'busy' || !token}
                onClick={() => confirm('all')}
                className="min-h-[48px] w-full rounded-xl border border-[#D7DDD5] bg-white px-4 py-3 text-[14px] font-semibold text-[#0D241C] hover:border-[#C62828] hover:text-[#C62828]"
              >
                STOP ALL TableBack offers
              </button>
            </div>
            <Link
              to={`/p/${slug}/data-request`}
              className="mt-4 inline-block text-[13px] font-medium text-[#465850] underline underline-offset-4 hover:text-[#0D241C]"
            >
              Request data deletion or correction
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

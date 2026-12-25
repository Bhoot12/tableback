import React, { useEffect, useState } from 'react';
import {
  Gift,
  Send,
  CalendarHeart,
  ImagePlus,
  X,
  Award,
  Sparkles,
  Play,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, formatShortDate } from '../../lib/api';
import { compressImageFile } from '../../lib/images';
import { getPassTheme, PASS_THEMES, type PassThemeId } from '../../lib/passThemes';
import { PremiumSelect } from '../../components/PremiumSelect';
import type { GuestFormConfig, OverviewResponse } from './types';

const DEFAULT_GUEST_FORM: GuestFormConfig = {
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

const OFFER_TEMPLATES: Array<{
  id: string;
  label: string;
  tag: string;
  discountType: 'percent' | 'flat' | 'free_item';
  discountValue: number;
  customLabel?: string;
  minBill: number;
  validDays: number;
  audience: 'all' | 'first_time' | 'returning' | 'birthday';
  badge: string;
  finePrint: string;
  theme: PassThemeId;
  stampEnabled?: boolean;
  stampTarget?: number;
  stampReward?: string;
}> = [
  {
    id: '20pct',
    label: '20% Off Next Visit',
    tag: 'Popular',
    discountType: 'percent',
    discountValue: 20,
    minBill: 300,
    validDays: 30,
    audience: 'all',
    badge: 'Welcome reward',
    finePrint: 'Valid on dine-in & takeaway orders above ₹300.',
    theme: 'warm_cream',
  },
  {
    id: 'flat100',
    label: 'Flat ₹100 Off',
    tag: 'High ROI',
    discountType: 'flat',
    discountValue: 100,
    minBill: 499,
    validDays: 30,
    audience: 'all',
    badge: 'VIP Offer',
    finePrint: 'Applicable once on orders ₹499 & above.',
    theme: 'midnight_vip',
  },
  {
    id: 'freecoffee',
    label: 'Free Cold Coffee',
    tag: 'Cafe Fav',
    discountType: 'free_item',
    discountValue: 0,
    customLabel: 'Free Cold Coffee on your next visit',
    minBill: 250,
    validDays: 15,
    audience: 'all',
    badge: 'Sweet Treat',
    finePrint: 'Valid with any food or beverage bill of ₹250+.',
    theme: 'cute_pastel',
  },
  {
    id: 'bogo',
    label: 'Buy 1 Get 1 Beverage',
    tag: 'Groups',
    discountType: 'free_item',
    discountValue: 0,
    customLabel: 'Buy 1 Get 1 Free Beverage',
    minBill: 0,
    validDays: 14,
    audience: 'all',
    badge: 'Bring a Friend',
    finePrint: 'Second beverage of equal or lower value is free.',
    theme: 'matcha_fresh',
  },
  {
    id: 'first15',
    label: '15% Off First Visit',
    tag: 'New Guests',
    discountType: 'percent',
    discountValue: 15,
    minBill: 0,
    validDays: 30,
    audience: 'first_time',
    badge: 'First Visit Gift',
    finePrint: 'No minimum bill. Show at billing counter.',
    theme: 'jaipur_clay',
  },
  {
    id: 'flat50',
    label: 'Flat ₹50 Quick Treat',
    tag: 'QSR / Chai',
    discountType: 'flat',
    discountValue: 50,
    minBill: 199,
    validDays: 10,
    audience: 'all',
    badge: 'Instant Reward',
    finePrint: 'Redeemable within 10 days on ₹199+ bill.',
    theme: 'festive_gold',
  },
  {
    id: 'bdaycake',
    label: 'Free Birthday Dessert',
    tag: 'Birthday',
    discountType: 'free_item',
    discountValue: 0,
    customLabel: 'Complimentary Birthday Dessert',
    minBill: 0,
    validDays: 30,
    audience: 'birthday',
    badge: 'Birthday Treat',
    finePrint: 'Celebrate your birthday month with a free dessert on us.',
    theme: 'cute_pastel',
  },
  {
    id: 'vipstamps',
    label: 'Free Brownie + 5-Stamp VIP',
    tag: 'Loyalty',
    discountType: 'free_item',
    discountValue: 0,
    customLabel: 'Free Warm Brownie with any coffee',
    minBill: 200,
    validDays: 30,
    audience: 'all',
    badge: 'Members Club',
    finePrint: 'Plus collect 5 visit stamps to unlock a free signature drink.',
    theme: 'warm_cream',
    stampEnabled: true,
    stampTarget: 5,
    stampReward: 'Free signature coffee',
  },
];

const OFFER_BADGE_PRESETS = ['Welcome reward', 'VIP Offer', "Today's Special", 'Members Only', 'Limited Time'];

const OFFER_BANNER_PRESETS = [
  { label: 'Espresso Bar', url: '/images/hero-cafe-bg.jpg' },
  { label: 'Offer Banner', url: '/images/offer-banner.jpg' },
  { label: 'Cafe Counter', url: '/images/step-qr-scan.jpg' },
  { label: 'Warm Studio', url: '/images/step-salon-retail.jpg' },
];

const GUEST_FORM_PRESETS = [
  {
    id: 'phone_only',
    label: 'Phone Only',
    desc: 'Fastest 5-sec scan',
    patch: {
      showName: false,
      requireName: false,
      showPhone: true,
      requirePhone: true,
      showBirthday: false,
      requireBirthday: false,
      showEmail: false,
      requireEmail: false,
      showWaJoin: false,
      requireWaJoin: false,
    },
  },
  {
    id: 'email_only',
    label: 'Gmail / Email Only',
    desc: 'No phone asked',
    patch: {
      showName: false,
      requireName: false,
      showPhone: false,
      requirePhone: false,
      requirePhoneOtp: false,
      showBirthday: false,
      requireBirthday: false,
      showEmail: true,
      requireEmail: true,
      showWaJoin: false,
      requireWaJoin: false,
    },
  },
  {
    id: 'wa_only',
    label: 'WhatsApp Join Only',
    desc: '1-tap channel grow',
    patch: {
      showName: false,
      requireName: false,
      showPhone: false,
      requirePhone: false,
      requirePhoneOtp: false,
      showBirthday: false,
      requireBirthday: false,
      showEmail: false,
      requireEmail: false,
      showWaJoin: true,
      requireWaJoin: true,
    },
  },
  {
    id: 'phone_wa',
    label: 'Phone + WhatsApp',
    desc: 'Mobile + Channel',
    patch: {
      showName: true,
      requireName: false,
      showPhone: true,
      requirePhone: true,
      showBirthday: false,
      requireBirthday: false,
      showEmail: false,
      requireEmail: false,
      showWaJoin: true,
      requireWaJoin: true,
    },
  },
  {
    id: 'full_vip',
    label: 'Full VIP Profile',
    desc: 'Name, Phone, Bday, Email',
    patch: {
      showName: true,
      requireName: true,
      showPhone: true,
      requirePhone: true,
      showBirthday: true,
      requireBirthday: false,
      showEmail: true,
      requireEmail: false,
      showWaJoin: true,
      requireWaJoin: false,
    },
  },
];

const CHANNEL_OPTIONS = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email (Brevo)' },
  { value: 'sms', label: 'Indian DLT SMS' },
];

const SHORT_CHANNEL_OPTIONS = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
];

const AUDIENCE_OFFER_OPTIONS = [
  { value: 'all', label: 'All cafe guests' },
  { value: 'first_time', label: 'First-time visitors' },
  { value: 'returning', label: 'Returning regulars' },
  { value: 'birthday', label: 'Birthday guests' },
];

const CAMPAIGN_AUDIENCE_OPTIONS = [
  { value: 'all', label: 'All opted-in guests' },
  { value: 'unused', label: 'Guests with unused pass' },
  { value: 'redeemed', label: 'Redeemed regulars' },
  { value: 'dormant', label: 'Dormant guests (30d+ inactive)' },
  { value: 'bday_month', label: 'Birthday month' },
];

const WINBACK_DAYS_OPTIONS = [
  { value: '30', label: 'After 30 days' },
  { value: '45', label: 'After 45 days' },
];

const CAMPAIGN_TEMPLATES = [
  {
    id: 'weekend',
    label: 'Weekend Special',
    title: 'Weekend Treat at Our Cafe',
    body: 'Hi {{name}}! Drop by {{cafe}} this weekend and enjoy 20% OFF your order. Show code {{code}} at the counter.',
    image: '/images/hero-cafe-bg.jpg',
  },
  {
    id: 'festival',
    label: 'Festival Greeting',
    title: 'Festive Offer Just for You',
    body: 'Warm festive wishes {{name}}! Celebrate at {{cafe}} with a special treat using pass code {{code}}.',
    image: '/images/step-salon-retail.jpg',
  },
  {
    id: 'happyhour',
    label: 'Happy Hours 4–7 PM',
    title: 'Evening Happy Hours — Flat 25% OFF',
    body: 'Hey {{name}}, unwind between 4–7 PM today at {{cafe}}! Show code {{code}} for 25% OFF coffee & snacks.',
    image: '/images/offer-banner.jpg',
  },
  {
    id: 'newmenu',
    label: 'New Menu Drop',
    title: 'Try Our New Seasonal Menu!',
    body: 'Hi {{name}}! Our brand-new seasonal brews & desserts just landed at {{cafe}}. Taste them first with code {{code}}.',
    image: '/images/step-qr-scan.jpg',
  },
  {
    id: 'rainyday',
    label: 'Rainy Day Coffee',
    title: 'Cozy Weather, Warm Cup on Us',
    body: 'Perfect weather for a hot cup, {{name}}! Visit {{cafe}} today and redeem code {{code}} for a cozy treat.',
    image: '/images/hero-cafe-bg.jpg',
  },
  {
    id: 'doublestamp',
    label: 'Double Stamps Day',
    title: 'Today Only: 2x Loyalty Stamps!',
    body: 'Hey {{name}}! Earn DOUBLE visit stamps at {{cafe}} today and unlock your free reward twice as fast. Code: {{code}}.',
    image: '',
  },
  {
    id: 'winback',
    label: 'We Miss You',
    title: 'We Miss Seeing You!',
    body: 'Hey {{name}}, it has been a while! Visit {{cafe}} this week and enjoy 15% OFF with code {{code}}.',
    image: '',
  },
  {
    id: 'blank',
    label: 'Custom Message',
    title: '',
    body: 'Hi {{name}}, ',
    image: '',
  },
];

interface OwnerMarketingTabProps {
  overview: OverviewResponse | null;
  initialSub?: string;
  onUpdated: () => void;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}

export const OwnerMarketingTab: React.FC<OwnerMarketingTabProps> = ({
  overview,
  initialSub,
  onUpdated,
  onFlash,
}) => {
  const [sub, setSub] = useState<'offers' | 'campaigns' | 'automations'>(
    initialSub === 'campaigns' ? 'campaigns' : initialSub === 'automations' ? 'automations' : 'offers'
  );

  useEffect(() => {
    if (initialSub === 'offers' || initialSub === 'campaigns' || initialSub === 'automations') {
      setSub(initialSub);
    }
  }, [initialSub]);

  // --- Welcome Offer & Stamp Card state ---
  const [discountType, setDiscountType] = useState<'percent' | 'flat' | 'free_item'>('percent');
  const [discountValue, setDiscountValue] = useState(20);
  const [customLabel, setCustomLabel] = useState('Free dessert on your next visit');
  const [minBill, setMinBill] = useState(0);
  const [validDays, setValidDays] = useState(30);
  const [audience, setAudience] = useState<'all' | 'first_time' | 'returning' | 'birthday'>('all');
  const [stampEnabled, setStampEnabled] = useState(true);
  const [stampTarget, setStampTarget] = useState(5);
  const [stampReward, setStampReward] = useState('Free iced coffee');
  const [waCommunityUrl, setWaCommunityUrl] = useState(overview?.cafe.waCommunityUrl || '');
  const [guestForm, setGuestForm] = useState<GuestFormConfig>(DEFAULT_GUEST_FORM);
  const [savingOffer, setSavingOffer] = useState(false);

  // --- Automations & Festivals state ---
  const [welcomeEnabled, setWelcomeEnabled] = useState(true);
  const [welcomeChannel, setWelcomeChannel] = useState<'whatsapp' | 'email' | 'sms'>('whatsapp');
  const [bday7Enabled, setBday7Enabled] = useState(true);
  const [bday7Channel, setBday7Channel] = useState<'whatsapp' | 'email' | 'sms'>('whatsapp');
  const [bday7Template, setBday7Template] = useState(
    'Your birthday is coming up, {{name}}! Celebrate at {{cafe}} with code {{code}}.'
  );
  const [bday0Enabled, setBday0Enabled] = useState(true);
  const [bday0Channel, setBday0Channel] = useState<'whatsapp' | 'email' | 'sms'>('whatsapp');
  const [bday0Template, setBday0Template] = useState(
    'Happy Birthday {{name}}! Enjoy a treat on us at {{cafe}} today. Show code {{code}}.'
  );
  const [winbackEnabled, setWinbackEnabled] = useState(true);
  const [winbackDays, setWinbackDays] = useState<30 | 45>(30);
  const [winbackChannel, setWinbackChannel] = useState<'whatsapp' | 'email' | 'sms'>('email');
  const [winbackTemplate, setWinbackTemplate] = useState(
    'Hi {{name}}, we miss seeing you at {{cafe}}! Enjoy 15% OFF your next visit with code {{code}}.'
  );
  const [autoFallbackEmail, setAutoFallbackEmail] = useState(true);
  const [festivals, setFestivals] = useState<Array<{ id: string; name: string; mmdd: string; messageTemplate: string }>>([]);
  const [selectedFests, setSelectedFests] = useState<string[]>([]);
  const [previewChannel, setPreviewChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [savingAuto, setSavingAuto] = useState(false);
  const [dryRunPreview, setDryRunPreview] = useState<{
    sendDateIST: string;
    eligibleCount: number;
    items: Array<{ customerName: string; campaignKey: string; channel: string }>;
  } | null>(null);

  // --- Broadcast Campaigns state ---
  const [cmpTitle, setCmpTitle] = useState(CAMPAIGN_TEMPLATES[0].title);
  const [cmpChannel, setCmpChannel] = useState<'whatsapp' | 'email' | 'sms'>('whatsapp');
  const [cmpAudience, setCmpAudience] = useState<'all' | 'unused' | 'redeemed' | 'dormant' | 'bday_month'>('all');
  const [cmpBody, setCmpBody] = useState(CAMPAIGN_TEMPLATES[0].body);
  const [cmpImage, setCmpImage] = useState<string>(CAMPAIGN_TEMPLATES[0].image);
  const [cmpEstimate, setCmpEstimate] = useState<{
    recipientCount: number;
    unitsPerGuest?: number;
    totalUnits: number;
    remainingQuota: number;
    wouldExceedCap: boolean;
    maxSendableGuests: number;
    isExpired: boolean;
    smsAnalysis?: { encoding: string; length: number; credits: number };
    promoWindow?: { allowed: boolean; istHour: number; message?: string };
  } | null>(null);
  const [campaigns, setCampaigns] = useState<
    Array<{
      id: string;
      title: string;
      channel: string;
      imageUrl: string | null;
      recipientCount: number;
      sentCount: number;
      blockedCount: number;
      status: string;
      createdAt: string;
    }>
  >([]);
  const [sendingCmp, setSendingCmp] = useState(false);
  const [uploadingFlyer, setUploadingFlyer] = useState(false);
  const [uploadingOfferBanner, setUploadingOfferBanner] = useState(false);

  const cafeName = overview?.cafe.name || 'Your Cafe';

  const applyOfferTemplate = (tpl: (typeof OFFER_TEMPLATES)[number]) => {
    setDiscountType(tpl.discountType);
    setDiscountValue(tpl.discountValue);
    if (tpl.customLabel) setCustomLabel(tpl.customLabel);
    setMinBill(tpl.minBill);
    setValidDays(tpl.validDays);
    setAudience(tpl.audience);
    if (tpl.stampEnabled !== undefined) setStampEnabled(tpl.stampEnabled);
    if (tpl.stampTarget !== undefined) setStampTarget(tpl.stampTarget);
    if (tpl.stampReward !== undefined) setStampReward(tpl.stampReward);
    setGuestForm((prev) => ({
      ...prev,
      passTheme: tpl.theme,
      offerBadge: tpl.badge,
      offerFinePrint: tpl.finePrint,
    }));
    onFlash(`Applied "${tpl.label}" template — click Save below to publish.`);
  };

  const handleOfferBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingOfferBanner(true);
    try {
      const dataUrl = await compressImageFile(file, { maxWidth: 1080, maxHeight: 600, quality: 0.82, mimeType: 'image/jpeg' });
      setGuestForm((prev) => ({ ...prev, offerBannerUrl: dataUrl }));
      onFlash('Offer banner photo ready — click Save below to publish.');
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Banner upload failed.', 'err');
    } finally {
      setUploadingOfferBanner(false);
      e.target.value = '';
    }
  };

  const loadAll = async () => {
    try {
      const [o, a, f, c] = await Promise.all([
        apiFetch<{
          offer: {
            discountType: 'percent' | 'flat' | 'free_item';
            discountValue: number;
            welcomeOfferTitle: string;
            minBill: number;
            audience: 'all' | 'first_time' | 'returning' | 'birthday';
            validDays: number;
            stampCardEnabled: boolean;
            stampTarget: number;
            stampReward: string;
            waCommunityUrl?: string;
            guestFormConfig?: GuestFormConfig;
          };
        }>('/api/owner/offers', { scope: 'owner' }),
        apiFetch<{
          automations: {
            welcomeEnabled: boolean;
            welcomeChannel: 'whatsapp' | 'email' | 'sms';
            bday7Enabled: boolean;
            bday7Channel: 'whatsapp' | 'email' | 'sms';
            bday7Template: string;
            bday0Enabled: boolean;
            bday0Channel: 'whatsapp' | 'email' | 'sms';
            bday0Template: string;
            winbackEnabled: boolean;
            winbackDays: 30 | 45;
            winbackChannel: 'whatsapp' | 'email' | 'sms';
            winbackTemplate: string;
            autoFallbackEmail: boolean;
          };
        }>('/api/owner/automations', { scope: 'owner' }),
        apiFetch<{ available: typeof festivals; selected: string[] }>('/api/owner/festivals', { scope: 'owner' }),
        apiFetch<{ campaigns: typeof campaigns }>('/api/owner/campaigns', { scope: 'owner' }),
      ]);

      setDiscountType(o.offer.discountType || 'percent');
      setDiscountValue(o.offer.discountValue ?? 20);
      if (o.offer.discountType === 'free_item') setCustomLabel(o.offer.welcomeOfferTitle);
      setMinBill(o.offer.minBill ?? 0);
      setAudience(o.offer.audience || 'all');
      setValidDays(o.offer.validDays ?? 30);
      setStampEnabled(Boolean(o.offer.stampCardEnabled));
      setStampTarget(o.offer.stampTarget ?? 5);
      setStampReward(o.offer.stampReward || 'Free coffee');
      setWaCommunityUrl(o.offer.waCommunityUrl || '');
      if (o.offer.guestFormConfig) {
        setGuestForm({ ...DEFAULT_GUEST_FORM, ...o.offer.guestFormConfig });
      }

      setWelcomeEnabled(Boolean(a.automations.welcomeEnabled));
      setWelcomeChannel(a.automations.welcomeChannel || 'whatsapp');
      setBday7Enabled(Boolean(a.automations.bday7Enabled));
      setBday7Channel(a.automations.bday7Channel || 'whatsapp');
      if (a.automations.bday7Template) setBday7Template(a.automations.bday7Template);
      setBday0Enabled(Boolean(a.automations.bday0Enabled));
      setBday0Channel(a.automations.bday0Channel || 'whatsapp');
      if (a.automations.bday0Template) setBday0Template(a.automations.bday0Template);
      setWinbackEnabled(Boolean(a.automations.winbackEnabled));
      setWinbackDays(a.automations.winbackDays === 45 ? 45 : 30);
      setWinbackChannel(a.automations.winbackChannel || 'email');
      if (a.automations.winbackTemplate) setWinbackTemplate(a.automations.winbackTemplate);
      setAutoFallbackEmail(Boolean(a.automations.autoFallbackEmail));

      setFestivals(f.available || []);
      setSelectedFests(f.selected || []);
      setCampaigns(c.campaigns || []);
    } catch {
      onFlash('Could not load saved offers & campaigns.', 'err');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Refresh campaign estimate when inputs change
  useEffect(() => {
    if (sub !== 'campaigns' || !cmpBody.trim()) return;
    const t = window.setTimeout(() => {
      apiFetch<NonNullable<typeof cmpEstimate>>('/api/owner/campaigns/estimate', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ channel: cmpChannel, body: cmpBody, audience: cmpAudience }),
      })
        .then(setCmpEstimate)
        .catch(() => {});
    }, 220);
    return () => window.clearTimeout(t);
  }, [sub, cmpChannel, cmpBody, cmpAudience]);

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (discountType === 'percent' && (discountValue < 1 || discountValue > 100)) {
      onFlash('Percentage discount must be between 1% and 100%.', 'err');
      return;
    }
    if (discountType === 'free_item' && customLabel.trim().length < 2) {
      onFlash('Enter a short headline for your free item reward (e.g. Free brownie with any coffee).', 'err');
      return;
    }
    if (!guestForm.showPhone && !guestForm.showEmail && !(guestForm.showWaJoin && waCommunityUrl.trim())) {
      onFlash('Turn on at least one guest requirement: Mobile, Email/Gmail, or WhatsApp Channel (with a valid WhatsApp link).', 'err');
      return;
    }
    setSavingOffer(true);
    try {
      await apiFetch('/api/owner/offers', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({
          discountType,
          discountValue: Number(discountValue) || 0,
          customLabel,
          minBill: Number(minBill) || 0,
          audience,
          validDays: Number(validDays) || 30,
          stampCardEnabled: stampEnabled,
          stampTarget: Number(stampTarget) || 5,
          stampReward: stampReward.trim() || 'Free coffee',
          waCommunityUrl: waCommunityUrl.trim(),
          guestFormConfig: guestForm,
        }),
      });
      onFlash('Welcome offer, stamp card, and guest claim form updated live!');
      onUpdated();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not save offer.', 'err');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleSaveAutomations = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAuto(true);
    try {
      await Promise.all([
        apiFetch('/api/owner/automations', {
          method: 'PATCH',
          scope: 'owner',
          body: JSON.stringify({
            welcomeEnabled,
            welcomeChannel,
            bday7Enabled,
            bday7Channel,
            bday7Template,
            bday0Enabled,
            bday0Channel,
            bday0Template,
            winbackEnabled,
            winbackDays,
            winbackChannel,
            winbackTemplate,
            autoFallbackEmail,
          }),
        }),
        apiFetch('/api/owner/festivals', {
          method: 'PUT',
          scope: 'owner',
          body: JSON.stringify({ selected: selectedFests }),
        }),
      ]);
      onFlash('Birthday, win-back, and festival automations saved.');
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not save automations.', 'err');
    } finally {
      setSavingAuto(false);
    }
  };

  const handleFlyerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFlyer(true);
    try {
      const dataUrl = await compressImageFile(file, { maxWidth: 1080, maxHeight: 1080, quality: 0.82, mimeType: 'image/jpeg' });
      setCmpImage(dataUrl);
      onFlash('Campaign flyer attached.');
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Image upload failed.', 'err');
    } finally {
      setUploadingFlyer(false);
      e.target.value = '';
    }
  };

  const handleSendCampaign = async (sendUpToCap = false) => {
    if (cmpTitle.trim().length < 2 || cmpBody.trim().length < 5) {
      onFlash('Enter a campaign title and message before sending.', 'err');
      return;
    }
    setSendingCmp(true);
    try {
      const res = await apiFetch<{
        campaign: { sentCount: number; failedCount?: number; blockedCount: number; status: string };
      }>('/api/owner/campaigns/send', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({
          title: cmpTitle.trim(),
          channel: cmpChannel,
          body: cmpBody.trim(),
          imageUrl: cmpImage || '',
          audience: cmpAudience,
          sendUpToCap,
        }),
      });
      if (res.campaign.sentCount > 0) {
        onFlash(`Campaign sent to ${res.campaign.sentCount} guest(s)!`);
      } else if (res.campaign.failedCount && res.campaign.failedCount > 0) {
        onFlash(
          `Saved campaign log, but ${res.campaign.failedCount} message(s) were not delivered because provider credentials are not yet connected on the server. Credits were automatically refunded.`,
          'err'
        );
      } else {
        onFlash('Campaign saved (0 eligible opted-in recipients matched).');
      }
      await loadAll();
      onUpdated();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Campaign send failed.', 'err');
    } finally {
      setSendingCmp(false);
    }
  };

  const offerPreview =
    discountType === 'percent'
      ? `${discountValue}% OFF your next visit`
      : discountType === 'flat'
        ? `${formatInr(discountValue)} OFF your bill`
        : customLabel.trim() || 'Free welcome treat';

  const sampleBday = bday0Template
    .replace(/\{\{name\}\}/g, 'Ananya')
    .replace(/\{\{cafe\}\}/g, cafeName)
    .replace(/\{\{code\}\}/g, 'TBK-482');

  const sampleCmp = cmpBody
    .replace(/\{\{name\}\}/g, 'Ananya')
    .replace(/\{\{cafe\}\}/g, cafeName)
    .replace(/\{\{code\}\}/g, 'TBK-482');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Offers &amp; Campaigns</h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            Control your welcome reward pass, send flyer broadcasts, and automate birthday &amp; festival wishes.
          </p>
        </div>

        {/* Clean Underline/Pill Sub-Navigation */}
        <div className="flex rounded-xl border border-[#E6DFD3] bg-white p-1 text-xs font-semibold">
          {[
            { id: 'offers', label: 'Welcome Pass & Card', icon: Gift },
            { id: 'campaigns', label: 'Send Campaign', icon: Send },
            { id: 'automations', label: 'Birthdays & Festivals', icon: CalendarHeart },
          ].map((t) => {
            const Icon = t.icon;
            const active = sub === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSub(t.id as typeof sub)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                  active ? 'bg-[#1F1A17] text-[#FAF7F2]' : 'text-[#6B6056] hover:text-[#1F1A17]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB 1: WELCOME PASS & STAMP CARD */}
      {sub === 'offers' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form data-tour="offer-editor" onSubmit={handleSaveOffer} className="tb-card space-y-6 p-6 lg:col-span-7">
            {/* 1-Click Ready-Made Offer Templates */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1F1A17]">1. Pick a 1-Click Offer Template</h2>
                  <p className="text-xs text-[#6B6056]">Start with a proven cafe offer and customize anything below.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {OFFER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyOfferTemplate(tpl)}
                    className="flex flex-col items-start rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-2.5 text-left transition hover:border-[#B58A42] hover:bg-[#F7F1E3]/70"
                  >
                    <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#966F2F]">
                      {tpl.tag}
                    </span>
                    <span className="mt-1.5 text-xs font-semibold leading-snug text-[#1F1A17]">{tpl.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 border-t border-[#E6DFD3] pt-5">
              <h2 className="font-display text-lg font-semibold text-[#1F1A17]">2. Customize Offer &amp; Visual Design</h2>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'percent', label: '% Off Bill' },
                  { id: 'flat', label: 'Flat ₹ Off' },
                  { id: 'free_item', label: 'Free Item' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDiscountType(opt.id as typeof discountType)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                      discountType === opt.id
                        ? 'border-[#B58A42] bg-[#F7F1E3] text-[#1F1A17]'
                        : 'border-[#E6DFD3] bg-white text-[#6B6056]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {discountType === 'free_item' && (
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">Free item headline</span>
                  <input
                    className="tb-input"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="Free brownie with any coffee"
                  />
                </label>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {discountType !== 'free_item' && (
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-[#6B6056]">
                      {discountType === 'percent' ? 'Discount (%)' : 'Amount (₹)'}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={discountType === 'percent' ? 100 : 50000}
                      className="tb-input tabular-nums"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(Number(e.target.value))}
                    />
                  </label>
                )}
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">Min bill (₹)</span>
                  <input
                    type="number"
                    min={0}
                    className="tb-input tabular-nums"
                    value={minBill}
                    onChange={(e) => setMinBill(Number(e.target.value))}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">Valid days</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    className="tb-input tabular-nums"
                    value={validDays}
                    onChange={(e) => setValidDays(Number(e.target.value))}
                  />
                </label>
              </div>

              <div className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">Who is this for?</span>
                <PremiumSelect
                  ariaLabel="Offer audience"
                  value={audience}
                  onChange={(v) => setAudience(v as typeof audience)}
                  options={AUDIENCE_OFFER_OPTIONS}
                />
              </div>

              {/* Offer Card Visual Theme Picker */}
              <div className="space-y-2 pt-1">
                <span className="block text-xs font-medium text-[#6B6056]">Offer Card Design Theme</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PASS_THEMES.map((t) => {
                    const active = guestForm.passTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setGuestForm((prev) => ({ ...prev, passTheme: t.id }))}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-[#B58A42] bg-[#F7F1E3]/70 ring-2 ring-[#B58A42]/30'
                            : 'border-[#E6DFD3] bg-white hover:border-[#B58A42]/60'
                        }`}
                      >
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-black/10"
                          style={{ backgroundColor: t.swatchBg }}
                        >
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.swatchAccent }} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-[#1F1A17]">{t.name}</span>
                          <span className="block text-[10px] text-[#6B6056]">{t.tag}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Offer Badge + Fine Print */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">Offer badge label</span>
                  <input
                    className="tb-input text-xs"
                    maxLength={40}
                    value={guestForm.offerBadge}
                    onChange={(e) => setGuestForm((prev) => ({ ...prev, offerBadge: e.target.value }))}
                    placeholder="Welcome reward"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {OFFER_BADGE_PRESETS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setGuestForm((prev) => ({ ...prev, offerBadge: b }))}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          guestForm.offerBadge === b ? 'bg-[#1F1A17] text-white' : 'bg-[#F3EEE5] text-[#6B6056]'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">Terms / Fine print (optional)</span>
                  <input
                    className="tb-input text-xs"
                    maxLength={160}
                    value={guestForm.offerFinePrint}
                    onChange={(e) => setGuestForm((prev) => ({ ...prev, offerFinePrint: e.target.value }))}
                    placeholder="e.g. Dine-in only · Not valid with combos"
                  />
                </label>
              </div>

              {/* Offer Banner Photo Upload / Presets */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#6B6056]">
                  Offer Design / Banner Image (optional — overrides cafe cover on this offer)
                </span>
                {guestForm.offerBannerUrl ? (
                  <div className="relative overflow-hidden rounded-xl border border-[#E6DFD3]">
                    <img src={guestForm.offerBannerUrl} alt="Offer banner" className="h-28 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setGuestForm((prev) => ({ ...prev, offerBannerUrl: '' }))}
                      className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#1F1A17]/80 px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      <X className="h-3 w-3" /> Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-[#D8CEBF] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]">
                      <ImagePlus className="h-3.5 w-3.5 text-[#B58A42]" />
                      {uploadingOfferBanner ? 'Uploading…' : 'Upload Offer Photo'}
                      <input type="file" accept="image/*" onChange={handleOfferBannerUpload} className="hidden" />
                    </label>
                    {OFFER_BANNER_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setGuestForm((prev) => ({ ...prev, offerBannerUrl: p.url }))}
                        className="rounded-xl border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#6B6056] hover:border-[#B58A42] hover:text-[#1F1A17]"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Stamp Card Section */}
            <div className="space-y-4 border-t border-[#E6DFD3] pt-5">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div>
                  <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#1F1A17]">
                    <Award className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
                    3. Digital Visit Stamp Card
                  </h2>
                  <p className="text-xs text-[#6B6056]">
                    Reward loyal regulars after every N counter visits.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={stampEnabled}
                  onChange={(e) => setStampEnabled(e.target.checked)}
                  className="h-5 w-5 accent-[#B58A42]"
                />
              </label>

              {stampEnabled && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-[#6B6056]">Stamps needed</span>
                    <input
                      type="number"
                      min={2}
                      max={15}
                      className="tb-input tabular-nums"
                      value={stampTarget}
                      onChange={(e) => setStampTarget(Number(e.target.value))}
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-medium text-[#6B6056]">Completed card reward</span>
                    <input
                      className="tb-input"
                      value={stampReward}
                      onChange={(e) => setStampReward(e.target.value)}
                      placeholder="Free iced pour-over or dessert"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Guest Claim Card Builder — 1-Click Modes + Per-Field Toggles */}
            <div className="space-y-4 border-t border-[#E6DFD3] pt-5">
              <div>
                <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#1F1A17]">
                  <Sparkles className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
                  4. Customize What Guests See on QR Scan
                </h2>
                <p className="text-xs text-[#6B6056]">
                  Ask only for what you need — Phone only, Gmail only, WhatsApp Channel join only, or a full VIP profile.
                </p>
              </div>

              {/* 1-Click Form Presets */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {GUEST_FORM_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setGuestForm((prev) => ({ ...prev, ...preset.patch }));
                      if (preset.id === 'wa_only' && !waCommunityUrl.trim()) {
                        onFlash('Paste your WhatsApp Channel link below so guests can tap Join!', 'err');
                      } else {
                        onFlash(`Applied "${preset.label}" QR scan mode.`);
                      }
                    }}
                    className="flex flex-col items-start rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-2.5 text-left transition hover:border-[#B58A42] hover:bg-[#F7F1E3]/70"
                  >
                    <span className="text-[11px] font-semibold text-[#1F1A17]">{preset.label}</span>
                    <span className="mt-0.5 text-[10px] text-[#6B6056]">{preset.desc}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    { label: 'Guest Name', showKey: 'showName', reqKey: 'requireName' },
                    { label: 'Mobile Number (+91)', showKey: 'showPhone', reqKey: 'requirePhone' },
                    { label: 'Email / Gmail', showKey: 'showEmail', reqKey: 'requireEmail' },
                    { label: 'Birthday', showKey: 'showBirthday', reqKey: 'requireBirthday' },
                  ] as const
                ).map((field) => (
                  <div key={field.showKey} className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3">
                    <p className="mb-2 text-xs font-semibold text-[#1F1A17]">{field.label}</p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E6DFD3]/60 p-0.5 text-[11px] font-semibold">
                      {(
                        [
                          { id: 'hidden', label: 'Hidden', show: false, req: false },
                          { id: 'opt', label: 'Optional', show: true, req: false },
                          { id: 'req', label: 'Required', show: true, req: true },
                        ] as const
                      ).map((m) => {
                        const active =
                          guestForm[field.showKey] === m.show && (!m.show || guestForm[field.reqKey] === m.req);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              setGuestForm((prev) => ({
                                ...prev,
                                [field.showKey]: m.show,
                                [field.reqKey]: m.req,
                                ...(field.showKey === 'showPhone' && !m.show ? { requirePhoneOtp: false } : {}),
                              }))
                            }
                            className={`rounded-md py-1.5 transition ${
                              active ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {guestForm.showPhone && (
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E6DFD3] bg-white px-4 py-3 text-xs">
                  <span>
                    <strong className="text-[#1F1A17]">Mobile OTP Verification</strong>
                    <span className="block text-[#6B6056]">
                      Verifies guest phone via SMS → WhatsApp → Email fallback (gracefully skips if unconfigured).
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={guestForm.requirePhoneOtp}
                    onChange={(e) => setGuestForm((prev) => ({ ...prev, requirePhoneOtp: e.target.checked }))}
                    className="h-4 w-4 shrink-0 accent-[#B58A42]"
                  />
                </label>
              )}

              <div className="space-y-3 rounded-xl border border-[#25D366]/30 bg-[#F2FBF5] p-3.5">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-[#1F1A17]">
                    WhatsApp Channel / Group link (for animated Join button)
                  </span>
                  <input
                    className="tb-input text-xs"
                    value={waCommunityUrl}
                    onChange={(e) => setWaCommunityUrl(e.target.value)}
                    placeholder="https://whatsapp.com/channel/... or https://chat.whatsapp.com/..."
                  />
                </label>
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-[#1F1A17]">
                    <input
                      type="checkbox"
                      checked={guestForm.showWaJoin}
                      onChange={(e) => setGuestForm((prev) => ({ ...prev, showWaJoin: e.target.checked }))}
                      className="h-4 w-4 accent-[#2D6A4F]"
                    />
                    Show WhatsApp Join button
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-[#1F1A17]">
                    <input
                      type="checkbox"
                      checked={guestForm.requireWaJoin}
                      disabled={!guestForm.showWaJoin}
                      onChange={(e) => setGuestForm((prev) => ({ ...prev, requireWaJoin: e.target.checked }))}
                      className="h-4 w-4 accent-[#2D6A4F]"
                    />
                    Require join before unlocking pass
                  </label>
                </div>
              </div>

              {/* Optional Google Review / Instagram Follow Action */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">
                    Bonus Follow / Review button label (optional)
                  </span>
                  <input
                    className="tb-input text-xs"
                    maxLength={50}
                    value={guestForm.socialLabel}
                    onChange={(e) => setGuestForm((prev) => ({ ...prev, socialLabel: e.target.value }))}
                    placeholder="e.g. Rate us on Google / Follow Instagram"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">
                    Google Review or Instagram URL
                  </span>
                  <input
                    className="tb-input text-xs"
                    maxLength={300}
                    value={guestForm.socialUrl}
                    onChange={(e) => setGuestForm((prev) => ({ ...prev, socialUrl: e.target.value }))}
                    placeholder="https://instagram.com/... or https://g.page/..."
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                <label className="block sm:col-span-9">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">
                    Optional Custom Question (leave blank to hide)
                  </span>
                  <input
                    className="tb-input text-xs"
                    maxLength={80}
                    value={guestForm.customQuestionLabel}
                    onChange={(e) => setGuestForm((prev) => ({ ...prev, customQuestionLabel: e.target.value }))}
                    placeholder="e.g. Favorite drink or Instagram handle?"
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-2 pb-2.5 text-xs font-medium text-[#1F1A17] sm:col-span-3">
                  <input
                    type="checkbox"
                    checked={guestForm.requireCustomQuestion}
                    disabled={!guestForm.customQuestionLabel.trim()}
                    onChange={(e) => setGuestForm((prev) => ({ ...prev, requireCustomQuestion: e.target.checked }))}
                    className="h-4 w-4 accent-[#B58A42]"
                  />
                  Required
                </label>
              </div>
            </div>

            <button type="submit" disabled={savingOffer} className="tb-btn-primary w-full py-3 text-sm">
              {savingOffer ? 'Saving…' : 'Save Welcome Pass & Guest Card'}
            </button>
          </form>

          {/* Live Guest Pass Ticket Preview */}
          <div className="lg:col-span-5">
            {(() => {
              const pt = getPassTheme(guestForm.passTheme);
              const previewBanner = guestForm.offerBannerUrl || overview?.cafe.coverImageUrl || '';
              return (
            <div className="sticky top-6 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B6056]">
                Live guest ticket preview ({pt.name})
              </p>
              <div className={`ticket-pass overflow-hidden ${pt.headerBorder}`}>
                {previewBanner && (
                  <div className="h-24 w-full overflow-hidden">
                    <img src={previewBanner} alt="" className="h-full w-full object-cover" />
                  </div>
                )}
                <div className={`${pt.headerBg} px-5 py-4`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {overview?.cafe.logoUrl ? (
                        <img src={overview.cafe.logoUrl} alt="" className="h-8 w-8 rounded-lg border border-[#E6DFD3] object-cover" />
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F1A17] font-display text-xs font-semibold text-white">
                          {overview?.cafe.logoInitials || cafeName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <p className={`text-xs font-semibold ${pt.badgeClass}`}>{cafeName}</p>
                    </div>
                    <span className={`rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold ${pt.badgeClass}`}>
                      {guestForm.offerBadge || 'Welcome reward'}
                    </span>
                  </div>
                  <p className={`font-display mt-2.5 text-2xl font-semibold leading-tight ${pt.titleClass}`}>
                    {offerPreview}
                  </p>
                  <p className={`mt-1 text-xs ${pt.subTextClass}`}>
                    {minBill > 0 ? `Min bill ${formatInr(minBill)} · ` : ''}Valid for {validDays} days
                  </p>
                  {guestForm.offerFinePrint.trim() && (
                    <p className={`mt-1 text-[11px] opacity-85 ${pt.subTextClass}`}>{guestForm.offerFinePrint}</p>
                  )}
                </div>
                <div className="ticket-perforation px-5 py-5">
                  <div className="rounded-xl bg-[#FAF7F2] px-4 py-3 text-center">
                    <p className="text-[11px] text-[#6B6056]">Sample counter code</p>
                    <p className="font-display tabular-nums mt-0.5 text-2xl font-semibold tracking-wider text-[#1F1A17]">
                      TBK-482A
                    </p>
                  </div>
                  {stampEnabled && (
                    <div className="mt-4 rounded-xl border border-[#E6DFD3] bg-white p-3">
                      <div className="flex justify-between text-xs font-medium">
                        <span>Visit stamps</span>
                        <span className="tabular-nums text-[#6B6056]">2 / {stampTarget}</span>
                      </div>
                      <div className="mt-2 flex gap-1">
                        {Array.from({ length: Math.min(12, Math.max(2, stampTarget)) }, (_, idx) => (
                          <span
                            key={idx}
                            className={`h-2 flex-1 rounded-full ${idx < 2 ? 'bg-[#B58A42]' : 'bg-[#E6DFD3]'}`}
                          />
                        ))}
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#6B6056]">Reward: {stampReward}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Live Claim Form Preview */}
              <div className="tb-card space-y-2.5 p-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#966F2F]">
                  Fields shown when guest scans QR
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {guestForm.showName && (
                    <span className="rounded-full bg-[#F3EEE5] px-2.5 py-1 font-medium text-[#1F1A17]">
                      Name{guestForm.requireName ? ' *' : ' (opt)'}
                    </span>
                  )}
                  {guestForm.showPhone && (
                    <span className="rounded-full bg-[#F3EEE5] px-2.5 py-1 font-medium text-[#1F1A17]">
                      Mobile{guestForm.requirePhone ? ' *' : ' (opt)'} {guestForm.requirePhoneOtp ? '+ OTP' : ''}
                    </span>
                  )}
                  {guestForm.showBirthday && (
                    <span className="rounded-full bg-[#F7F1E3] px-2.5 py-1 font-medium text-[#966F2F]">
                      Birthday{guestForm.requireBirthday ? ' *' : ' (opt)'}
                    </span>
                  )}
                  {guestForm.showEmail && (
                    <span className="rounded-full bg-[#F7F1E3] px-2.5 py-1 font-medium text-[#966F2F]">
                      Email / Gmail{guestForm.requireEmail ? ' *' : ' (opt)'}
                    </span>
                  )}
                  {guestForm.customQuestionLabel.trim() && (
                    <span className="rounded-full bg-[#F7F1E3] px-2.5 py-1 font-medium text-[#966F2F]">
                      {guestForm.customQuestionLabel.trim().slice(0, 26)}
                      {guestForm.requireCustomQuestion ? ' *' : ' (opt)'}
                    </span>
                  )}
                  {waCommunityUrl.trim() && guestForm.showWaJoin && (
                    <span className="rounded-full bg-[#EAF3EE] px-2.5 py-1 font-semibold text-[#2D6A4F]">
                      WhatsApp Join{guestForm.requireWaJoin ? ' *' : ''}
                    </span>
                  )}
                  {guestForm.socialUrl.trim() && (
                    <span className="rounded-full bg-[#F7F1E3] px-2.5 py-1 font-medium text-[#966F2F]">
                      {guestForm.socialLabel.trim() || 'Follow / Review'}
                    </span>
                  )}
                </div>
              </div>
            </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* SUB 2: BROADCAST CAMPAIGNS WITH FLYER UPLOAD */}
      {sub === 'campaigns' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div data-tour="campaign-composer" className="tb-card space-y-5 p-6 lg:col-span-7">
              <div>
                <p className="mb-2 text-xs font-semibold text-[#6B6056]">Quick-start templates</p>
                <div className="flex flex-wrap gap-2">
                  {CAMPAIGN_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setCmpTitle(tpl.title);
                        setCmpBody(tpl.body);
                        setCmpImage(tpl.image);
                      }}
                      className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="block">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">Channel</span>
                  <PremiumSelect
                    ariaLabel="Campaign channel"
                    value={cmpChannel}
                    onChange={(v) => setCmpChannel(v as typeof cmpChannel)}
                    options={CHANNEL_OPTIONS}
                  />
                </div>
                <div className="block">
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">Audience</span>
                  <PremiumSelect
                    ariaLabel="Campaign audience"
                    value={cmpAudience}
                    onChange={(v) => setCmpAudience(v as typeof cmpAudience)}
                    options={CAMPAIGN_AUDIENCE_OPTIONS}
                  />
                </div>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">Campaign title / Email subject</span>
                <input
                  className="tb-input"
                  value={cmpTitle}
                  onChange={(e) => setCmpTitle(e.target.value)}
                  placeholder="Weekend Espresso & Croissant Special"
                />
              </label>

              <label className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-medium text-[#6B6056]">
                  <span>Message copy</span>
                  <span className="text-[11px]">Variables: {'{{name}}'}, {'{{cafe}}'}, {'{{code}}'}</span>
                </span>
                <textarea
                  rows={4}
                  className="tb-input text-sm"
                  value={cmpBody}
                  onChange={(e) => setCmpBody(e.target.value)}
                />
              </label>

              {/* Flyer Image Upload */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">
                  Offer Flyer Photo (optional)
                </span>
                {cmpImage ? (
                  <div className="relative overflow-hidden rounded-xl border border-[#E6DFD3]">
                    <img src={cmpImage} alt="Campaign flyer" className="h-40 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setCmpImage('')}
                      className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#1F1A17]/80 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1F1A17]"
                    >
                      <X className="h-3 w-3" /> Remove
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#D8CEBF] bg-[#FAF7F2] px-4 py-6 text-center transition hover:border-[#B58A42]">
                    <ImagePlus className="h-6 w-6 text-[#B58A42]" strokeWidth={1.75} />
                    <span className="mt-2 text-xs font-semibold text-[#1F1A17]">
                      {uploadingFlyer ? 'Optimizing image…' : 'Upload offer flyer or cafe photo'}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#6B6056]">PNG, JPG or WebP — auto-compressed</span>
                    <input type="file" accept="image/*" onChange={handleFlyerUpload} className="hidden" />
                  </label>
                )}
              </div>

              {/* Live Cost Estimate */}
              {cmpEstimate && (
                <div
                  className={`rounded-xl border px-4 py-3 text-xs ${
                    cmpEstimate.isExpired || cmpEstimate.wouldExceedCap
                      ? 'border-[#B26A27]/30 bg-[#FBF2E6] text-[#B26A27]'
                      : 'border-[#E6DFD3] bg-[#FAF7F2] text-[#1F1A17]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Matching opted-in guests: <strong className="tabular-nums">{cmpEstimate.recipientCount}</strong>
                    </span>
                    <span className="tabular-nums">
                      Credits needed: <strong>{cmpEstimate.totalUnits}</strong> · Remaining:{' '}
                      <strong>{cmpEstimate.remainingQuota}</strong>
                    </span>
                  </div>
                  {cmpChannel === 'sms' && cmpEstimate.smsAnalysis && (
                    <p className="mt-1.5 text-[11px] text-[#6B6056]">
                      SMS encoding: <strong>{cmpEstimate.smsAnalysis.encoding}</strong> ({cmpEstimate.smsAnalysis.length} chars ·{' '}
                      {cmpEstimate.smsAnalysis.credits} credit{cmpEstimate.smsAnalysis.credits === 1 ? '' : 's'}/guest)
                      {cmpEstimate.promoWindow && !cmpEstimate.promoWindow.allowed ? ' · Note: Outside TRAI 9 AM–9 PM IST promo window.' : ''}
                    </p>
                  )}
                  {cmpEstimate.isExpired && (
                    <p className="mt-1 font-semibold text-[#B24334]">Plan expired — renew in Billing to send.</p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={sendingCmp || Boolean(cmpEstimate?.isExpired)}
                  onClick={() => handleSendCampaign(false)}
                  className="tb-btn-primary inline-flex flex-1 items-center justify-center gap-2 py-3 text-sm"
                >
                  <Send className="h-4 w-4" strokeWidth={1.75} />
                  {sendingCmp ? 'Sending…' : `Send via ${cmpChannel.toUpperCase()}`}
                </button>
                {cmpEstimate?.wouldExceedCap && cmpEstimate.maxSendableGuests > 0 && (
                  <button
                    type="button"
                    disabled={sendingCmp}
                    onClick={() => handleSendCampaign(true)}
                    className="tb-btn-espresso px-4 py-3 text-xs"
                  >
                    Send to first {cmpEstimate.maxSendableGuests}
                  </button>
                )}
              </div>
            </div>

            {/* Live Phone Flyer Preview */}
            <div className="lg:col-span-5">
              <div className="tb-card sticky top-6 p-6">
                <p className="mb-4 text-sm font-semibold text-[#1F1A17]">Live guest preview</p>
                <div className="mx-auto max-w-[295px] rounded-[28px] border-[5px] border-[#1F1A17] bg-[#FAF7F2] p-4">
                  <div className="mx-auto mb-3.5 h-1 w-14 rounded-full bg-[#D8CEBF]" />
                  <div className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white">
                    {cmpImage && <img src={cmpImage} alt="" className="h-32 w-full object-cover" />}
                    <div className="p-3.5 text-xs leading-relaxed text-[#1F1A17]">
                      <p className="font-semibold text-[#966F2F]">{cmpTitle || cafeName}</p>
                      <p className="mt-1.5 whitespace-pre-wrap">{sampleCmp}</p>
                      <p className="mt-2 text-[10px] text-[#6B6056]">Reply STOP to opt out</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Past Campaigns Table */}
          <div className="tb-card overflow-hidden">
            <div className="border-b border-[#E6DFD3] px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Past Broadcast Campaigns</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                    <th className="px-5 py-2.5 font-medium">Campaign</th>
                    <th className="px-5 py-2.5 font-medium">Channel</th>
                    <th className="px-5 py-2.5 font-medium">Delivered / Targeted</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD3]">
                  {campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#6B6056]">
                        No campaigns sent yet.
                      </td>
                    </tr>
                  ) : (
                    campaigns.map((c) => (
                      <tr key={c.id}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            {c.imageUrl && (
                              <img src={c.imageUrl} alt="" className="h-8 w-8 rounded-lg border border-[#E6DFD3] object-cover" />
                            )}
                            <span className="font-semibold text-[#1F1A17]">{c.title}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 uppercase text-[#6B6056]">{c.channel}</td>
                        <td className="tabular-nums px-5 py-3 text-[#1F1A17]">
                          {c.sentCount} / {c.recipientCount}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-medium ${
                              c.status === 'COMPLETED'
                                ? 'bg-[#EAF3EE] text-[#2D6A4F]'
                                : 'bg-[#FBF2E6] text-[#B26A27]'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="tabular-nums px-5 py-3 text-[#6B6056]">{formatShortDate(c.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB 3: BIRTHDAYS, WIN-BACK & FESTIVALS */}
      {sub === 'automations' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form data-tour="auto-rules" onSubmit={handleSaveAutomations} className="tb-card space-y-6 p-6 lg:col-span-7">
            {/* Welcome + Fallback */}
            <div className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Instant Welcome &amp; Fallback</h2>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-4 py-3">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#1F1A17]">
                  <input
                    type="checkbox"
                    checked={welcomeEnabled}
                    onChange={(e) => setWelcomeEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#B58A42]"
                  />
                  Send instant pass receipt on QR scan
                </label>
                <div className="w-32 shrink-0">
                  <PremiumSelect
                    size="sm"
                    ariaLabel="Welcome channel"
                    value={welcomeChannel}
                    onChange={(v) => setWelcomeChannel(v as typeof welcomeChannel)}
                    options={SHORT_CHANNEL_OPTIONS}
                  />
                </div>
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E6DFD3] bg-white px-4 py-3 text-xs">
                <span>
                  <strong className="text-[#1F1A17]">Auto-fallback to Email</strong>
                  <span className="block text-[#6B6056]">If WhatsApp credits run out, deliver via Email instead of dropping wishes.</span>
                </span>
                <input
                  type="checkbox"
                  checked={autoFallbackEmail}
                  onChange={(e) => setAutoFallbackEmail(e.target.checked)}
                  className="h-4 w-4 accent-[#2D6A4F]"
                />
              </label>
            </div>

            {/* Birthday Wishes */}
            <div className="space-y-4 border-t border-[#E6DFD3] pt-5">
              <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Birthday Automations</h2>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#1F1A17]">
                    <input type="checkbox" checked={bday7Enabled} onChange={(e) => setBday7Enabled(e.target.checked)} className="h-4 w-4 accent-[#B58A42]" />
                    7 days before birthday
                  </label>
                  <div className="w-32 shrink-0">
                    <PremiumSelect
                      size="sm"
                      ariaLabel="7-day birthday channel"
                      value={bday7Channel}
                      onChange={(v) => setBday7Channel(v as typeof bday7Channel)}
                      options={SHORT_CHANNEL_OPTIONS}
                    />
                  </div>
                </div>
                <textarea rows={2} className="tb-input text-sm" value={bday7Template} onChange={(e) => setBday7Template(e.target.value)} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#1F1A17]">
                    <input type="checkbox" checked={bday0Enabled} onChange={(e) => setBday0Enabled(e.target.checked)} className="h-4 w-4 accent-[#B58A42]" />
                    Exact birthday morning
                  </label>
                  <div className="w-32 shrink-0">
                    <PremiumSelect
                      size="sm"
                      ariaLabel="Birthday morning channel"
                      value={bday0Channel}
                      onChange={(v) => setBday0Channel(v as typeof bday0Channel)}
                      options={SHORT_CHANNEL_OPTIONS}
                    />
                  </div>
                </div>
                <textarea rows={2} className="tb-input text-sm" value={bday0Template} onChange={(e) => setBday0Template(e.target.value)} />
              </div>
            </div>

            {/* Win-Back */}
            <div className="space-y-2 border-t border-[#E6DFD3] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#1F1A17]">
                  <input type="checkbox" checked={winbackEnabled} onChange={(e) => setWinbackEnabled(e.target.checked)} className="h-4 w-4 accent-[#B58A42]" />
                  “We miss you” win-back invite
                </label>
                <div className="flex gap-2">
                  <div className="w-32 shrink-0">
                    <PremiumSelect
                      size="sm"
                      ariaLabel="Win-back delay"
                      value={String(winbackDays)}
                      onChange={(v) => setWinbackDays(Number(v) as 30 | 45)}
                      options={WINBACK_DAYS_OPTIONS}
                    />
                  </div>
                  <div className="w-32 shrink-0">
                    <PremiumSelect
                      size="sm"
                      ariaLabel="Win-back channel"
                      value={winbackChannel}
                      onChange={(v) => setWinbackChannel(v as typeof winbackChannel)}
                      options={SHORT_CHANNEL_OPTIONS}
                    />
                  </div>
                </div>
              </div>
              <textarea rows={2} className="tb-input text-sm" value={winbackTemplate} onChange={(e) => setWinbackTemplate(e.target.value)} />
            </div>

            {/* Indian Festivals */}
            <div className="space-y-3 border-t border-[#E6DFD3] pt-5">
              <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Indian Festivals Auto-Send</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {festivals.map((f) => {
                  const active = selectedFests.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setSelectedFests((prev) =>
                          prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                        )
                      }
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                        active
                          ? 'border-[#2D6A4F] bg-[#EAF3EE] text-[#2D6A4F]'
                          : 'border-[#E6DFD3] bg-white text-[#6B6056]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        {active ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5 opacity-60" />}
                        {f.name}
                      </span>
                      <span className="tabular-nums opacity-80">{f.mmdd}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={savingAuto} className="tb-btn-primary flex-1 py-3 text-sm">
                {savingAuto ? 'Saving…' : 'Save Automation Rules'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiFetch<NonNullable<typeof dryRunPreview>>('/api/owner/automations/dry-run', {
                      method: 'POST',
                      scope: 'owner',
                      body: JSON.stringify({}),
                    });
                    setDryRunPreview(res);
                  } catch {
                    onFlash('Could not run dry-run preview.', 'err');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-4 py-3 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
              >
                <Play className="h-3.5 w-3.5" />
                Preview today’s sends
              </button>
            </div>

            {dryRunPreview && (
              <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4 text-xs">
                <p className="font-semibold text-[#1F1A17]">
                  Daily Automation Dry-Run ({dryRunPreview.sendDateIST} IST): {dryRunPreview.eligibleCount} eligible message(s)
                </p>
                <p className="mt-0.5 text-[11px] text-[#6B6056]">
                  Includes Birthday, Win-back, and Festival messages scheduled to run automatically.
                </p>
                {dryRunPreview.items.length > 0 && (
                  <ul className="mt-2 space-y-1 text-[#6B6056]">
                    {dryRunPreview.items.slice(0, 6).map((it, idx) => (
                      <li key={idx}>
                        • <strong>{it.customerName}</strong> — {it.campaignKey} via {it.channel}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </form>

          {/* Phone Frame Preview */}
          <div className="lg:col-span-5">
            <div className="tb-card sticky top-6 p-6">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-semibold text-[#1F1A17]">Birthday wish preview</p>
                <div className="flex rounded-lg bg-[#F3EEE5] p-0.5 text-xs">
                  {(['whatsapp', 'email'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setPreviewChannel(ch)}
                      className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                        previewChannel === ch ? 'bg-white text-[#1F1A17]' : 'text-[#6B6056]'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mx-auto max-w-[290px] rounded-[28px] border-[5px] border-[#1F1A17] bg-[#FAF7F2] p-4">
                <div className="mx-auto mb-4 h-1 w-14 rounded-full bg-[#D8CEBF]" />
                {previewChannel === 'whatsapp' ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 border-b border-[#E6DFD3] pb-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2D6A4F] text-[10px] font-semibold text-white">
                        {cafeName.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#1F1A17]">{cafeName}</p>
                        <p className="text-[10px] text-[#6B6056]">Verified business template</p>
                      </div>
                    </div>
                    <div className="rounded-2xl rounded-tl-sm border border-[#E6DFD3] bg-white p-3.5 text-xs leading-relaxed text-[#1F1A17]">
                      <p>{sampleBday}</p>
                      <p className="mt-2 font-semibold text-[#966F2F]">{offerPreview}</p>
                      <p className="mt-2 text-[10px] text-[#6B6056]">Reply STOP to opt out</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#E6DFD3] bg-white p-4 text-left">
                    <p className="text-[10px] font-medium text-[#6B6056]">From: {cafeName} via TableBack</p>
                    <p className="font-display mt-1 text-base font-semibold text-[#1F1A17]">
                      A birthday treat from {cafeName}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#6B6056]">{sampleBday}</p>
                    <div className="mt-3 rounded-lg bg-[#F7F1E3] px-3 py-2 text-center text-xs font-semibold text-[#966F2F]">
                      {offerPreview}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

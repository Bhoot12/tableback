import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Home,
  QrCode,
  Gift,
  Settings,
  Sparkles,
  ScanLine,
  Users,
  MessageCircle,
  Download,
  Share2,
  ExternalLink,
  Copy,
  Check,
  LogOut,
  ShieldCheck,
  Store,
  KeyRound,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Send,
  ImagePlus,
  X,
  Search,
  Trash2,
} from 'lucide-react';
import { apiFetch, getSessionSlug, getToken, setToken, ApiError } from '../lib/api';
import { BrandLogo } from '../components/BrandLogo';
import { SpotlightTour, type SpotlightStep } from '../components/SpotlightTour';

const PUBLIC_WEB_URL = (import.meta.env.VITE_PUBLIC_APP_URL || 'https://tableback-cafes.netlify.app').replace(/\/$/, '');

type Tab = 'home' | 'qr' | 'send' | 'offers' | 'settings';
type AuthView = 'choice' | 'register' | 'owner-login' | 'staff-login';

interface OverviewData {
  cafe: {
    slug: string;
    name: string;
    city: string;
    wa_community_url?: string | null;
    welcome_offer_title?: string;
  };
  kpis: {
    totalGuests: number;
    optedInGuests: number;
    redeemedCount: number;
    repeatRevenueInr: number;
    tableScansThisWeek: number;
    deliveryHealth: number;
  };
  recentRedemptions: Array<{
    couponCode: string;
    billAmount: number;
    customerName: string;
    createdAt: string;
  }>;
}

interface OfferData {
  offerTitle: string;
  offerDesc: string;
  discountType: 'percent' | 'flat' | 'free_item';
  discountValue: number;
  minBill: number;
  validDays: number;
  stampCardEnabled: boolean;
  stampTarget: number;
  stampReward: string;
}

interface CustomerRow {
  id: string;
  name: string;
  phone: string;
  couponCode: string;
  redeemedAt?: string | null;
  coupon_redeemed_at?: string | null;
  stampsCount: number;
  createdAt: string;
}

interface SavedCampaign {
  id: string;
  title: string;
  channel: string;
  body: string;
  imageUrl?: string | null;
  recipientCount: number;
  sentCount: number;
  createdAt: string;
}

const OFFER_TEMPLATES = [
  {
    id: 'weekend',
    label: 'Weekend Special',
    title: 'Weekend Special Offer',
    text: 'Hi {{name}}! Visit {{cafe}} this weekend and enjoy a special offer. Show code {{code}} at the counter.',
  },
  {
    id: 'festival',
    label: 'Festival Offer',
    title: 'Festive Celebration Offer',
    text: 'Happy festivities {{name}}! Celebrate at {{cafe}} and claim your reward using code {{code}}.',
  },
  {
    id: 'birthday',
    label: 'Birthday Wish',
    title: 'Happy Birthday!',
    text: 'Happy Birthday {{name}}! Enjoy a special treat from {{cafe}} this week. Show code {{code}} at billing.',
  },
  {
    id: 'missyou',
    label: 'We Miss You',
    title: 'We Miss Seeing You!',
    text: 'Hi {{name}}, it has been a while! Drop by {{cafe}} and use code {{code}} for your reward.',
  },
  {
    id: 'blank',
    label: 'Write Own',
    title: '',
    text: 'Hi {{name}}, ',
  },
];

const OWNER_TOUR_STEPS: SpotlightStep[] = [
  {
    id: 'stats',
    target: 'owner-stats',
    tab: 'home',
    title: 'Your Live Shop Numbers',
    whatItDoes: 'Shows real customers joined, offers used, and QR scans.',
    whereItHappens: 'Starts at 0 — updates automatically when real customers verify their phone & scan your QR.',
  },
  {
    id: 'qr',
    target: 'owner-qr',
    tab: 'qr',
    title: 'Your Shop QR Poster',
    whatItDoes: 'Print or share this QR at your billing counter or tables.',
    whereItHappens: 'Customers scan it with their normal phone camera, verify OTP, join your WhatsApp Channel, and get a scratch card.',
  },
  {
    id: 'send',
    target: 'owner-send',
    tab: 'send',
    title: 'Post Flyer & Bulk WhatsApp',
    whatItDoes: 'Pick a ready template, upload your own photo/flyer, preview it, and blast it to customers on WhatsApp for free.',
    whereItHappens: 'Sends personalized messages with each customer’s name and coupon code using your own WhatsApp.',
  },
  {
    id: 'offer',
    target: 'owner-offer',
    tab: 'offers',
    title: 'Welcome Offer & Stamp Card',
    whatItDoes: 'Choose the discount (% Off, ₹ Flat, or Free Item) and repeat-visit stamp reward.',
    whereItHappens: 'Customers scratch a card to reveal this exact offer after scanning your QR.',
  },
  {
    id: 'whatsapp',
    target: 'owner-whatsapp',
    tab: 'offers',
    title: 'Your WhatsApp Channel / Group Link',
    whatItDoes: 'Paste your WhatsApp Channel or Group invite link here.',
    whereItHappens: 'Every customer is asked to join this link BEFORE unlocking their coupon scratch card.',
  },
  {
    id: 'customers',
    target: 'owner-customers',
    tab: 'offers',
    title: 'Search & Message Customers',
    whatItDoes: 'Shows verified real customers, coupon status (Active/Used), stamps, and 1-tap WhatsApp.',
    whereItHappens: 'Updates immediately after each verified scan or staff redemption.',
  },
  {
    id: 'settings',
    target: 'owner-settings',
    tab: 'settings',
    title: 'Shop ID & Staff Counter PIN',
    whatItDoes: 'Copy your Shop ID and manage separate Owner and Staff PINs.',
    whereItHappens: 'Cashier uses Staff Counter Mode to scan coupons without seeing your settings.',
  },
  {
    id: 'guide',
    target: 'guide-btn',
    tab: 'home',
    title: 'Replay Guide Anytime',
    whatItDoes: 'Tap this sparkling Guide button whenever you want a quick visual walkthrough.',
    whereItHappens: 'Always visible in the top right corner.',
  },
];

function isValidWaUrl(url: string): boolean {
  if (!url.trim()) return true;
  return /^https:\/\/(whatsapp\.com\/channel\/|chat\.whatsapp\.com\/|wa\.me\/)/i.test(url.trim());
}

function compressImageToDataUrl(file: File, maxDim = 900, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas error'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function dataUrlToFile(dataUrl: string, filename: string): File {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new File([u8arr], filename, { type: mime });
}

async function buildQrPosterBlob(svgId: string, shopName: string, slug: string): Promise<Blob | null> {
  const svg = document.getElementById(svgId) as SVGSVGElement | null;
  if (!svg) return null;
  const svgStr = new XMLSerializer().serializeToString(svg);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 920;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return resolve(null);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#059669';
      ctx.fillRect(0, 0, canvas.width, 160);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(shopName.slice(0, 26), 360, 78);
      ctx.font = '24px sans-serif';
      ctx.fillText('Scan to Get Your Reward & Join WhatsApp', 360, 124);

      ctx.drawImage(img, 140, 210, 440, 440);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('1. Scan QR  •  2. Verify OTP  •  3. Scratch & Save', 360, 730);
      ctx.fillStyle = '#475569';
      ctx.font = '20px monospace';
      ctx.fillText(`${PUBLIC_WEB_URL.replace(/^https?:\/\//, '')}/c/${slug}`, 360, 790);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '18px sans-serif';
      ctx.fillText('Powered by TableBack (Free)', 360, 860);

      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    };
    img.src = url;
  });
}

export const MobileAppShell: React.FC = () => {
  const navigate = useNavigate();
  const savedSlug = localStorage.getItem('tb_last_slug') || '';
  const [authed, setAuthed] = useState(
    () => Boolean(getToken('owner')) && Boolean(getSessionSlug('owner'))
  );
  const [slug, setSlug] = useState(() => getSessionSlug('owner') || savedSlug);
  const [authView, setAuthView] = useState<AuthView>('choice');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Registration form
  const [regName, setRegName] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regOwnerPin, setRegOwnerPin] = useState('');
  const [regStaffPin, setRegStaffPin] = useState('');
  const [regOfferType, setRegOfferType] = useState<'percent' | 'flat' | 'free_item'>('percent');
  const [regOfferValue, setRegOfferValue] = useState('10');
  const [regWaUrl, setRegWaUrl] = useState('');

  // Login form
  const [loginSlug, setLoginSlug] = useState(savedSlug);
  const [loginPin, setLoginPin] = useState('');

  // Owner dashboard state
  const [tab, setTab] = useState<Tab>('home');
  const [tourOpen, setTourOpen] = useState(false);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [offer, setOffer] = useState<OfferData>({
    offerTitle: '10% OFF your next visit',
    offerDesc: '',
    discountType: 'percent',
    discountValue: 10,
    minBill: 0,
    validDays: 30,
    stampCardEnabled: true,
    stampTarget: 5,
    stampReward: 'Free item',
  });
  const [waUrl, setWaUrl] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopCity, setShopCity] = useState('');
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [campaigns, setCampaigns] = useState<SavedCampaign[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Send Offer / Flyer / Bulk WA state
  const [selectedTpl, setSelectedTpl] = useState('weekend');
  const [msgTitle, setMsgTitle] = useState(OFFER_TEMPLATES[0].title);
  const [msgBody, setMsgBody] = useState(OFFER_TEMPLATES[0].text);
  const [msgImage, setMsgImage] = useState('');
  const [audience, setAudience] = useState<'all' | 'unused' | 'repeat'>('all');
  const [sentQueueIds, setSentQueueIds] = useState<string[]>([]);

  // Security PIN change state
  const [currentOwnerPin, setCurrentOwnerPin] = useState('');
  const [newOwnerPin, setNewOwnerPin] = useState('');
  const [newStaffPin, setNewStaffPin] = useState('');
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3500);
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      showToast('err', 'Could not copy automatically.');
    }
  };

  const loadOwnerData = async () => {
    try {
      const [ov, off, cust, camp] = await Promise.all([
        apiFetch<OverviewData>('/api/owner/overview?range=30', { scope: 'owner' }),
        apiFetch<{ offer: OfferData }>('/api/owner/offers', { scope: 'owner' }).catch(() => null),
        apiFetch<{ customers: CustomerRow[] }>('/api/owner/customers', { scope: 'owner' }).catch(() => null),
        apiFetch<{ campaigns: SavedCampaign[] }>('/api/owner/campaigns', { scope: 'owner' }).catch(() => null),
      ]);
      setOverview(ov);
      setSlug(ov.cafe.slug);
      setShopName(ov.cafe.name);
      setShopCity(ov.cafe.city);
      setWaUrl(ov.cafe.wa_community_url || '');
      if (off?.offer) setOffer(off.offer);
      if (cust?.customers) setCustomers(cust.customers);
      if (camp?.campaigns) setCampaigns(camp.campaigns);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToken('owner', null);
        setAuthed(false);
      }
    }
  };

  useEffect(() => {
    if (authed) loadOwnerData();
  }, [authed]);

  useEffect(() => {
    if (authed && slug) {
      const seenKey = `tb_tour_seen_${slug}`;
      if (localStorage.getItem(seenKey) === 'pending') {
        localStorage.setItem(seenKey, '1');
        const t = window.setTimeout(() => setTourOpen(true), 450);
        return () => window.clearTimeout(t);
      }
    }
  }, [authed, slug]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (regOwnerPin.trim() === regStaffPin.trim()) {
      setError('Owner PIN and Staff PIN must be different so staff cannot access your owner settings.');
      return;
    }
    if (!isValidWaUrl(regWaUrl)) {
      setError('WhatsApp link must start with https://whatsapp.com/channel/ or https://chat.whatsapp.com/');
      return;
    }
    setBusy(true);
    try {
      const numVal = regOfferType === 'free_item' ? 0 : Math.max(0, Number(regOfferValue) || 10);
      const res = await apiFetch<{
        token: string;
        cafe: { slug: string; name: string; city: string; waCommunityUrl: string | null };
      }>('/api/auth/register-shop', {
        method: 'POST',
        body: JSON.stringify({
          name: regName.trim(),
          city: regCity.trim(),
          ownerPin: regOwnerPin.trim(),
          cashierPin: regStaffPin.trim(),
          offerDiscountType: regOfferType,
          offerDiscountValue: numVal,
          stampCardEnabled: true,
          stampTarget: 5,
          stampReward: 'Free item',
          waCommunityUrl: regWaUrl.trim(),
        }),
      });
      setToken('owner', res.token, res.cafe.slug);
      localStorage.setItem('tb_last_slug', res.cafe.slug);
      localStorage.setItem(`tb_tour_seen_${res.cafe.slug}`, 'pending');
      setSlug(res.cafe.slug);
      setTab('home');
      setAuthed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create shop. Check your internet connection.');
    } finally {
      setBusy(false);
    }
  };

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const cleanSlug = loginSlug.trim().toLowerCase();
      const res = await apiFetch<{ token: string; session: { slug: string } }>('/api/auth/cafe-login', {
        method: 'POST',
        body: JSON.stringify({ slug: cleanSlug, role: 'owner', pin: loginPin.trim() }),
      });
      setToken('owner', res.token, res.session.slug);
      localStorage.setItem('tb_last_slug', res.session.slug);
      setSlug(res.session.slug);
      setLoginPin('');
      setTab('home');
      setAuthed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Wrong Shop ID or Owner PIN');
    } finally {
      setBusy(false);
    }
  };

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const cleanSlug = loginSlug.trim().toLowerCase();
      const res = await apiFetch<{ token: string; session: { slug: string } }>('/api/auth/cafe-login', {
        method: 'POST',
        body: JSON.stringify({ slug: cleanSlug, role: 'cashier', pin: loginPin.trim() }),
      });
      setToken('cashier', res.token, res.session.slug);
      localStorage.setItem('tb_last_slug', res.session.slug);
      setLoginPin('');
      navigate(`/c/${res.session.slug}/cashier`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Wrong Shop ID or Staff PIN');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const title =
        offer.discountType === 'percent'
          ? `${offer.discountValue}% OFF your next visit`
          : offer.discountType === 'flat'
            ? `₹${offer.discountValue} OFF your next bill`
            : offer.offerTitle || 'Free gift on your next visit';
      await apiFetch('/api/owner/offers', {
        method: 'PUT',
        scope: 'owner',
        body: JSON.stringify({
          offerTitle: title,
          offerDesc:
            offer.minBill > 0
              ? `Valid on orders above ₹${offer.minBill} within ${offer.validDays} days.`
              : `Show this code at the counter within ${offer.validDays} days.`,
          discountType: offer.discountType,
          discountValue: Number(offer.discountValue) || 0,
          minBill: Number(offer.minBill) || 0,
          validDays: Number(offer.validDays) || 30,
          stampCardEnabled: offer.stampCardEnabled,
          stampTarget: Number(offer.stampTarget) || 5,
          stampReward: offer.stampReward.trim() || 'Free item',
        }),
      });
      showToast('ok', 'Offer & Stamp Card saved!');
      loadOwnerData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not save offer.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isValidWaUrl(waUrl)) {
      showToast('err', 'WhatsApp link must start with https://whatsapp.com/channel/ or https://chat.whatsapp.com/');
      return;
    }
    setBusy(true);
    try {
      await apiFetch('/api/owner/profile', {
        method: 'PUT',
        scope: 'owner',
        body: JSON.stringify({
          name: shopName.trim(),
          city: shopCity.trim(),
          waCommunityUrl: waUrl.trim(),
        }),
      });
      showToast('ok', 'Saved!');
      loadOwnerData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setBusy(false);
    }
  };

  const handleFlyerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 900, 0.78);
      setMsgImage(compressed);
      showToast('ok', 'Offer flyer attached!');
    } catch {
      showToast('err', 'Could not load that image. Try another photo.');
    }
  };

  const handleSharePosterOrSave = async () => {
    const blob = await buildQrPosterBlob('owner-shop-qr-svg', shopName || 'My Shop', slug);
    if (!blob) {
      showToast('err', 'Could not generate poster.');
      return;
    }
    const file = new File([blob], `tableback-qr-${slug}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `${shopName} QR Poster`,
          text: `Scan to get your reward at ${shopName}!`,
          files: [file],
        });
        return;
      } catch {
        // user cancelled or fallback below
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tableback-qr-${slug}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('ok', 'QR Poster saved!');
  };

  const handleShareFlyerNative = async () => {
    const sampleText = msgBody
      .replace(/\{\{name\}\}/g, 'Friend')
      .replace(/\{\{code\}\}/g, slug.toUpperCase().slice(0, 4))
      .replace(/\{\{cafe\}\}/g, shopName || 'our shop');
    if (msgImage && navigator.canShare) {
      try {
        const file = dataUrlToFile(msgImage, `offer-${slug}.jpg`);
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title: msgTitle || shopName, text: sampleText, files: [file] });
          return;
        }
      } catch {
        // cancelled or unsupported
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: msgTitle || shopName, text: sampleText });
        return;
      } catch {
        // cancelled
      }
    }
    copyText(sampleText, 'share-msg');
    showToast('ok', 'Message copied! Paste it into your WhatsApp Channel or Group.');
  };

  const handleSaveAndSendCampaign = async () => {
    if (!msgBody.trim() || msgBody.trim().length < 5) {
      showToast('err', 'Write a short offer message first.');
      return;
    }
    setBusy(true);
    try {
      await apiFetch('/api/owner/campaigns/send', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({
          title: msgTitle.trim() || `${shopName} Offer`,
          channel: 'whatsapp',
          body: msgBody.trim(),
          imageUrl: msgImage || '',
          audience: audience === 'repeat' ? 'all' : audience,
          sendUpToCap: true,
        }),
      });
      setSentQueueIds([]);
      showToast('ok', 'Offer saved! Now tap customers below to send on WhatsApp.');
      loadOwnerData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not save offer campaign.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCustomer = async (id: string, name: string) => {
    if (!window.confirm(`Remove ${name} from your customer list?`)) return;
    try {
      await apiFetch(`/api/owner/customers/${id}`, { method: 'DELETE', scope: 'owner' });
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      showToast('ok', 'Customer removed.');
      loadOwnerData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not delete customer.');
    }
  };

  const handleSaveOwnerPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string; slug: string }>('/api/owner/security/credentials', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({ currentPin: currentOwnerPin.trim(), newOwnerPin: newOwnerPin.trim() }),
      });
      setToken('owner', res.token, res.slug);
      setCurrentOwnerPin('');
      setNewOwnerPin('');
      showToast('ok', 'Owner PIN updated!');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not update Owner PIN.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveStaffPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/api/owner/security/staff-pin', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({ newStaffPin: newStaffPin.trim() }),
      });
      setNewStaffPin('');
      showToast('ok', 'Staff PIN updated! Old staff logins signed out.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not update Staff PIN.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    setToken('owner', null);
    setAuthed(false);
    setOverview(null);
    setAuthView('choice');
  };

  const customerUrl = `${PUBLIC_WEB_URL}/c/${slug}?table=T01`;

  const isRedeemed = (c: CustomerRow) => Boolean(c.redeemedAt || c.coupon_redeemed_at);

  const audienceList = customers.filter((c) => {
    if (audience === 'unused') return !isRedeemed(c);
    if (audience === 'repeat') return c.stampsCount >= 2;
    return true;
  });

  const filteredCustomers = customers.filter((c) => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.couponCode.toLowerCase().includes(q)
    );
  });

  const previewText = msgBody
    .replace(/\{\{name\}\}/g, 'Aarav')
    .replace(/\{\{code\}\}/g, 'VIP-101A')
    .replace(/\{\{cafe\}\}/g, shopName || 'My Shop');

  // --- AUTHENTICATION SCREEN ---
  if (!authed) {
    return (
      <div className="relative min-h-screen bg-[#0B1411] px-4 py-10 flex flex-col items-center justify-center overflow-hidden">
        <img
          src="/images/hero-cafe-bg.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-35 scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(155deg, rgba(11,20,17,0.92) 0%, rgba(11,20,17,0.74) 55%, rgba(179,97,45,0.45) 100%)',
          }}
        />
        <div className="relative z-10 w-full max-w-md">
          <div className="flex flex-col items-center text-center mb-6">
            <BrandLogo size="sm" />
            <h1 className="font-display mt-4 text-3xl font-extrabold text-white tracking-tight">
              Your Counter, Upgraded.
            </h1>
            <p className="mt-1.5 text-sm text-[#E5DDD0]">
              QR loyalty, offer flyers &amp; WhatsApp for Indian shop owners &amp; staff.
            </p>
          </div>

          <div className="rounded-3xl bg-[#FFFBF5]/98 p-6 shadow-2xl border border-white/20">
            {authView === 'choice' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setAuthView('register');
                  }}
                  className="w-full flex items-center justify-between rounded-2xl bg-emerald-600 px-5 py-4 text-left text-white shadow-sm hover:bg-emerald-700 active:scale-[0.99]"
                >
                  <div>
                    <div className="text-base font-bold">Create My Shop (Free)</div>
                    <div className="text-xs text-emerald-100 mt-0.5">Takes 30 seconds • Zero payment needed</div>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setAuthView('owner-login');
                  }}
                  className="w-full flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left text-slate-900 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Owner Login</div>
                      <div className="text-xs text-slate-500">Manage QR, flyers, WhatsApp &amp; customers</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setAuthView('staff-login');
                  }}
                  className="w-full flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left text-slate-900 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <ScanLine className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Counter Staff Login</div>
                      <div className="text-xs text-slate-500">Scan customer coupons with Staff PIN</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            )}

            {authView === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">Create Your Free Shop</h2>
                  <button
                    type="button"
                    onClick={() => setAuthView('choice')}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Back
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shop Name *</label>
                  <input
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Sharma Chai Corner"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City / Area *</label>
                  <input
                    required
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                    placeholder="e.g. Gurugram, Sector 14"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Owner PIN *</label>
                    <input
                      required
                      type="password"
                      inputMode="numeric"
                      pattern="\d{4,8}"
                      maxLength={8}
                      value={regOwnerPin}
                      onChange={(e) => setRegOwnerPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="4 digits"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Staff PIN * (different)</label>
                    <input
                      required
                      type="password"
                      inputMode="numeric"
                      pattern="\d{4,8}"
                      maxLength={8}
                      value={regStaffPin}
                      onChange={(e) => setRegStaffPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="4 digits"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">First-Time Customer Offer</label>
                  <div className="grid grid-cols-3 gap-2 mb-2">
                    {[
                      { id: 'percent', label: '% Discount' },
                      { id: 'flat', label: '₹ Flat Off' },
                      { id: 'free_item', label: 'Free Item' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRegOfferType(opt.id as 'percent' | 'flat' | 'free_item')}
                        className={`rounded-xl border px-2 py-2 text-xs font-bold ${
                          regOfferType === opt.id
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {regOfferType !== 'free_item' && (
                    <input
                      type="number"
                      min={1}
                      max={regOfferType === 'percent' ? 90 : 5000}
                      value={regOfferValue}
                      onChange={(e) => setRegOfferValue(e.target.value)}
                      placeholder={regOfferType === 'percent' ? 'e.g. 10' : 'e.g. 50'}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Channel / Group Link <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="url"
                    value={regWaUrl}
                    onChange={(e) => setRegWaUrl(e.target.value)}
                    placeholder="https://whatsapp.com/channel/..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busy ? 'Creating your shop...' : 'Create Free Shop & Start Guide'}
                </button>
              </form>
            )}

            {(authView === 'owner-login' || authView === 'staff-login') && (
              <form
                onSubmit={authView === 'owner-login' ? handleOwnerLogin : handleStaffLogin}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <KeyRound className="h-5 w-5 text-emerald-600" />
                    {authView === 'owner-login' ? 'Owner Login' : 'Staff Counter Login'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAuthView('choice')}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Back
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shop ID</label>
                  <input
                    required
                    value={loginSlug}
                    onChange={(e) => setLoginSlug(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                    placeholder="e.g. sharma-chai-corner"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {authView === 'owner-login' ? 'Owner PIN' : 'Staff PIN'}
                  </label>
                  <input
                    required
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 4-digit PIN"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tracking-widest focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {busy
                    ? 'Signing in...'
                    : authView === 'owner-login'
                      ? 'Open Owner Dashboard'
                      : 'Open Counter Scanner'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- AUTHENTICATED OWNER APP ---
  return (
    <div className="min-h-screen bg-[#F6F2EB] pb-24 text-[#0B1411]">
      <header className="sticky top-0 z-30 bg-[#0B1411] text-white px-4 py-3 shadow-sm">
        <div className="mx-auto max-w-lg flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display truncate text-base font-extrabold text-white">
              {overview?.cafe.name || shopName || 'My Shop'}
            </h1>
            <p className="text-[11px] font-mono text-emerald-300/90 truncate">ID: {slug}</p>
          </div>
          <button
            type="button"
            data-tour="guide-btn"
            onClick={() => setTourOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-[#0B1411] shadow-sm hover:bg-amber-300 active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Guide Me
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm">
          <div
            className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold shadow-lg ${
              toast.type === 'ok' ? 'bg-emerald-700 text-white' : 'bg-red-700 text-white'
            }`}
          >
            {toast.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-lg px-4 pt-4 space-y-4">
        {/* TAB 1: HOME */}
        {tab === 'home' && (
          <>
            <section data-tour="owner-stats" className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-white p-3.5 border border-slate-200 text-center shadow-sm">
                <div className="text-2xl font-extrabold text-emerald-700">
                  {overview?.kpis.totalGuests ?? 0}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">Customers</div>
              </div>
              <div className="rounded-2xl bg-white p-3.5 border border-slate-200 text-center shadow-sm">
                <div className="text-2xl font-extrabold text-slate-900">
                  {overview?.kpis.redeemedCount ?? 0}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">Offers Used</div>
              </div>
              <div className="rounded-2xl bg-white p-3.5 border border-slate-200 text-center shadow-sm">
                <div className="text-2xl font-extrabold text-amber-600">
                  {overview?.kpis.tableScansThisWeek ?? 0}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">QR Scans</div>
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTab('qr')}
                className="rounded-2xl bg-emerald-600 p-4 text-left text-white shadow-sm active:scale-[0.98]"
              >
                <QrCode className="h-6 w-6 mb-2" />
                <div className="text-sm font-bold">Show Shop QR</div>
                <div className="text-[11px] text-emerald-100 mt-0.5">Print or share poster</div>
              </button>

              <button
                type="button"
                onClick={() => setTab('send')}
                className="rounded-2xl bg-[#0D6E4E] p-4 text-left text-white shadow-sm active:scale-[0.98]"
              >
                <Send className="h-6 w-6 mb-2" />
                <div className="text-sm font-bold">Post Offer / WA</div>
                <div className="text-[11px] text-emerald-100 mt-0.5">Flyers &amp; bulk WhatsApp</div>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/c/${slug}/cashier`)}
                className="rounded-2xl bg-slate-900 p-4 text-left text-white shadow-sm active:scale-[0.98]"
              >
                <ScanLine className="h-6 w-6 mb-2" />
                <div className="text-sm font-bold">Staff Scanner</div>
                <div className="text-[11px] text-slate-300 mt-0.5">Scan customer coupon</div>
              </button>

              <a
                href={customerUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-2xl bg-white p-4 text-left border border-slate-200 shadow-sm active:scale-[0.98]"
              >
                <ExternalLink className="h-6 w-6 mb-2 text-emerald-600" />
                <div className="text-sm font-bold text-slate-900">Test Customer QR</div>
                <div className="text-[11px] text-slate-500 mt-0.5">OTP &amp; WA flow preview</div>
              </a>
            </section>

            <section className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Recent Coupon Uses</h2>
                <span className="text-xs font-bold text-emerald-700">
                  Sales: ₹{Math.round(overview?.kpis.repeatRevenueInr ?? 0)}
                </span>
              </div>
              {!overview || overview.recentRedemptions.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  No coupons used yet. Share your <b>Shop QR</b> or tap <b>Test Customer QR</b> to try your first verified scan!
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {overview.recentRedemptions.map((r, i) => (
                    <div key={`${r.couponCode}-${i}`} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{r.customerName}</div>
                        <div className="font-mono text-slate-500">{r.couponCode}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-emerald-700">₹{Math.round(r.billAmount)}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(r.createdAt).toLocaleDateString('en-IN')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: SHOP QR */}
        {tab === 'qr' && (
          <section
            data-tour="owner-qr"
            className="rounded-3xl bg-white p-5 border border-slate-200 shadow-sm text-center space-y-4"
          >
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Your Counter QR Code</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Customers scan this to verify OTP, join your WhatsApp Channel &amp; get their scratch card.
              </p>
            </div>

            <div
              ref={qrWrapperRef}
              className="mx-auto inline-flex flex-col items-center rounded-2xl border-2 border-emerald-200 bg-white p-4 shadow-inner"
            >
              <QRCodeSVG id="owner-shop-qr-svg" value={customerUrl} size={220} level="M" includeMargin={true} />
              <span className="mt-2 font-mono text-xs font-bold text-slate-700">Shop ID: {slug}</span>
            </div>

            <div className="rounded-xl bg-slate-50 px-3 py-2 flex items-center justify-between gap-2 text-left">
              <span className="truncate text-[11px] font-mono text-slate-600">{customerUrl}</span>
              <button
                type="button"
                onClick={() => copyText(customerUrl, 'qr-link')}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
              >
                {copiedKey === 'qr-link' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'qr-link' ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleSharePosterOrSave}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" />
                Save / Share QR Poster (PNG)
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Get a reward at ${shopName || 'our shop'}! Open this link to claim your scratch card: ${customerUrl}`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D6E4E] py-3 text-sm font-bold text-white"
              >
                <Share2 className="h-4 w-4" />
                Share QR Link on WhatsApp
              </a>

              <a
                href={customerUrl}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-800"
              >
                <ExternalLink className="h-4 w-4" />
                Open Customer Page to Test
              </a>
            </div>
          </section>
        )}

        {/* TAB 3: POST OFFER, FLYER IMAGE & BULK WHATSAPP */}
        {tab === 'send' && (
          <div data-tour="owner-send" className="space-y-4">
            {/* Templates */}
            <section className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Send Offer &amp; Flyer</h2>
                <p className="text-xs text-slate-500">
                  Pick a ready template, add a flyer photo, and send on WhatsApp for free.
                </p>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {OFFER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setSelectedTpl(tpl.id);
                      setMsgTitle(tpl.title);
                      setMsgBody(tpl.text);
                    }}
                    className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-bold ${
                      selectedTpl === tpl.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <input
                value={msgTitle}
                onChange={(e) => setMsgTitle(e.target.value)}
                placeholder="Offer heading (e.g. Weekend 20% OFF)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />

              <div>
                <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                  <label className="text-xs font-bold text-slate-700">Message</label>
                  <div className="flex gap-1">
                    {[
                      { label: '+ Name', tok: '{{name}}' },
                      { label: '+ Code', tok: '{{code}}' },
                      { label: '+ Shop', tok: '{{cafe}}' },
                    ].map((b) => (
                      <button
                        key={b.tok}
                        type="button"
                        onClick={() => setMsgBody((p) => `${p}${p.endsWith(' ') || !p ? '' : ' '}${b.tok}`)}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700"
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Write your friendly WhatsApp offer..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm leading-relaxed"
                />
              </div>

              {/* Photo / Flyer Upload + Ready-Made Backgrounds */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-[#0D6E4E] bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#0D6E4E]">
                    <ImagePlus className="h-4 w-4" />
                    {msgImage ? 'Change Photo' : 'Upload Flyer'}
                    <input type="file" accept="image/*" onChange={handleFlyerUpload} className="hidden" />
                  </label>
                  {[
                    '/images/hero-cafe-bg.jpg',
                    '/images/offer-banner.jpg',
                    '/images/step-salon-retail.jpg',
                  ].map((bgUrl, idx) => (
                    <button
                      key={bgUrl}
                      type="button"
                      onClick={() => setMsgImage(bgUrl)}
                      className={`h-9 w-14 overflow-hidden rounded-lg border-2 transition ${
                        msgImage === bgUrl ? 'border-[#B3612D] ring-1 ring-[#B3612D]' : 'border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                      title={`Use ready photo ${idx + 1}`}
                    >
                      <img src={bgUrl} alt={`Ready flyer ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                  {msgImage && (
                    <button
                      type="button"
                      onClick={() => setMsgImage('')}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-500"
                    >
                      <X className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Audience */}
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as 'all' | 'unused' | 'repeat')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="all">Send to: All Customers ({customers.length})</option>
                <option value="unused">Send to: Unused Coupon Only ({customers.filter((c) => !isRedeemed(c)).length})</option>
                <option value="repeat">Send to: Repeat Visitors 2+ Stamps ({customers.filter((c) => c.stampsCount >= 2).length})</option>
              </select>

              {/* Live WhatsApp Preview */}
              <div className="rounded-2xl bg-[#DCE8DF] p-3">
                <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                  {msgImage && (
                    <img src={msgImage} alt="Offer flyer" className="h-36 w-full object-cover" />
                  )}
                  <div className="p-3 space-y-1">
                    <div className="text-[11px] font-extrabold text-[#059669]">{shopName || 'My Shop'}</div>
                    <p className="whitespace-pre-line text-xs text-slate-800 leading-relaxed">{previewText}</p>
                    <div className="text-right text-[10px] text-slate-400">Preview ✓✓</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleShareFlyerNative}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D6E4E] py-3 text-xs font-extrabold text-white shadow-sm"
                >
                  <Share2 className="h-4 w-4" />
                  Share Flyer + Offer to WhatsApp Channel / Groups
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveAndSendCampaign}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  Save Offer Campaign ({audienceList.length} customers)
                </button>
              </div>
            </section>

            {/* Free Bulk WhatsApp Queue */}
            <section className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Bulk WhatsApp Queue ({sentQueueIds.length}/{audienceList.length} sent)
                </h3>
                {sentQueueIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSentQueueIds([])}
                    className="text-[11px] font-semibold text-slate-500 underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Tap each customer to open their personalized WhatsApp message directly from your phone (₹0 cost, zero Meta API setup needed).
              </p>

              {audienceList.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  No customers match this filter yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {audienceList.map((c) => {
                    const done = sentQueueIds.includes(c.id);
                    const personalMsg = msgBody
                      .replace(/\{\{name\}\}/g, c.name.split(' ')[0])
                      .replace(/\{\{code\}\}/g, c.couponCode)
                      .replace(/\{\{cafe\}\}/g, shopName || 'our shop');
                    const waHref = `https://wa.me/91${c.phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(personalMsg)}`;
                    return (
                      <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900">{c.name}</div>
                          <div className="font-mono text-[10px] text-slate-500">{c.phone} • {c.couponCode}</div>
                        </div>
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => setSentQueueIds((prev) => (prev.includes(c.id) ? prev : [...prev, c.id]))}
                          className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                            done
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}
                          {done ? 'Sent' : 'Send WA'}
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Past Saved Offers */}
            {campaigns.length > 0 && (
              <section className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900">Saved Offer Posts</h3>
                <div className="space-y-2">
                  {campaigns.slice(0, 5).map((cmp) => (
                    <div key={cmp.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                      {cmp.imageUrl && (
                        <img src={cmp.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-slate-900">{cmp.title}</div>
                        <div className="truncate text-[11px] text-slate-500">{cmp.body}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 4: OFFERS, WHATSAPP LINK & CUSTOMERS */}
        {tab === 'offers' && (
          <div className="space-y-4">
            <form
              data-tour="owner-offer"
              onSubmit={handleSaveOffer}
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-amber-600" />
                <h2 className="text-sm font-extrabold text-slate-900">Welcome Offer &amp; Stamp Card</h2>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'percent', label: '% Off' },
                  { id: 'flat', label: '₹ Flat' },
                  { id: 'free_item', label: 'Free Item' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setOffer((prev) => ({
                        ...prev,
                        discountType: opt.id as 'percent' | 'flat' | 'free_item',
                      }))
                    }
                    className={`rounded-xl border py-2 text-xs font-bold ${
                      offer.discountType === opt.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {offer.discountType === 'free_item' ? (
                <input
                  value={offer.offerTitle}
                  onChange={(e) => setOffer((prev) => ({ ...prev, offerTitle: e.target.value }))}
                  placeholder="e.g. Free cutting chai on next visit"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {offer.discountType === 'percent' ? 'Discount (%)' : 'Discount (₹)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={offer.discountValue}
                      onChange={(e) => setOffer((prev) => ({ ...prev, discountValue: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Min Bill (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={offer.minBill}
                      onChange={(e) => setOffer((prev) => ({ ...prev, minBill: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-slate-50 p-3 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Repeat-Visit Stamp Card</span>
                  <input
                    type="checkbox"
                    checked={offer.stampCardEnabled}
                    onChange={(e) => setOffer((prev) => ({ ...prev, stampCardEnabled: e.target.checked }))}
                    className="h-4 w-4 accent-emerald-600"
                  />
                </label>
                {offer.stampCardEnabled && (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500">Visits</label>
                      <input
                        type="number"
                        min={2}
                        max={20}
                        value={offer.stampTarget}
                        onChange={(e) => setOffer((prev) => ({ ...prev, stampTarget: Number(e.target.value) }))}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500">Free Reward</label>
                      <input
                        value={offer.stampReward}
                        onChange={(e) => setOffer((prev) => ({ ...prev, stampReward: e.target.value }))}
                        placeholder="e.g. Free cold coffee"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                Save Offer &amp; Stamp Card
              </button>
            </form>

            <form
              data-tour="owner-whatsapp"
              onSubmit={handleSaveProfile}
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-[#0D6E4E]" />
                <h2 className="text-sm font-extrabold text-slate-900">WhatsApp Channel / Group Link</h2>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Customers must tap to join this WhatsApp link <b>before</b> unlocking their scratch card.
              </p>
              <input
                type="url"
                value={waUrl}
                onChange={(e) => setWaUrl(e.target.value)}
                placeholder="https://whatsapp.com/channel/... or https://chat.whatsapp.com/..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-mono"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 rounded-xl bg-[#0D6E4E] py-2.5 text-xs font-bold text-white"
                >
                  Save WhatsApp Link
                </button>
                {waUrl && isValidWaUrl(waUrl) && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold text-slate-700"
                  >
                    Test Link
                  </a>
                )}
              </div>
            </form>

            <section
              data-tour="owner-customers"
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-emerald-700" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    My Customers ({customers.length})
                  </h2>
                </div>
              </div>

              {customers.length > 0 && (
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search name, mobile, or code..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              )}

              {filteredCustomers.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  {customers.length === 0
                    ? 'No verified customers yet. When someone scans your Shop QR & verifies OTP, they appear here.'
                    : 'No customer matches your search.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredCustomers.map((c) => {
                    const used = isRedeemed(c);
                    const waMsg = encodeURIComponent(
                      `Hi ${c.name}! Thank you for visiting ${shopName || 'our shop'}. Your coupon code is ${c.couponCode}. See you again soon!`
                    );
                    return (
                      <div key={c.id} className="py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-slate-900">{c.name}</span>
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                used ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {used ? 'Used' : 'Active'}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {c.phone} • {c.couponCode} • {c.stampsCount} stamp{c.stampsCount === 1 ? '' : 's'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={`https://wa.me/91${c.phone.replace(/\D/g, '').slice(-10)}?text=${waMsg}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WA
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomer(c.id, c.name)}
                            aria-label={`Delete ${c.name}`}
                            className="rounded-xl border border-slate-200 p-1.5 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 5: SETTINGS */}
        {tab === 'settings' && (
          <div data-tour="owner-settings" className="space-y-4">
            <section className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                Your Shop ID (Give to Staff)
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 border border-slate-200">
                <span className="font-mono text-sm font-bold text-slate-900">{slug}</span>
                <button
                  type="button"
                  onClick={() => copyText(slug, 'shop-id')}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 px-2.5 py-1 text-xs font-bold"
                >
                  {copiedKey === 'shop-id' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'shop-id' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </section>

            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
            >
              <h2 className="text-sm font-extrabold text-slate-900">Shop Details</h2>
              <input
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Shop Name"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={shopCity}
                onChange={(e) => setShopCity(e.target.value)}
                placeholder="City / Area"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white"
              >
                Save Shop Details
              </button>
            </form>

            <form
              onSubmit={handleSaveOwnerPin}
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-2.5"
            >
              <h2 className="text-sm font-extrabold text-slate-900">Change Owner PIN</h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="password"
                  inputMode="numeric"
                  value={currentOwnerPin}
                  onChange={(e) => setCurrentOwnerPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Current PIN"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
                <input
                  required
                  type="password"
                  inputMode="numeric"
                  value={newOwnerPin}
                  onChange={(e) => setNewOwnerPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="New 4-digit PIN"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl border border-slate-300 py-2 text-xs font-bold text-slate-800"
              >
                Update Owner PIN
              </button>
            </form>

            <form
              onSubmit={handleSaveStaffPin}
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-2.5"
            >
              <h2 className="text-sm font-extrabold text-slate-900">Change Staff Counter PIN</h2>
              <p className="text-[11px] text-slate-500">
                Changing this immediately signs out any old staff phones.
              </p>
              <input
                required
                type="password"
                inputMode="numeric"
                value={newStaffPin}
                onChange={(e) => setNewStaffPin(e.target.value.replace(/\D/g, ''))}
                placeholder="New Staff 4-digit PIN"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl border border-amber-300 bg-amber-50 py-2 text-xs font-bold text-amber-900"
              >
                Rotate Staff PIN
              </button>
            </form>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setTab('home');
                  window.setTimeout(() => setTourOpen(true), 120);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-xs font-extrabold text-slate-950"
              >
                <Sparkles className="h-4 w-4" />
                Replay Spotlight Guide
              </button>

              <button
                type="button"
                onClick={() => navigate(`/c/${slug}/cashier`)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white"
              >
                <ScanLine className="h-4 w-4" />
                Switch to Staff Counter Mode
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3 text-xs font-bold text-red-700"
              >
                <LogOut className="h-4 w-4" />
                Log Out
              </button>
            </div>
          </div>
        )}
      </main>

      {/* 5 Simple Bottom Tabs */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-lg grid grid-cols-5 h-16">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'qr', label: 'Shop QR', icon: QrCode },
            { id: 'send', label: 'Send', icon: Send },
            { id: 'offers', label: 'Offers', icon: Gift },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as Tab)}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors ${
                  active ? 'text-emerald-700' : 'text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <SpotlightTour
        steps={OWNER_TOUR_STEPS}
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onSelectTab={(t) => setTab(t as Tab)}
      />
    </div>
  );
};

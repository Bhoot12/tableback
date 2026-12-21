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
} from 'lucide-react';
import { apiFetch, getSessionSlug, getToken, setToken, ApiError } from '../lib/api';
import { BrandLogo } from '../components/BrandLogo';
import { SpotlightTour, type SpotlightStep } from '../components/SpotlightTour';

const PUBLIC_WEB_URL = (import.meta.env.VITE_PUBLIC_APP_URL || 'https://tableback-cafes.netlify.app').replace(/\/$/, '');

type Tab = 'home' | 'qr' | 'offers' | 'settings';
type AuthView = 'choice' | 'register' | 'owner-login' | 'staff-login';

interface OverviewData {
  cafe: {
    slug: string;
    name: string;
    city: string;
    wa_community_url?: string | null;
    welcome_offer_title?: string;
    stamp_card_enabled?: number;
    stamp_target?: number;
    stamp_reward?: string;
    stampCardEnabled?: boolean;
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
  stampsCount: number;
  createdAt: string;
}

const OWNER_TOUR_STEPS: SpotlightStep[] = [
  {
    id: 'stats',
    target: 'owner-stats',
    tab: 'home',
    title: 'Your Live Shop Numbers',
    whatItDoes: 'Shows real customers joined, offers used, and QR scans.',
    whereItHappens: 'Starts at 0 — every number updates automatically when real customers scan your QR.',
  },
  {
    id: 'qr',
    target: 'owner-qr',
    tab: 'qr',
    title: 'Your Shop QR Code',
    whatItDoes: 'Print or show this QR at your billing counter or tables.',
    whereItHappens: 'When customers scan this with their phone camera, they open your offer page and join your WhatsApp Channel.',
  },
  {
    id: 'offer',
    target: 'owner-offer',
    tab: 'offers',
    title: 'Welcome Offer & Stamp Card',
    whatItDoes: 'Choose the discount (like 10% OFF or ₹50 OFF) and repeat-visit stamp reward.',
    whereItHappens: 'Customers scratch a card to reveal this exact offer after scanning your QR.',
  },
  {
    id: 'whatsapp',
    target: 'owner-whatsapp',
    tab: 'offers',
    title: 'Your WhatsApp Channel / Group Link',
    whatItDoes: 'Paste your WhatsApp Channel or Group invite link here.',
    whereItHappens: 'Every customer is asked to join this WhatsApp link BEFORE unlocking their coupon scratch card.',
  },
  {
    id: 'customers',
    target: 'owner-customers',
    tab: 'offers',
    title: 'Your Customer List',
    whatItDoes: 'Shows real customers who joined, with their mobile number and stamp count.',
    whereItHappens: 'Tap the green WhatsApp button beside any customer to send them an offer free from your WhatsApp.',
  },
  {
    id: 'settings',
    target: 'owner-settings',
    tab: 'settings',
    title: 'Share Shop ID & Staff Mode',
    whatItDoes: 'Copy your Shop ID and manage your Owner PIN and Counter Staff PIN.',
    whereItHappens: 'Your cashier uses Staff Counter Mode with the Staff PIN to scan customer coupons — without seeing your settings.',
  },
  {
    id: 'guide',
    target: 'guide-btn',
    tab: 'home',
    title: 'Replay This Guide Anytime',
    whatItDoes: 'Tap this sparkling Guide button whenever you want a quick visual walkthrough.',
    whereItHappens: 'Always available in the top corner of your app.',
  },
];

function saveQrPosterPng(svgId: string, shopName: string, slug: string) {
  const svg = document.getElementById(svgId) as SVGSVGElement | null;
  if (!svg) return;
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svg);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Emerald top header
    ctx.fillStyle = '#059669';
    ctx.fillRect(0, 0, canvas.width, 160);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(shopName.slice(0, 26), 360, 78);
    ctx.font = '24px sans-serif';
    ctx.fillText('Scan to Get Your Reward & Join WhatsApp', 360, 124);

    // QR Code
    ctx.drawImage(img, 140, 210, 440, 440);

    // Footer text
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('1. Scan QR  •  2. Join WhatsApp  •  3. Scratch & Save', 360, 730);
    ctx.fillStyle = '#475569';
    ctx.font = '20px monospace';
    ctx.fillText(`${PUBLIC_WEB_URL.replace(/^https?:\/\//, '')}/c/${slug}`, 360, 790);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '18px sans-serif';
    ctx.fillText('Powered by TableBack (Free)', 360, 860);

    URL.revokeObjectURL(url);
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `tableback-qr-${slug}.png`;
    a.click();
  };
  img.src = url;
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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Security PIN change state
  const [currentOwnerPin, setCurrentOwnerPin] = useState('');
  const [newOwnerPin, setNewOwnerPin] = useState('');
  const [newStaffPin, setNewStaffPin] = useState('');
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3200);
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      showToast('err', 'Could not copy automatically. Please copy manually.');
    }
  };

  const loadOwnerData = async () => {
    try {
      const [ov, off, cust] = await Promise.all([
        apiFetch<OverviewData>('/api/owner/overview?range=30', { scope: 'owner' }),
        apiFetch<{ offer: OfferData }>('/api/owner/offers', { scope: 'owner' }).catch(() => null),
        apiFetch<{ customers: CustomerRow[] }>('/api/owner/customers', { scope: 'owner' }).catch(() => null),
      ]);
      setOverview(ov);
      setSlug(ov.cafe.slug);
      setShopName(ov.cafe.name);
      setShopCity(ov.cafe.city);
      setWaUrl(ov.cafe.wa_community_url || '');
      if (off?.offer) setOffer(off.offer);
      if (cust?.customers) setCustomers(cust.customers);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToken('owner', null);
        setAuthed(false);
      }
    }
  };

  useEffect(() => {
    if (authed) {
      loadOwnerData();
    }
  }, [authed]);

  // Auto-open Spotlight Tour right after creating a brand new shop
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
    setBusy(true);
    try {
      const numVal = regOfferType === 'free_item' ? 0 : Math.max(0, Number(regOfferValue) || 10);
      const res = await apiFetch<{
        token: string;
        session: { slug: string; name: string };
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

  const handleSaveOwnerPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string; slug: string }>('/api/owner/security/credentials', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({
          currentPin: currentOwnerPin.trim(),
          newOwnerPin: newOwnerPin.trim(),
        }),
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

  // --- AUTHENTICATION SCREEN (Owner & Staff Only) ---
  if (!authed) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center text-center mb-6">
            <BrandLogo />
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 tracking-tight">
              TableBack Shop App
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Free QR loyalty & WhatsApp app for Indian business owners & staff.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-200">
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
                      <div className="text-xs text-slate-500">Manage QR, offer, WhatsApp & customers</div>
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
                    <label className="block text-xs font-bold text-slate-700 mb-1">Staff PIN *</label>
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
                    WhatsApp Channel / Group Link <span className="font-normal text-slate-400">(optional, can add later)</span>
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

  // --- AUTHENTICATED OWNER APP (Mobile-First, 4 Simple Tabs) ---
  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3">
        <div className="mx-auto max-w-lg flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold text-slate-900">
              {overview?.cafe.name || shopName || 'My Shop'}
            </h1>
            <p className="text-[11px] font-mono text-slate-500 truncate">ID: {slug}</p>
          </div>
          <button
            type="button"
            data-tour="guide-btn"
            onClick={() => setTourOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 shadow-sm hover:bg-amber-300 active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Guide Me
          </button>
        </div>
      </header>

      {/* Toast */}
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
            <section
              data-tour="owner-stats"
              className="grid grid-cols-3 gap-2.5"
            >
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

            {/* Quick Action Grid */}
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
                onClick={() => navigate(`/c/${slug}/cashier`)}
                className="rounded-2xl bg-slate-900 p-4 text-left text-white shadow-sm active:scale-[0.98]"
              >
                <ScanLine className="h-6 w-6 mb-2" />
                <div className="text-sm font-bold">Staff Scanner</div>
                <div className="text-[11px] text-slate-300 mt-0.5">Scan customer coupon</div>
              </button>

              <button
                type="button"
                onClick={() => setTab('offers')}
                className="rounded-2xl bg-white p-4 text-left border border-slate-200 shadow-sm active:scale-[0.98]"
              >
                <Gift className="h-6 w-6 mb-2 text-amber-600" />
                <div className="text-sm font-bold text-slate-900">Edit Offer & WA</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Discount & WhatsApp link</div>
              </button>

              <a
                href={customerUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-2xl bg-white p-4 text-left border border-slate-200 shadow-sm active:scale-[0.98]"
              >
                <ExternalLink className="h-6 w-6 mb-2 text-emerald-600" />
                <div className="text-sm font-bold text-slate-900">Test Customer QR</div>
                <div className="text-[11px] text-slate-500 mt-0.5">See what buyers see</div>
              </a>
            </section>

            {/* Recent Activity (Real data only) */}
            <section className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Recent Coupon Uses</h2>
              {!overview || overview.recentRedemptions.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  No coupons used yet. Share your <b>Shop QR</b> or tap <b>Test Customer QR</b> to try your first scan!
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
                Customers scan this to join your WhatsApp Channel & get their scratch card.
              </p>
            </div>

            <div
              ref={qrWrapperRef}
              className="mx-auto inline-flex flex-col items-center rounded-2xl border-2 border-emerald-200 bg-white p-4 shadow-inner"
            >
              <QRCodeSVG
                id="owner-shop-qr-svg"
                value={customerUrl}
                size={220}
                level="M"
                includeMargin={true}
              />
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
                onClick={() => saveQrPosterPng('owner-shop-qr-svg', shopName || 'My Shop', slug)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" />
                Download Printable QR Poster (PNG)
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

        {/* TAB 3: OFFERS, WHATSAPP & CUSTOMERS */}
        {tab === 'offers' && (
          <div className="space-y-4">
            {/* Welcome Offer & Stamp Card */}
            <form
              data-tour="owner-offer"
              onSubmit={handleSaveOffer}
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-amber-600" />
                <h2 className="text-sm font-extrabold text-slate-900">Welcome Offer & Stamp Card</h2>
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
                Save Offer & Stamp Card
              </button>
            </form>

            {/* WhatsApp Channel Link */}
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
                Customers will be asked to join this WhatsApp link <b>before</b> unlocking their scratch card.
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
                {waUrl && (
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

            {/* Real Customer List */}
            <section
              data-tour="owner-customers"
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-emerald-700" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    My Customers ({customers.length})
                  </h2>
                </div>
              </div>

              {customers.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  No customers yet. When someone scans your Shop QR, their name and WhatsApp button will appear here.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {customers.map((c) => {
                    const waMsg = encodeURIComponent(
                      `Hi ${c.name}! Thank you for visiting ${shopName || 'our shop'}. Your coupon code is ${c.couponCode}. See you again soon!`
                    );
                    return (
                      <div key={c.id} className="py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900">{c.name}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {c.phone} • {c.couponCode} • {c.stampsCount} stamp{c.stampsCount === 1 ? '' : 's'}
                          </div>
                        </div>
                        <a
                          href={`https://wa.me/91${c.phone.replace(/\D/g, '').slice(-10)}?text=${waMsg}`}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[11px] font-bold text-emerald-800"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: SETTINGS */}
        {tab === 'settings' && (
          <div data-tour="owner-settings" className="space-y-4">
            {/* Share Shop ID */}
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

            {/* Shop Name & City */}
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

            {/* Change Owner PIN */}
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

            {/* Change Staff PIN */}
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

            {/* Quick Actions */}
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

      {/* Bottom Tab Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-2 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-lg grid grid-cols-4 h-16">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'qr', label: 'Shop QR', icon: QrCode },
            { id: 'offers', label: 'Offers & WA', icon: Gift },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as Tab)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors ${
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

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import jsQR from 'jsqr';
import {
  CheckCircle2,
  XCircle,
  KeyRound,
  Search,
  Camera,
  CameraOff,
  Upload,
  Award,
  ShieldAlert,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, getSessionSlug, getToken, setToken } from '../lib/api';
import { SpotlightTour, type SpotlightStep } from '../components/SpotlightTour';

const STAFF_TOUR_STEPS: SpotlightStep[] = [
  {
    id: 'scanner',
    target: 'staff-scanner',
    title: 'Scan Customer QR Code',
    whatItDoes: 'Opens your phone camera to scan the coupon QR shown by the customer.',
    whereItHappens: 'Point the camera at the customer’s phone screen to load their offer automatically.',
  },
  {
    id: 'manual',
    target: 'staff-manual',
    title: 'Or Type Coupon Code',
    whatItDoes: 'If the camera cannot read a cracked screen, switch here and type the short code (like BRW-102A).',
    whereItHappens: 'Works right below the customer’s QR code on their phone.',
  },
  {
    id: 'guide',
    target: 'staff-guide-btn',
    title: 'Staff Guide Button',
    whatItDoes: 'Tap anytime to see this quick visual walkthrough again.',
    whereItHappens: 'Always visible in the top bar of Counter Mode.',
  },
];

interface CouponLookup {
  code: string;
  customerName: string;
  phoneMasked: string;
  businessName?: string;
  offerTitle: string;
  discountType: 'percent' | 'flat' | 'free_item';
  discountValue: number;
  minBill: number;
  validDays: number;
  isExpired?: boolean;
  alreadyRedeemed: boolean;
  redeemedAt: string | null;
  stampsCount: number;
  stampTarget: number;
  stampReward: string;
  stampCardEnabled: boolean;
}

function extractCouponCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned.includes('CODE=')) {
    return cleaned.split('CODE=')[1].split('&')[0].trim();
  }
  return cleaned.replace(/\s+/g, '');
}

export const CashierPage: React.FC = () => {
  const { slug = 'brewbean' } = useParams();
  const normalizedSlug = slug.toLowerCase();

  // Strictly match session token to THIS business slug so sessions never bleed across tenants
  const [authed, setAuthed] = useState(
    () => Boolean(getToken('cashier')) && getSessionSlug('cashier') === normalizedSlug
  );
  const [pin, setPin] = useState('');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [mode, setMode] = useState<'scan' | 'type'>('type');
  const [codeInput, setCodeInput] = useState('');
  const [lookup, setLookup] = useState<CouponLookup | null>(null);
  const [billAmount, setBillAmount] = useState('500');
  const [addStamp, setAddStamp] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  // Camera QR Scanner state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    const ok = Boolean(getToken('cashier')) && getSessionSlug('cashier') === normalizedSlug;
    setAuthed(ok);
  }, [normalizedSlug]);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const performLookup = async (rawCode: string) => {
    const cleanCode = extractCouponCode(rawCode);
    if (!cleanCode) return;
    setCodeInput(cleanCode);
    setBusy(true);
    setStatusMsg(null);
    setLookup(null);
    try {
      const res = await apiFetch<{ coupon: CouponLookup }>(
        `/api/cashier/lookup/${encodeURIComponent(cleanCode)}`,
        { scope: 'cashier' }
      );
      setLookup(res.coupon);
      setMode('type');
      stopCamera();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToken('cashier', null);
        setAuthed(false);
        setAuthError(err.message);
        return;
      }
      setStatusMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Coupon code not found for this store.',
      });
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setStatusMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera is not available in this browser. Use "Upload QR Photo" or type the code below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imgData.data, imgData.width, imgData.height);
            if (decoded?.data) {
              performLookup(decoded.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCameraError('Camera permission denied. Tap "Upload QR Photo" or type the code manually.');
      setCameraActive(false);
    }
  };

  const handleUploadQrImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height);
        if (decoded?.data) {
          performLookup(decoded.data);
        } else {
          setCameraError('Could not read a QR code from that photo. Please try a clearer photo or type the code.');
        }
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await apiFetch<{ token: string; session: { slug: string } }>('/api/auth/cafe-login', {
        method: 'POST',
        body: JSON.stringify({ slug: normalizedSlug, role: 'cashier', pin: pin.trim() }),
      });
      setToken('cashier', res.token, res.session?.slug || normalizedSlug);
      setAuthed(true);
      setPin('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Incorrect Staff PIN. Ask the owner for the latest PIN.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleRedeem = async () => {
    if (!lookup) return;
    const numericBill = Number(billAmount);
    if (Number.isNaN(numericBill) || numericBill < 0) {
      setStatusMsg({ type: 'err', text: 'Enter a valid bill amount (0 or more).' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{
        redemption: {
          code: string;
          billAmount: number;
          originalBill?: number;
          discountAmount?: number;
          newStampCount: number;
        };
      }>('/api/cashier/redeem', {
        method: 'POST',
        scope: 'cashier',
        body: JSON.stringify({ code: lookup.code, billAmount: numericBill, addStamp }),
      });
      setLookup({ ...lookup, alreadyRedeemed: true, stampsCount: res.redemption.newStampCount });
      const discText =
        res.redemption.discountAmount && res.redemption.discountAmount > 0
          ? ` (Discount ${formatInr(res.redemption.discountAmount)} · Collect ${formatInr(res.redemption.billAmount)})`
          : ` (Bill ${formatInr(res.redemption.billAmount)})`;
      setStatusMsg({ type: 'ok', text: `Coupon verified & marked used!${discText}` });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToken('cashier', null);
        setAuthed(false);
        setAuthError(err.message);
        return;
      }
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Could not redeem coupon' });
    } finally {
      setBusy(false);
    }
  };

  const handleStampOnly = async () => {
    if (!lookup) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const numericBill = Math.max(0, Number(billAmount) || 0);
      const res = await apiFetch<{ newStampCount: number; customerName: string }>('/api/cashier/stamp', {
        method: 'POST',
        scope: 'cashier',
        body: JSON.stringify({ code: lookup.code, billAmount: numericBill }),
      });
      setLookup({ ...lookup, stampsCount: res.newStampCount });
      setStatusMsg({
        type: 'ok',
        text: `Added +1 visit stamp for ${res.customerName} (${res.newStampCount}/${lookup.stampTarget}).`,
      });
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Could not add stamp' });
    } finally {
      setBusy(false);
    }
  };

  // Live discount calculator
  const numericBill = Math.max(0, Number(billAmount) || 0);
  const meetsMinBill = lookup ? numericBill >= (lookup.minBill || 0) : true;
  const estDiscount =
    lookup && meetsMinBill
      ? lookup.discountType === 'percent'
        ? Math.round((numericBill * Math.min(100, lookup.discountValue)) / 100)
        : lookup.discountType === 'flat'
          ? Math.min(numericBill, lookup.discountValue)
          : 0
      : 0;
  const netPayable = Math.max(0, numericBill - estDiscount);

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F5F7] px-4">
        <div className="w-full max-w-sm rounded-2xl border border-[#E4E7EC] bg-white p-7 shadow-sm">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#090B0E] text-white">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold text-[#090B0E]">Staff Counter Check-In</h1>
            <p className="mt-1 text-xs text-[#525B6B]">
              Store: <span className="font-mono font-semibold text-[#090B0E]">{normalizedSlug}</span>
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#090B0E]">Enter Staff PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                className="w-full rounded-xl border border-[#E4E7EC] bg-[#F8F9FA] px-4 py-3 text-center font-mono text-2xl tracking-[0.45em] text-[#090B0E] outline-none focus:border-[#059669]"
              />
            </div>
            {authError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-xs font-medium text-red-700">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={loggingIn}
              className="h-11 w-full rounded-xl bg-[#090B0E] text-sm font-bold text-white transition hover:bg-[#1E232B] disabled:opacity-60"
            >
              {loggingIn ? 'Checking PIN...' : 'Unlock Staff Counter'}
            </button>
          </form>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#525B6B]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#059669]" />
            Restricted staff panel · Ask the owner for your PIN
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7] px-4 py-6 pb-16">
      <div className="mx-auto max-w-md space-y-5">
        {/* Clean Restricted Staff Header — NO Owner links anywhere! */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E4E7EC] bg-white px-4 py-4 shadow-sm">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#059669]">
              Staff Counter Mode
            </div>
            <h1 className="text-lg font-bold text-[#090B0E]">Verify &amp; Stamp Pass</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-tour="staff-guide-btn"
              onClick={() => setTourOpen(true)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-amber-400 px-3 text-xs font-extrabold text-slate-950"
            >
              <Sparkles className="h-3.5 w-3.5" /> Guide
            </button>
            <button
              onClick={() => {
                stopCamera();
                setToken('cashier', null);
                setAuthed(false);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-[#F8F9FA] px-3 text-xs font-semibold text-[#525B6B] hover:text-[#090B0E]"
            >
              <LogOut className="h-3.5 w-3.5" /> Lock
            </button>
          </div>
        </div>

        {/* Simple Mode Switcher: Scan QR vs Type Code */}
        <div className="rounded-2xl border border-[#E4E7EC] bg-white p-4 shadow-sm">
          <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-[#F1F3F5] p-1 text-xs font-semibold">
            <button
              type="button"
              data-tour="staff-scanner"
              onClick={() => {
                setMode('scan');
                startCamera();
              }}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg transition ${
                mode === 'scan' ? 'bg-white text-[#090B0E] shadow-sm' : 'text-[#525B6B]'
              }`}
            >
              <Camera className="h-4 w-4" /> Scan QR
            </button>
            <button
              type="button"
              data-tour="staff-manual"
              onClick={() => {
                stopCamera();
                setMode('type');
              }}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg transition ${
                mode === 'type' ? 'bg-white text-[#090B0E] shadow-sm' : 'text-[#525B6B]'
              }`}
            >
              <Search className="h-4 w-4" /> Type Code
            </button>
          </div>

          {mode === 'scan' ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-xl bg-[#090B0E]">
                <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
                {!cameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#090B0E]/90 p-5 text-center text-white">
                    <CameraOff className="h-8 w-8 text-white/50" />
                    <p className="text-xs text-white/75">
                      {cameraError || 'Tap Start Camera to scan the customer’s QR pass'}
                    </p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="mt-1 rounded-lg bg-[#059669] px-4 py-2 text-xs font-bold text-white"
                    >
                      Start Camera
                    </button>
                  </div>
                )}
              </div>

              <label className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8F9FA] text-xs font-semibold text-[#090B0E] hover:border-[#059669]">
                <Upload className="h-4 w-4 text-[#059669]" />
                Or Upload QR Screenshot / Photo
                <input type="file" accept="image/*" onChange={handleUploadQrImage} className="hidden" />
              </label>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                performLookup(codeInput);
              }}
              className="space-y-3"
            >
              <div className="flex gap-2">
                <input
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. BRW-102A"
                  className="min-w-0 flex-1 rounded-xl border border-[#E4E7EC] bg-[#F8F9FA] px-4 py-3 font-mono text-base font-bold uppercase tracking-wider text-[#090B0E] outline-none focus:border-[#059669]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#059669] px-5 text-sm font-bold text-white hover:bg-[#047857] disabled:opacity-60"
                >
                  <Search className="h-4 w-4" />
                  Check
                </button>
              </div>
              <p className="text-[11px] text-[#525B6B]">
                Ask the customer to show their QR pass or read the 6–8 letter code aloud.
              </p>
            </form>
          )}
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
              statusMsg.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {lookup && (
          <div
            className={`rounded-2xl border-2 p-5 shadow-sm ${
              lookup.alreadyRedeemed || lookup.isExpired
                ? 'border-red-300 bg-red-50'
                : 'border-emerald-400 bg-emerald-50'
            }`}
          >
            <div className="flex items-start gap-3">
              {lookup.alreadyRedeemed || lookup.isExpired ? (
                <XCircle className="h-8 w-8 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-700" />
              )}
              <div>
                <h2
                  className={`text-xl font-bold ${
                    lookup.alreadyRedeemed || lookup.isExpired ? 'text-red-700' : 'text-emerald-800'
                  }`}
                >
                  {lookup.alreadyRedeemed
                    ? 'Already Used'
                    : lookup.isExpired
                      ? 'Offer Expired'
                      : `Valid — ${lookup.offerTitle}`}
                </h2>
                <p className="mt-0.5 text-sm font-medium text-[#090B0E]">
                  {lookup.customerName}{' '}
                  <span className="font-mono text-xs text-[#525B6B]">{lookup.phoneMasked}</span>
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-[#525B6B]">{lookup.code}</p>
              </div>
            </div>

            {lookup.stampCardEnabled && (
              <div className="mt-4 flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-xs text-[#090B0E]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Award className="h-4 w-4 text-[#059669]" />
                  Stamps: <strong className="font-mono">{lookup.stampsCount} / {lookup.stampTarget}</strong>
                </span>
                <span className="text-[#525B6B]">{lookup.stampReward}</span>
              </div>
            )}

            <div className="mt-4 space-y-3 rounded-xl bg-white p-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#090B0E]">
                  Total Bill Amount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E7EC] bg-[#F8F9FA] px-4 py-2.5 font-mono text-lg font-bold text-[#090B0E] outline-none focus:border-[#059669]"
                />
              </div>

              {!lookup.alreadyRedeemed && !lookup.isExpired && (
                <>
                  {lookup.minBill > 0 && !meetsMinBill ? (
                    <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                      Minimum bill of {formatInr(lookup.minBill)} needed for this discount.
                    </div>
                  ) : (
                    <div className="rounded-lg bg-[#F4F5F7] px-3.5 py-2.5 text-xs">
                      <div className="flex justify-between text-[#525B6B]">
                        <span>Discount applied</span>
                        <span className="font-mono font-semibold text-[#059669]">
                          {lookup.discountType === 'free_item' ? 'Free Item' : `-${formatInr(estDiscount)}`}
                        </span>
                      </div>
                      <div className="mt-1 flex justify-between border-t border-[#E4E7EC] pt-1.5 text-sm font-bold text-[#090B0E]">
                        <span>Collect from customer</span>
                        <span className="font-mono">{formatInr(netPayable)}</span>
                      </div>
                    </div>
                  )}

                  {lookup.stampCardEnabled && (
                    <label className="flex items-center gap-2 text-xs font-medium text-[#090B0E]">
                      <input
                        type="checkbox"
                        checked={addStamp}
                        onChange={(e) => setAddStamp(e.target.checked)}
                        className="h-4 w-4 accent-[#059669]"
                      />
                      Add +1 Loyalty Stamp for this visit
                    </label>
                  )}

                  <button
                    onClick={handleRedeem}
                    disabled={busy || (lookup.minBill > 0 && !meetsMinBill)}
                    className="h-11 w-full rounded-xl bg-[#059669] text-sm font-bold text-white transition hover:bg-[#047857] disabled:opacity-50"
                  >
                    {busy ? 'Saving...' : 'Mark Used & Save Bill'}
                  </button>
                </>
              )}

              {(lookup.alreadyRedeemed || lookup.isExpired) && lookup.stampCardEnabled && (
                <button
                  onClick={handleStampOnly}
                  disabled={busy}
                  className="h-11 w-full rounded-xl bg-[#090B0E] text-sm font-bold text-white transition hover:bg-[#1E232B] disabled:opacity-50"
                >
                  +1 Repeat Visit Stamp Only
                </button>
              )}
            </div>
          </div>
        )}

        <p className="text-center text-[11px] text-[#525B6B]">
          Staff can only verify codes and add stamps. Owner controls stay private.
        </p>
      </div>
      <SpotlightTour steps={STAFF_TOUR_STEPS} open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
};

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
  ShieldCheck,
  LogOut,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { StaffGuideModal } from '../components/QuickGuideModal';
import { apiFetch, ApiError, formatInr, getSessionSlug, getToken, setToken } from '../lib/api';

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

interface CafeMeta {
  name: string;
  city: string;
  logoInitials: string;
  logoUrl: string | null;
  accentColor: string;
}

function extractCouponCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned.includes('CODE=')) {
    return cleaned.split('CODE=')[1].split('&')[0].trim();
  }
  return cleaned.replace(/\s+/g, '');
}

export const CashierPage: React.FC = () => {
  const { slug: routeSlug } = useParams();
  const [slugInput, setSlugInput] = useState((routeSlug || getSessionSlug('cashier') || '').toLowerCase());
  const normalizedSlug = (routeSlug || slugInput || '').toLowerCase();

  const [authed, setAuthed] = useState(
    () => Boolean(getToken('cashier')) && Boolean(normalizedSlug) && getSessionSlug('cashier') === normalizedSlug
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const [cafeMeta, setCafeMeta] = useState<CafeMeta | null>(null);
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

  useEffect(() => {
    if (!authed) return;
    try {
      if (!localStorage.getItem('tb_staff_tour_seen')) {
        const timer = window.setTimeout(() => setGuideOpen(true), 450);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // ignore
    }
  }, [authed]);

  const closeStaffTour = () => {
    setGuideOpen(false);
    try {
      localStorage.setItem('tb_staff_tour_seen', '1');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!authed) return;
    apiFetch<{ cafe: CafeMeta }>('/api/cashier/me', { scope: 'cashier' })
      .then((res) => setCafeMeta(res.cafe))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setToken('cashier', null);
          setAuthed(false);
          setAuthError(err.message);
        }
      });
  }, [authed]);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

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
        text: err instanceof ApiError ? err.message : 'Coupon code not found for this cafe.',
      });
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setStatusMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera is unavailable here. Use "Upload QR Photo" or type the code.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.play().catch(() => {});
        const tick = () => {
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (!v || !canvas || !streamRef.current) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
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
      }, 150);
    } catch {
      setCameraError('Camera permission denied. Upload a QR screenshot or type the code manually.');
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
          setCameraError('Could not read a QR code from that photo. Try a clearer image or type the code.');
        }
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await apiFetch<{ token: string; session: { slug: string; name: string } }>('/api/auth/cafe-login', {
        method: 'POST',
        body: JSON.stringify({ slug: normalizedSlug, role: 'cashier', pin: pin.trim() }),
      });
      setToken('cashier', res.token, res.session?.slug || normalizedSlug, res.session?.name);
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
        redemption: { billAmount: number; discountAmount?: number; newStampCount: number };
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
      setStatusMsg({ type: 'ok', text: `Pass verified & redeemed!${discText}` });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToken('cashier', null);
        setAuthed(false);
        setAuthError(err.message);
        return;
      }
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Could not redeem pass.' });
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
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Could not add stamp.' });
    } finally {
      setBusy(false);
    }
  };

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
      <div className="paper-grain flex min-h-screen items-center justify-center bg-[#FAF7F2] px-5 text-[#1F1A17]">
        <div className="tb-card w-full max-w-sm p-7 sm:p-8">
          <BrandLogo size="sm" subtext="Staff Counter Mode" />
          <div className="mt-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F1E3] text-[#966F2F]">
              <KeyRound className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold leading-tight">Counter check-in</h1>
              <p className="text-xs text-[#6B6056]">
                {routeSlug ? (
                  <>Cafe: <strong className="text-[#1F1A17]">{normalizedSlug}</strong></>
                ) : (
                  'Enter your cafe handle and Staff PIN'
                )}
              </p>
            </div>
          </div>

          {authError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B24334]/25 bg-[#FAECEA] px-3 py-2.5 text-xs text-[#B24334]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            {!routeSlug && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Cafe handle</label>
                <input
                  required
                  value={slugInput}
                  onChange={(e) => setSlugInput(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                  placeholder="e.g. your-cafe-name"
                  className="tb-input"
                />
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Enter Staff PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="tb-input tabular-nums text-center text-2xl tracking-[0.4em]"
              />
            </div>
            <button type="submit" disabled={loggingIn} className="tb-btn-espresso w-full py-3 text-sm">
              {loggingIn ? 'Checking PIN…' : 'Unlock Staff Counter'}
            </button>
          </form>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#6B6056]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
            Restricted to counter redemptions &amp; visit stamps
          </p>
        </div>
      </div>
    );
  }

  const isInvalid = lookup && (lookup.alreadyRedeemed || lookup.isExpired);

  return (
    <div className="paper-grain min-h-screen bg-[#FAF7F2] px-4 py-6 pb-16 text-[#1F1A17]">
      <div className="mx-auto max-w-md space-y-5">
        {/* Warm Editorial Staff Header */}
        <header className="tb-card flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            {cafeMeta?.logoUrl ? (
              <img src={cafeMeta.logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl border border-[#E6DFD3] object-cover" />
            ) : (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-sm font-semibold text-white"
                style={{ backgroundColor: cafeMeta?.accentColor || '#1F1A17' }}
              >
                {cafeMeta?.logoInitials || normalizedSlug.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2D6A4F]">
                Staff Counter Mode
              </p>
              <h1 className="font-display truncate text-lg font-semibold text-[#1F1A17]">
                {cafeMeta?.name || normalizedSlug}
              </h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#B58A42]/35 bg-[#F7F1E3] px-2.5 text-xs font-semibold text-[#966F2F]"
            >
              <Sparkles className="h-3.5 w-3.5" /> Tour
            </button>
            <button
              type="button"
              data-tour="cashier-lock-btn"
              onClick={() => {
                stopCamera();
                setToken('cashier', null);
                setAuthed(false);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#6B6056] hover:text-[#1F1A17]"
            >
              <LogOut className="h-3.5 w-3.5" /> Lock
            </button>
          </div>
        </header>

        {/* Scanner / Manual Mode Switcher */}
        <div data-tour="cashier-scanner-area" className="tb-card p-5">
          <div data-tour="cashier-mode-switch" className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3EEE5] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('scan');
                startCamera();
              }}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg transition ${
                mode === 'scan' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
              }`}
            >
              <Camera className="h-4 w-4" /> Scan QR
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setMode('type');
              }}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg transition ${
                mode === 'type' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
              }`}
            >
              <Search className="h-4 w-4" /> Type Code
            </button>
          </div>

          {mode === 'scan' ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#1F1A17]">
                <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
                {!cameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#1F1A17]/90 p-5 text-center text-[#FAF7F2]">
                    <CameraOff className="h-8 w-8 opacity-60" />
                    <p className="text-xs opacity-85">
                      {cameraError || 'Tap Start Camera to scan the guest’s QR pass'}
                    </p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="tb-btn-primary mt-1 px-4 py-2 text-xs"
                    >
                      Start Camera
                    </button>
                  </div>
                )}
              </div>

              <label className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#D8CEBF] bg-[#FAF7F2] text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]">
                <Upload className="h-4 w-4 text-[#B58A42]" />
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
                  placeholder="e.g. TBK-102A"
                  className="tb-input tabular-nums text-center text-lg font-semibold uppercase tracking-[0.12em]"
                />
                <button type="submit" disabled={busy} className="tb-btn-primary shrink-0 px-5 text-sm">
                  Check
                </button>
              </div>
              <p className="text-[11px] text-[#6B6056]">
                Ask the guest to show their QR pass or read the short code aloud.
              </p>
            </form>
          )}
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              statusMsg.type === 'ok'
                ? 'border-[#2D6A4F]/25 bg-[#EAF3EE] text-[#2D6A4F]'
                : 'border-[#B24334]/25 bg-[#FAECEA] text-[#B24334]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {lookup && (
          <div
            className={`rounded-2xl border p-5 ${
              isInvalid ? 'border-[#B24334]/30 bg-[#FAECEA]' : 'border-[#2D6A4F]/30 bg-[#EAF3EE]'
            }`}
          >
            <div className="flex items-start gap-3">
              {isInvalid ? (
                <XCircle className="mt-0.5 h-7 w-7 shrink-0 text-[#B24334]" strokeWidth={1.75} />
              ) : (
                <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-[#2D6A4F]" strokeWidth={1.75} />
              )}
              <div>
                <p className={`text-xs font-semibold uppercase tracking-wide ${isInvalid ? 'text-[#B24334]' : 'text-[#2D6A4F]'}`}>
                  {lookup.alreadyRedeemed ? 'Already Used' : lookup.isExpired ? 'Offer Expired' : 'Valid Pass'}
                </p>
                <h2 className="font-display mt-0.5 text-xl font-semibold text-[#1F1A17]">
                  {lookup.offerTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B6056]">
                  {lookup.customerName} ({lookup.phoneMasked}) · <strong>{lookup.code}</strong>
                </p>
              </div>
            </div>

            {lookup.stampCardEnabled && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-[#1F1A17]">
                  <Award className="h-4 w-4 text-[#B58A42]" />
                  Stamps: <strong className="tabular-nums">{lookup.stampsCount} / {lookup.stampTarget}</strong>
                </span>
                <span className="text-[#6B6056]">{lookup.stampReward}</span>
              </div>
            )}

            <div className="mt-4 space-y-3 rounded-xl border border-[#E6DFD3] bg-white p-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B6056]">Total Bill Amount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  className="tb-input tabular-nums text-lg font-semibold"
                />
              </div>

              {!isInvalid && (
                <>
                  {lookup.minBill > 0 && !meetsMinBill ? (
                    <div className="rounded-xl bg-[#FBF2E6] px-3 py-2 text-xs font-medium text-[#B26A27]">
                      Minimum bill of {formatInr(lookup.minBill)} needed for this discount.
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 text-xs">
                      <div className="flex justify-between text-[#6B6056]">
                        <span>Discount applied</span>
                        <span className="tabular-nums font-semibold text-[#2D6A4F]">
                          {lookup.discountType === 'free_item' ? 'Free Item' : `-${formatInr(estDiscount)}`}
                        </span>
                      </div>
                      <div className="mt-1.5 flex justify-between border-t border-[#E6DFD3] pt-1.5 text-sm font-semibold text-[#1F1A17]">
                        <span>Collect from guest</span>
                        <span className="tabular-nums">{formatInr(netPayable)}</span>
                      </div>
                    </div>
                  )}

                  {lookup.stampCardEnabled && (
                    <label className="flex items-center gap-2 text-xs font-medium text-[#1F1A17]">
                      <input
                        type="checkbox"
                        checked={addStamp}
                        onChange={(e) => setAddStamp(e.target.checked)}
                        className="h-4 w-4 accent-[#B58A42]"
                      />
                      Add +1 Loyalty Stamp for this visit
                    </label>
                  )}

                  <button
                    type="button"
                    onClick={handleRedeem}
                    disabled={busy || (lookup.minBill > 0 && !meetsMinBill)}
                    className="w-full rounded-xl bg-[#2D6A4F] py-3 text-sm font-semibold text-white transition hover:bg-[#24553F] disabled:opacity-50"
                  >
                    {busy ? 'Saving…' : 'Mark Used & Save Bill'}
                  </button>
                </>
              )}

              {isInvalid && lookup.stampCardEnabled && (
                <button
                  type="button"
                  onClick={handleStampOnly}
                  disabled={busy}
                  className="tb-btn-espresso w-full py-3 text-sm"
                >
                  +1 Repeat Visit Stamp Only
                </button>
              )}
            </div>
          </div>
        )}

        <p className="text-center text-[11px] text-[#6B6056]">
          Staff can only verify codes and add visit stamps. Owner controls stay private.
        </p>
      </div>
      <StaffGuideModal open={guideOpen} onClose={closeStaffTour} />
    </div>
  );
};

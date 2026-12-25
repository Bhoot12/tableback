import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  Upload,
  CheckCircle2,
  XCircle,
  Award,
  ExternalLink,
  Copy,
  Check,
  Search,
  Download,
  UserPlus,
  Trash2,
  X,
  MessageSquare,
  Receipt,
  Clock,
  Gift,
  Undo2,
  Pencil,
} from 'lucide-react';
import { apiFetch, ApiError, csvUrl, formatInr, formatShortDate, getToken } from '../../lib/api';
import { PremiumSelect } from '../../components/PremiumSelect';
import { extractCode, type CustomerItem } from './types';

const BDAY_MONTH_OPTIONS = [
  { value: '', label: 'Month' },
  { value: '01', label: 'Jan' },
  { value: '02', label: 'Feb' },
  { value: '03', label: 'Mar' },
  { value: '04', label: 'Apr' },
  { value: '05', label: 'May' },
  { value: '06', label: 'Jun' },
  { value: '07', label: 'Jul' },
  { value: '08', label: 'Aug' },
  { value: '09', label: 'Sep' },
  { value: '10', label: 'Oct' },
  { value: '11', label: 'Nov' },
  { value: '12', label: 'Dec' },
];

const BDAY_MAX_DAYS: Record<string, number> = {
  '01': 31, '02': 29, '03': 31, '04': 30, '05': 31, '06': 30,
  '07': 31, '08': 31, '09': 30, '10': 31, '11': 30, '12': 31,
};

function bdayDayOptions(month: string) {
  const max = BDAY_MAX_DAYS[month] || 31;
  return [
    { value: '', label: 'Day' },
    ...Array.from({ length: max }, (_, i) => ({
      value: String(i + 1).padStart(2, '0'),
      label: String(i + 1),
    })),
  ];
}

function splitBirthday(bday: string): { month: string; day: string } {
  if (!bday) return { month: '', day: '' };
  const parts = bday.trim().split('-');
  if (parts.length === 3) return { month: parts[1] || '', day: parts[2] || '' };
  if (parts.length === 2) return { month: parts[0] || '', day: parts[1] || '' };
  return { month: '', day: '' };
}

interface CouponLookup {
  customerId?: string;
  code: string;
  customerName: string;
  phoneMasked: string;
  offerTitle: string;
  discountType: 'percent' | 'flat' | 'free_item';
  discountValue: number;
  minBill: number;
  audienceNote?: string | null;
  isBonusVoucher?: boolean;
  isExpired?: boolean;
  alreadyRedeemed: boolean;
  redeemedAt: string | null;
  stampsCount: number;
  stampTarget: number;
  stampReward: string;
  stampCardEnabled: boolean;
  stampRewardReady?: boolean;
}

interface SearchGuest {
  id: string;
  name: string;
  phoneMasked: string;
  couponCode: string;
  alreadyRedeemed: boolean;
  stampsCount: number;
  totalVisits: number;
}

interface RecentActivity {
  todayCount: number;
  todayCollectedInr: number;
  items: Array<{
    id: string;
    couponCode: string;
    customerName: string;
    billAmount: number;
    stampAdded: number;
    redeemedBy: string;
    createdAt: string;
  }>;
}

const BILL_PRESETS = [200, 350, 500, 800, 1200];

function parseBulkRows(text: string): Array<{ name: string; phone: string; email?: string; birthday?: string }> {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const rows: Array<{ name: string; phone: string; email?: string; birthday?: string }> = [];
  for (const line of lines) {
    const parts = line.split(/[,\t]/).map((p) => p.replace(/^"|"$/g, '').trim());
    if (parts.length < 2) continue;
    const [name, phone, email, birthday] = parts;
    if (/^name$/i.test(name) && /phone|mobile/i.test(phone)) continue; // skip header row
    const digits = phone.replace(/\D/g, '');
    if (name && digits.length >= 10) {
      rows.push({
        name,
        phone: digits.slice(-10),
        ...(email ? { email } : {}),
        ...(birthday ? { birthday } : {}),
      });
    }
  }
  return rows;
}

/* ==================== REDEEM DESK TAB ==================== */
export const OwnerRedeemTab: React.FC<{
  cafeSlug: string;
  onRedeemed: () => void;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ cafeSlug, onRedeemed, onFlash }) => {
  const [codeInput, setCodeInput] = useState('');
  const [searchResults, setSearchResults] = useState<SearchGuest[]>([]);
  const [lookup, setLookup] = useState<CouponLookup | null>(null);
  const [lookupErr, setLookupErr] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [addStamp, setAddStamp] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraErr, setCameraErr] = useState('');
  const [copiedStaff, setCopiedStaff] = useState(false);
  const [recent, setRecent] = useState<RecentActivity | null>(null);
  const [confirmUndoId, setConfirmUndoId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const loadRecent = useCallback(async () => {
    try {
      const res = await apiFetch<RecentActivity>('/api/cashier/recent', { scope: 'owner' });
      setRecent(res);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  // Debounced smart search (name, phone, or code)
  useEffect(() => {
    const q = codeInput.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      apiFetch<{ guests: SearchGuest[] }>(`/api/cashier/search?q=${encodeURIComponent(q)}`, { scope: 'owner' })
        .then((res) => setSearchResults(res.guests || []))
        .catch(() => setSearchResults([]));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [codeInput]);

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

  const performLookup = async (raw: string) => {
    const clean = extractCode(raw);
    if (clean.length < 3) {
      setLookupErr('Enter a pass code, 10-digit phone number, or select a guest.');
      return;
    }
    setLookupErr('');
    setLookup(null);
    setSearchResults([]);
    setBusy(true);
    try {
      const res = await apiFetch<{ coupon: CouponLookup }>(
        `/api/cashier/lookup/${encodeURIComponent(clean)}`,
        { scope: 'owner' }
      );
      setLookup(res.coupon);
      setCodeInput(res.coupon.code);
      stopCamera();
    } catch (err) {
      setLookupErr(
        err instanceof ApiError
          ? err.status === 404
            ? 'No pass found for that code or phone number.'
            : err.message
          : 'Could not verify code.'
      );
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setCameraErr('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraErr('Camera is unavailable here. Use "Upload QR Photo" or search manually.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
        const scan = () => {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (!video || !canvas || !streamRef.current) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(img.data, img.width, img.height);
              if (decoded?.data) {
                performLookup(decoded.data);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(scan);
        };
        rafRef.current = requestAnimationFrame(scan);
      }, 150);
    } catch {
      setCameraErr('Camera permission denied. Upload a QR screenshot or type the code/phone below.');
    }
  };

  const handleUploadQr = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraErr('');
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
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(data.data, data.width, data.height);
        if (decoded?.data) {
          performLookup(decoded.data);
        } else {
          setCameraErr('Could not detect a QR code in that photo. Try a clearer image or search manually.');
        }
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const billIsEntered = billAmount.trim() !== '' && !Number.isNaN(Number(billAmount)) && Number(billAmount) >= 0;
  const numericBill = billIsEntered ? Number(billAmount) : 0;
  const meetsMinBill = lookup ? (!billIsEntered || numericBill >= (lookup.minBill || 0)) : true;
  const estDiscount =
    lookup && billIsEntered && numericBill >= (lookup.minBill || 0)
      ? lookup.discountType === 'percent'
        ? Math.round((numericBill * Math.min(100, lookup.discountValue)) / 100)
        : lookup.discountType === 'flat'
          ? Math.min(numericBill, lookup.discountValue)
          : 0
      : 0;
  const netPayable = Math.max(0, numericBill - estDiscount);

  const handleRedeem = async () => {
    if (!lookup || !billIsEntered) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ redemption: { billAmount: number; discountAmount: number; newStampCount: number } }>(
        '/api/cashier/redeem',
        {
          method: 'POST',
          scope: 'owner',
          body: JSON.stringify({ code: lookup.code, billAmount: numericBill, addStamp }),
        }
      );
      onFlash(
        `Redeemed ${lookup.code} for ${lookup.customerName} — Collect ${formatInr(res.redemption.billAmount)}.`
      );
      setLookup({
        ...lookup,
        alreadyRedeemed: true,
        redeemedAt: new Date().toISOString(),
        stampsCount: res.redemption.newStampCount,
        stampRewardReady: lookup.stampCardEnabled && res.redemption.newStampCount >= lookup.stampTarget,
      });
      setBillAmount('');
      loadRecent();
      onRedeemed();
    } catch (err) {
      setLookupErr(err instanceof ApiError ? err.message : 'Redemption failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleStampOnly = async () => {
    if (!lookup) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ newStampCount: number }>('/api/cashier/stamp', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ code: lookup.code, billAmount: numericBill }),
      });
      setLookup({
        ...lookup,
        stampsCount: res.newStampCount,
        stampRewardReady: lookup.stampCardEnabled && res.newStampCount >= lookup.stampTarget,
      });
      setBillAmount('');
      onFlash(`Added +1 visit stamp for ${lookup.customerName} (${res.newStampCount}/${lookup.stampTarget}).`);
      loadRecent();
      onRedeemed();
    } catch (err) {
      setLookupErr(err instanceof ApiError ? err.message : 'Could not add stamp.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimStampReward = async () => {
    if (!lookup) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ customerName: string; rewardTitle: string; remainingStamps: number }>(
        '/api/cashier/claim-stamp-reward',
        {
          method: 'POST',
          scope: 'owner',
          body: JSON.stringify({ code: lookup.code }),
        }
      );
      setLookup({
        ...lookup,
        stampsCount: res.remainingStamps,
        stampRewardReady: res.remainingStamps >= lookup.stampTarget,
      });
      onFlash(`Claimed "${res.rewardTitle}" for ${res.customerName}! Remaining stamps: ${res.remainingStamps}.`);
      loadRecent();
      onRedeemed();
    } catch (err) {
      setLookupErr(err instanceof ApiError ? err.message : 'Could not claim stamp reward.');
    } finally {
      setBusy(false);
    }
  };

  const handleUndoRedemption = async (id: string) => {
    try {
      await apiFetch(`/api/owner/redemptions/${id}/undo`, { method: 'POST', scope: 'owner' });
      setConfirmUndoId(null);
      onFlash('Redemption undone and guest balance restored.');
      loadRecent();
      onRedeemed();
      if (lookup) performLookup(lookup.code);
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not undo redemption.', 'err');
    }
  };

  const staffUrl = `${window.location.origin}/c/${cafeSlug}/cashier`;
  const isInvalid = lookup && (lookup.alreadyRedeemed || lookup.isExpired);
  const rewardReady = Boolean(lookup && lookup.stampCardEnabled && lookup.stampsCount >= lookup.stampTarget);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Redeem a pass</h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            Scan a QR pass, upload a screenshot, or search by pass code, mobile number, or guest name.
          </p>
        </div>
        {cafeSlug && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(staffUrl).catch(() => {});
                setCopiedStaff(true);
                setTimeout(() => setCopiedStaff(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-xs font-medium text-[#1F1A17] hover:border-[#B58A42]"
            >
              {copiedStaff ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedStaff ? 'Staff link copied' : 'Copy Staff link'}
            </button>
            <a
              href={`/c/${cafeSlug}/cashier`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
            >
              Staff Mode
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* Scanner + Smart Search Box */}
      <div data-tour="redeem-box" className="tb-card p-6">
        {cameraActive ? (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border-2 border-[#E6DFD3] bg-[#1F1A17]">
              <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative h-44 w-44 rounded-2xl border border-white/25">
                  <span className="absolute -left-0.5 -top-0.5 h-6 w-6 rounded-tl-xl border-l-[3px] border-t-[3px] border-[#E5C687]" />
                  <span className="absolute -right-0.5 -top-0.5 h-6 w-6 rounded-tr-xl border-r-[3px] border-t-[3px] border-[#E5C687]" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 rounded-bl-xl border-b-[3px] border-l-[3px] border-[#E5C687]" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-br-xl border-b-[3px] border-r-[3px] border-[#E5C687]" />
                  <span className="absolute left-3 right-3 top-1/2 h-0.5 -translate-y-1/2 animate-pulse rounded-full bg-[#E5C687] shadow-[0_0_10px_#E5C687]" />
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6DFD3] bg-white py-2.5 text-sm font-medium text-[#1F1A17]"
            >
              <CameraOff className="h-4 w-4" strokeWidth={1.75} />
              Close camera
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] py-3.5 text-sm font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
            >
              <Camera className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
              Scan with Camera
            </button>
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#D8CEBF] bg-white py-3.5 text-sm font-semibold text-[#1F1A17] transition hover:border-[#B58A42]">
              <Upload className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
              Upload QR Photo
              <input type="file" accept="image/*" onChange={handleUploadQr} className="hidden" />
            </label>
          </div>
        )}
        {cameraErr && <p className="mt-2.5 text-xs text-[#B24334]">{cameraErr}</p>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchResults.length === 1 && !codeInput.includes('-')) {
              performLookup(searchResults[0].couponCode);
            } else {
              performLookup(codeInput);
            }
          }}
          className="mt-5 space-y-2.5 border-t border-[#E6DFD3] pt-5"
        >
          <label className="block text-xs font-medium text-[#6B6056]">
            Or search by pass code, 10-digit phone, or guest name
          </label>
          <div className="flex gap-2">
            <input
              className="tb-input text-sm font-medium"
              placeholder="e.g. TBK-102A, 9876543210, or Ananya"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
            />
            <button type="submit" disabled={busy} className="tb-btn-espresso shrink-0 px-6 text-sm">
              {busy ? '…' : 'Check'}
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="divide-y divide-[#E6DFD3] overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FAF7F2]">
              {searchResults.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => performLookup(g.couponCode)}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs transition hover:bg-white"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1F1A17]">{g.name}</p>
                    <p className="tabular-nums text-[#6B6056]">
                      {g.phoneMasked} · {g.couponCode} · {g.alreadyRedeemed ? 'Used' : 'Unused'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#F7F1E3] px-2.5 py-0.5 font-semibold text-[#966F2F]">
                    {g.stampsCount} stamp{g.stampsCount === 1 ? '' : 's'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </form>
      </div>

      {lookupErr && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#B24334]/25 bg-[#FAECEA] p-5 text-[#B24334]">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} />
          <div>
            <p className="text-sm font-semibold">Cannot verify code</p>
            <p className="mt-0.5 text-xs">{lookupErr}</p>
          </div>
        </div>
      )}

      {lookup && (
        <div
          className={`rounded-2xl border p-6 ${
            isInvalid ? 'border-[#B24334]/25 bg-[#FAECEA]' : 'border-[#2D6A4F]/30 bg-[#EAF3EE]'
          }`}
        >
          <div className="flex items-start gap-3">
            {isInvalid ? (
              <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#B24334]" strokeWidth={1.75} />
            ) : (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#2D6A4F]" strokeWidth={1.75} />
            )}
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-semibold uppercase tracking-wide ${isInvalid ? 'text-[#B24334]' : 'text-[#2D6A4F]'}`}>
                {lookup.alreadyRedeemed
                  ? 'Welcome pass already used'
                  : lookup.isExpired
                    ? 'Pass expired'
                    : lookup.isBonusVoucher
                      ? 'Valid bonus voucher — ready to redeem'
                      : 'Valid pass — ready to redeem'}
              </p>
              <p className="font-display mt-1 text-2xl font-semibold text-[#1F1A17]">
                {lookup.offerTitle}
              </p>
              <p className="mt-1 text-xs text-[#6B6056]">
                {lookup.customerName} ({lookup.phoneMasked}) · Code <strong>{lookup.code}</strong>
                {lookup.minBill > 0 ? ` · Min bill ${formatInr(lookup.minBill)}` : ''}
              </p>
              {lookup.audienceNote && (
                <p className="mt-1.5 inline-block rounded-lg bg-[#FBF2E6] px-2.5 py-1 text-[11px] font-medium text-[#B26A27]">
                  {lookup.audienceNote}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setLookup(null);
                setCodeInput('');
                setBillAmount('');
                setLookupErr('');
              }}
              className="shrink-0 rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6B6056] hover:text-[#1F1A17]"
            >
              Next guest
            </button>
          </div>

          {lookup.stampCardEnabled && (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F1A17]">
                <Award className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
                Visit stamps: <span className="tabular-nums">{lookup.stampsCount} / {lookup.stampTarget}</span>
              </span>
              <span className="text-[#6B6056]">Reward: {lookup.stampReward}</span>
            </div>
          )}

          {rewardReady && (
            <div className="mt-3 rounded-xl border border-[#B58A42] bg-[#F7F1E3] p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#966F2F]">
                <Gift className="h-4 w-4" />
                Stamp reward unlocked!
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleClaimStampReward}
                className="tb-btn-primary mt-2.5 w-full py-2.5 text-xs"
              >
                Claim Free Reward: {lookup.stampReward} (-{lookup.stampTarget} stamps)
              </button>
            </div>
          )}

          {(!isInvalid || lookup.stampCardEnabled) && (
          <div className="mt-4 space-y-3 rounded-xl border border-[#E6DFD3] bg-white p-4">
            <div>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">
                  {isInvalid ? 'Optional bill amount for visit stamp (₹)' : 'Bill Amount before discount (₹)'}
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="Enter bill ₹"
                  className="tb-input tabular-nums text-lg font-semibold"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                />
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BILL_PRESETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setBillAmount(String(amt))}
                    className={`tabular-nums rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      billAmount === String(amt)
                        ? 'border-[#B58A42] bg-[#F7F1E3] text-[#1F1A17]'
                        : 'border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056] hover:border-[#B58A42]'
                    }`}
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>

            {!isInvalid && (
              <>
                {billIsEntered && (
                  lookup.minBill > 0 && !meetsMinBill ? (
                    <p className="rounded-xl bg-[#FBF2E6] px-3 py-2 text-xs font-medium text-[#B26A27]">
                      Minimum bill of {formatInr(lookup.minBill)} is required to apply this discount.
                    </p>
                  ) : (
                    <div className="rounded-xl bg-[#FAF7F2] px-4 py-3 text-xs">
                      <div className="flex justify-between text-[#6B6056]">
                        <span>Discount applied</span>
                        <span className="tabular-nums font-semibold text-[#2D6A4F]">
                          {lookup.discountType === 'free_item' ? 'Complimentary item' : `-${formatInr(estDiscount)}`}
                        </span>
                      </div>
                      <div className="mt-1.5 flex justify-between border-t border-[#E6DFD3] pt-1.5 text-sm font-semibold text-[#1F1A17]">
                        <span>Collect from guest</span>
                        <span className="tabular-nums">{formatInr(netPayable)}</span>
                      </div>
                    </div>
                  )
                )}

                {lookup.stampCardEnabled && (
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1F1A17]">
                    <input
                      type="checkbox"
                      checked={addStamp}
                      onChange={(e) => setAddStamp(e.target.checked)}
                      className="h-4 w-4 accent-[#B58A42]"
                    />
                    Also add +1 visit stamp for this order
                  </label>
                )}

                <button
                  type="button"
                  disabled={busy || !billIsEntered || (lookup.minBill > 0 && !meetsMinBill)}
                  onClick={handleRedeem}
                  className="w-full rounded-xl bg-[#2D6A4F] py-3 text-sm font-semibold text-white transition hover:bg-[#24553F] disabled:opacity-55"
                >
                  {busy ? 'Saving…' : 'Mark Redeemed & Save Bill'}
                </button>
              </>
            )}

            {isInvalid && lookup.stampCardEnabled && (
              <button
                type="button"
                disabled={busy}
                onClick={handleStampOnly}
                className="tb-btn-espresso w-full py-3 text-sm"
              >
                {busy ? 'Adding stamp…' : '+1 Repeat Visit Stamp Only'}
              </button>
            )}
          </div>
          )}
        </div>
      )}

      {/* Today's Counter Activity with 2-click Undo */}
      {recent && (
        <section className="tb-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-[#1F1A17]">
              <Clock className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
              Today’s Counter Activity
            </h2>
            <span className="tabular-nums rounded-full bg-[#EAF3EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#2D6A4F]">
              {recent.todayCount} action{recent.todayCount === 1 ? '' : 's'} · {formatInr(recent.todayCollectedInr)}
            </span>
          </div>
          <div className="mt-3 divide-y divide-[#E6DFD3]">
            {recent.items.length === 0 ? (
              <p className="py-5 text-center text-xs text-[#6B6056]">
                No redemptions logged yet.
              </p>
            ) : (
              recent.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1F1A17]">{item.customerName}</p>
                    <p className="tabular-nums text-[#6B6056]">
                      {item.couponCode} · {item.redeemedBy} · {formatShortDate(item.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tabular-nums font-semibold text-[#2D6A4F]">
                      {item.couponCode.endsWith('-REWARD') ? 'Free reward' : formatInr(item.billAmount)}
                    </span>
                    {confirmUndoId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleUndoRedemption(item.id)}
                          className="rounded-lg bg-[#B24334] px-2 py-1 text-[11px] font-semibold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmUndoId(null)}
                          className="rounded-lg border border-[#E6DFD3] px-2 py-1 text-[11px] text-[#6B6056]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmUndoId(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] px-2 py-1 text-[11px] font-medium text-[#6B6056] hover:border-[#B24334] hover:text-[#B24334]"
                        title="Undo redemption"
                      >
                        <Undo2 className="h-3 w-3" /> Undo
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};

/* ==================== GUESTS CRM TAB ==================== */
export const OwnerCustomersTab: React.FC<{
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ onFlash }) => {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'bday_month' | 'unused' | 'redeemed' | 'dormant' | 'opted_out'>('all');

  // Guest Detail Drawer
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    customer: Record<string, unknown>;
    messages: Array<{ id: string; channel: string; body: string; status: string; createdAt: string }>;
    redemptions: Array<{ id: string; couponCode: string; billAmount: number; createdAt: string }>;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmUndoRedId, setConfirmUndoRedId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editBday, setEditBday] = useState('');
  const [editStamps, setEditStamps] = useState(0);
  const [editOptIn, setEditOptIn] = useState(true);
  const [drawerBusy, setDrawerBusy] = useState(false);

  // Add Guest modal (Single + Bulk CSV/Paste)
  const [showAdd, setShowAdd] = useState(false);
  const [addMode, setAddMode] = useState<'single' | 'bulk'>('single');
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addBday, setAddBday] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [addBusy, setAddBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (query.trim()) qs.set('q', query.trim());
      if (filter !== 'all') qs.set('filter', filter);
      const res = await apiFetch<{ customers: CustomerItem[] }>(
        `/api/owner/customers?${qs.toString()}`,
        { scope: 'owner' }
      );
      setCustomers(res.customers);
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not load guests.', 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(load, 200);
    return () => window.clearTimeout(t);
  }, [query, filter]);

  // Escape closes Add Guest modal or Guest Profile drawer
  useEffect(() => {
    if (!showAdd && !selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAdd(false);
        setSelectedId(null);
        setConfirmDelete(false);
        setEditMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAdd, selectedId]);

  const populateEditFields = (c: Record<string, unknown>) => {
    setEditName(String(c.name || ''));
    setEditPhone(String(c.phone || ''));
    setEditEmail(String(c.email || ''));
    setEditBday(String(c.birthday || ''));
    setEditStamps(Number(c.stamps_count || 0));
    setEditOptIn(Number(c.opt_in ?? 1) === 1 && !c.unsubscribed_at);
  };

  const openDetail = async (id: string) => {
    setSelectedId(id);
    setDetail(null);
    setConfirmDelete(false);
    setConfirmUndoRedId(null);
    setEditMode(false);
    try {
      const res = await apiFetch<NonNullable<typeof detail>>(`/api/owner/customers/${id}`, { scope: 'owner' });
      setDetail(res);
      populateEditFields(res.customer);
    } catch {
      onFlash('Could not load guest history.', 'err');
      setSelectedId(null);
    }
  };

  const saveEditGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setDrawerBusy(true);
    try {
      await apiFetch(`/api/owner/customers/${selectedId}`, {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({
          name: editName.trim(),
          phone: editPhone.trim(),
          email: editEmail.trim(),
          birthday: editBday.trim(),
          optIn: editOptIn,
          stampsCount: Number(editStamps) || 0,
        }),
      });
      onFlash('Guest profile updated.');
      setEditMode(false);
      await openDetail(selectedId);
      load();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not update guest.', 'err');
    } finally {
      setDrawerBusy(false);
    }
  };

  const addQuickStamp = async (couponCode: string) => {
    if (!selectedId) return;
    setDrawerBusy(true);
    try {
      await apiFetch('/api/cashier/stamp', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ code: couponCode, billAmount: 0 }),
      });
      onFlash('Added +1 visit stamp.');
      await openDetail(selectedId);
      load();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not add stamp.', 'err');
    } finally {
      setDrawerBusy(false);
    }
  };

  const undoGuestRedemption = async (redemptionId: string) => {
    if (!selectedId) return;
    setDrawerBusy(true);
    try {
      await apiFetch(`/api/owner/redemptions/${redemptionId}/undo`, { method: 'POST', scope: 'owner' });
      setConfirmUndoRedId(null);
      onFlash('Redemption undone and guest balances restored.');
      await openDetail(selectedId);
      load();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not undo redemption.', 'err');
    } finally {
      setDrawerBusy(false);
    }
  };

  const deleteGuest = async (id: string, name: string) => {
    try {
      await apiFetch(`/api/owner/customers/${id}`, { method: 'DELETE', scope: 'owner' });
      setSelectedId(null);
      setConfirmDelete(false);
      onFlash(`Removed ${name}.`);
      load();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Delete failed.', 'err');
    }
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddBusy(true);
    try {
      const res = await apiFetch<{ imported: number; skipped: number }>('/api/owner/customers/import', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({
          rows: [{ name: addName.trim(), phone: addPhone.trim(), email: addEmail.trim() || undefined, birthday: addBday || undefined }],
        }),
      });
      if (res.imported === 0) {
        onFlash('Guest already exists or phone number is invalid (use 10 digits).', 'err');
      } else {
        onFlash(`Added ${addName.trim()} to your guest list.`);
        setShowAdd(false);
        setAddName('');
        setAddPhone('');
        setAddEmail('');
        setAddBday('');
        load();
      }
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not add guest.', 'err');
    } finally {
      setAddBusy(false);
    }
  };

  const parsedBulkRows = parseBulkRows(bulkText);

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedBulkRows.length === 0) {
      onFlash('No valid rows detected. Use format: Name, Phone, Email, Birthday', 'err');
      return;
    }
    setAddBusy(true);
    try {
      const res = await apiFetch<{ imported: number; skipped: number }>('/api/owner/customers/import', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ rows: parsedBulkRows.slice(0, 200) }),
      });
      onFlash(`Imported ${res.imported} guest(s)${res.skipped > 0 ? `, skipped ${res.skipped} duplicate/invalid` : ''}.`);
      setBulkText('');
      setShowAdd(false);
      load();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Bulk import failed.', 'err');
    } finally {
      setAddBusy(false);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setBulkText(reader.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportCsv = async () => {
    try {
      const token = getToken('owner');
      const res = await fetch(csvUrl('/api/owner/customers/export.csv'), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tableback-guests.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      onFlash('Could not export CSV right now.', 'err');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Guest Directory</h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            {customers.length.toLocaleString('en-IN')} guest{customers.length === 1 ? '' : 's'} shown · Click any guest to edit, stamp, or view history
          </p>
        </div>
        <div data-tour="guest-actions" className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setAddMode('single');
              setShowAdd(true);
            }}
            className="tb-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add / Import
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Search & Segment Filters */}
      <div className="space-y-3">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8276]" strokeWidth={1.75} />
          <input
            className="tb-input pl-10"
            placeholder="Search by name, mobile, email, or pass code"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All' },
            { id: 'bday_month', label: 'Birthday month' },
            { id: 'unused', label: 'Pass unused' },
            { id: 'redeemed', label: 'Redeemed' },
            { id: 'dormant', label: '30d+ inactive' },
            { id: 'opted_out', label: 'Opted out' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as typeof filter)}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                filter === f.id
                  ? 'border-[#B58A42] bg-[#F7F1E3] text-[#1F1A17]'
                  : 'border-[#E6DFD3] bg-white text-[#6B6056] hover:text-[#1F1A17]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Guest Table */}
      <div className="tb-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-xs font-medium text-[#6B6056]">
                <th className="px-5 py-3">Guest</th>
                <th className="px-5 py-3">Mobile</th>
                <th className="px-5 py-3">Birthday</th>
                <th className="px-5 py-3">Pass &amp; Status</th>
                <th className="px-5 py-3 text-right">Visits / Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#6B6056]">
                    Loading guests…
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-[#6B6056]">
                    No guests found for this filter yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const optedIn = c.optIn === 1 && !c.unsubscribedAt;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => openDetail(c.id)}
                      className="cursor-pointer transition hover:bg-[#FAF7F2]"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#1F1A17]">{c.name}</p>
                        <p className="text-xs text-[#6B6056]">
                          {c.email || (c.tableCode ? `Table ${c.tableCode}` : 'Walk-in QR')}
                        </p>
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-xs text-[#6B6056]">+91 {c.phone}</td>
                      <td className="tabular-nums px-5 py-3.5 text-xs text-[#6B6056]">{c.birthday || '—'}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="tabular-nums rounded-md bg-[#F3EEE5] px-2 py-0.5 text-xs font-semibold text-[#1F1A17]">
                            {c.couponCode}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              c.couponRedeemedAt
                                ? 'bg-[#EAF3EE] text-[#2D6A4F]'
                                : 'bg-[#F7F1E3] text-[#966F2F]'
                            }`}
                          >
                            {c.couponRedeemedAt ? 'Redeemed' : 'Unused'}
                          </span>
                          {!optedIn && (
                            <span className="rounded-full bg-[#FAECEA] px-2 py-0.5 text-[11px] font-medium text-[#B24334]">
                              Opted out
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right">
                        <p className="font-semibold text-[#1F1A17]">{formatInr(c.totalSpend || 0)}</p>
                        <p className="text-xs text-[#6B6056]">{c.totalVisits || 1} visit(s)</p>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Bulk Import Guest Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Guests"
          onClick={() => setShowAdd(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#E6DFD3] bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#1F1A17]">Add Guests</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg p-1 text-[#6B6056] hover:bg-[#F3EEE5]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3EEE5] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setAddMode('single')}
                className={`rounded-lg py-2 transition ${addMode === 'single' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'}`}
              >
                Single Guest
              </button>
              <button
                type="button"
                onClick={() => setAddMode('bulk')}
                className={`rounded-lg py-2 transition ${addMode === 'bulk' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'}`}
              >
                Bulk CSV / Paste
              </button>
            </div>

            {addMode === 'single' ? (
              <form onSubmit={handleAddGuest} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6B6056]">Guest Name *</label>
                  <input className="tb-input" value={addName} onChange={(e) => setAddName(e.target.value)} placeholder="Guest full name" required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6B6056]">10-digit Mobile *</label>
                  <input className="tb-input tabular-nums" value={addPhone} onChange={(e) => setAddPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit mobile number" required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6B6056]">Email (optional)</label>
                  <input type="email" className="tb-input" value={addEmail} onChange={(e) => setAddEmail(e.target.value)} placeholder="guest@email.com" />
                </div>
                <div>
                  <span className="mb-1 block text-xs font-medium text-[#6B6056]">Birthday (optional)</span>
                  <div className="grid grid-cols-2 gap-2">
                    <PremiumSelect
                      size="sm"
                      ariaLabel="Guest birthday month"
                      value={splitBirthday(addBday).month}
                      onChange={(m) => {
                        const curr = splitBirthday(addBday);
                        const maxD = BDAY_MAX_DAYS[m] || 31;
                        const safeDay = curr.day && Number(curr.day) <= maxD ? curr.day : m ? '01' : '';
                        setAddBday(m && safeDay ? `${m}-${safeDay}` : '');
                      }}
                      options={BDAY_MONTH_OPTIONS}
                      placeholder="Month"
                    />
                    <PremiumSelect
                      size="sm"
                      ariaLabel="Guest birthday day"
                      value={splitBirthday(addBday).day}
                      onChange={(d) => {
                        const curr = splitBirthday(addBday);
                        setAddBday(curr.month && d ? `${curr.month}-${d}` : '');
                      }}
                      options={bdayDayOptions(splitBirthday(addBday).month)}
                      placeholder="Day"
                    />
                  </div>
                </div>
                <button type="submit" disabled={addBusy} className="tb-btn-primary w-full py-3 text-sm">
                  {addBusy ? 'Adding…' : 'Save Guest & Generate Pass'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleBulkImport} className="space-y-4">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#D8CEBF] bg-[#FAF7F2] px-4 py-3 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]">
                  <Upload className="h-4 w-4 text-[#B58A42]" />
                  Upload .csv file (Name, Phone, Email, Birthday)
                  <input type="file" accept=".csv,text/csv,text/plain" onChange={handleCsvFileUpload} className="hidden" />
                </label>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6B6056]">
                    Or paste lines below (comma-separated)
                  </label>
                  <textarea
                    rows={5}
                    className="tb-input text-xs"
                    placeholder={'Aarav Sharma, 9820123456, aarav@email.com, 08-15\nMeera Nair, 9845123456'}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                  />
                  <p className="mt-1 text-[11px] text-[#6B6056]">
                    Parsed rows ready to import: <strong className="tabular-nums text-[#1F1A17]">{parsedBulkRows.length}</strong> (max 200 per batch)
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={addBusy || parsedBulkRows.length === 0}
                  className="tb-btn-primary w-full py-3 text-sm"
                >
                  {addBusy ? 'Importing…' : `Import ${parsedBulkRows.length} Guest${parsedBulkRows.length === 1 ? '' : 's'}`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Guest Detail Slide-Over Drawer */}
      {selectedId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1F1A17]/35"
          role="dialog"
          aria-modal="true"
          aria-label="Guest Profile"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="h-full w-full max-w-md overflow-y-auto border-l border-[#E6DFD3] bg-[#FAF7F2] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-4">
              <h2 className="font-display text-xl font-semibold text-[#1F1A17]">Guest Profile</h2>
              <button type="button" onClick={() => setSelectedId(null)} className="rounded-lg p-1.5 text-[#6B6056] hover:bg-[#F3EEE5]">
                <X className="h-4 w-4" />
              </button>
            </div>

            {!detail ? (
              <div className="mt-6 space-y-3">
                <div className="h-20 animate-pulse rounded-xl bg-[#F3EEE5]" />
                <div className="h-32 animate-pulse rounded-xl bg-[#F3EEE5]" />
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                <div className="tb-card p-4">
                  {editMode ? (
                    <form onSubmit={saveEditGuest} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#966F2F]">Edit Guest</p>
                        <button type="button" onClick={() => setEditMode(false)} className="text-xs text-[#6B6056] hover:text-[#1F1A17]">
                          Cancel
                        </button>
                      </div>
                      <input className="tb-input text-sm" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Name" required />
                      <input className="tb-input tabular-nums text-sm" value={editPhone} onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit phone" required />
                      <input type="email" className="tb-input text-xs" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="Email" />
                      <div>
                        <span className="mb-1 block text-[11px] text-[#6B6056]">Birthday</span>
                        <div className="grid grid-cols-2 gap-2">
                          <PremiumSelect
                            size="sm"
                            ariaLabel="Edit birthday month"
                            value={splitBirthday(editBday).month}
                            onChange={(m) => {
                              const curr = splitBirthday(editBday);
                              const maxD = BDAY_MAX_DAYS[m] || 31;
                              const safeDay = curr.day && Number(curr.day) <= maxD ? curr.day : m ? '01' : '';
                              setEditBday(m && safeDay ? `${m}-${safeDay}` : '');
                            }}
                            options={BDAY_MONTH_OPTIONS}
                            placeholder="Month"
                          />
                          <PremiumSelect
                            size="sm"
                            ariaLabel="Edit birthday day"
                            value={splitBirthday(editBday).day}
                            onChange={(d) => {
                              const curr = splitBirthday(editBday);
                              setEditBday(curr.month && d ? `${curr.month}-${d}` : '');
                            }}
                            options={bdayDayOptions(splitBirthday(editBday).month)}
                            placeholder="Day"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block text-[11px] text-[#6B6056]">
                          Stamps count
                          <input type="number" min={0} max={100} className="tb-input tabular-nums mt-0.5 text-sm" value={editStamps} onChange={(e) => setEditStamps(Number(e.target.value))} />
                        </label>
                        <label className="flex items-center gap-2 self-end pb-2 text-xs font-medium text-[#1F1A17]">
                          <input type="checkbox" checked={editOptIn} onChange={(e) => setEditOptIn(e.target.checked)} className="h-4 w-4 accent-[#2D6A4F]" />
                          Opted in
                        </label>
                      </div>
                      <button type="submit" disabled={drawerBusy} className="tb-btn-primary w-full py-2.5 text-xs">
                        {drawerBusy ? 'Saving…' : 'Save Changes'}
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display truncate text-xl font-semibold text-[#1F1A17]">
                            {String(detail.customer.name)}
                          </p>
                          <p className="tabular-nums mt-0.5 text-xs text-[#6B6056]">
                            +91 {String(detail.customer.phone)}
                            {detail.customer.email ? ` · ${String(detail.customer.email)}` : ''}
                          </p>
                          {Boolean(detail.customer.custom_answer) && (
                            <p className="mt-1 inline-block rounded-lg bg-[#F7F1E3] px-2 py-0.5 text-[11px] font-medium text-[#966F2F]">
                              Note: {String(detail.customer.custom_answer)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            populateEditFields(detail.customer);
                            setEditMode(true);
                          }}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E6DFD3] px-2.5 py-1 text-xs font-medium text-[#1F1A17] hover:border-[#B58A42]"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#E6DFD3] pt-3 text-center text-xs">
                        <div>
                          <p className="text-[#6B6056]">Code</p>
                          <p className="tabular-nums font-semibold text-[#1F1A17]">{String(detail.customer.coupon_code)}</p>
                        </div>
                        <div>
                          <p className="text-[#6B6056]">Stamps</p>
                          <p className="tabular-nums font-semibold text-[#966F2F]">{Number(detail.customer.stamps_count || 0)}</p>
                        </div>
                        <div>
                          <p className="text-[#6B6056]">Spend</p>
                          <p className="tabular-nums font-semibold text-[#2D6A4F]">{formatInr(Number(detail.customer.total_spend || 0))}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={drawerBusy}
                        onClick={() => addQuickStamp(String(detail.customer.coupon_code))}
                        className="tb-btn-espresso mt-3 inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs"
                      >
                        <Award className="h-3.5 w-3.5 text-[#E5C687]" />
                        +1 Visit Stamp
                      </button>
                    </>
                  )}
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B6056]">
                    <Receipt className="h-3.5 w-3.5" /> Redemptions ({detail.redemptions.length})
                  </h3>
                  <div className="mt-2 space-y-2">
                    {detail.redemptions.length === 0 ? (
                      <p className="rounded-xl border border-[#E6DFD3] bg-white p-3 text-xs text-[#6B6056]">
                        No redemptions recorded yet.
                      </p>
                    ) : (
                      detail.redemptions.map((r) => (
                        <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-xs">
                          <div>
                            <p className="font-semibold text-[#1F1A17]">{r.couponCode}</p>
                            <p className="text-[#6B6056]">{formatShortDate(r.createdAt)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums font-semibold text-[#2D6A4F]">
                              {r.couponCode.endsWith('-REWARD') ? 'Reward' : formatInr(r.billAmount)}
                            </span>
                            {confirmUndoRedId === r.id ? (
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  disabled={drawerBusy}
                                  onClick={() => undoGuestRedemption(r.id)}
                                  className="rounded-md bg-[#B24334] px-2 py-0.5 text-[11px] font-semibold text-white"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmUndoRedId(null)}
                                  className="rounded-md border border-[#E6DFD3] px-1.5 py-0.5 text-[11px] text-[#6B6056]"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmUndoRedId(r.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#E6DFD3] px-1.5 py-0.5 text-[11px] text-[#6B6056] hover:border-[#B24334] hover:text-[#B24334]"
                                title="Undo"
                              >
                                <Undo2 className="h-3 w-3" /> Undo
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B6056]">
                    <MessageSquare className="h-3.5 w-3.5" /> Message History ({detail.messages.length})
                  </h3>
                  <div className="mt-2 space-y-2">
                    {detail.messages.length === 0 ? (
                      <p className="rounded-xl border border-[#E6DFD3] bg-white p-3 text-xs text-[#6B6056]">
                        No messages sent to this guest yet.
                      </p>
                    ) : (
                      detail.messages.map((m) => (
                        <div key={m.id} className="rounded-xl border border-[#E6DFD3] bg-white p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold uppercase text-[#966F2F]">{m.channel}</span>
                            <span className="text-[#6B6056]">{m.status} · {formatShortDate(m.createdAt)}</span>
                          </div>
                          <p className="mt-1.5 leading-relaxed text-[#1F1A17]">{m.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {confirmDelete ? (
                  <div className="flex items-center gap-2 rounded-xl border border-[#B24334]/30 bg-[#FAECEA] p-3">
                    <p className="flex-1 text-xs font-medium text-[#B24334]">
                      Delete {String(detail.customer.name)}?
                    </p>
                    <button
                      type="button"
                      onClick={() => deleteGuest(String(detail.customer.id), String(detail.customer.name))}
                      className="rounded-lg bg-[#B24334] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#6B6056]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#B24334]/30 bg-[#FAECEA] py-2.5 text-xs font-semibold text-[#B24334] hover:bg-[#F5DCD8]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete guest entry
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import { apiFetch, ApiError, csvUrl, formatInr, formatShortDate, getToken } from '../../lib/api';
import { extractCode, type CustomerItem } from './types';

interface CouponLookup {
  code: string;
  customerName: string;
  phoneMasked: string;
  offerTitle: string;
  discountType: 'percent' | 'flat' | 'free_item';
  discountValue: number;
  minBill: number;
  isExpired?: boolean;
  alreadyRedeemed: boolean;
  redeemedAt: string | null;
  stampsCount: number;
  stampTarget: number;
  stampReward: string;
  stampCardEnabled: boolean;
}

/* ==================== REDEEM DESK TAB ==================== */
export const OwnerRedeemTab: React.FC<{
  cafeSlug: string;
  onRedeemed: () => void;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ cafeSlug, onRedeemed, onFlash }) => {
  const [codeInput, setCodeInput] = useState('');
  const [lookup, setLookup] = useState<CouponLookup | null>(null);
  const [lookupErr, setLookupErr] = useState('');
  const [billAmount, setBillAmount] = useState('500');
  const [addStamp, setAddStamp] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraErr, setCameraErr] = useState('');
  const [copiedStaff, setCopiedStaff] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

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
      setLookupErr('Enter the pass code shown on the guest’s phone.');
      return;
    }
    setLookupErr('');
    setLookup(null);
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
            ? 'Code not found for this cafe. Check for typos or confirm the guest scanned your QR.'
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
      setCameraErr('Camera is unavailable here. Use "Upload QR Photo" or enter the code manually.');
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
      setCameraErr('Camera permission denied. Upload a QR screenshot or type the code below.');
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
          setCameraErr('Could not detect a QR code in that photo. Try a clearer image or type the code.');
        }
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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

  const handleRedeem = async () => {
    if (!lookup) return;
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
      });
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
      setLookup({ ...lookup, stampsCount: res.newStampCount });
      onFlash(`Added +1 visit stamp for ${lookup.customerName} (${res.newStampCount}/${lookup.stampTarget}).`);
      onRedeemed();
    } catch (err) {
      setLookupErr(err instanceof ApiError ? err.message : 'Could not add stamp.');
    } finally {
      setBusy(false);
    }
  };

  const staffUrl = `${window.location.origin}/c/${cafeSlug}/cashier`;
  const isInvalid = lookup && (lookup.alreadyRedeemed || lookup.isExpired);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Redeem a pass</h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            Scan the guest’s QR pass, upload a screenshot, or type the short code to calculate discount &amp; log the visit.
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

      {/* Scanner + Manual Box */}
      <div data-tour="redeem-box" className="tb-card p-6">
        {cameraActive ? (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#1F1A17]">
              <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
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
            performLookup(codeInput);
          }}
          className="mt-5 space-y-2.5 border-t border-[#E6DFD3] pt-5"
        >
          <label className="block text-xs font-medium text-[#6B6056]">Or type pass code manually</label>
          <div className="flex gap-2">
            <input
              className="tb-input tabular-nums text-center text-xl font-semibold uppercase tracking-[0.14em]"
              placeholder="e.g. TBK-102A"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            />
            <button type="submit" disabled={busy} className="tb-btn-espresso shrink-0 px-6 text-sm">
              {busy ? '…' : 'Check'}
            </button>
          </div>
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
                    : 'Valid pass — ready to redeem'}
              </p>
              <p className="font-display mt-1 text-2xl font-semibold text-[#1F1A17]">
                {lookup.offerTitle}
              </p>
              <p className="mt-1 text-xs text-[#6B6056]">
                {lookup.customerName} ({lookup.phoneMasked}) · Code <strong>{lookup.code}</strong>
                {lookup.minBill > 0 ? ` · Min bill ${formatInr(lookup.minBill)}` : ''}
              </p>
            </div>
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

          <div className="mt-4 space-y-3 rounded-xl border border-[#E6DFD3] bg-white p-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#6B6056]">Bill Amount before discount (₹)</span>
              <input
                type="number"
                min="0"
                className="tb-input tabular-nums text-lg font-semibold"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
              />
            </label>

            {!isInvalid && (
              <>
                {lookup.minBill > 0 && !meetsMinBill ? (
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
                  disabled={busy || (lookup.minBill > 0 && !meetsMinBill)}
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
        </div>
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

  // Add Guest modal
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addBday, setAddBday] = useState('');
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

  const openDetail = async (id: string) => {
    setSelectedId(id);
    setDetail(null);
    try {
      const res = await apiFetch<NonNullable<typeof detail>>(`/api/owner/customers/${id}`, { scope: 'owner' });
      setDetail(res);
    } catch {
      onFlash('Could not load guest history.', 'err');
      setSelectedId(null);
    }
  };

  const deleteGuest = async (id: string, name: string) => {
    if (!window.confirm(`Remove ${name} from your guest list?`)) return;
    try {
      await apiFetch(`/api/owner/customers/${id}`, { method: 'DELETE', scope: 'owner' });
      setSelectedId(null);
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
            {customers.length.toLocaleString('en-IN')} guest{customers.length === 1 ? '' : 's'} shown · Click any guest to view visits &amp; messages
          </p>
        </div>
        <div data-tour="guest-actions" className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="tb-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add Guest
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
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8276]" strokeWidth={1.75} />
          <input
            className="tb-input pl-10"
            placeholder="Search by name, mobile, email, or pass code"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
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

      {/* Add Guest Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/40 p-4"
          onClick={() => setShowAdd(false)}
        >
          <form
            onSubmit={handleAddGuest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#E6DFD3] bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#1F1A17]">Add Guest Manually</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg p-1 text-[#6B6056] hover:bg-[#F3EEE5]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6B6056]">Guest Name *</label>
              <input className="tb-input" value={addName} onChange={(e) => setAddName(e.target.value)} placeholder="Guest full name" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6B6056]">10-digit Mobile *</label>
              <input className="tb-input tabular-nums" value={addPhone} onChange={(e) => setAddPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit mobile number" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B6056]">Email (optional)</label>
                <input type="email" className="tb-input" value={addEmail} onChange={(e) => setAddEmail(e.target.value)} placeholder="guest@email.com" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B6056]">Birthday (MM-DD)</label>
                <input className="tb-input tabular-nums" value={addBday} onChange={(e) => setAddBday(e.target.value)} placeholder="08-15" />
              </div>
            </div>
            <button type="submit" disabled={addBusy} className="tb-btn-primary w-full py-3 text-sm">
              {addBusy ? 'Adding…' : 'Save Guest & Generate Pass'}
            </button>
          </form>
        </div>
      )}

      {/* Guest Detail Slide-Over Drawer */}
      {selectedId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1F1A17]/35"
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
                  <p className="font-display text-xl font-semibold text-[#1F1A17]">
                    {String(detail.customer.name)}
                  </p>
                  <p className="tabular-nums mt-1 text-xs text-[#6B6056]">
                    +91 {String(detail.customer.phone)}
                    {detail.customer.email ? ` · ${String(detail.customer.email)}` : ''}
                  </p>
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
                        <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-xs">
                          <div>
                            <p className="font-semibold text-[#1F1A17]">{r.couponCode}</p>
                            <p className="text-[#6B6056]">{formatShortDate(r.createdAt)}</p>
                          </div>
                          <span className="tabular-nums font-semibold text-[#2D6A4F]">{formatInr(r.billAmount)}</span>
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

                <button
                  type="button"
                  onClick={() => deleteGuest(String(detail.customer.id), String(detail.customer.name))}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#B24334]/30 bg-[#FAECEA] py-2.5 text-xs font-semibold text-[#B24334] hover:bg-[#F5DCD8]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete guest entry
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

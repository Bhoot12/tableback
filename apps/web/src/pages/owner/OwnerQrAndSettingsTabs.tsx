import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Plus,
  Trash2,
  Printer,
  Copy,
  Check,
  ExternalLink,
  ImagePlus,
  X,
  Palette,
  ShieldCheck,
  KeyRound,
  Receipt,
  Sparkles,
  Zap,
  Download,
  Pencil,
  Mail,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, formatShortDate, setToken } from '../../lib/api';
import { compressImageFile } from '../../lib/images';
import { CityAutocompleteInput } from '../../components/CityAutocompleteInput';
import {
  exportStandeePng,
  QrStandeePoster,
  STANDEE_THEMES,
  type StandeeThemeId,
} from '../../components/QrStandeeStudio';
import { openRazorpayCheckout } from '../../lib/razorpay';
import type { OverviewResponse, OutboxRow, PaymentRow, PlanConfig, TopUpPack } from './types';

const STANDEE_HEADLINE_PRESETS = [
  'Scan to unlock',
  'Scan for a free treat',
  'Join our VIP club',
  'Scan & earn rewards',
];

/* ==================== TABLES & PRINTABLE QR STANDEE STUDIO ==================== */
export const OwnerQrStudioTab: React.FC<{
  overview: OverviewResponse | null;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ overview, onFlash }) => {
  const [tables, setTables] = useState<Array<{ id: string; code: string; label: string; scanCount: number }>>([]);
  const [selectedCode, setSelectedCode] = useState<string>('COUNTER');
  const [standeeTheme, setStandeeTheme] = useState<StandeeThemeId>(
    (overview?.cafe.standeeTheme as StandeeThemeId) || 'cute_crew'
  );
  const [standeeHeadline, setStandeeHeadline] = useState('Scan to unlock');
  const [showCoverOnStandee, setShowCoverOnStandee] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [bulkPrefix, setBulkPrefix] = useState('T');
  const [bulkStart, setBulkStart] = useState(1);
  const [bulkCount, setBulkCount] = useState(10);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [downloadingPng, setDownloadingPng] = useState(false);
  const qrWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const saved = overview?.cafe.standeeTheme as StandeeThemeId | undefined;
    if (saved && STANDEE_THEMES.some((t) => t.id === saved)) {
      setStandeeTheme(saved);
    }
  }, [overview?.cafe.standeeTheme]);

  const selectStandeeTheme = async (themeId: StandeeThemeId) => {
    setStandeeTheme(themeId);
    setSavingTheme(true);
    try {
      await apiFetch('/api/owner/settings', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({ standeeTheme: themeId }),
      });
    } catch {
      // keep visual preview even if offline
    } finally {
      setSavingTheme(false);
    }
  };

  const loadTables = async () => {
    try {
      const res = await apiFetch<{ tables: typeof tables }>('/api/owner/tables', { scope: 'owner' });
      setTables(res.tables || []);
      if (res.tables?.length > 0 && !res.tables.some((t) => t.code === selectedCode)) {
        setSelectedCode(res.tables[0].code);
      }
    } catch {
      onFlash('Could not load tables.', 'err');
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  const addTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newLabel.trim()) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ table: { code: string } }>('/api/owner/tables', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ code: newCode.trim(), label: newLabel.trim() }),
      });
      setNewCode('');
      setNewLabel('');
      setSelectedCode(res.table.code);
      onFlash(`Added table ${res.table.code}.`);
      loadTables();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not add table.', 'err');
    } finally {
      setBusy(false);
    }
  };

  const deleteTable = async (id: string, code: string) => {
    try {
      await apiFetch(`/api/owner/tables/${id}`, { method: 'DELETE', scope: 'owner' });
      onFlash(`Removed ${code}.`);
      loadTables();
    } catch {
      onFlash('Delete failed.', 'err');
    }
  };

  const bulkCreateTables = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ created: Array<{ code: string }>; skipped: number }>('/api/owner/tables/bulk', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({
          prefix: bulkPrefix.trim() || 'T',
          start: Number(bulkStart) || 1,
          count: Math.min(30, Math.max(1, Number(bulkCount) || 10)),
        }),
      });
      onFlash(`Created ${res.created.length} table(s)${res.skipped > 0 ? ` (${res.skipped} already existed)` : ''}.`);
      setShowBulk(false);
      loadTables();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Bulk create failed.', 'err');
    } finally {
      setBusy(false);
    }
  };

  const saveRename = async (id: string) => {
    if (!editLabel.trim()) return;
    try {
      await apiFetch(`/api/owner/tables/${id}`, {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({ label: editLabel.trim() }),
      });
      setEditingId(null);
      onFlash('Table renamed.');
      loadTables();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Rename failed.', 'err');
    }
  };

  const downloadStandeePng = async () => {
    const svgEl = qrWrapRef.current?.querySelector('svg');
    if (!svgEl) {
      onFlash('QR preview not ready yet.', 'err');
      return;
    }
    setDownloadingPng(true);
    try {
      const pngUrl = await exportStandeePng({
        svgEl,
        themeId: standeeTheme,
        cafeName: overview?.cafe.name || 'Your Cafe',
        city: overview?.cafe.city || '',
        accentColor: overview?.cafe.accentColor || '#B58A42',
        offerTitle: overview?.cafe.welcome_offer_title || '20% OFF your next visit',
        headline: standeeHeadline,
        logoUrl: overview?.cafe.logoUrl || null,
        tableLabel: activeTable?.label,
        tableCode: activeTable?.code,
      });
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `tableback-standee-${standeeTheme}-${activeTable?.code || 'QR'}.png`;
      a.click();
      onFlash(`Downloaded "${STANDEE_THEMES.find((t) => t.id === standeeTheme)?.name || 'QR'}" standee PNG for ${activeTable?.code || 'QR'}.`);
    } catch {
      onFlash('Could not generate standee PNG.', 'err');
    } finally {
      setDownloadingPng(false);
    }
  };

  const slug = overview?.cafe.slug || '';
  const activeTable = tables.find((t) => t.code === selectedCode) || tables[0];
  const qrUrl = slug
    ? `${window.location.origin}/q/${slug}${activeTable ? `?table=${encodeURIComponent(activeTable.code)}` : ''}`
    : '';

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Tables &amp; QR Standee Studio</h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            Create table-specific QR codes to track which seats convert best, and print a ready-to-frame cafe standee.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={downloadingPng}
            onClick={downloadStandeePng}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-sm font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
          >
            <Download className="h-4 w-4 text-[#966F2F]" strokeWidth={1.75} />
            {downloadingPng ? 'Rendering…' : 'Download PNG'}
          </button>
          <button
            type="button"
            data-tour="qr-print-btn"
            onClick={() => window.print()}
            className="tb-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
          >
            <Printer className="h-4 w-4" strokeWidth={1.75} />
            Print Standee Card
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Table Manager */}
        <div className="no-print space-y-5 lg:col-span-6">
          <form onSubmit={addTable} className="tb-card space-y-3 p-5">
            <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Add a table or counter spot</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                className="tb-input uppercase"
                placeholder="e.g. T08"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12))}
                required
              />
              <input
                className="tb-input sm:col-span-2"
                placeholder="Label (e.g. Outdoor Patio 2)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" disabled={busy} className="tb-btn-espresso inline-flex items-center gap-1.5 px-4 py-2.5 text-xs">
                <Plus className="h-3.5 w-3.5" /> Add QR Spot
              </button>
              <button
                type="button"
                onClick={() => setShowBulk((v) => !v)}
                className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
              >
                {showBulk ? 'Hide Bulk Creator' : 'Bulk Create Tables'}
              </button>
            </div>
          </form>

          {showBulk && (
            <form onSubmit={bulkCreateTables} className="tb-card space-y-3 border-[#B58A42]/35 bg-[#F7F1E3]/50 p-5">
              <h3 className="font-display text-base font-semibold text-[#1F1A17]">Bulk create numbered tables</h3>
              <div className="grid grid-cols-3 gap-3">
                <label className="block text-[11px] font-medium text-[#6B6056]">
                  Prefix
                  <input className="tb-input mt-1 uppercase" value={bulkPrefix} onChange={(e) => setBulkPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 6))} />
                </label>
                <label className="block text-[11px] font-medium text-[#6B6056]">
                  Start #
                  <input type="number" min={1} max={200} className="tb-input tabular-nums mt-1" value={bulkStart} onChange={(e) => setBulkStart(Number(e.target.value))} />
                </label>
                <label className="block text-[11px] font-medium text-[#6B6056]">
                  Count (max 30)
                  <input type="number" min={1} max={30} className="tb-input tabular-nums mt-1" value={bulkCount} onChange={(e) => setBulkCount(Number(e.target.value))} />
                </label>
              </div>
              <button type="submit" disabled={busy} className="tb-btn-primary w-full py-2.5 text-xs">
                {busy ? 'Creating…' : `Create ${bulkPrefix || 'T'}${String(bulkStart).padStart(2, '0')} – ${bulkPrefix || 'T'}${String(bulkStart + Math.max(1, bulkCount) - 1).padStart(2, '0')}`}
              </button>
            </form>
          )}

          <div className="tb-card overflow-hidden">
            <div className="border-b border-[#E6DFD3] px-5 py-3.5">
              <h2 className="font-display text-base font-semibold text-[#1F1A17]">
                Tracked QR Spots ({tables.length})
              </h2>
            </div>
            <div className="divide-y divide-[#E6DFD3]">
              {tables.map((t) => {
                const active = activeTable?.code === t.code;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedCode(t.code)}
                    className={`flex cursor-pointer items-center justify-between px-5 py-3.5 text-sm transition ${
                      active ? 'bg-[#F7F1E3]/70' : 'hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      {editingId === t.id ? (
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            className="tb-input py-1 text-xs"
                            value={editLabel}
                            onChange={(e) => setEditLabel(e.target.value)}
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => saveRename(t.id)}
                            className="rounded-lg bg-[#2D6A4F] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-[#E6DFD3] px-2 py-1 text-[11px] text-[#6B6056]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <p className="font-semibold text-[#1F1A17]">
                            {t.label}{' '}
                            <span className="ml-1.5 rounded bg-[#F3EEE5] px-1.5 py-0.5 text-[11px] font-semibold text-[#966F2F]">
                              {t.code}
                            </span>
                          </p>
                          <p className="tabular-nums text-xs text-[#6B6056]">{t.scanCount} scan(s)</p>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {active && editingId !== t.id && (
                        <span className="mr-1 text-[11px] font-semibold text-[#2D6A4F]">Previewing</span>
                      )}
                      {editingId !== t.id && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingId(t.id);
                            setEditLabel(t.label);
                          }}
                          className="rounded-lg p-1.5 text-[#6B6056] hover:bg-[#F3EEE5] hover:text-[#1F1A17]"
                          aria-label={`Rename ${t.code}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {tables.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteTable(t.id, t.code);
                          }}
                          className="rounded-lg p-1.5 text-[#6B6056] hover:bg-[#FAECEA] hover:text-[#B24334]"
                          aria-label={`Delete ${t.code}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Printable Standee Poster Preview + Background Design Studio */}
        <div className="space-y-4 lg:col-span-6">
          {/* Background Design Selector */}
          <div className="no-print tb-card space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display flex items-center gap-2 text-base font-semibold text-[#1F1A17]">
                  <Palette className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
                  QR Standee Background Design
                </h2>
                <p className="text-[11px] text-[#6B6056]">
                  Choose a cute, classic, luxury, botanical, or festive poster design — prints &amp; downloads identically.
                </p>
              </div>
              {savingTheme && (
                <span className="text-[11px] font-medium text-[#966F2F]">Saving…</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STANDEE_THEMES.map((t) => {
                const active = standeeTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectStandeeTheme(t.id)}
                    className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-[#B58A42] bg-[#F7F1E3]/70 ring-2 ring-[#B58A42]/30'
                        : 'border-[#E6DFD3] bg-white hover:border-[#B58A42]/60'
                    }`}
                  >
                    <div className="mb-2 flex w-full items-center justify-between">
                      <span
                        className="flex h-6 w-10 items-center justify-center rounded-md border border-black/10"
                        style={{ backgroundColor: t.swatchBg }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: t.swatchAccent }}
                        />
                      </span>
                      <span className="rounded-full bg-[#FAF7F2] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#6B6056]">
                        {t.tag}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#1F1A17]">{t.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Standee CTA Headline + Cover Toggle */}
            <div className="grid grid-cols-1 gap-3 border-t border-[#E6DFD3] pt-3.5 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-8">
                <span className="mb-1 block text-[11px] font-medium text-[#6B6056]">Standee call-to-action</span>
                <input
                  className="tb-input py-1.5 text-xs"
                  maxLength={40}
                  value={standeeHeadline}
                  onChange={(e) => setStandeeHeadline(e.target.value)}
                  placeholder="Scan to unlock"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {STANDEE_HEADLINE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setStandeeHeadline(preset)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                        standeeHeadline === preset
                          ? 'bg-[#1F1A17] text-white'
                          : 'bg-[#F3EEE5] text-[#6B6056] hover:text-[#1F1A17]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              {overview?.cafe.coverImageUrl && (
                <label className="flex cursor-pointer items-center gap-2 pb-1 text-xs font-medium text-[#1F1A17] sm:col-span-4">
                  <input
                    type="checkbox"
                    checked={showCoverOnStandee}
                    onChange={(e) => setShowCoverOnStandee(e.target.checked)}
                    className="h-4 w-4 accent-[#B58A42]"
                  />
                  Show cover photo
                </label>
              )}
            </div>
          </div>

          <QrStandeePoster
            themeId={standeeTheme}
            cafeName={overview?.cafe.name || 'Your Cafe'}
            city={overview?.cafe.city || ''}
            accentColor={overview?.cafe.accentColor || '#B58A42'}
            logoInitials={overview?.cafe.logoInitials || 'TB'}
            logoUrl={overview?.cafe.logoUrl || null}
            coverImageUrl={overview?.cafe.coverImageUrl || null}
            offerTitle={overview?.cafe.welcome_offer_title || '20% OFF your next visit'}
            headline={standeeHeadline}
            qrUrl={qrUrl}
            tableLabel={activeTable?.label}
            tableCode={activeTable?.code}
            showCover={showCoverOnStandee}
            qrWrapRef={qrWrapRef}
          />

          <div className="no-print mx-auto flex max-w-md gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!qrUrl) return;
                await navigator.clipboard.writeText(qrUrl).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy QR Link'}
            </button>
            <a
              href={qrUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
            >
              Test Scan
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== BRANDING, STAFF SECURITY & BILLING TAB ==================== */
const ACCENT_SWATCHES = ['#B58A42', '#2D6A4F', '#A04E37', '#1F1A17', '#7A5438', '#4A5D4E'];

export const OwnerSettingsAndBillingTab: React.FC<{
  overview: OverviewResponse | null;
  initialSub?: string;
  onUpdated: () => void;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}> = ({ overview, initialSub, onUpdated, onFlash }) => {
  const [sub, setSub] = useState<'branding' | 'staff' | 'billing'>(
    initialSub === 'staff' ? 'staff' : initialSub === 'billing' ? 'billing' : 'branding'
  );

  useEffect(() => {
    if (initialSub === 'branding' || initialSub === 'staff' || initialSub === 'billing') {
      setSub(initialSub);
    }
  }, [initialSub]);

  // --- Branding state ---
  const [name, setName] = useState(overview?.cafe.name || '');
  const [tagline, setTagline] = useState(overview?.cafe.tagline || '');
  const [city, setCity] = useState(overview?.cafe.city || '');
  const [accentColor, setAccentColor] = useState(overview?.cafe.accentColor || '#B58A42');
  const [waCommunityUrl, setWaCommunityUrl] = useState(overview?.cafe.waCommunityUrl || '');
  const [logoUrl, setLogoUrl] = useState<string | null>(overview?.cafe.logoUrl || null);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(overview?.cafe.coverImageUrl || null);
  const [savingBrand, setSavingBrand] = useState(false);

  useEffect(() => {
    if (!overview) return;
    setName(overview.cafe.name || '');
    setTagline(overview.cafe.tagline || '');
    setCity(overview.cafe.city || '');
    setAccentColor(overview.cafe.accentColor || '#B58A42');
    setWaCommunityUrl(overview.cafe.waCommunityUrl || '');
    setLogoUrl(overview.cafe.logoUrl || null);
    setCoverImageUrl(overview.cafe.coverImageUrl || null);
  }, [
    overview?.cafe.id,
    overview?.cafe.name,
    overview?.cafe.tagline,
    overview?.cafe.city,
    overview?.cafe.accentColor,
    overview?.cafe.waCommunityUrl,
    overview?.cafe.logoUrl,
    overview?.cafe.coverImageUrl,
  ]);

  // --- Security / Staff state ---
  const [security, setSecurity] = useState<{
    slug: string;
    ownerEmail: string;
    staffPinVersion: number;
    staffCounterPath: string;
  } | null>(null);
  const [newStaffPin, setNewStaffPin] = useState('');
  const [verifyMode, setVerifyMode] = useState<'pin' | 'code'>('pin');
  const [currentPin, setCurrentPin] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [sandboxOtpHint, setSandboxOtpHint] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [newOwnerPin, setNewOwnerPin] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [secBusy, setSecBusy] = useState(false);
  const [copiedStaffLink, setCopiedStaffLink] = useState(false);

  // --- Billing state ---
  const [plans, setPlans] = useState<PlanConfig[]>([]);
  const [topups, setTopups] = useState<TopUpPack[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [outbox, setOutbox] = useState<OutboxRow[]>([]);
  const [upiId, setUpiId] = useState('tableback@upi');
  const [selectedTier, setSelectedTier] = useState<'test' | 'starter' | 'growth' | 'pro'>('growth');
  const [months, setMonths] = useState<1 | 3>(1);
  const [checkoutKind, setCheckoutKind] = useState<'plan' | 'topup'>('plan');
  const [selectedTopup, setSelectedTopup] = useState<'wa_250' | 'sms_500' | 'email_2000'>('wa_250');
  const [utr, setUtr] = useState('');
  const [billingBusy, setBillingBusy] = useState(false);

  const loadSecAndBilling = async () => {
    try {
      const [s, b, o] = await Promise.all([
        apiFetch<{ security: NonNullable<typeof security> }>('/api/owner/security', { scope: 'owner' }),
        apiFetch<{ plans: PlanConfig[]; topups: TopUpPack[]; payments: PaymentRow[]; upi: { upiId: string } }>(
          '/api/owner/billing',
          { scope: 'owner' }
        ),
        apiFetch<{ logs: OutboxRow[] }>('/api/owner/outbox', { scope: 'owner' }),
      ]);
      setSecurity(s.security);
      setOwnerEmail(s.security.ownerEmail || '');
      setNewSlug(s.security.slug || '');
      setPlans(b.plans || []);
      setTopups(b.topups || []);
      setPayments(b.payments || []);
      setUpiId(b.upi?.upiId || 'tableback@upi');
      setOutbox(o.logs || []);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    loadSecAndBilling();
  }, []);

  const uploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await compressImageFile(f, { maxWidth: 400, maxHeight: 400, quality: 0.88 });
      setLogoUrl(dataUrl);
      onFlash('Logo ready — click "Save Cafe Branding" below to publish.');
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Logo upload failed.', 'err');
    }
    e.target.value = '';
  };

  const uploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await compressImageFile(f, { maxWidth: 1280, maxHeight: 720, quality: 0.82, mimeType: 'image/jpeg' });
      setCoverImageUrl(dataUrl);
      onFlash('Cover photo ready — click "Save Cafe Branding" below to publish.');
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Cover upload failed.', 'err');
    }
    e.target.value = '';
  };

  const saveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      await apiFetch('/api/owner/profile', {
        method: 'PUT',
        scope: 'owner',
        body: JSON.stringify({
          name: name.trim(),
          tagline: tagline.trim(),
          city: city.trim(),
          accentColor,
          logoUrl: logoUrl ?? '',
          coverImageUrl: coverImageUrl ?? '',
          waCommunityUrl: waCommunityUrl.trim(),
        }),
      });
      onFlash('Cafe branding & photos published live!');
      onUpdated();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not save branding.', 'err');
    } finally {
      setSavingBrand(false);
    }
  };

  const rotateStaffPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecBusy(true);
    try {
      const res = await apiFetch<{ staffPinVersion: number }>('/api/owner/security/staff-pin', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({ newStaffPin }),
      });
      setNewStaffPin('');
      onFlash(`Staff PIN rotated (v${res.staffPinVersion}). All old staff devices were signed out immediately.`);
      loadSecAndBilling();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not update Staff PIN.', 'err');
    } finally {
      setSecBusy(false);
    }
  };

  const sendVerificationCode = async () => {
    setSendingCode(true);
    setSandboxOtpHint('');
    try {
      const res = await apiFetch<{ ok: boolean; emailStatus: string; sandboxCode?: string }>(
        '/api/owner/security/request-code',
        { method: 'POST', scope: 'owner', body: JSON.stringify({}) }
      );
      if (res.sandboxCode) {
        setSandboxOtpHint(res.sandboxCode);
        onFlash(`Dev mode verification code generated: ${res.sandboxCode}`);
      } else {
        onFlash('6-digit verification code sent to your owner email.');
      }
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Could not send verification code.', 'err');
    } finally {
      setSendingCode(false);
    }
  };

  const saveOwnerCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecBusy(true);
    try {
      const res = await apiFetch<{ slug: string; token: string }>('/api/owner/security/owner-credentials', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({
          ...(verifyMode === 'pin'
            ? { currentPin }
            : { verificationCode: verificationCode.trim() }),
          ...(newOwnerPin.trim() ? { newOwnerPin: newOwnerPin.trim() } : {}),
          ...(newSlug.trim() && newSlug.trim() !== security?.slug ? { newSlug: newSlug.trim() } : {}),
          ownerEmail: ownerEmail.trim(),
        }),
      });
      if (res.token) setToken('owner', res.token, res.slug, overview?.cafe.name);
      setCurrentPin('');
      setVerificationCode('');
      setSandboxOtpHint('');
      setNewOwnerPin('');
      onFlash('Owner credentials updated.');
      loadSecAndBilling();
      onUpdated();
    } catch (err) {
      onFlash(
        err instanceof ApiError
          ? err.message
          : verifyMode === 'pin'
            ? 'Verification failed — check current PIN.'
            : 'Verification failed — check 6-digit email code.',
        'err'
      );
    } finally {
      setSecBusy(false);
    }
  };

  // Billing calculations
  const mainPlans = plans.filter((p) => p.tier !== 'test');
  const testPlan = plans.find((p) => p.tier === 'test');
  const activePlan = plans.find((p) => p.tier === selectedTier);
  const activeTopup = topups.find((t) => t.id === selectedTopup);
  const baseAmt =
    checkoutKind === 'plan'
      ? (activePlan?.priceMonthlyInr || 1000) * months
      : activeTopup?.priceInr || 350;
  const setupFee = checkoutKind === 'plan' && months < 3 && selectedTier !== 'test' ? 750 : 0;
  const totalInr = baseAmt + setupFee;

  const triggerRazorpay = async () => {
    setBillingBusy(true);
    try {
      const payload =
        checkoutKind === 'plan'
          ? { kind: 'plan', planTier: selectedTier, months }
          : { kind: 'topup', topupPack: selectedTopup };
      const res = await apiFetch<{
        paymentId: string;
        invoiceNumber: string;
        amountInr: number;
        order: { orderId: string; amountPaise: number; currency: string; keyId?: string };
      }>('/api/owner/billing/razorpay/order', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify(payload),
      });

      if (!res.order.keyId) {
        onFlash(`Order ${res.invoiceNumber} created. Configure RAZORPAY_KEY_ID on server or use UPI below.`, 'err');
        return;
      }

      const rzpResult = await openRazorpayCheckout({
        keyId: res.order.keyId,
        orderId: res.order.orderId,
        amountPaise: res.order.amountPaise,
        currency: res.order.currency,
        cafeName: overview?.cafe.name || 'TableBack Cafe',
        description:
          checkoutKind === 'plan'
            ? `${activePlan?.name || selectedTier} Plan (${months}m)`
            : activeTopup?.label || 'Credit Top-Up',
        prefillEmail: security?.ownerEmail || undefined,
      });

      await apiFetch('/api/owner/billing/razorpay/verify', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({
          paymentId: res.paymentId,
          razorpayPaymentId: rzpResult.razorpay_payment_id,
          signature: rzpResult.razorpay_signature,
        }),
      });
      onFlash(`Payment verified! Your credits & plan are active now.`);
      await loadSecAndBilling();
      onUpdated();
    } catch (err) {
      onFlash(
        err instanceof Error ? err.message : 'Razorpay checkout unavailable — use manual UPI below.',
        'err'
      );
    } finally {
      setBillingBusy(false);
    }
  };

  const submitUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{12}$/.test(utr.trim())) {
      onFlash('Enter the exact 12-digit UPI UTR reference number.', 'err');
      return;
    }
    setBillingBusy(true);
    try {
      const payload =
        checkoutKind === 'plan'
          ? { kind: 'plan', planTier: selectedTier, months, utrNumber: utr.trim() }
          : { kind: 'topup', topupPack: selectedTopup, utrNumber: utr.trim() };
      await apiFetch('/api/owner/billing/upi-submit', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify(payload),
      });
      setUtr('');
      onFlash('UPI reference submitted! Your credits activate as soon as TableBack verifies the UTR.');
      await loadSecAndBilling();
      onUpdated();
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'UPI submission failed.', 'err');
    } finally {
      setBillingBusy(false);
    }
  };

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=TableBack&am=${totalInr}&cu=INR`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">Cafe Setup &amp; Billing</h1>
          <p className="mt-1 text-sm text-[#6B6056]">
            Upload your cafe logo &amp; photos, manage Staff Counter PINs, and renew plans or top-up credits.
          </p>
        </div>
        <div className="flex rounded-xl border border-[#E6DFD3] bg-white p-1 text-xs font-semibold">
          {[
            { id: 'branding', label: 'Branding & Photos', icon: Palette },
            { id: 'staff', label: 'Staff & Security', icon: ShieldCheck },
            { id: 'billing', label: 'Plans & Billing', icon: Receipt },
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

      {/* SUB 1: BRANDING & PHOTO UPLOADS */}
      {sub === 'branding' && (
        <form onSubmit={saveBranding} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div data-tour="branding-photos" className="tb-card space-y-5 p-6 lg:col-span-7">
            <h2 className="font-display text-xl font-semibold text-[#1F1A17]">Cafe Photos &amp; Identity</h2>
            <p className="text-xs text-[#6B6056]">
              These images appear immediately on your Guest QR Pass page, Counter Standee poster, and Staff Mode.
            </p>

            {/* Logo Upload */}
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
              {logoUrl ? (
                <img src={logoUrl} alt="Cafe logo" className="h-16 w-16 rounded-2xl border border-[#E6DFD3] bg-white object-cover" />
              ) : (
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl font-display text-xl font-semibold text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {(name || 'TB').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1F1A17]">Cafe Logo</p>
                <p className="text-xs text-[#6B6056]">Square PNG or JPG (auto-resized to crisp 400×400)</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]">
                    <ImagePlus className="h-3.5 w-3.5 text-[#B58A42]" />
                    {logoUrl ? 'Change Logo' : 'Upload Logo'}
                    <input type="file" accept="image/*" onChange={uploadLogo} className="hidden" />
                  </label>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl(null)}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#B24334] hover:bg-[#FAECEA]"
                    >
                      <X className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Cover Photo Upload */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">Cafe Ambience / Cover Photo</span>
              {coverImageUrl ? (
                <div className="relative overflow-hidden rounded-2xl border border-[#E6DFD3]">
                  <img src={coverImageUrl} alt="Cafe cover" className="h-44 w-full object-cover" />
                  <div className="absolute right-3 top-3 flex gap-2">
                    <label className="cursor-pointer rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#1F1A17] shadow-sm hover:bg-white">
                      Replace
                      <input type="file" accept="image/*" onChange={uploadCover} className="hidden" />
                    </label>
                    <button
                      type="button"
                      onClick={() => setCoverImageUrl(null)}
                      className="rounded-full bg-[#1F1A17]/80 px-3 py-1 text-xs font-semibold text-white hover:bg-[#1F1A17]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8CEBF] bg-[#FAF7F2] px-4 py-8 text-center transition hover:border-[#B58A42]">
                  <ImagePlus className="h-6 w-6 text-[#B58A42]" strokeWidth={1.75} />
                  <span className="mt-2 text-xs font-semibold text-[#1F1A17]">Upload cafe interior or coffee counter photo</span>
                  <span className="mt-0.5 text-[11px] text-[#6B6056]">Shown at the top of your guest pass &amp; printable standee</span>
                  <input type="file" accept="image/*" onChange={uploadCover} className="hidden" />
                </label>
              )}
            </div>

            {/* Quick stock cover presets */}
            <div>
              <p className="mb-1.5 text-[11px] font-medium text-[#6B6056]">Or pick a clean starter photo:</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Espresso Bar', url: '/images/hero-cafe-bg.jpg' },
                  { label: 'QR Counter', url: '/images/step-qr-scan.jpg' },
                  { label: 'Warm Studio', url: '/images/step-salon-retail.jpg' },
                ].map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setCoverImageUrl(preset.url)}
                    className={`overflow-hidden rounded-xl border text-left transition ${
                      coverImageUrl === preset.url ? 'border-[#B58A42] ring-2 ring-[#B58A42]/30' : 'border-[#E6DFD3]'
                    }`}
                  >
                    <img src={preset.url} alt={preset.label} className="h-14 w-full object-cover" />
                    <span className="block px-2 py-1 text-[11px] font-medium text-[#1F1A17]">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">Cafe name</span>
                <input className="tb-input" value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <div className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">City / Area</span>
                <CityAutocompleteInput value={city} onChange={setCity} required />
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#6B6056]">Short tagline</span>
              <input className="tb-input" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Small-batch espresso & artisanal bakes" />
            </label>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">Brand accent color</span>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccentColor(hex)}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      accentColor.toLowerCase() === hex.toLowerCase() ? 'scale-110 border-[#1F1A17]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Color ${hex}`}
                  />
                ))}
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded-lg border border-[#E6DFD3] bg-white p-0.5"
                />
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#6B6056]">WhatsApp Channel / Community link (optional)</span>
              <input
                className="tb-input"
                value={waCommunityUrl}
                onChange={(e) => setWaCommunityUrl(e.target.value)}
                placeholder="https://whatsapp.com/channel/..."
              />
            </label>

            <button type="submit" disabled={savingBrand} className="tb-btn-primary w-full py-3 text-sm">
              {savingBrand ? 'Publishing…' : 'Save Cafe Branding & Photos'}
            </button>
          </div>

          {/* Live Guest Header Preview */}
          <div className="lg:col-span-5">
            <div className="tb-card sticky top-6 overflow-hidden">
              <p className="border-b border-[#E6DFD3] bg-[#FAF7F2] px-5 py-3 text-xs font-semibold text-[#6B6056]">
                How guests see your QR page
              </p>
              {coverImageUrl && <img src={coverImageUrl} alt="" className="h-40 w-full object-cover" />}
              <div className="p-5">
                <div className="flex items-center gap-3">
                  {logoUrl ? (
                    <img src={logoUrl} alt="" className="h-12 w-12 rounded-xl border border-[#E6DFD3] object-cover" />
                  ) : (
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-xl font-display text-base font-semibold text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      {(name || 'TB').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-display text-xl font-semibold text-[#1F1A17]">{name || 'Your Cafe'}</p>
                    <p className="text-xs text-[#6B6056]">{city || 'City'} · {tagline || 'Specialty Coffee'}</p>
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-[#F7F1E3] p-4">
                  <p className="text-[11px] font-semibold text-[#966F2F]">Welcome reward</p>
                  <p className="font-display mt-0.5 text-lg font-semibold text-[#1F1A17]">
                    {overview?.cafe.welcome_offer_title || '20% OFF your next visit'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* SUB 2: STAFF COUNTER & OWNER SECURITY */}
      {sub === 'staff' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Staff Counter Mode */}
          <div data-tour="staff-counter-card" className="tb-card space-y-5 p-6">
            <div>
              <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-[#1F1A17]">
                <KeyRound className="h-5 w-5 text-[#B58A42]" strokeWidth={1.75} />
                Staff Counter Mode
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#6B6056]">
                Share this link with your billing staff. They can only scan &amp; redeem passes — billing, guest CSV, and owner settings stay strictly locked.
              </p>
            </div>

            {security && (
              <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
                <p className="text-[11px] font-medium text-[#6B6056]">Staff Counter URL</p>
                <p className="mt-0.5 truncate text-xs font-semibold text-[#1F1A17]">
                  {window.location.origin}{security.staffCounterPath}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(`${window.location.origin}${security.staffCounterPath}`).catch(() => {});
                      setCopiedStaffLink(true);
                      setTimeout(() => setCopiedStaffLink(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
                  >
                    {copiedStaffLink ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedStaffLink ? 'Copied' : 'Copy link'}
                  </button>
                  <a
                    href={security.staffCounterPath}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
                  >
                    Open Staff Counter
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}

            <form onSubmit={rotateStaffPin} className="space-y-3 border-t border-[#E6DFD3] pt-4">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">
                  Rotate Staff PIN (v{security?.staffPinVersion || 1})
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  className="tb-input tabular-nums"
                  placeholder="New 4–8 digit Staff PIN"
                  value={newStaffPin}
                  onChange={(e) => setNewStaffPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  required
                />
              </label>
              <button type="submit" disabled={secBusy} className="tb-btn-espresso w-full py-2.5 text-xs">
                Update Staff PIN &amp; Sign Out Old Devices
              </button>
            </form>
          </div>

          {/* Owner Credentials */}
          <form onSubmit={saveOwnerCreds} className="tb-card space-y-4 p-6">
            <div>
              <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-[#1F1A17]">
                <ShieldCheck className="h-5 w-5 text-[#2D6A4F]" strokeWidth={1.75} />
                Owner Login &amp; Recovery
              </h2>
              <p className="mt-1 text-xs text-[#6B6056]">
                Update your cafe handle, owner PIN, or reply-to recovery email.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3EEE5] p-1 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setVerifyMode('pin')}
                className={`rounded-lg py-2 transition ${verifyMode === 'pin' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'}`}
              >
                Verify with Current PIN
              </button>
              <button
                type="button"
                onClick={() => setVerifyMode('code')}
                className={`rounded-lg py-2 transition ${verifyMode === 'code' ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'}`}
              >
                Forgot PIN? Email Code
              </button>
            </div>

            {verifyMode === 'pin' ? (
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">Current Owner PIN (required to save) *</span>
                <input
                  type="password"
                  inputMode="numeric"
                  className="tb-input tabular-nums"
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  required
                />
              </label>
            ) : (
              <div className="space-y-2 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6B6056]">6-digit verification code</span>
                  <button
                    type="button"
                    disabled={sendingCode}
                    onClick={sendVerificationCode}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#966F2F] hover:border-[#B58A42]"
                  >
                    <Mail className="h-3 w-3" />
                    {sendingCode ? 'Sending…' : 'Send verification code'}
                  </button>
                </div>
                <input
                  inputMode="numeric"
                  className="tb-input tabular-nums tracking-[0.2em]"
                  placeholder="Enter 6-digit code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
                {sandboxOtpHint && (
                  <p className="text-[11px] text-[#2D6A4F]">
                    Dev helper code: <strong className="tabular-nums">{sandboxOtpHint}</strong>
                  </p>
                )}
              </div>
            )}
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#6B6056]">Owner Email (used as Reply-To on guest emails)</span>
              <input type="email" className="tb-input" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} placeholder="owner@yourcafe.in" />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">Cafe URL handle</span>
                <input
                  className="tb-input"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#6B6056]">New Owner PIN (optional)</span>
                <input
                  type="password"
                  inputMode="numeric"
                  className="tb-input tabular-nums"
                  placeholder="Leave blank to keep"
                  value={newOwnerPin}
                  onChange={(e) => setNewOwnerPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                />
              </label>
            </div>
            <button type="submit" disabled={secBusy} className="tb-btn-primary w-full py-3 text-sm">
              Save Owner Settings
            </button>
          </form>
        </div>
      )}

      {/* SUB 3: PLANS, TOP-UPS, RAZORPAY & UPI BILLING */}
      {sub === 'billing' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Plan / Top-Up Selector */}
            <div className="tb-card space-y-5 p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[#1F1A17]">
                  {checkoutKind === 'plan' ? 'Renew or switch monthly plan' : 'Buy instant credit top-up'}
                </h2>
                <div className="flex rounded-xl bg-[#F3EEE5] p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setCheckoutKind('plan')}
                    className={`rounded-lg px-3 py-1.5 ${checkoutKind === 'plan' ? 'bg-white text-[#1F1A17]' : 'text-[#6B6056]'}`}
                  >
                    Monthly Plans
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutKind('topup')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 ${checkoutKind === 'topup' ? 'bg-white text-[#1F1A17]' : 'text-[#6B6056]'}`}
                  >
                    <Zap className="h-3 w-3 text-[#B58A42]" /> Top-Up Packs
                  </button>
                </div>
              </div>

              {checkoutKind === 'plan' ? (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {mainPlans.map((p) => (
                      <button
                        key={p.tier}
                        type="button"
                        onClick={() => setSelectedTier(p.tier)}
                        className={`rounded-xl border p-4 text-left transition ${
                          selectedTier === p.tier
                            ? 'border-[#B58A42] bg-[#F7F1E3]'
                            : 'border-[#E6DFD3] bg-white hover:border-[#D8CEBF]'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#1F1A17]">{p.name}</p>
                        <p className="font-display tabular-nums mt-1 text-2xl font-semibold text-[#1F1A17]">
                          {formatInr(p.priceMonthlyInr)}
                        </p>
                        <p className="tabular-nums mt-1 text-[11px] text-[#6B6056]">
                          {p.waMarketingCap} WA Mkt · {p.waUtilityCap} Util · {p.emailCap} Email
                        </p>
                      </button>
                    ))}
                  </div>

                  {testPlan && (
                    <div className="flex items-center justify-between rounded-xl border border-dashed border-[#D8CEBF] bg-[#FAF7F2] px-4 py-2.5 text-xs">
                      <span className="text-[#6B6056]">
                        Testing live checkout? Try <strong>{testPlan.name} ({formatInr(testPlan.priceMonthlyInr)})</strong> with ₹0 setup fee.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTier('test');
                          setMonths(1);
                        }}
                        className={`rounded-lg px-3 py-1 font-semibold ${
                          selectedTier === 'test' ? 'bg-[#1F1A17] text-white' : 'border border-[#E6DFD3] bg-white text-[#1F1A17]'
                        }`}
                      >
                        {selectedTier === 'test' ? 'Selected' : 'Select ₹5'}
                      </button>
                    </div>
                  )}

                  {selectedTier !== 'test' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setMonths(1)}
                        className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
                          months === 1 ? 'border-[#1F1A17] bg-[#1F1A17] text-[#FAF7F2]' : 'border-[#E6DFD3] bg-white text-[#6B6056]'
                        }`}
                      >
                        1 month
                      </button>
                      <button
                        type="button"
                        onClick={() => setMonths(3)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold ${
                          months === 3 ? 'border-[#1F1A17] bg-[#1F1A17] text-[#FAF7F2]' : 'border-[#E6DFD3] bg-white text-[#6B6056]'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#B58A42]" strokeWidth={1.75} />
                        3 months (₹750 setup waived)
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {topups.map((pack) => (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setSelectedTopup(pack.id)}
                      className={`rounded-xl border p-4 text-left transition ${
                        selectedTopup === pack.id
                          ? 'border-[#B58A42] bg-[#F7F1E3]'
                          : 'border-[#E6DFD3] bg-white hover:border-[#D8CEBF]'
                      }`}
                    >
                      <p className="text-xs font-semibold uppercase text-[#966F2F]">{pack.channel}</p>
                      <p className="mt-1 text-sm font-semibold text-[#1F1A17]">{pack.label}</p>
                      <p className="font-display tabular-nums mt-2 text-2xl font-semibold text-[#1F1A17]">
                        {formatInr(pack.priceInr)}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#E6DFD3] pt-4 text-sm">
                <span className="text-[#6B6056]">
                  Total ({formatInr(baseAmt)} {setupFee > 0 ? `+ ${formatInr(setupFee)} one-time setup` : '· no setup fee'})
                </span>
                <span className="font-display tabular-nums text-2xl font-semibold text-[#1F1A17]">
                  {formatInr(totalInr)}
                </span>
              </div>

              <button
                type="button"
                disabled={billingBusy}
                onClick={triggerRazorpay}
                className="tb-btn-primary w-full py-3 text-sm"
              >
                {billingBusy ? 'Opening Checkout…' : `Pay ${formatInr(totalInr)} online via Razorpay`}
              </button>
            </div>

            {/* Manual UPI with Live QR */}
            <form onSubmit={submitUpi} className="tb-card flex flex-col justify-between p-6 lg:col-span-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1F1A17]">Or pay via UPI</h2>
                <p className="mt-1 text-xs text-[#6B6056]">
                  Scan the UPI QR or send <strong>{formatInr(totalInr)}</strong> to <strong>{upiId}</strong>, then enter your 12-digit UTR number.
                </p>
                <div className="mt-4 flex items-center gap-4 rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5">
                  <div className="rounded-xl bg-white p-2">
                    <QRCodeSVG value={upiDeepLink} size={86} fgColor="#1F1A17" />
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="text-[#6B6056]">UPI ID</p>
                    <p className="truncate font-semibold text-[#1F1A17]">{upiId}</p>
                    <p className="tabular-nums mt-1 font-semibold text-[#2D6A4F]">{formatInr(totalInr)}</p>
                  </div>
                </div>
                <label className="mt-4 block">
                  <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">12-digit UPI UTR Reference</span>
                  <input
                    className="tb-input tabular-nums"
                    placeholder="432109876543"
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    required
                  />
                </label>
              </div>
              <button type="submit" disabled={billingBusy} className="tb-btn-espresso mt-4 w-full py-3 text-sm">
                {billingBusy ? 'Submitting…' : 'Submit UTR for verification'}
              </button>
            </form>
          </div>

          {/* Invoice History */}
          <div className="tb-card overflow-hidden">
            <div className="border-b border-[#E6DFD3] px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Invoice &amp; Payment History</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                    <th className="px-5 py-2.5 font-medium">Invoice</th>
                    <th className="px-5 py-2.5 font-medium">Item</th>
                    <th className="px-5 py-2.5 font-medium">Amount</th>
                    <th className="px-5 py-2.5 font-medium">Method</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD3]">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-[#6B6056]">No payments yet.</td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id}>
                        <td className="tabular-nums px-5 py-3 font-medium text-[#1F1A17]">{p.invoiceNumber}</td>
                        <td className="px-5 py-3 text-[#6B6056]">
                          {p.kind === 'topup' ? `Top-Up (${p.topupPack})` : `${p.planTier} (${p.months}m)`}
                        </td>
                        <td className="tabular-nums px-5 py-3 font-semibold text-[#1F1A17]">{formatInr(p.amountInr)}</td>
                        <td className="px-5 py-3 text-[#6B6056]">{p.method}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-medium ${
                              p.status === 'PAID' || p.status === 'APPROVED'
                                ? 'bg-[#EAF3EE] text-[#2D6A4F]'
                                : p.status === 'REJECTED'
                                  ? 'bg-[#FAECEA] text-[#B24334]'
                                  : 'bg-[#FBF2E6] text-[#B26A27]'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="tabular-nums px-5 py-3 text-[#6B6056]">{formatShortDate(p.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Transparent Delivery Log */}
          <div className="tb-card overflow-hidden">
            <div className="border-b border-[#E6DFD3] px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Recent Message Delivery Log</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                    <th className="px-5 py-2.5 font-medium">Channel</th>
                    <th className="px-5 py-2.5 font-medium">Recipient</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 font-medium">Detail</th>
                    <th className="px-5 py-2.5 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD3]">
                  {outbox.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#6B6056]">No outbound messages yet.</td>
                    </tr>
                  ) : (
                    outbox.slice(0, 20).map((m) => (
                      <tr key={m.id}>
                        <td className="px-5 py-3 uppercase text-[#6B6056]">{m.channel}</td>
                        <td className="tabular-nums px-5 py-3 text-[#1F1A17]">{m.recipient}</td>
                        <td className="px-5 py-3 font-medium text-[#1F1A17]">{m.status}</td>
                        <td className="max-w-xs truncate px-5 py-3 text-[#6B6056]">{m.reason || '—'}</td>
                        <td className="tabular-nums px-5 py-3 text-[#6B6056]">{formatShortDate(m.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

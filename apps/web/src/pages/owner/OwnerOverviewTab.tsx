import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ScanLine,
  Calendar,
  ExternalLink,
  CheckCircle2,
  Circle,
  QrCode,
  Sparkles,
  ArrowRight,
  Gift,
  TrendingUp,
  Cake,
  Receipt,
  Copy,
  Check,
  Award,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, formatShortDate } from '../../lib/api';
import type { DashTab, OverviewResponse } from './types';

function nextMonthResetLabel(): string {
  const d = new Date();
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  return next.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

interface OwnerOverviewTabProps {
  overview: OverviewResponse | null;
  range: '7' | '30' | '90';
  onRangeChange: (r: '7' | '30' | '90') => void;
  onNavigate: (tab: DashTab, sub?: string) => void;
  onOpenGuide: () => void;
  onFlash: (msg: string, type?: 'ok' | 'err') => void;
}

export const OwnerOverviewTab: React.FC<OwnerOverviewTabProps> = ({
  overview,
  range,
  onRangeChange,
  onNavigate,
  onOpenGuide,
  onFlash,
}) => {
  const [dryRunResult, setDryRunResult] = useState<{
    eligibleCount: number;
    sendDateIST: string;
    items?: Array<{ customerName: string; campaignKey: string; channel: string }>;
  } | null>(null);
  const [dryRunBusy, setDryRunBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [winReport, setWinReport] = useState<{
    month: string;
    newGuests: number;
    couponsRedeemed: number;
    repeatRevenueInr: number;
    planCostInr: number;
    roiMultiple: number;
    nextMonthBirthdays: number;
    messagesSent: number;
  } | null>(null);

  useEffect(() => {
    if (!overview?.cafe.id) return;
    apiFetch<{ report: NonNullable<typeof winReport> }>('/api/owner/win-report', { scope: 'owner' })
      .then((res) => setWinReport(res.report))
      .catch(() => {});
  }, [overview?.cafe.id, overview?.kpis.redeemedCount]);

  const copyValue = async (key: string, value: string, label: string) => {
    await navigator.clipboard.writeText(value).catch(() => {});
    setCopiedKey(key);
    onFlash(`Copied ${label}.`);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  if (!overview) {
    return (
      <div className="space-y-5">
        <div className="h-24 animate-pulse rounded-2xl bg-[#F3EEE5]" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#F3EEE5]" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-[#F3EEE5]" />
      </div>
    );
  }

  const { cafe, kpis, credits } = overview;
  const resetDate = nextMonthResetLabel();

  const hasPhotos = Boolean(cafe.logoUrl || cafe.coverImageUrl);
  const hasGuests = kpis.totalGuests > 0;
  const hasRedemptions = kpis.redeemedCount > 0;
  const setupDoneCount = [hasPhotos, hasGuests, hasRedemptions].filter(Boolean).length;

  const quotaBars = [
    {
      label: 'WhatsApp Campaigns & Birthdays',
      hint: 'Promotional offers, festival greetings & birthday invites',
      remaining: credits?.waMarketingRemaining ?? 0,
      cap: Math.max(1, credits?.waMarketingCap ?? 250, (credits?.waMarketingRemaining ?? 0) + (credits?.waMarketingUsed ?? 0)),
      rawCap: Math.max(credits?.waMarketingCap ?? 0, (credits?.waMarketingRemaining ?? 0) + (credits?.waMarketingUsed ?? 0)),
    },
    {
      label: 'WhatsApp Pass Receipts',
      hint: 'Instant Meta Cloud pass confirmations sent after table scans',
      remaining: credits?.waUtilityRemaining ?? 0,
      cap: Math.max(1, credits?.waUtilityCap ?? 500, (credits?.waUtilityRemaining ?? 0) + (credits?.waUtilityUsed ?? 0)),
      rawCap: Math.max(credits?.waUtilityCap ?? 0, (credits?.waUtilityRemaining ?? 0) + (credits?.waUtilityUsed ?? 0)),
    },
  ];
  const apiLocked = Boolean(overview.quota.apiLocked || cafe.waApiLocked);
  const apiLockReason = overview.quota.apiLockReason || cafe.waApiLockReason;
  const burstLimit = overview.quota.hourlyBurstLimit ?? cafe.hourlyWaLimit ?? 60;

  const runDryRun = async () => {
    setDryRunBusy(true);
    try {
      const res = await apiFetch<{
        eligibleCount: number;
        sendDateIST: string;
        items: Array<{ customerName: string; campaignKey: string; channel: string }>;
      }>('/api/owner/automations/dry-run', { method: 'POST', scope: 'owner', body: JSON.stringify({}) });
      setDryRunResult(res);
    } catch (err) {
      onFlash(err instanceof ApiError ? err.message : 'Preview failed.', 'err');
    } finally {
      setDryRunBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cafe Identity Hero Header */}
      <div className="tb-card overflow-hidden">
        {cafe.coverImageUrl && (
          <div className="relative h-28 w-full overflow-hidden border-b border-[#E6DFD3] bg-[#F3EEE5] sm:h-36">
            <img
              src={cafe.coverImageUrl}
              alt={`${cafe.name} cover`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1F1A17]/55 via-[#1F1A17]/10 to-transparent" />
            <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between text-white">
              <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#1F1A17] backdrop-blur-sm">
                Active Offer: {cafe.welcome_offer_title}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('settings', 'branding')}
                className="rounded-full bg-[#1F1A17]/75 px-3 py-1 text-[11px] font-medium text-white transition hover:bg-[#1F1A17]"
              >
                Edit photos
              </button>
            </div>
          </div>
        )}
        <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4">
            {cafe.logoUrl ? (
              <img
                src={cafe.logoUrl}
                alt={cafe.name}
                className="h-14 w-14 shrink-0 rounded-2xl border border-[#E6DFD3] bg-white object-cover"
              />
            ) : (
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-semibold text-white"
                style={{ backgroundColor: cafe.accentColor || '#1F1A17' }}
              >
                {cafe.logoInitials || cafe.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display truncate text-2xl font-semibold tracking-tight text-[#1F1A17] sm:text-3xl">
                  {cafe.name}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                    overview.quota.isExpired
                      ? 'bg-[#FAECEA] text-[#B24334]'
                      : 'bg-[#EAF3EE] text-[#2D6A4F]'
                  }`}
                >
                  {overview.quota.isExpired
                    ? 'Plan Expired'
                    : `${cafe.plan_tier} · ${overview.quota.daysUntilExpiry}d left`}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#6B6056]">
                {cafe.city} · {cafe.tagline && cafe.tagline.toLowerCase() !== cafe.city.toLowerCase() ? cafe.tagline : 'QR Loyalty active'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#B58A42]/35 bg-[#F7F1E3] px-3.5 py-2.5 text-xs font-semibold text-[#966F2F] transition hover:border-[#B58A42]"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              Interactive Tour
            </button>
            <a
              href={`/q/${cafe.slug}`}
              target="_blank"
              rel="noreferrer"
              data-tour="owner-guest-link"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-4 py-2.5 text-xs font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
            >
              Guest QR page
              <ExternalLink className="h-3.5 w-3.5 text-[#6B6056]" strokeWidth={1.75} />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('redeem')}
              className="tb-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
            >
              <ScanLine className="h-4 w-4" strokeWidth={1.75} />
              Redeem a Pass
            </button>
          </div>
        </div>
      </div>

      {/* API Lock / Global Pause Warning Banner */}
      {apiLocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B24334]/35 bg-[#FAECEA] px-5 py-4 text-sm text-[#B24334]">
          <div>
            <p className="font-semibold">WhatsApp API Restricted — Action Required</p>
            <p className="mt-0.5 text-xs">
              {apiLockReason === 'QUOTA_EXHAUSTED'
                ? 'Your monthly WhatsApp message cap has been reached. Outbound messaging is paused to prevent overages — buy a top-up pack to unlock instantly.'
                : `Outbound WhatsApp sends are currently locked (${apiLockReason || 'admin restriction'}). Contact support or top up to resume.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings', 'billing')}
            className="shrink-0 rounded-xl bg-[#B24334] px-4 py-2 text-xs font-semibold text-white hover:bg-[#913529]"
          >
            Unlock with Top-Up
          </button>
        </div>
      )}

      {/* Quick-Copy Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'handle', label: `Handle: ${cafe.slug}`, value: cafe.slug, toast: 'cafe handle' },
          {
            key: 'qr',
            label: `Guest QR: /q/${cafe.slug}`,
            value: `${window.location.origin}/q/${cafe.slug}`,
            toast: 'guest QR link',
          },
          {
            key: 'staff',
            label: `Staff Counter: /c/${cafe.slug}/cashier`,
            value: `${window.location.origin}/c/${cafe.slug}/cashier`,
            toast: 'staff counter link',
          },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => copyValue(item.key, item.value, item.toast)}
            className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
          >
            <span className="truncate">{item.label}</span>
            {copiedKey === item.key ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" strokeWidth={2} />
            ) : (
              <Copy className="h-3.5 w-3.5 shrink-0 text-[#6B6056]" strokeWidth={1.75} />
            )}
          </button>
        ))}
      </div>

      {/* Quick-Start Launch Checklist (crystal clear for any new owner!) */}
      {setupDoneCount < 3 && (
        <div className="rounded-2xl border border-[#B58A42]/35 bg-[#F7F1E3]/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#966F2F]">
                Launch Checklist ({setupDoneCount} of 3 ready)
              </p>
              <h2 className="font-display mt-0.5 text-lg font-semibold text-[#1F1A17]">
                Get your cafe counter running in 2 minutes
              </h2>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                done: hasPhotos,
                title: '1. Add cafe logo & photo',
                desc: 'Guests see your branding when they scan your table QR.',
                cta: 'Upload photos',
                action: () => onNavigate('settings', 'branding'),
              },
              {
                done: hasGuests,
                title: '2. Print your QR standee',
                desc: 'Put your standee at tables or billing so guests collect passes.',
                cta: 'Open QR Studio',
                action: () => onNavigate('qr'),
              },
              {
                done: hasRedemptions,
                title: '3. Redeem your first pass',
                desc: 'Scan a guest code at billing to track real repeat revenue.',
                cta: 'Open Redeem Desk',
                action: () => onNavigate('redeem'),
              },
            ].map((step) => (
              <div
                key={step.title}
                className="flex flex-col justify-between rounded-xl border border-[#E6DFD3] bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2D6A4F]" strokeWidth={2} />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-[#B58A42]" strokeWidth={1.75} />
                    )}
                    <p className="text-sm font-semibold text-[#1F1A17]">{step.title}</p>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6B6056]">{step.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={step.action}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#966F2F] hover:underline"
                >
                  {step.done ? 'View' : step.cta}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4 Crisp Business KPIs */}
      <div data-tour="owner-kpis" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="tb-card p-5">
          <p className="text-xs font-medium text-[#6B6056]">Today’s QR signups</p>
          <p className="font-display tabular-nums mt-2 text-3xl font-semibold text-[#1F1A17] sm:text-4xl">
            {kpis.todayScans.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-[#6B6056]">
            {kpis.tableScansThisWeek.toLocaleString('en-IN')} total table scans
          </p>
        </div>
        <div className="tb-card p-5">
          <p className="text-xs font-medium text-[#6B6056]">Redeemed this month</p>
          <p className="font-display tabular-nums mt-2 text-3xl font-semibold text-[#1F1A17] sm:text-4xl">
            {kpis.redeemedThisMonth.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-[#2D6A4F]">
            {kpis.redeemedCount.toLocaleString('en-IN')} lifetime redemptions
          </p>
        </div>
        <div className="tb-card p-5">
          <p className="text-xs font-medium text-[#6B6056]">Tracked repeat revenue</p>
          <p className="font-display tabular-nums mt-2 text-3xl font-semibold text-[#2D6A4F] sm:text-4xl">
            {formatInr(kpis.repeatRevenueInr)}
          </p>
          <p className="mt-1 text-[11px] text-[#6B6056]">From redeemed guest bills</p>
        </div>
        <div className="tb-card p-5">
          <p className="text-xs font-medium text-[#6B6056]">Opted-in guest list</p>
          <p className="font-display tabular-nums mt-2 text-3xl font-semibold text-[#1F1A17] sm:text-4xl">
            {kpis.optedInGuests.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-[#6B6056]">
            of {kpis.totalGuests.toLocaleString('en-IN')} total guests
          </p>
        </div>
      </div>

      {/* This Month's ROI Summary Card */}
      {winReport && (
        <div className="rounded-2xl border border-[#B58A42]/35 bg-[#1F1A17] p-5 text-[#FAF7F2] sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B58A42]/20 text-[#E5C687]">
                <Award className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#E5C687]">
                  This Month’s ROI Summary · {winReport.month}
                </p>
                <p className="font-display mt-0.5 text-xl font-semibold text-[#FAF7F2] sm:text-2xl">
                  <span className="tabular-nums">{formatInr(winReport.repeatRevenueInr)}</span> repeat revenue vs{' '}
                  <span className="tabular-nums text-[#D8CEBF]">{formatInr(winReport.planCostInr)}</span> plan cost
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="tabular-nums rounded-full bg-[#B58A42] px-3.5 py-1.5 text-sm font-bold text-white">
                {winReport.roiMultiple.toFixed(1)}&times; ROI
              </span>
              <div className="text-right text-xs text-[#D8CEBF]">
                <p className="tabular-nums font-semibold text-[#FAF7F2]">+{winReport.newGuests} new guests</p>
                <p className="tabular-nums">{winReport.nextMonthBirthdays} birthdays next mo</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Analytics + Message Credits Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Scans vs Redemptions Real Trend Chart */}
        <div className="tb-card p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#1F1A17]">
                <TrendingUp className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
                Guest Signups vs Redemptions
              </h2>
              <p className="text-xs text-[#6B6056]">Real counter activity from your cafe database</p>
            </div>
            <div className="flex rounded-xl bg-[#F3EEE5] p-0.5 text-xs">
              {(['7', '30', '90'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onRangeChange(r)}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    range === r ? 'bg-white text-[#1F1A17] shadow-sm' : 'text-[#6B6056]'
                  }`}
                >
                  {r}d
                </button>
              ))}
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview.series || []} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="tbScans" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B58A42" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#B58A42" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="tbRedeem" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2D6A4F" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2D6A4F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE6DC" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B6056' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B6056' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: '#FFFFFF',
                    border: '1px solid #E6DFD3',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="scans" name="New Guests" stroke="#B58A42" strokeWidth={2} fill="url(#tbScans)" />
                <Area type="monotone" dataKey="redemptions" name="Redemptions" stroke="#2D6A4F" strokeWidth={2} fill="url(#tbRedeem)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Plain-English Prepaid Message Credits */}
        <div className="tb-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#1F1A17]">Meta WhatsApp credits</h2>
              <span className="text-[11px] text-[#6B6056]">Resets {resetDate}</span>
            </div>
            <div className="mt-4 space-y-4">
              {quotaBars.map((q) => {
                const pct = q.rawCap > 0 ? Math.min(100, Math.round((q.remaining / q.cap) * 100)) : 0;
                const low = q.rawCap > 0 && pct <= 20;
                return (
                  <div key={q.label}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1F1A17]">{q.label}</span>
                      <span className={`tabular-nums text-xs font-semibold ${low ? 'text-[#B26A27]' : 'text-[#6B6056]'}`}>
                        {`${q.remaining.toLocaleString('en-IN')} / ${q.rawCap.toLocaleString('en-IN')}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B6056]">{q.hint}</p>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F3EEE5]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          low ? 'bg-[#B26A27]' : 'bg-[#2D6A4F]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#1F1A17]">Meta Cloud API</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${apiLocked ? 'bg-[#FAECEA] text-[#B24334]' : 'bg-[#EAF3EE] text-[#2D6A4F]'}`}>
                  {apiLocked ? 'Locked' : overview.waStatus?.mode === 'embedded_signup' ? 'Connected' : 'Managed Line'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6B6056]">
                Burst safety shield: <strong className="tabular-nums text-[#1F1A17]">{burstLimit}/hr</strong>
                {overview.waStatus?.displayPhone ? ` · ${overview.waStatus.displayPhone}` : ''}
                {overview.waStatus?.qualityRating ? ` · Quality: ${overview.waStatus.qualityRating}` : ''}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('settings', 'whatsapp')}
                className="mt-2 inline-block text-[11px] font-semibold text-[#966F2F] hover:underline"
              >
                Manage Meta WhatsApp connection →
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#E6DFD3] pt-4">
            <button
              type="button"
              onClick={() => onNavigate('marketing', 'campaigns')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F1A17] hover:text-[#966F2F]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B58A42]" strokeWidth={1.75} />
              Send a campaign
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings', 'billing')}
              className="text-xs font-semibold text-[#966F2F] hover:underline"
            >
              Top-ups &amp; Plan →
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Operational Strip: Upcoming Birthdays + Recent Redemptions + Quick QR */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upcoming Birthdays */}
        <div className="tb-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display flex items-center gap-2 text-base font-semibold text-[#1F1A17]">
              <Cake className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
              Upcoming Birthdays (Next 10 days)
            </h3>
            <button
              type="button"
              disabled={dryRunBusy}
              onClick={runDryRun}
              className="rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#1F1A17] hover:border-[#B58A42]"
            >
              {dryRunBusy ? 'Checking…' : 'Dry-run today'}
            </button>
          </div>

          {dryRunResult && (
            <div className="mt-3 rounded-xl border border-[#2D6A4F]/25 bg-[#EAF3EE] px-3 py-2 text-xs text-[#2D6A4F]">
              Scheduled for {dryRunResult.sendDateIST}:{' '}
              <strong>{dryRunResult.eligibleCount}</strong> automated message(s) queued.
            </div>
          )}

          <div className="mt-3 divide-y divide-[#E6DFD3]">
            {overview.upcomingBirthdays.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#6B6056]">
                No guest birthdays in the next 10 days.
              </p>
            ) : (
              overview.upcomingBirthdays.slice(0, 5).map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#1F1A17]">{b.name}</p>
                    <p className="tabular-nums text-[#6B6056]">+91 {b.phone} · {b.couponCode}</p>
                  </div>
                  <span className="rounded-full bg-[#F7F1E3] px-2.5 py-0.5 font-semibold text-[#966F2F]">
                    {b.daysAway === 0 ? 'Today!' : `In ${b.daysAway}d`}
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-[#E6DFD3] pt-3 text-xs">
            <span className="text-[#6B6056]">
              <Calendar className="mr-1 inline h-3.5 w-3.5 text-[#B58A42]" strokeWidth={1.75} />
              Auto-wishes run daily
            </span>
            <button
              type="button"
              onClick={() => onNavigate('marketing', 'automations')}
              className="font-semibold text-[#966F2F] hover:underline"
            >
              Edit wishes
            </button>
          </div>
        </div>

        {/* Recent Counter Redemptions */}
        <div className="tb-card p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display flex items-center gap-2 text-base font-semibold text-[#1F1A17]">
              <Receipt className="h-4 w-4 text-[#2D6A4F]" strokeWidth={1.75} />
              Recent Redemptions
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="text-xs font-semibold text-[#966F2F] hover:underline"
            >
              All guests
            </button>
          </div>
          <div className="mt-3 divide-y divide-[#E6DFD3]">
            {overview.recentRedemptions.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#6B6056]">
                No passes redeemed yet.
              </p>
            ) : (
              overview.recentRedemptions.slice(0, 5).map((r, i) => (
                <div key={`${r.couponCode}-${i}`} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1F1A17]">{r.customerName}</p>
                    <p className="tabular-nums text-[#6B6056]">
                      {r.couponCode} · {formatShortDate(r.createdAt)}
                    </p>
                  </div>
                  <span className="tabular-nums font-semibold text-[#2D6A4F]">
                    {formatInr(r.billAmount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Shortcuts Card */}
        <div className="tb-card flex flex-col justify-between p-5 lg:col-span-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#1F1A17]">Quick actions</h3>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('qr')}
                className="flex w-full items-center justify-between rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
              >
                <span className="flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
                  Print Table QR Standee
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#6B6056]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('marketing', 'offers')}
                className="flex w-full items-center justify-between rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
              >
                <span className="flex items-center gap-2">
                  <Gift className="h-4 w-4 text-[#B58A42]" strokeWidth={1.75} />
                  Edit Welcome Offer
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#6B6056]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings', 'staff')}
                className="flex w-full items-center justify-between rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
              >
                <span className="flex items-center gap-2">
                  <ScanLine className="h-4 w-4 text-[#2D6A4F]" strokeWidth={1.75} />
                  Staff Counter Link &amp; PIN
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#6B6056]" />
              </button>
            </div>
          </div>

          {overview.topTables.length > 0 && (
            <div className="mt-4 border-t border-[#E6DFD3] pt-3">
              <p className="text-[11px] font-medium text-[#6B6056]">Top scanning table</p>
              <p className="mt-0.5 text-xs font-semibold text-[#1F1A17]">
                {overview.topTables[0].label} ({overview.topTables[0].code}) —{' '}
                <span className="tabular-nums text-[#966F2F]">{overview.topTables[0].scans} scans</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

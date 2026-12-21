import React, { useState } from 'react';
import { X, Check, ArrowRight, Sparkles, Copy } from 'lucide-react';
import { formatInr } from '../lib/api';

interface OfferPlanModalProps {
  open: boolean;
  onClose: () => void;
  contextLabel?: string;
}

type Tier = 'starter' | 'growth' | 'pro';
type TopUpKey = 'wa_250' | 'sms_500' | 'email_2000';

const PLAN_OPTIONS: Array<{
  id: Tier;
  name: string;
  price: number;
  summary: string;
  recommended?: boolean;
  highlights: string[];
}> = [
  {
    id: 'starter',
    name: 'Starter',
    price: 500,
    summary: 'For local businesses starting QR loyalty',
    highlights: ['500 emails/mo', 'Free WA Community + wa.me', '1-tap SIM SMS queue'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 1000,
    recommended: true,
    summary: 'Best balance of automation & WhatsApp',
    highlights: ['2,000 emails/mo', '150 WhatsApp API DMs/mo', 'Stamp Card + Win-Back'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 2000,
    summary: 'Full multi-channel reach & analytics',
    highlights: ['5,000 emails/mo', '800 WhatsApp API DMs/mo', '1,000 Bulk DLT SMS/mo'],
  },
];

const ADDONS: Array<{ id: TopUpKey; label: string; price: number }> = [
  { id: 'wa_250', label: '+250 WhatsApp DMs', price: 350 },
  { id: 'sms_500', label: '+500 DLT SMS', price: 220 },
  { id: 'email_2000', label: '+2,000 Emails', price: 99 },
];

export const OfferPlanModal: React.FC<OfferPlanModalProps> = ({ open, onClose, contextLabel = 'Business Growth Plan' }) => {
  const [tier, setTier] = useState<Tier>('growth');
  const [months, setMonths] = useState<1 | 3>(3);
  const [selectedAddons, setSelectedAddons] = useState<TopUpKey[]>([]);
  const [copied, setCopied] = useState(false);
  const [businessHandle, setBusinessHandle] = useState('');
  const [showHandleInput, setShowHandleInput] = useState(false);

  if (!open) return null;

  const plan = PLAN_OPTIONS.find((p) => p.id === tier)!;
  const baseTotal = plan.price * months;
  const setupFee = months === 3 ? 0 : 750;
  const addonTotal = selectedAddons.reduce((sum, id) => sum + (ADDONS.find((a) => a.id === id)?.price || 0), 0);
  const grandTotal = baseTotal + setupFee + addonTotal;

  const toggleAddon = (id: TopUpKey) => {
    setSelectedAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCopySummary = async () => {
    const addonNames = selectedAddons.map((id) => ADDONS.find((a) => a.id === id)?.label).filter(Boolean).join(', ');
    const summary = `TableBack ${plan.name} (${months} mo) — Base: ${formatInr(baseTotal)}${setupFee ? ` + Setup: ${formatInr(setupFee)}` : ' (₹750 setup waived!)'}${addonNames ? ` + Add-ons: ${addonNames} (${formatInr(addonTotal)})` : ''} => Collective Total: ${formatInr(grandTotal)}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Nano Banana Hero Banner */}
        <div className="relative h-36 w-full shrink-0 overflow-hidden bg-[#111315] sm:h-40">
          <img
            src="/images/offer-banner.jpg"
            alt="Specialty coffee bar"
            className="h-full w-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111315]/90 via-[#111315]/45 to-transparent" />
          <button
            onClick={onClose}
            className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white transition hover:bg-black/70"
            aria-label="Close offer card"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-2 text-white">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 backdrop-blur-sm">
                <Sparkles className="h-3 w-3" />
                {contextLabel} · Save ₹750 on 3-Month Prepay
              </div>
              <h2 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                Choose your plan &amp; pay collectively
              </h2>
            </div>
          </div>
        </div>

        {/* Scrollable Selection Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Duration Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <span className="text-xs font-medium text-muted">Billing duration</span>
            <div className="inline-flex rounded-lg border border-border bg-canvas p-1 text-xs">
              <button
                type="button"
                onClick={() => setMonths(1)}
                className={`rounded-md px-3.5 py-1.5 font-medium transition ${
                  months === 1 ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                1 Month (+₹750 setup)
              </button>
              <button
                type="button"
                onClick={() => setMonths(3)}
                className={`rounded-md px-3.5 py-1.5 font-semibold transition ${
                  months === 3 ? 'bg-pine text-white shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                3 Months · Setup Waived
              </button>
            </div>
          </div>

          {/* 3 Plan Cards */}
          <div className="grid gap-3.5 sm:grid-cols-3">
            {PLAN_OPTIONS.map((p) => {
              const selected = tier === p.id;
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setTier(p.id)}
                  className={`flex flex-col rounded-lg border p-4 text-left transition ${
                    selected
                      ? 'border-pine bg-pine-soft/45 ring-1 ring-pine'
                      : 'border-border bg-surface hover:border-ink/30'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-sm font-semibold text-ink">{p.name}</span>
                    {p.recommended && (
                      <span className="rounded bg-pine px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        Best
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-semibold tabular-nums text-ink">{formatInr(p.price)}</span>
                    <span className="text-xs text-muted">/mo</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-muted">{p.summary}</p>
                  <ul className="mt-3 space-y-1.5 border-t border-border/70 pt-3 text-[11px] text-ink">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 shrink-0 text-pine" strokeWidth={2.2} />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          {/* Optional Stackable Add-ons */}
          <div>
            <div className="mb-2 text-xs font-medium text-muted">Optional prepaid top-up packs (add to collective bill)</div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {ADDONS.map((a) => {
                const on = selectedAddons.includes(a.id);
                return (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() => toggleAddon(a.id)}
                    className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs transition ${
                      on ? 'border-pine bg-pine-soft/50 text-ink font-semibold' : 'border-border bg-canvas text-muted hover:text-ink'
                    }`}
                  >
                    <span>{a.label}</span>
                    <span className="font-mono font-semibold text-pine">+{formatInr(a.price)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Collective Checkout Footer */}
        <div className="space-y-3 border-t border-border bg-canvas px-5 py-4 sm:px-6">
          {showHandleInput && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-2.5">
              <input
                value={businessHandle}
                onChange={(e) => setBusinessHandle(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="Enter your business handle (e.g. brewbean)"
                className="min-w-0 flex-1 rounded-md border border-border bg-canvas px-3 py-2 font-mono text-xs text-ink outline-none focus:border-pine"
              />
              <button
                type="button"
                onClick={() => {
                  const target = businessHandle.trim() || 'brewbean';
                  onClose();
                  window.location.href = `/c/${target}/owner`;
                }}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-pine px-4 text-xs font-semibold text-white hover:bg-pine-hover"
              >
                Open Checkout <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] text-muted">
                Collective Total · {plan.name} ({months} mo){addonTotal > 0 ? ` + Add-ons` : ''}
                {setupFee === 0 ? ' · ₹750 setup waived' : ` + ₹750 setup`}
              </div>
              <div className="text-2xl font-semibold tabular-nums text-ink">{formatInr(grandTotal)}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 text-xs font-medium text-ink hover:border-ink/40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-pine" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied quote' : 'Copy quote'}
              </button>
              <button
                type="button"
                onClick={() => setShowHandleInput((v) => !v)}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-pine px-5 text-xs font-semibold text-white transition hover:bg-pine-hover"
              >
                Proceed to Pay
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

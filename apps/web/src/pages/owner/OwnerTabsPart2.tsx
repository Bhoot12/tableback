import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail, MessageSquare, Smartphone, ShieldCheck, QrCode, Search, Download, Play } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiFetch, ApiError, formatInr, getToken } from '../../lib/api';

export const AutomationsTab: React.FC = () => {
  const [cfg, setCfg] = useState<Record<string, unknown> | null>(null);
  const [runResult, setRunResult] = useState<{
    dryRun: boolean;
    referenceDateIST: string;
    totalMatched: number;
    sent: number;
    fallbacks: number;
    blocked: number;
    items: Array<{ customerName: string; type: string; preferredChannel: string; message: string; status: string }>;
  } | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    apiFetch<{ automations: Record<string, unknown> }>('/api/owner/automations', { scope: 'owner' }).then((res) =>
      setCfg(res.automations)
    );
  }, []);

  const save = async (patch: Record<string, unknown>) => {
    setCfg((prev) => ({ ...(prev || {}), ...patch }));
    await apiFetch('/api/owner/automations', { method: 'PATCH', scope: 'owner', body: JSON.stringify(patch) });
    setToast('Automation rule saved.');
    setTimeout(() => setToast(''), 2500);
  };

  const triggerRun = async (dryRun: boolean) => {
    const res = await apiFetch<NonNullable<typeof runResult>>('/api/owner/automations/run', {
      method: 'POST',
      scope: 'owner',
      body: JSON.stringify({ dryRun }),
    });
    setRunResult(res);
  };

  if (!cfg) return <div className="h-48 animate-pulse rounded-2xl bg-linen" />;

  const rules = [
    { key: 'welcomeEnabled', title: 'Welcome Instant Coupon', desc: 'Fires immediately after a guest scans your table QR.', chKey: 'welcomeChannel' },
    { key: 'bday7Enabled', title: 'Birthday Countdown (7 Days Before)', desc: 'IST timezone safe · Leap-year Feb 29 matches Feb 28 in non-leap years.', chKey: 'bday7Channel' },
    { key: 'bday0Enabled', title: 'Exact Birthday Wish', desc: 'Deduplicated annually with last_bday0_year.', chKey: 'bday0Channel' },
    { key: 'winbackEnabled', title: '“Miss-You” Win-Back', desc: `Reaches opted-in guests idle for ${cfg.winbackDays || 30}+ days.`, chKey: 'winbackChannel' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Smart Automations</h2>
          <p className="text-sm text-muted">Set-and-forget rules with IST + Feb 29 leap-year safety and smart email fallback.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => triggerRun(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold hover:border-copper">
            <Play className="h-3.5 w-3.5" /> Dry-Run Preview
          </button>
          <button onClick={() => triggerRun(false)} className="inline-flex items-center gap-1.5 rounded-lg bg-copper px-3.5 py-2 text-xs font-semibold text-white">
            <Play className="h-3.5 w-3.5" /> Run Today Live
          </button>
        </div>
      </div>

      {toast && <div className="rounded-lg bg-sage-soft px-3 py-2 text-xs font-medium text-sage">{toast}</div>}

      <div className="grid gap-4 md:grid-cols-2">
        {rules.map((r) => (
          <div key={r.key} className="tb-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-ink">{r.title}</h3>
                <p className="mt-1 text-xs text-muted">{r.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(cfg[r.key])}
                onChange={(e) => save({ [r.key]: e.target.checked })}
                className="h-5 w-5 accent-[#0D6E4E]"
              />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
              <span className="text-muted">Channel</span>
              <select
                value={String(cfg[r.chKey] || 'email')}
                onChange={(e) => save({ [r.chKey]: e.target.value })}
                className="rounded border border-border bg-canvas px-2.5 py-1 text-xs"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
                <option value="sms">SMS / DLT</option>
              </select>
            </div>
          </div>
        ))}
      </div>

      <div className="tb-card flex items-center justify-between p-4 text-sm">
        <div>
          <strong className="text-ink">Auto-Fallback to Email if WhatsApp Cap is Full</strong>
          <p className="text-xs text-muted">Prevents silently dropping birthday wishes at 150/150 (logs FALLBACK_EMAIL).</p>
        </div>
        <input
          type="checkbox"
          checked={Boolean(cfg.autoFallbackEmail)}
          onChange={(e) => save({ autoFallbackEmail: e.target.checked })}
          className="h-5 w-5 accent-[#0D6E4E]"
        />
      </div>

      {runResult && (
        <div className="tb-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold">
              {runResult.dryRun ? 'Dry-Run Match Preview' : 'Automation Run Complete'} ({runResult.referenceDateIST} IST)
            </h3>
            <span className="font-mono-num text-xs text-muted">
              Matched: {runResult.totalMatched} · Sent: {runResult.sent} · Fallback: {runResult.fallbacks} · Blocked: {runResult.blocked}
            </span>
          </div>
          {runResult.items.length === 0 ? (
            <p className="text-xs text-muted">No new guests matched today (or already wished this year).</p>
          ) : (
            <div className="divide-y divide-border">
              {runResult.items.map((it, idx) => (
                <div key={idx} className="flex flex-wrap items-start justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-ink">{it.customerName}</span>{' '}
                    <span className="font-mono-num rounded bg-linen px-1.5 py-0.5 text-[10px]">{it.type}</span>
                    <p className="mt-1 text-muted">{it.message}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${it.status === 'BLOCKED_CAP' ? 'bg-brick-soft text-brick' : 'bg-sage-soft text-sage'}`}>
                    {it.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const ChannelsTab: React.FC = () => {
  const [sub, setSub] = useState<'wa' | 'email' | 'sms'>('wa');
  const [ch, setCh] = useState<Record<string, unknown> | null>(null);
  const [toast, setToast] = useState('');
  const [emailSecret, setEmailSecret] = useState('');
  const [smsSecret, setSmsSecret] = useState('');

  const load = () => {
    apiFetch<{ channels: Record<string, unknown> }>('/api/owner/channels', { scope: 'owner' }).then((res) =>
      setCh(res.channels)
    );
  };
  useEffect(load, []);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3500);
  };

  const save = async (patch: Record<string, unknown>) => {
    await apiFetch('/api/owner/channels', { method: 'PATCH', scope: 'owner', body: JSON.stringify(patch) });
    setEmailSecret('');
    setSmsSecret('');
    load();
    flash('Saved securely (secrets encrypted with AES-256-GCM).');
  };

  const connectEmbeddedSignup = async () => {
    const res = await apiFetch<{ connection: { waDisplayPhone: string; waWabaId: string } }>(
      '/api/owner/channels/whatsapp/embedded-signup',
      { method: 'POST', scope: 'owner', body: JSON.stringify({ code: `sandbox_v5_${Date.now()}` }) }
    );
    load();
    flash(`Meta Embedded Signup v5 connected (${res.connection.waDisplayPhone}, WABA ${res.connection.waWabaId}).`);
  };

  const testEmail = async () => {
    const res = await apiFetch<{ ok: boolean; result: { adapter: string; status: string } }>(
      '/api/owner/channels/test-email',
      { method: 'POST', scope: 'owner', body: JSON.stringify({ to: String(ch?.emailSender || 'owner@cafe.in') }) }
    );
    flash(`Test email logged via ${res.result.adapter} (${res.result.status}). View it in Sandbox Outbox.`);
  };

  if (!ch) return <div className="h-48 animate-pulse rounded-2xl bg-linen" />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">Connect My Channels</h2>
        <p className="text-sm text-muted">
          Strict ownership separation: TableBack never sends from the platform owner&apos;s number or inbox.
        </p>
      </div>

      {toast && <div className="rounded-lg bg-sage-soft px-3.5 py-2 text-xs font-medium text-sage">{toast}</div>}

      <div className="flex gap-2">
        {[
          { id: 'wa', label: 'WhatsApp (Meta v5)', icon: MessageSquare },
          { id: 'email', label: 'Email (Brevo / Gmail)', icon: Mail },
          { id: 'sms', label: 'SMS (SIM / DLT)', icon: Smartphone },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id as typeof sub)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              sub === t.id ? 'bg-ink text-canvas' : 'border border-border bg-surface text-muted hover:text-ink'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {sub === 'wa' && (
        <div className="tb-card space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold">Meta Embedded Signup v5 (Coexistence)</h3>
              <p className="mt-1 max-w-xl text-xs text-muted">
                Keep using your existing WhatsApp Business app on your phone. Connect your own WABA via popup and pay Meta directly (~₹1.02/marketing msg incl. GST).
              </p>
            </div>
            <span className="font-mono-num rounded-full bg-sage-soft px-3 py-1 text-[11px] font-semibold text-sage">
              {ch.waConnected ? `Connected · ${String(ch.waTokenHint || '•••')}` : 'Not connected'}
            </span>
          </div>

          <button onClick={connectEmbeddedSignup} className="rounded-lg bg-[#1F6B4B] px-4 py-2.5 text-xs font-semibold text-white">
            Launch Meta Embedded Signup v5 (Sandbox)
          </button>

          <div className="border-t border-border pt-4">
            <label className="mb-1 block text-xs font-medium text-ink">₹0 Free WhatsApp Community / Channel Invite URL (Starter default)</label>
            <div className="flex gap-2">
              <input
                value={String(ch.waCommunityUrl || '')}
                onChange={(e) => setCh({ ...ch, waCommunityUrl: e.target.value })}
                placeholder="https://chat.whatsapp.com/..."
                className="flex-1 rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
              />
              <button onClick={() => save({ waCommunityUrl: ch.waCommunityUrl })} className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-canvas">
                Save URL
              </button>
            </div>
          </div>
        </div>
      )}

      {sub === 'email' && (
        <div className="tb-card space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Adapter</label>
              <select
                value={String(ch.emailMode || 'sandbox')}
                onChange={(e) => setCh({ ...ch, emailMode: e.target.value })}
                className="w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
              >
                <option value="sandbox">Local Sandbox (In-app Outbox)</option>
                <option value="brevo">Brevo API Key (Recommended · 300 free/day)</option>
                <option value="gmail_smtp">Gmail SMTP App Password</option>
                <option value="gmail_oauth">Google OAuth (gmail.send — requires verification)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Sender Email</label>
              <input
                value={String(ch.emailSender || '')}
                onChange={(e) => setCh({ ...ch, emailSender: e.target.value })}
                className="w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              API Key / App Password {ch.emailConnected ? <span className="font-mono-num text-sage">({String(ch.emailSecretHint)})</span> : null}
            </label>
            <input
              type="password"
              value={emailSecret}
              onChange={(e) => setEmailSecret(e.target.value)}
              placeholder="Paste new key to update (stored AES-256-GCM encrypted)"
              className="w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
            />
          </div>
          <p className="rounded-lg bg-ochre-soft px-3 py-2 text-[11px] text-ochre">
            Note: Public multi-tenant Google OAuth (`gmail.send`) requires Google sensitive-scope verification. Brevo or Gmail App Password works immediately.
          </p>
          <div className="flex gap-2">
            <button onClick={() => save({ emailMode: ch.emailMode, emailSender: ch.emailSender, emailSecret })} className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-canvas">
              Save Email Identity
            </button>
            <button onClick={testEmail} className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-semibold hover:border-copper">
              Send Test Email
            </button>
          </div>
        </div>
      )}

      {sub === 'sms' && (
        <div className="tb-card space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">SMS Mode</label>
              <select
                value={String(ch.smsMode || 'sim_tap')}
                onChange={(e) => setCh({ ...ch, smsMode: e.target.value })}
                className="w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
              >
                <option value="sim_tap">₹0 Owner SIM 1-Tap sms: Queue (Default)</option>
                <option value="sandbox">Local Sandbox (Credit & Unicode preview)</option>
                <option value="fast2sms">Fast2SMS DLT Gateway</option>
                <option value="msg91">MSG91 Flow / DLT Gateway</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">6-char DLT Sender ID</label>
              <input
                maxLength={6}
                value={String(ch.smsSenderId || '')}
                onChange={(e) => setCh({ ...ch, smsSenderId: e.target.value.toUpperCase() })}
                placeholder="BRWBNR"
                className="font-mono-num w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs uppercase"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">DLT Entity / PE ID</label>
              <input
                value={String(ch.smsEntityId || '')}
                onChange={(e) => setCh({ ...ch, smsEntityId: e.target.value })}
                className="font-mono-num w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Gateway API Key {ch.smsConnected ? `(${String(ch.smsSecretHint)})` : ''}</label>
              <input
                type="password"
                value={smsSecret}
                onChange={(e) => setSmsSecret(e.target.value)}
                className="w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <p className="rounded-lg bg-canvas px-3 py-2 text-[11px] text-muted">
            Automated bulk SMS in India requires your own operator DLT registration (~₹5,900/yr). On ₹500/₹1,000 plans, 1-tap `sms:` SIM queue costs ₹0.
          </p>
          <button
            onClick={() => save({ smsMode: ch.smsMode, smsSenderId: ch.smsSenderId, smsEntityId: ch.smsEntityId, smsSecret })}
            className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-canvas"
          >
            Save SMS Settings
          </button>
        </div>
      )}
    </div>
  );
};

export const BillingTab: React.FC = () => {
  const [data, setData] = useState<{
    plans: Array<{ id: 'starter' | 'growth' | 'pro'; name: string; priceMonthlyInr: number; featured?: boolean; perks: string[] }>;
    topups: Array<{ id: 'wa_250' | 'sms_500' | 'email_2000'; label: string; priceInr: number; note: string }>;
    payments: Array<{ id: string; invoiceNumber: string; kind: string; planTier: string | null; topupPack: string | null; amountInr: number; method: string; status: string; createdAt: string }>;
    upi: { upiId: string; upiName: string };
  } | null>(null);
  const [months, setMonths] = useState<1 | 3>(3);
  const [checkout, setCheckout] = useState<{ kind: 'plan' | 'topup'; planTier?: 'starter' | 'growth' | 'pro'; topupPack?: 'wa_250' | 'sms_500' | 'email_2000'; label: string; amount: number } | null>(null);
  const [utr, setUtr] = useState('');
  const [note, setNote] = useState('');
  const [toast, setToast] = useState('');

  const load = () => {
    apiFetch<NonNullable<typeof data>>('/api/owner/billing', { scope: 'owner' }).then(setData);
  };
  useEffect(load, []);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 4000);
  };

  const payRazorpay = async () => {
    if (!checkout) return;
    const order = await apiFetch<{ paymentId: string; invoiceNumber: string }>('/api/owner/billing/razorpay/order', {
      method: 'POST',
      scope: 'owner',
      body: JSON.stringify({ kind: checkout.kind, planTier: checkout.planTier, months, topupPack: checkout.topupPack }),
    });
    await apiFetch('/api/owner/billing/razorpay/verify', {
      method: 'POST',
      scope: 'owner',
      body: JSON.stringify({ paymentId: order.paymentId, razorpayPaymentId: `pay_demo_${Date.now()}` }),
    });
    setCheckout(null);
    load();
    flash(`Paid via Razorpay Sandbox! Invoice ${order.invoiceNumber} unlocked instantly.`);
  };

  const submitUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkout) return;
    try {
      const res = await apiFetch<{ invoiceNumber: string }>('/api/owner/billing/upi-submit', {
        method: 'POST',
        scope: 'owner',
        body: JSON.stringify({ kind: checkout.kind, planTier: checkout.planTier, months, topupPack: checkout.topupPack, utrNumber: utr, screenshotNote: note }),
      });
      setCheckout(null);
      setUtr('');
      setNote('');
      load();
      flash(`UTR submitted (${res.invoiceNumber}). Super-Admin can approve it in /admin.`);
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Invalid UTR');
    }
  };

  if (!data) return <div className="h-48 animate-pulse rounded-2xl bg-linen" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Plans & Prepaid Top-Ups</h2>
          <p className="text-sm text-muted">Zero postpaid surprises. Hard limits keep spend predictable.</p>
        </div>
        <div className="flex rounded-lg border border-border bg-surface p-1 text-xs">
          <button onClick={() => setMonths(1)} className={`rounded-md px-3 py-1.5 font-medium ${months === 1 ? 'bg-ink text-canvas' : 'text-muted'}`}>
            1 Month (+₹750 setup)
          </button>
          <button onClick={() => setMonths(3)} className={`rounded-md px-3 py-1.5 font-medium ${months === 3 ? 'bg-copper text-white' : 'text-muted'}`}>
            3 Months (Waives ₹750!)
          </button>
        </div>
      </div>

      {toast && <div className="rounded-xl bg-sage-soft px-4 py-2.5 text-sm font-medium text-sage">{toast}</div>}

      <div className="grid gap-4 md:grid-cols-3">
        {data.plans.map((p) => {
          const total = p.priceMonthlyInr * months + (months === 3 ? 0 : 750);
          return (
            <div key={p.id} className={`tb-card flex flex-col justify-between p-5 ${p.featured ? 'ring-2 ring-copper' : ''}`}>
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-semibold">{p.name}</h3>
                  {p.featured && <span className="rounded-full bg-copper-soft px-2.5 py-0.5 text-[10px] font-semibold text-copper">Most popular</span>}
                </div>
                <p className="font-display mt-2 text-3xl font-semibold">{formatInr(p.priceMonthlyInr)}<span className="text-sm font-normal text-muted">/mo</span></p>
                <ul className="mt-4 space-y-2 text-xs text-muted">
                  {p.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => setCheckout({ kind: 'plan', planTier: p.id, label: `${p.name} Plan (${months} mo)`, amount: total })}
                className={`mt-5 w-full rounded-lg py-2.5 text-xs font-semibold ${p.featured ? 'bg-copper text-white' : 'bg-ink text-canvas'}`}
              >
                Choose {p.name} · {formatInr(total)}
              </button>
            </div>
          );
        })}
      </div>

      {/* Top-Up Packs */}
      <div>
        <h3 className="font-display mb-3 text-xl font-semibold">Stackable Prepaid Top-Up Packs</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {data.topups.map((t) => (
            <div key={t.id} className="tb-card flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">{t.label}</span>
                  <span className="font-mono-num text-sm font-bold text-copper">{formatInr(t.priceInr)}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{t.note}</p>
              </div>
              <button
                onClick={() => setCheckout({ kind: 'topup', topupPack: t.id, label: t.label, amount: t.priceInr })}
                className="mt-3 rounded-lg border border-border bg-canvas py-2 text-xs font-semibold hover:border-copper"
              >
                Add Top-Up
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Invoice Ledger */}
      <div className="tb-card overflow-x-auto">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">Invoice History</div>
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="bg-linen/60 text-muted">
            <tr>
              <th className="px-4 py-2.5">Invoice</th>
              <th className="px-4 py-2.5">Item</th>
              <th className="px-4 py-2.5">Method</th>
              <th className="px-4 py-2.5">Amount</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.payments.map((p) => (
              <tr key={p.id}>
                <td className="font-mono-num px-4 py-3">{p.invoiceNumber}</td>
                <td className="px-4 py-3">{p.kind === 'plan' ? `${p.planTier?.toUpperCase()} Plan` : p.topupPack}</td>
                <td className="px-4 py-3 text-muted">{p.method}</td>
                <td className="font-mono-num px-4 py-3 font-semibold">{formatInr(p.amountInr)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.status === 'PAID' ? 'bg-sage-soft text-sage' : 'bg-ochre-soft text-ochre'}`}>
                    {p.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {checkout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm">
          <div className="tb-card w-full max-w-md space-y-4 p-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-semibold">{checkout.label}</h3>
                <p className="font-mono-num text-lg font-bold text-copper">{formatInr(checkout.amount)}</p>
              </div>
              <button onClick={() => setCheckout(null)} className="text-xs text-muted hover:text-ink">Close</button>
            </div>

            <button onClick={payRazorpay} className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink py-3 text-xs font-semibold text-canvas">
              <ShieldCheck className="h-4 w-4" /> Pay via Razorpay Test Checkout (Instant)
            </button>

            <div className="border-t border-border pt-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                <QrCode className="h-4 w-4 text-copper" /> Zero-Fee Manual UPI QR + UTR
              </p>
              <div className="mb-3 flex items-center gap-3 rounded-xl bg-canvas p-3">
                <QRCodeSVG value={`upi://pay?pa=${data.upi.upiId}&pn=${encodeURIComponent(data.upi.upiName)}&am=${checkout.amount}&cu=INR`} size={76} />
                <div className="text-xs">
                  <div className="font-semibold text-ink">{data.upi.upiName}</div>
                  <div className="font-mono-num text-muted">{data.upi.upiId}</div>
                </div>
              </div>
              <form onSubmit={submitUpi} className="space-y-2.5">
                <input
                  required
                  maxLength={12}
                  value={utr}
                  onChange={(e) => setUtr(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 12-digit UTR number"
                  className="font-mono-num w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
                />
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional screenshot/bank note"
                  className="w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs"
                />
                <button type="submit" className="w-full rounded-lg bg-copper py-2.5 text-xs font-semibold text-white">
                  Submit UTR for Approval
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const CustomersOutboxTab: React.FC = () => {
  const [sub, setSub] = useState<'crm' | 'outbox'>('crm');
  const [customers, setCustomers] = useState<Array<Record<string, unknown>>>([]);
  const [logs, setLogs] = useState<Array<{ id: string; channel: string; adapter: string; recipient: string; subject: string | null; body: string; htmlBody: string | null; smsCredits: number; status: string; createdAt: string }>>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    apiFetch<{ customers: Array<Record<string, unknown>> }>(`/api/owner/customers?q=${encodeURIComponent(q)}&filter=${filter}`, { scope: 'owner' })
      .then((res) => setCustomers(res.customers));
  }, [q, filter]);

  useEffect(() => {
    if (sub === 'outbox') {
      apiFetch<{ logs: typeof logs }>('/api/owner/outbox', { scope: 'owner' }).then((res) => setLogs(res.logs));
    }
  }, [sub]);

  const downloadCsv = async () => {
    const token = getToken('owner');
    const res = await fetch('/api/owner/customers/export.csv', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tableback-customers.csv';
    a.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button onClick={() => setSub('crm')} className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${sub === 'crm' ? 'bg-ink text-canvas' : 'border border-border bg-surface text-muted'}`}>
            Guests CRM ({customers.length})
          </button>
          <button onClick={() => setSub('outbox')} className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${sub === 'outbox' ? 'bg-ink text-canvas' : 'border border-border bg-surface text-muted'}`}>
            Sandbox Outbox Inspector
          </button>
        </div>
        {sub === 'crm' && (
          <button onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold hover:border-copper">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        )}
      </div>

      {sub === 'crm' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search guest name, phone, or code..."
                className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-xs outline-none focus:border-copper"
              />
            </div>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2 text-xs">
              <option value="all">All guests</option>
              <option value="unused">Unused coupon</option>
              <option value="redeemed">Redeemed</option>
              <option value="dormant">Dormant 30d+</option>
              <option value="opted_out">Opted-out</option>
            </select>
          </div>
          <div className="tb-card overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-linen/60 text-muted">
                <tr>
                  <th className="px-4 py-2.5">Guest</th>
                  <th className="px-4 py-2.5">Phone</th>
                  <th className="px-4 py-2.5">Coupon</th>
                  <th className="px-4 py-2.5">Table</th>
                  <th className="px-4 py-2.5">Spend</th>
                  <th className="px-4 py-2.5">Consent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((c) => (
                  <tr key={String(c.id)}>
                    <td className="px-4 py-3 font-medium text-ink">{String(c.name)}</td>
                    <td className="font-mono-num px-4 py-3 text-muted">{String(c.phone)}</td>
                    <td className="font-mono-num px-4 py-3">{String(c.couponCode)}</td>
                    <td className="font-mono-num px-4 py-3 text-muted">{String(c.tableCode || '—')}</td>
                    <td className="font-mono-num px-4 py-3">{formatInr(Number(c.totalSpend || 0))}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${c.optIn === 1 && !c.unsubscribedAt ? 'bg-sage-soft text-sage' : 'bg-brick-soft text-brick'}`}>
                        {c.optIn === 1 && !c.unsubscribedAt ? 'Opted in' : 'Opted out'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {logs.map((l) => (
            <div key={l.id} className="tb-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono-num rounded bg-linen px-2 py-0.5 text-[10px] font-semibold uppercase">{l.channel}</span>
                  <span className="font-semibold text-ink">{l.recipient}</span>
                  <span className="text-muted">via {l.adapter}</span>
                  {l.smsCredits > 0 && <span className="font-mono-num text-[10px] text-ochre">{l.smsCredits} credit(s)</span>}
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${l.status === 'BLOCKED_CAP' ? 'bg-brick-soft text-brick' : 'bg-sage-soft text-sage'}`}>
                  {l.status}
                </span>
              </div>
              <p className="mt-2 text-xs text-ink">{l.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

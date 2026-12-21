import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, ShieldCheck, Tag, Award, Send } from 'lucide-react';
import { apiFetch, formatInr, setToken } from '../../lib/api';

interface OfferConfig {
  welcomeOfferTitle: string;
  welcomeOfferDesc: string;
  discountType: 'percent' | 'flat' | 'free_item';
  discountValue: number;
  minBill: number;
  audience: 'all' | 'first_time' | 'returning' | 'birthday';
  validDays: number;
  stampCardEnabled: boolean;
  stampTarget: number;
  stampReward: string;
}

export const OffersTab: React.FC<{ businessName: string }> = ({ businessName }) => {
  const [cfg, setCfg] = useState<OfferConfig>({
    welcomeOfferTitle: '20% OFF your next visit',
    welcomeOfferDesc: 'Valid for 30 days',
    discountType: 'percent',
    discountValue: 20,
    minBill: 0,
    audience: 'all',
    validDays: 30,
    stampCardEnabled: true,
    stampTarget: 5,
    stampReward: 'Free treat',
  });
  const [customLabel, setCustomLabel] = useState('Free welcome treat');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiFetch<{ offer: OfferConfig }>('/api/owner/offers', { scope: 'owner' })
      .then((res) => {
        setCfg(res.offer);
        if (res.offer.discountType === 'free_item') {
          setCustomLabel(res.offer.welcomeOfferTitle);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const previewTitle =
    cfg.discountType === 'percent'
      ? `${cfg.discountValue}% OFF your next visit`
      : cfg.discountType === 'flat'
        ? `${formatInr(cfg.discountValue)} OFF your bill`
        : customLabel.trim() || 'Free welcome treat';

  const previewDesc = [
    cfg.minBill > 0 ? `Min bill ${formatInr(cfg.minBill)}` : '',
    `Valid for ${cfg.validDays} days`,
    cfg.audience === 'first_time'
      ? 'First-time customers'
      : cfg.audience === 'returning'
        ? 'Returning regulars'
        : cfg.audience === 'birthday'
          ? 'Birthday customers'
          : 'All customers',
  ]
    .filter(Boolean)
    .join(' · ');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (cfg.discountType === 'percent' && (cfg.discountValue < 1 || cfg.discountValue > 100)) {
      setMsg({ type: 'err', text: 'Percentage discount must be between 1% and 100%.' });
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/owner/offers', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({
          discountType: cfg.discountType,
          discountValue: Number(cfg.discountValue) || 0,
          customLabel,
          minBill: Number(cfg.minBill) || 0,
          audience: cfg.audience,
          validDays: Number(cfg.validDays) || 30,
          stampCardEnabled: cfg.stampCardEnabled,
          stampTarget: Number(cfg.stampTarget) || 5,
          stampReward: cfg.stampReward,
        }),
      });
      setMsg({ type: 'ok', text: 'Offer saved! New QR scans and your staff counter now use this discount automatically.' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Could not save offer.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-56 animate-pulse rounded-2xl bg-linen" />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Offers &amp; Discounts</h2>
        <p className="mt-1 text-sm text-muted">
          Choose how much discount to give, who gets it, and your loyalty stamp reward.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="tb-card space-y-5 p-6 lg:col-span-7">
          {/* Discount Type */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-ink">1. What reward do you want to give?</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'percent', label: '% Off Bill' },
                { id: 'flat', label: '₹ Flat Off' },
                { id: 'free_item', label: 'Free Item' },
              ].map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setCfg({ ...cfg, discountType: t.id as OfferConfig['discountType'] })}
                  className={`h-10 rounded-xl border text-xs font-semibold transition ${
                    cfg.discountType === t.id
                      ? 'border-pine bg-pine text-white'
                      : 'border-border bg-surface text-ink hover:border-pine/50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {cfg.discountType === 'free_item' ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Free item name</label>
              <input
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="e.g. Free cold coffee or Free haircut trim"
                className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none focus:border-pine"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">
                2. How much discount? ({cfg.discountType === 'percent' ? '%' : '₹'})
              </label>
              <div className="flex flex-wrap gap-2">
                {(cfg.discountType === 'percent' ? [10, 15, 20, 25, 30] : [50, 100, 150, 200, 300]).map((v) => (
                  <button
                    type="button"
                    key={v}
                    onClick={() => setCfg({ ...cfg, discountValue: v })}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition ${
                      cfg.discountValue === v
                        ? 'border-pine bg-pine-soft text-pine'
                        : 'border-border bg-canvas text-ink'
                    }`}
                  >
                    {cfg.discountType === 'percent' ? `${v}%` : formatInr(v)}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={cfg.discountType === 'percent' ? 100 : 50000}
                  value={cfg.discountValue}
                  onChange={(e) => setCfg({ ...cfg, discountValue: Number(e.target.value) })}
                  className="w-24 rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs font-bold text-ink"
                />
              </div>
            </div>
          )}

          {/* Audience + Rules */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Who gets it?</label>
              <select
                value={cfg.audience}
                onChange={(e) => setCfg({ ...cfg, audience: e.target.value as OfferConfig['audience'] })}
                className="w-full rounded-xl border border-border bg-canvas px-3 py-2.5 text-xs font-medium text-ink"
              >
                <option value="all" className="bg-surface">Everyone</option>
                <option value="first_time" className="bg-surface">First-time guests</option>
                <option value="returning" className="bg-surface">Returning regulars</option>
                <option value="birthday" className="bg-surface">Birthday guests</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Min bill (₹)</label>
              <input
                type="number"
                min={0}
                value={cfg.minBill}
                onChange={(e) => setCfg({ ...cfg, minBill: Number(e.target.value) })}
                placeholder="0 = no minimum"
                className="w-full rounded-xl border border-border bg-canvas px-3 py-2.5 font-mono text-xs font-semibold text-ink"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Valid for (days)</label>
              <select
                value={cfg.validDays}
                onChange={(e) => setCfg({ ...cfg, validDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-border bg-canvas px-3 py-2.5 text-xs font-medium text-ink"
              >
                <option value={7} className="bg-surface">7 days</option>
                <option value={14} className="bg-surface">14 days</option>
                <option value={30} className="bg-surface">30 days</option>
                <option value={60} className="bg-surface">60 days</option>
              </select>
            </div>
          </div>

          {/* Loyalty Stamp Card */}
          <div className="space-y-3 rounded-xl border border-border bg-canvas p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-pine" />
                <span className="text-xs font-bold text-ink">Enable Visit Stamp Card</span>
              </div>
              <input
                type="checkbox"
                checked={cfg.stampCardEnabled}
                onChange={(e) => setCfg({ ...cfg, stampCardEnabled: e.target.checked })}
                className="h-5 w-5 accent-[#059669]"
              />
            </div>
            {cfg.stampCardEnabled && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-muted">Visits needed</label>
                  <input
                    type="number"
                    min={2}
                    max={15}
                    value={cfg.stampTarget}
                    onChange={(e) => setCfg({ ...cfg, stampTarget: Number(e.target.value) })}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs font-bold text-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-muted">Free reward</label>
                  <input
                    value={cfg.stampReward}
                    onChange={(e) => setCfg({ ...cfg, stampReward: e.target.value })}
                    placeholder="e.g. Free coffee / Free service"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>
            )}
          </div>

          {msg && (
            <div
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold ${
                msg.type === 'ok' ? 'bg-sage-soft text-sage' : 'bg-brick-soft text-brick'
              }`}
            >
              {msg.text}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="h-11 w-full rounded-xl bg-pine text-sm font-bold text-white transition hover:bg-pine-hover disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Offer Settings'}
          </button>
        </form>

        {/* Live Customer Pass Preview */}
        <div className="tb-card flex flex-col justify-center p-6 lg:col-span-5">
          <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-muted">
            <Tag className="h-3.5 w-3.5 text-pine" /> What customers see on their phone
          </div>
          <div className="rounded-2xl border border-border bg-canvas p-5 text-center">
            <div className="text-xs font-semibold text-muted">{businessName}</div>
            <div className="mt-3 rounded-xl border border-dashed border-pine bg-pine-soft px-4 py-5">
              <div className="font-display text-2xl font-bold text-pine">{previewTitle}</div>
              <div className="mt-1.5 text-xs text-ink">{previewDesc}</div>
            </div>
            {cfg.stampCardEnabled && (
              <div className="mt-4 rounded-xl bg-surface p-3.5 text-xs text-ink border border-border">
                Stamp Card: Collect <strong className="font-mono">{cfg.stampTarget}</strong> visits to unlock{' '}
                <strong>{cfg.stampReward}</strong>
              </div>
            )}
          </div>
          <p className="mt-3 text-[11px] text-muted">
            Staff counter automatically calculates this discount when verifying a coupon code.
          </p>
        </div>
      </div>
    </div>
  );
};

export const SecurityTab: React.FC<{ onSlugChanged?: (newSlug: string) => void }> = ({ onSlugChanged }) => {
  const [info, setInfo] = useState<{
    slug: string;
    name: string;
    ownerEmail: string;
    staffPinVersion: number;
    staffCounterPath: string;
    guestPassPath: string;
  } | null>(null);

  // Owner ID & Password/PIN form
  const [verifyMode, setVerifyMode] = useState<'pin' | 'code'>('pin');
  const [currentPin, setCurrentPin] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [sandboxOtp, setSandboxOtp] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newOwnerPin, setNewOwnerPin] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerMsg, setOwnerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Staff PIN form
  const [newStaffPin, setNewStaffPin] = useState('');
  const [staffMsg, setStaffMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const load = () => {
    apiFetch<{ security: NonNullable<typeof info> }>('/api/owner/security', { scope: 'owner' })
      .then((res) => {
        setInfo(res.security);
        setNewSlug(res.security.slug);
        setOwnerEmail(res.security.ownerEmail || '');
      })
      .catch(() => {});
  };
  useEffect(load, []);

  const requestOtp = async () => {
    setOwnerMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; sandboxCode?: string }>('/api/owner/security/request-code', {
        method: 'POST',
        scope: 'owner',
      });
      if (res.sandboxCode) setSandboxOtp(res.sandboxCode);
      setOwnerMsg({
        type: 'ok',
        text: res.sandboxCode
          ? `Verification code generated (demo preview: ${res.sandboxCode}). Enter it below to save changes.`
          : 'A 6-digit verification code has been sent to your recovery email.',
      });
    } catch (err) {
      setOwnerMsg({ type: 'err', text: err instanceof Error ? err.message : 'Could not send code.' });
    }
  };

  const saveOwnerCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; slug: string; token: string }>('/api/owner/security/owner-credentials', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({
          ...(verifyMode === 'pin' ? { currentPin } : { verificationCode }),
          ...(newSlug && newSlug !== info?.slug ? { newSlug } : {}),
          ...(newOwnerPin ? { newOwnerPin } : {}),
          ownerEmail,
        }),
      });
      setToken('owner', res.token, res.slug);
      setCurrentPin('');
      setVerificationCode('');
      setNewOwnerPin('');
      setSandboxOtp('');
      setOwnerMsg({ type: 'ok', text: `Owner login updated! Your handle is now "${res.slug}".` });
      load();
      if (res.slug !== info?.slug) {
        onSlugChanged?.(res.slug);
      }
    } catch (err) {
      setOwnerMsg({ type: 'err', text: err instanceof Error ? err.message : 'Verification failed.' });
    }
  };

  const saveStaffPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffMsg(null);
    try {
      const res = await apiFetch<{ staffPinVersion: number; staffCounterPath: string }>('/api/owner/security/staff-pin', {
        method: 'PATCH',
        scope: 'owner',
        body: JSON.stringify({ newStaffPin }),
      });
      setNewStaffPin('');
      setStaffMsg({
        type: 'ok',
        text: `Staff PIN updated (v${res.staffPinVersion}). All staff devices using the old PIN were logged out immediately.`,
      });
      load();
    } catch (err) {
      setStaffMsg({ type: 'err', text: err instanceof Error ? err.message : 'Staff PIN must be 4–8 digits.' });
    }
  };

  const staffFullUrl = info ? `${window.location.origin}${info.staffCounterPath}` : '';

  const copyStaffLink = async () => {
    if (!staffFullUrl) return;
    try {
      await navigator.clipboard.writeText(staffFullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!info) return <div className="h-56 animate-pulse rounded-2xl bg-linen" />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Login, Password &amp; Staff PIN</h2>
        <p className="mt-1 text-sm text-muted">
          Change your own Owner ID/PIN safely with verification, and manage the separate PIN for your counter staff.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Owner Credentials Card */}
        <form onSubmit={saveOwnerCredentials} className="tb-card space-y-4 p-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <ShieldCheck className="h-5 w-5 text-pine" />
            <div>
              <h3 className="text-sm font-bold text-ink">Your Owner ID &amp; Password</h3>
              <p className="text-[11px] text-muted">Only you can access this main panel</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Business Handle / Login ID</label>
              <input
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                className="w-full rounded-xl border border-border bg-canvas px-3 py-2 font-mono text-xs font-semibold text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">New Owner PIN / Password</label>
              <input
                type="password"
                value={newOwnerPin}
                onChange={(e) => setNewOwnerPin(e.target.value)}
                placeholder="Leave blank to keep"
                className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-ink"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Recovery Email (for OTP codes)</label>
            <input
              type="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="owner@yourbusiness.com"
              className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-ink"
            />
          </div>

          {/* Verification step */}
          <div className="space-y-3 rounded-xl border border-border bg-canvas p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Verify it&apos;s you</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setVerifyMode('pin')}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold ${verifyMode === 'pin' ? 'bg-ink text-canvas' : 'text-muted'}`}
                >
                  Current PIN
                </button>
                <button
                  type="button"
                  onClick={() => setVerifyMode('code')}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold ${verifyMode === 'code' ? 'bg-ink text-canvas' : 'text-muted'}`}
                >
                  6-Digit Code
                </button>
              </div>
            </div>

            {verifyMode === 'pin' ? (
              <input
                type="password"
                required
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value)}
                placeholder="Enter current Owner PIN"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
              />
            ) : (
              <div className="flex gap-2">
                <input
                  required
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder={sandboxOtp ? `Code: ${sandboxOtp}` : '6-digit code'}
                  className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
                />
                <button
                  type="button"
                  onClick={requestOtp}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-pine-soft px-3 py-2 text-xs font-semibold text-pine"
                >
                  <Send className="h-3.5 w-3.5" /> Send Code
                </button>
              </div>
            )}
          </div>

          {ownerMsg && (
            <div className={`rounded-lg px-3 py-2 text-xs font-medium ${ownerMsg.type === 'ok' ? 'bg-sage-soft text-sage' : 'bg-brick-soft text-brick'}`}>
              {ownerMsg.text}
            </div>
          )}

          <button type="submit" className="h-10 w-full rounded-xl bg-pine text-xs font-bold text-white hover:bg-pine-hover">
            Update My Login Credentials
          </button>
        </form>

        {/* Separate Staff Counter PIN Card */}
        <form onSubmit={saveStaffPin} className="tb-card flex flex-col justify-between space-y-4 p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border pb-3">
              <KeyRound className="h-5 w-5 text-cobalt" />
              <div>
                <h3 className="text-sm font-bold text-ink">Separate Staff Counter PIN</h3>
                <p className="text-[11px] text-muted">Shared by counter staff · cannot access this main panel</p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-canvas p-4 text-xs">
              <div className="mb-1.5 font-semibold text-ink">Staff-only Counter Link</div>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-surface px-3 py-2 font-mono text-[11px] text-ink">
                  {staffFullUrl}
                </code>
                <button
                  type="button"
                  onClick={copyStaffLink}
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-pine"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-pine" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <a
                href={staffFullUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-pine hover:underline"
              >
                Open Staff Counter Preview <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Set New Shared Staff PIN (4–8 digits)
              </label>
              <input
                type="password"
                inputMode="numeric"
                required
                minLength={4}
                maxLength={8}
                value={newStaffPin}
                onChange={(e) => setNewStaffPin(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 4567"
                className="w-full rounded-xl border border-border bg-canvas px-4 py-2.5 font-mono text-lg tracking-[0.25em] text-ink outline-none focus:border-pine"
              />
              <p className="mt-1.5 text-[11px] text-muted">
                Active PIN version: <strong className="font-mono">v{info.staffPinVersion}</strong>. Changing this immediately logs out every staff device using the old PIN.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {staffMsg && (
              <div className={`rounded-lg px-3 py-2 text-xs font-medium ${staffMsg.type === 'ok' ? 'bg-sage-soft text-sage' : 'bg-brick-soft text-brick'}`}>
                {staffMsg.text}
              </div>
            )}
            <button type="submit" className="h-10 w-full rounded-xl bg-ink text-xs font-bold text-canvas hover:opacity-90">
              Update Staff PIN &amp; Lock Old Devices
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

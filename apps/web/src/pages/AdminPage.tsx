import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Building2,
  CreditCard,
  Server,
  ScrollText,
  BookOpen,
  Plus,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  ArrowUpRight,
  Trash2,
  Play,
  LogOut,
  Menu,
  X,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import { apiFetch, ApiError, formatInr, getToken, setToken } from '../lib/api';
import { SetupGuide } from '../components/SetupGuide';
import { OfferPlanModal } from '../components/OfferPlanModal';

type AdminTab = 'overview' | 'tenants' | 'campaigns' | 'payments' | 'system' | 'logs' | 'guide';

interface AdminCafe {
  id: string;
  slug: string;
  name: string;
  city: string;
  planTier: 'starter' | 'growth' | 'pro';
  planStatus: string;
  planExpiresAt: string;
  guests: number;
  optedIn?: number;
  redemptionsCount?: number;
  repeatRevenueInr?: number;
  campaignCount?: number;
  monthlyPriceInr?: number;
  quota: {
    email: { used: number; totalLimit: number };
    whatsapp: { used: number; totalLimit: number };
    sms: { used: number; totalLimit: number };
  };
  channels: { wa: string; email: string; sms: string };
}

interface AdminCampaign {
  id: string;
  cafeName: string;
  cafeSlug: string;
  planTier: string;
  title: string;
  channel: string;
  recipientCount: number;
  sentCount: number;
  blockedCount: number;
  status: string;
  createdAt: string;
}

interface PendingPayment {
  id: string;
  cafeName: string;
  cafeSlug: string;
  invoiceNumber: string;
  kind: string;
  planTier: string | null;
  months: number;
  topupPack: string | null;
  amountInr: number;
  setupFeeWaived: number;
  method: string;
  status: string;
  utrNumber: string | null;
  screenshotNote: string | null;
  createdAt: string;
}

interface SystemStatus {
  runtime: { nodeEnv: string; demoMode: boolean; dbEngine: string; uptimeSeconds: number; port: number };
  integrations: { metaWhatsApp: boolean; razorpay: boolean; razorpayWebhook: boolean; supabaseUrl: boolean; platformUpiId: string };
  tables: Record<string, number>;
}

export const AdminPage: React.FC = () => {
  const [authed, setAuthed] = useState(!!getToken('admin'));
  const [email, setEmail] = useState('admin@tableback.in');
  const [password, setPassword] = useState('TableBackAdmin@2026');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [kpis, setKpis] = useState<{ activeCafes: number; totalCafes: number; mrrInr: number; pendingUpiCount: number; totalMessages: number; nearCapCount: number } | null>(null);
  const [nearCapCafes, setNearCapCafes] = useState<Array<{ id: string; name: string; channel: string; used: number; limit: number }>>([]);
  const [cafes, setCafes] = useState<AdminCafe[]>([]);
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [payments, setPayments] = useState<PendingPayment[]>([]);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; actorRole: string; action: string; cafeSlug: string | null; createdAt: string }>>([]);
  const [msgLogs, setMsgLogs] = useState<Array<{ id: string; cafeSlug: string; channel: string; adapter: string; recipient: string; status: string; createdAt: string }>>([]);
  const [toast, setToast] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showOffer, setShowOffer] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newCity, setNewCity] = useState('Pune');
  const [newPlan, setNewPlan] = useState<'starter' | 'growth' | 'pro'>('growth');
  const [newOwnerPin, setNewOwnerPin] = useState('1234');
  const [newCashierPin, setNewCashierPin] = useState('0000');

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAll = async () => {
    try {
      const [ov, cf, cp, pm, lg, sys] = await Promise.all([
        apiFetch<{ kpis: typeof kpis; nearCapCafes: typeof nearCapCafes }>('/api/admin/overview', { scope: 'admin' }),
        apiFetch<{ cafes: AdminCafe[] }>('/api/admin/cafes', { scope: 'admin' }),
        apiFetch<{ campaigns: AdminCampaign[] }>('/api/admin/campaigns', { scope: 'admin' }),
        apiFetch<{ payments: PendingPayment[] }>('/api/admin/payments/pending', { scope: 'admin' }),
        apiFetch<{ auditLogs: typeof auditLogs; messageLogs: typeof msgLogs }>('/api/admin/logs', { scope: 'admin' }),
        apiFetch<SystemStatus>('/api/admin/system', { scope: 'admin' }),
      ]);
      setKpis(ov.kpis);
      setNearCapCafes(ov.nearCapCafes || []);
      setCafes(cf.cafes);
      setCampaigns(cp.campaigns || []);
      setPayments(pm.payments);
      setAuditLogs(lg.auditLogs);
      setMsgLogs(lg.messageLogs || []);
      setSystem(sys);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToken('admin', null);
        setAuthed(false);
      }
    }
  };

  useEffect(() => {
    if (authed) loadAll();
  }, [authed]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiFetch<{ token: string }>('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken('admin', res.token);
      setAuthed(true);
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Login failed');
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleCafeAction = async (id: string, action: string, packId?: string) => {
    await apiFetch(`/api/admin/cafes/${id}/action`, {
      method: 'POST',
      scope: 'admin',
      body: JSON.stringify({ action, packId }),
    });
    flash(`Applied '${action}'.`);
    loadAll();
  };

  const handlePlanChange = async (id: string, planTier: 'starter' | 'growth' | 'pro') => {
    await apiFetch(`/api/admin/cafes/${id}`, {
      method: 'PATCH',
      scope: 'admin',
      body: JSON.stringify({ planTier }),
    });
    flash(`Updated plan to ${planTier.toUpperCase()}.`);
    loadAll();
  };

  const handleDeleteCafe = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" and all its guests/logs? This cannot be undone.`)) return;
    await apiFetch(`/api/admin/cafes/${id}`, { method: 'DELETE', scope: 'admin' });
    flash(`Deleted ${name}.`);
    loadAll();
  };

  const handleApprove = async (id: string) => {
    await apiFetch(`/api/admin/payments/${id}/approve`, {
      method: 'POST',
      scope: 'admin',
      body: JSON.stringify({ adminNote: 'UTR verified in backend' }),
    });
    flash('Payment approved. Plan extended & invoice marked PAID.');
    loadAll();
  };

  const handleReject = async (id: string) => {
    await apiFetch(`/api/admin/payments/${id}/reject`, {
      method: 'POST',
      scope: 'admin',
      body: JSON.stringify({ adminNote: 'UTR mismatch — please re-submit' }),
    });
    flash('Payment rejected.');
    loadAll();
  };

  const handleCreateCafe = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/cafes', {
        method: 'POST',
        scope: 'admin',
        body: JSON.stringify({
          name: newName,
          slug: newSlug.toLowerCase().replace(/[^a-z0-9-]/g, ''),
          city: newCity,
          planTier: newPlan,
          ownerPin: newOwnerPin,
          cashierPin: newCashierPin,
        }),
      });
      setShowCreate(false);
      setNewName('');
      setNewSlug('');
      flash('New cafe created with QR links and PINs.');
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Could not create cafe');
    }
  };

  const handleImpersonate = async (id: string) => {
    const res = await apiFetch<{ token: string; slug: string }>(`/api/admin/cafes/${id}/impersonate`, {
      method: 'POST',
      scope: 'admin',
    });
    setToken('owner', res.token);
    window.location.href = `/c/${res.slug}/owner`;
  };

  const handleRunAllAutomations = async (dryRun: boolean) => {
    const res = await apiFetch<{ results: Array<{ name: string; totalMatched: number; sent: number }> }>(
      '/api/admin/run-all-automations',
      { method: 'POST', scope: 'admin', body: JSON.stringify({ dryRun }) }
    );
    const total = res.results.reduce((acc, r) => acc + r.totalMatched, 0);
    flash(dryRun ? `Dry-run complete: ${total} total matches across ${res.results.length} cafes.` : `Ran automations across ${res.results.length} cafes.`);
    loadAll();
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#111315] px-4">
        <div className="w-full max-w-sm rounded-xl border border-white/10 bg-[#1A1D21] p-6 text-white">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">TableBack Backend</h1>
              <p className="text-xs text-white/60">Master platform control console</p>
            </div>
          </div>
          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-white/80">Admin email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-[#111315] px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-white/80">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-[#111315] px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
              />
            </div>
            {authError && <p className="rounded-md bg-red-500/15 px-3 py-2 text-xs text-red-300">{authError}</p>}
            <button type="submit" className="w-full rounded-md bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500">
              Sign in to Backend
            </button>
          </form>
          <p className="mt-4 text-center font-mono text-[11px] text-white/50">
            admin@tableback.in / TableBackAdmin@2026
          </p>
        </div>
      </div>
    );
  }

  const pendingCount = payments.filter((p) => p.status === 'PENDING_VERIFICATION').length;

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'tenants', label: 'All Businesses & KPIs', icon: Building2, badge: cafes.length },
    { id: 'campaigns', label: 'Campaigns', icon: Megaphone, badge: campaigns.length || undefined },
    { id: 'payments', label: 'UPI Approvals', icon: CreditCard, badge: pendingCount > 0 ? pendingCount : undefined },
    { id: 'system', label: 'System & DB', icon: Server },
    { id: 'logs', label: 'Global Logs', icon: ScrollText },
    { id: 'guide', label: 'How to Use', icon: BookOpen },
  ];

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Dark Charcoal Backend Rail */}
      <aside className="hidden w-[228px] shrink-0 flex-col bg-[#111315] text-white lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-white/10 px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500 text-xs font-bold text-[#111315]">
            TB
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">My Backend</div>
            <div className="text-[10px] text-white/50">Master Control</div>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 p-2.5">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs font-medium transition ${
                  active ? 'bg-white/12 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${item.id === 'payments' ? 'bg-amber-500/20 text-amber-300' : 'bg-white/10 text-white/80'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1.5 border-t border-white/10 p-3 text-xs">
          <a
            href={import.meta.env.VITE_PUBLIC_APP_URL || 'https://tableback-cafes.netlify.app'}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-center text-white/80 hover:bg-white/5 hover:text-white"
          >
            Public Cafe App <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            onClick={() => {
              setToken('admin', null);
              setAuthed(false);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-md py-1.5 text-white/60 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:px-6">
          <div className="flex items-center gap-2.5">
            <button onClick={() => setMobileNav((v) => !v)} className="rounded-md border border-border p-1.5 lg:hidden">
              {mobileNav ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <h1 className="text-base font-semibold text-ink">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowOffer(true)}
              className="hidden h-9 items-center gap-1.5 rounded-md border border-pine/30 bg-pine-soft px-3 text-xs font-semibold text-pine hover:bg-pine hover:text-white sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" /> Offers &amp; Plans
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-pine px-3 py-1.5 text-xs font-semibold text-white hover:bg-pine-hover"
            >
              <Plus className="h-3.5 w-3.5" /> New Business
            </button>
          </div>
        </header>

        {mobileNav && (
          <div className="grid grid-cols-2 gap-1 border-b border-border bg-[#111315] p-2.5 text-white lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setMobileNav(false);
                }}
                className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs ${tab === item.id ? 'bg-white/15 text-white' : 'text-white/70'}`}
              >
                <item.icon className="h-3.5 w-3.5" /> {item.label}
              </button>
            ))}
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-5 pb-20 lg:p-6">
          {toast && (
            <div className="rounded-md border border-sage/30 bg-sage-soft px-4 py-2.5 text-xs font-medium text-sage">
              {toast}
            </div>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && kpis && (
            <div className="space-y-6">
              <div className="tb-panel grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-5 sm:divide-y-0">
                <div className="p-4">
                  <div className="text-xs text-muted">Active Cafes</div>
                  <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{kpis.activeCafes}</div>
                </div>
                <div className="p-4">
                  <div className="text-xs text-muted">MRR</div>
                  <div className="mt-1 text-2xl font-semibold tabular-nums text-pine">{formatInr(kpis.mrrInr)}</div>
                </div>
                <div className="p-4">
                  <div className="text-xs text-muted">Pending UPI</div>
                  <div className={`mt-1 text-2xl font-semibold tabular-nums ${kpis.pendingUpiCount > 0 ? 'text-ochre' : 'text-ink'}`}>
                    {kpis.pendingUpiCount}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-xs text-muted">Messages</div>
                  <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{kpis.totalMessages}</div>
                </div>
                <div className="p-4">
                  <div className="text-xs text-muted">Near Cap</div>
                  <div className={`mt-1 text-2xl font-semibold tabular-nums ${kpis.nearCapCount > 0 ? 'text-brick' : 'text-ink'}`}>
                    {kpis.nearCapCount}
                  </div>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="tb-panel">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <span className="text-sm font-semibold text-ink">Cafes Near Monthly Cap (&gt;75%)</span>
                    <button onClick={() => setTab('tenants')} className="text-xs font-medium text-pine hover:underline">
                      Manage quotas
                    </button>
                  </div>
                  <div className="divide-y divide-border">
                    {nearCapCafes.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-muted">All cafes are comfortably inside their monthly caps.</p>
                    ) : (
                      nearCapCafes.map((nc, i) => (
                        <div key={i} className="flex items-center justify-between px-4 py-3 text-xs">
                          <div>
                            <div className="font-semibold text-ink">{nc.name}</div>
                            <div className="text-muted capitalize">{nc.channel} cap</div>
                          </div>
                          <span className="font-mono font-semibold text-brick">
                            {nc.used} / {nc.limit}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="tb-panel">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <span className="text-sm font-semibold text-ink">Global Automation Runner</span>
                  </div>
                  <div className="space-y-3 p-4">
                    <p className="text-xs leading-relaxed text-muted">
                      Trigger birthday countdown (-7d), exact birthday wishes (IST + Feb 29 safe), and win-back rules across every active cafe from your backend.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => handleRunAllAutomations(true)} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-xs font-medium hover:border-ink/40">
                        <Play className="h-3.5 w-3.5" /> Dry-Run All Cafes
                      </button>
                      <button onClick={() => handleRunAllAutomations(false)} className="inline-flex items-center gap-1.5 rounded-md bg-pine px-3 py-2 text-xs font-semibold text-white hover:bg-pine-hover">
                        <Play className="h-3.5 w-3.5" /> Execute Live Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TENANTS */}
          {tab === 'tenants' && (
            <div className="tb-panel overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-xs">
                <thead className="border-b border-border bg-linen text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Cafe &amp; Links</th>
                    <th className="px-4 py-3 font-medium">Connected KPIs</th>
                    <th className="px-4 py-3 font-medium">Plan &amp; Expiry</th>
                    <th className="px-4 py-3 font-medium">Quotas (Used / Cap)</th>
                    <th className="px-4 py-3 font-medium text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {cafes.map((c) => {
                    const publicBase = import.meta.env.VITE_PUBLIC_APP_URL || 'https://tableback-cafes.netlify.app';
                    const ownerUrl = `${publicBase}/c/${c.slug}/owner`;
                    return (
                      <tr key={c.id} className="hover:bg-canvas/50">
                        <td className="px-4 py-3.5">
                          <div className="text-sm font-semibold text-ink">{c.name}</div>
                          <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-muted">
                            <span>/c/{c.slug}</span>
                            <button
                              onClick={() => copyText(c.id, ownerUrl)}
                              className="inline-flex items-center gap-1 rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] text-ink hover:border-pine"
                            >
                              {copiedKey === c.id ? <Check className="h-3 w-3 text-pine" /> : <Copy className="h-3 w-3" />}
                              Copy Owner URL
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[11px] tabular-nums">
                          <div className="font-semibold text-ink">{c.guests} guests ({c.optedIn ?? c.guests} opted in)</div>
                          <div className="text-muted">{c.campaignCount ?? 0} campaigns · {c.redemptionsCount ?? 0} redemptions</div>
                          <div className="font-mono font-medium text-pine">{formatInr(c.repeatRevenueInr ?? 0)} repeat bills</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <select
                              value={c.planTier}
                              onChange={(e) => handlePlanChange(c.id, e.target.value as 'starter' | 'growth' | 'pro')}
                              className="rounded border border-border bg-surface px-2 py-1 text-[11px] font-medium capitalize"
                            >
                              <option value="starter">Starter (₹500)</option>
                              <option value="growth">Growth (₹1,000)</option>
                              <option value="pro">Pro (₹2,000)</option>
                            </select>
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${c.planStatus === 'active' ? 'bg-sage-soft text-sage' : 'bg-brick-soft text-brick'}`}>
                              {c.planStatus}
                            </span>
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-muted">Exp: {c.planExpiresAt.slice(0, 10)}</div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px] tabular-nums">
                          <div>WA: {c.quota.whatsapp.used}/{c.quota.whatsapp.totalLimit} ({c.channels.wa})</div>
                          <div>Email: {c.quota.email.used}/{c.quota.email.totalLimit} ({c.channels.email})</div>
                          <div>SMS: {c.quota.sms.used}/{c.quota.sms.totalLimit} ({c.channels.sms})</div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button onClick={() => handleCafeAction(c.id, 'extend_30d')} className="rounded border border-border bg-surface px-2 py-1 hover:border-pine">+30d</button>
                            <button onClick={() => handleCafeAction(c.id, 'grant_topup', 'wa_250')} className="rounded border border-border bg-surface px-2 py-1 hover:border-pine">+250 WA</button>
                            <button onClick={() => handleCafeAction(c.id, c.planStatus === 'active' ? 'suspend' : 'activate')} className="rounded border border-border bg-surface px-2 py-1 text-ochre hover:border-ochre">
                              {c.planStatus === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                            <button onClick={() => handleImpersonate(c.id)} className="inline-flex items-center gap-1 rounded bg-ink px-2 py-1 font-medium text-white">
                              Owner <ArrowUpRight className="h-3 w-3" />
                            </button>
                            <button onClick={() => handleDeleteCafe(c.id, c.name)} className="rounded border border-border p-1 text-muted hover:border-brick hover:text-brick" title="Delete cafe">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* CAMPAIGNS (ALL CAFES) */}
          {tab === 'campaigns' && (
            <div className="tb-panel overflow-x-auto">
              <div className="border-b border-border px-4 py-3 text-sm font-semibold text-ink">
                All Campaigns Across Cafes ({campaigns.length})
              </div>
              {campaigns.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-muted">No campaigns sent yet.</p>
              ) : (
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead className="border-b border-border bg-linen text-muted">
                    <tr>
                      <th className="px-4 py-3 font-medium">Cafe &amp; Plan</th>
                      <th className="px-4 py-3 font-medium">Campaign Title</th>
                      <th className="px-4 py-3 font-medium">Channel</th>
                      <th className="px-4 py-3 font-medium">Sent / Recipients</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {campaigns.map((cp) => (
                      <tr key={cp.id} className="hover:bg-canvas/50">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-ink">{cp.cafeName}</div>
                          <div className="font-mono text-[10px] uppercase text-muted">{cp.planTier}</div>
                        </td>
                        <td className="px-4 py-3 font-medium text-ink">{cp.title}</td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-linen px-2 py-0.5 font-mono text-[10px] uppercase text-ink">
                            {cp.channel}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-ink">
                          {cp.sentCount} / {cp.recipientCount}
                          {cp.blockedCount > 0 && (
                            <span className="ml-1.5 text-brick">({cp.blockedCount} blocked)</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-sage-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-sage">
                            {cp.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[11px] text-muted">
                          {cp.createdAt.slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* PAYMENTS */}
          {tab === 'payments' && (
            <div className="tb-panel divide-y divide-border">
              {payments.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">{p.cafeName}</span>
                      <span className="font-mono text-xs text-muted">{p.invoiceNumber}</span>
                      <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${p.status === 'PAID' ? 'bg-sage-soft text-sage' : p.status === 'REJECTED' ? 'bg-brick-soft text-brick' : 'bg-ochre-soft text-ochre'}`}>
                        {p.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-muted">
                      {p.kind === 'plan' ? `${p.planTier?.toUpperCase()} Plan · ${p.months} month(s)` : `Top-up: ${p.topupPack || 'Prepaid Bonus Pack'}`}{' '}
                      {p.setupFeeWaived === 1 && '· ₹750 setup waived'} · Method: <strong className="text-ink">{p.method}</strong>
                      {p.utrNumber && <> · UTR: <code className="font-mono font-semibold text-ink">{p.utrNumber}</code></>}
                    </div>
                    {p.screenshotNote && <p className="mt-1 text-xs text-muted">Note: {p.screenshotNote}</p>}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-lg font-semibold tabular-nums text-ink">{formatInr(p.amountInr)}</span>
                    {p.status === 'PENDING_VERIFICATION' && (
                      <div className="flex gap-1.5">
                        <button onClick={() => handleApprove(p.id)} className="inline-flex items-center gap-1 rounded-md bg-pine px-3 py-1.5 text-xs font-semibold text-white">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button onClick={() => handleReject(p.id)} className="inline-flex items-center gap-1 rounded-md border border-brick/40 bg-brick-soft px-3 py-1.5 text-xs font-semibold text-brick">
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SYSTEM & DB HEALTH */}
          {tab === 'system' && system && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="tb-panel">
                <div className="border-b border-border px-4 py-3 text-sm font-semibold text-ink">Runtime & Integrations</div>
                <div className="divide-y divide-border text-xs">
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-muted">Database Engine</span>
                    <code className="font-mono font-medium text-ink">{system.runtime.dbEngine}</code>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-muted">API Port / Mode</span>
                    <code className="font-mono text-ink">:{system.runtime.port} ({system.runtime.nodeEnv})</code>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-muted">Platform UPI ID</span>
                    <code className="font-mono text-ink">{system.integrations.platformUpiId}</code>
                  </div>
                  {[
                    { label: 'Meta Embedded Signup v5 Keys', ok: system.integrations.metaWhatsApp },
                    { label: 'Razorpay Live Keys', ok: system.integrations.razorpay },
                    { label: 'Razorpay Webhook Secret', ok: system.integrations.razorpayWebhook },
                    { label: 'Supabase Postgres URL', ok: system.integrations.supabaseUrl },
                  ].map((it) => (
                    <div key={it.label} className="flex items-center justify-between px-4 py-3">
                      <span className="text-muted">{it.label}</span>
                      <span className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${it.ok ? 'bg-sage-soft text-sage' : 'bg-linen text-muted'}`}>
                        {it.ok ? 'CONFIGURED' : 'SANDBOX'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="tb-panel">
                <div className="border-b border-border px-4 py-3 text-sm font-semibold text-ink">Database Table Row Counts</div>
                <div className="divide-y divide-border text-xs">
                  {Object.entries(system.tables).map(([tbl, count]) => (
                    <div key={tbl} className="flex items-center justify-between px-4 py-2.5">
                      <code className="font-mono text-ink">{tbl}</code>
                      <span className="font-mono font-semibold tabular-nums text-pine">{count} rows</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* GLOBAL LOGS */}
          {tab === 'logs' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="tb-panel">
                <div className="border-b border-border px-4 py-3 text-sm font-semibold text-ink">Admin & System Audit Logs</div>
                <div className="divide-y divide-border">
                  {auditLogs.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                      <div className="min-w-0 truncate">
                        <code className="font-mono font-semibold text-ink">{l.action}</code>
                        <span className="ml-2 text-muted">{l.actorRole}</span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-muted">{l.createdAt.slice(5, 16).replace('T', ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="tb-panel">
                <div className="border-b border-border px-4 py-3 text-sm font-semibold text-ink">Outbound Message Logs (All Cafes)</div>
                <div className="divide-y divide-border">
                  {msgLogs.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                      <div className="min-w-0 truncate">
                        <span className="rounded bg-linen px-1.5 py-0.5 font-mono text-[10px] uppercase">{m.channel}</span>
                        <span className="ml-2 font-medium text-ink">{m.cafeSlug}</span>
                        <span className="ml-1 text-muted">→ {m.recipient}</span>
                      </div>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${m.status === 'BLOCKED_CAP' ? 'bg-brick-soft text-brick' : 'bg-sage-soft text-sage'}`}>
                        {m.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* HOW TO USE (PLATFORM OWNER) */}
          {tab === 'guide' && (
            <SetupGuide
              storageKey="tb_admin_guide"
              heading="How to Run Your TableBack Backend"
              subtitle="Your personal operator checklist for onboarding cafes, collecting revenue, and going live."
              steps={[
                {
                  id: 'a1',
                  title: 'Create a new cafe tenant in 10 seconds',
                  detail: 'Click "New Cafe" in the top bar. Pick a short URL slug (no spaces), select Starter/Growth/Pro, and set their Owner + Cashier PINs.',
                  actionLabel: 'Create Cafe',
                  onAction: () => setShowCreate(true),
                },
                {
                  id: 'a2',
                  title: 'Send the owner their links via WhatsApp',
                  detail: 'Open "All Cafes" and click "Copy Owner URL". Share /c/:slug/owner (their PIN) and /c/:slug/cashier (counter staff PIN).',
                  actionLabel: 'Go to All Cafes',
                  onAction: () => setTab('tenants'),
                },
                {
                  id: 'a3',
                  title: 'Approve incoming manual UPI payments',
                  detail: 'When a cafe pays via zero-fee UPI QR and enters their 12-digit UTR, check your bank app and click Approve under "UPI Approvals". Their plan extends automatically.',
                  actionLabel: 'Open UPI Approvals',
                  onAction: () => setTab('payments'),
                },
                {
                  id: 'a4',
                  title: 'Verify system health & switch to live keys when ready',
                  detail: 'Check "System & DB" to confirm which integrations are still in Sandbox vs configured. Follow DEPLOYMENT.md to add live Meta, Razorpay, and Supabase keys.',
                  actionLabel: 'Open System & DB',
                  onAction: () => setTab('system'),
                },
              ]}
            />
          )}
        </main>
      </div>

      {/* Create Cafe Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleCreateCafe} className="w-full max-w-md space-y-4 rounded-xl border border-border bg-surface p-6">
            <h2 className="text-lg font-semibold text-ink">Create New Cafe Tenant</h2>
            <div>
              <label className="mb-1 block text-xs font-medium">Cafe name</label>
              <input
                required
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (!newSlug) setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20));
                }}
                placeholder="e.g. Third Wave Indiranagar"
                className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">URL slug</label>
                <input required value={newSlug} onChange={(e) => setNewSlug(e.target.value)} className="w-full rounded-md border border-border bg-canvas px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">City</label>
                <input value={newCity} onChange={(e) => setNewCity(e.target.value)} className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Plan</label>
                <select value={newPlan} onChange={(e) => setNewPlan(e.target.value as 'starter' | 'growth' | 'pro')} className="w-full rounded-md border border-border bg-canvas px-2 py-2 text-xs">
                  <option value="starter">Starter ₹500</option>
                  <option value="growth">Growth ₹1k</option>
                  <option value="pro">Pro ₹2k</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Owner PIN</label>
                <input value={newOwnerPin} onChange={(e) => setNewOwnerPin(e.target.value)} className="w-full rounded-md border border-border bg-canvas px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Cashier PIN</label>
                <input value={newCashierPin} onChange={(e) => setNewCashierPin(e.target.value)} className="w-full rounded-md border border-border bg-canvas px-3 py-2 font-mono text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-md border border-border px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-md bg-pine px-4 py-2 text-xs font-semibold text-white">Create Cafe</button>
            </div>
          </form>
        </div>
      )}
      <OfferPlanModal open={showOffer} onClose={() => setShowOffer(false)} contextLabel="Platform Plan & Collective Quote" />
    </div>
  );
};

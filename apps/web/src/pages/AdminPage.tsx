import React, { useEffect, useState } from 'react';
import {
  Building2,
  CreditCard,
  Activity,
  ScrollText,
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  AlertCircle,
  LogOut,
  Plus,
  Play,
  RefreshCw,
  ExternalLink,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { apiFetch, ApiError, formatInr, formatShortDate, getToken, setToken } from '../lib/api';

type AdminTab = 'cafes' | 'payments' | 'plans' | 'diagnostics' | 'logs';

interface AdminCafe {
  id: string;
  slug: string;
  name: string;
  city: string;
  planTier: 'starter' | 'growth' | 'pro';
  planStatus: string;
  planExpiresAt: string;
  guests: number;
  redemptionsCount: number;
  monthlyPriceInr: number;
}

interface AdminPayment {
  id: string;
  cafeName: string;
  cafeSlug: string;
  invoiceNumber: string;
  kind: string;
  planTier: string | null;
  months: number;
  amountInr: number;
  method: string;
  status: string;
  utrNumber: string | null;
  createdAt: string;
}

interface PlanRow {
  tier: 'starter' | 'growth' | 'pro';
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  emailCap: number;
  smsCap: number;
}

interface HealthItem {
  status: string;
  message?: string;
  error?: string;
  httpStatus?: number;
  latencyMs?: number;
  engine?: string;
}

interface HealthPayload {
  checkedAt: string;
  database: HealthItem;
  whatsapp: HealthItem;
  brevo: HealthItem;
  sms: HealthItem;
  cron: HealthItem;
}

interface MsgLog {
  id: string;
  cafeSlug: string;
  channel: string;
  adapter: string;
  recipient: string;
  status: string;
  reason: string | null;
  providerHttpStatus: number | null;
  providerErrorCode: string | null;
  providerErrorDetail: string | null;
  createdAt: string;
}

interface AuditLog {
  id: string;
  actorRole: string;
  action: string;
  cafeSlug: string | null;
  detailsJson: string | null;
  createdAt: string;
}

export const AdminPage: React.FC = () => {
  const [authed, setAuthed] = useState(() => Boolean(getToken('admin')));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState('');

  const [tab, setTab] = useState<AdminTab>('cafes');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [cafes, setCafes] = useState<AdminCafe[]>([]);
  const [adminKpis, setAdminKpis] = useState<{
    activeCafes: number;
    totalCafes: number;
    mrrInr: number;
    pendingUpiCount: number;
    totalMessages: number;
  } | null>(null);
  const [ledger, setLedger] = useState<
    Array<{ id: string; cafeSlug: string; channel: string; delta: number; balanceAfter: number; reason: string; createdAt: string }>
  >([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [healthBusy, setHealthBusy] = useState(false);
  const [msgLogs, setMsgLogs] = useState<MsgLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Create cafe form
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPlan, setNewPlan] = useState<'test' | 'starter' | 'growth' | 'pro'>('starter');
  const [newOwnerPin, setNewOwnerPin] = useState('');
  const [newCashierPin, setNewCashierPin] = useState('');

  // Diagnostics test-send state
  const [testChannel, setTestChannel] = useState<'whatsapp' | 'brevo' | 'sms'>('brevo');
  const [testTo, setTestTo] = useState('');
  const [testResult, setTestResult] = useState<string>('');
  const [testBusy, setTestBusy] = useState(false);

  // Option B: Per-cafe Sender & Limits modal state
  const [senderCafe, setSenderCafe] = useState<{ id: string; name: string; slug: string } | null>(null);
  const [senderForm, setSenderForm] = useState({
    waMode: 'central' as 'central' | 'dedicated',
    waWabaId: '',
    waPhoneNumberId: '',
    waDisplayPhone: '',
    waAccessToken: '',
    waTokenHint: '',
    emailMode: 'central_brevo' as 'central_brevo' | 'dedicated_brevo',
    emailSender: '',
    emailSenderName: '',
    brevoApiKey: '',
    emailSecretHint: '',
    waMarketingRemaining: 200,
    waUtilityRemaining: 300,
    emailRemaining: 500,
    smsRemaining: 0,
  });
  const [senderBusy, setSenderBusy] = useState(false);

  // Cron dry-run output
  const [cronOutput, setCronOutput] = useState<string>('');

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadAll = async () => {
    try {
      const [ov, c, p, pl, l, led] = await Promise.all([
        apiFetch<{ kpis: NonNullable<typeof adminKpis> }>('/api/admin/overview', { scope: 'admin' }),
        apiFetch<{ cafes: AdminCafe[] }>('/api/admin/cafes', { scope: 'admin' }),
        apiFetch<{ payments: AdminPayment[] }>('/api/admin/payments/pending', { scope: 'admin' }),
        apiFetch<{ plans: PlanRow[] }>('/api/admin/plans', { scope: 'admin' }),
        apiFetch<{ messageLogs: MsgLog[]; auditLogs: AuditLog[] }>('/api/admin/logs', { scope: 'admin' }),
        apiFetch<{ entries: typeof ledger }>('/api/admin/ledger', { scope: 'admin' }),
      ]);
      setAdminKpis(ov.kpis || null);
      setCafes(c.cafes || []);
      setPayments(p.payments || []);
      setPlans(pl.plans || []);
      setMsgLogs(l.messageLogs || []);
      setAuditLogs(l.auditLogs || []);
      setLedger(led.entries || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToken('admin', null);
        setAuthed(false);
      } else {
        flash(err instanceof ApiError ? err.message : 'Could not load admin data.', 'err');
      }
    }
  };

  const runHealth = async () => {
    setHealthBusy(true);
    try {
      const res = await apiFetch<HealthPayload>('/api/admin/channels/health', { scope: 'admin' });
      setHealth(res);
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Health check failed.', 'err');
    } finally {
      setHealthBusy(false);
    }
  };

  useEffect(() => {
    if (authed) {
      loadAll();
      runHealth();
    }
  }, [authed]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthBusy(true);
    try {
      const res = await apiFetch<{ token: string }>('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      setToken('admin', res.token);
      setPassword('');
      setAuthed(true);
    } catch (err) {
      setAuthErr(err instanceof ApiError ? err.message : 'Invalid credentials.');
    } finally {
      setAuthBusy(false);
    }
  };

  const createCafe = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/cafes', {
        method: 'POST',
        scope: 'admin',
        body: JSON.stringify({
          name: newName.trim(),
          slug: newSlug.trim().toLowerCase(),
          city: newCity.trim() || 'Bengaluru',
          planTier: newPlan,
          ownerPin: newOwnerPin,
          cashierPin: newCashierPin,
        }),
      });
      setShowCreate(false);
      setNewName('');
      setNewSlug('');
      setNewCity('');
      setNewOwnerPin('');
      setNewCashierPin('');
      flash('Cafe created.');
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Could not create cafe.', 'err');
    }
  };

  const cafeAction = async (id: string, action: 'suspend' | 'activate' | 'extend_30d') => {
    try {
      await apiFetch(`/api/admin/cafes/${id}/action`, {
        method: 'POST',
        scope: 'admin',
        body: JSON.stringify({ action }),
      });
      flash(`Updated cafe (${action}).`);
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Action failed.', 'err');
    }
  };

  const decidePayment = async (id: string, approve: boolean) => {
    try {
      await apiFetch(`/api/admin/payments/${id}/${approve ? 'approve' : 'reject'}`, {
        method: 'POST',
        scope: 'admin',
        body: JSON.stringify({}),
      });
      flash(approve ? 'Payment approved and plan activated.' : 'Payment rejected.');
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Payment update failed.', 'err');
    }
  };

  const savePlan = async (row: PlanRow) => {
    try {
      await apiFetch(`/api/admin/plans/${row.tier}`, {
        method: 'PUT',
        scope: 'admin',
        body: JSON.stringify({
          priceMonthlyInr: Number(row.priceMonthlyInr),
          waMarketingCap: Number(row.waMarketingCap),
          waUtilityCap: Number(row.waUtilityCap),
          emailCap: Number(row.emailCap),
          smsCap: Number(row.smsCap),
        }),
      });
      flash(`${row.name} plan caps updated.`);
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Could not update plan.', 'err');
    }
  };

  const sendDiagnosticTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestBusy(true);
    setTestResult('');
    try {
      const res = await fetch(`${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api/admin/channels/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken('admin') || ''}`,
        },
        credentials: 'include',
        body: JSON.stringify({ channel: testChannel, to: testTo.trim() }),
      });
      const json = await res.json();
      setTestResult(JSON.stringify({ httpStatus: res.status, ...json }, null, 2));
      loadAll();
    } catch (err) {
      setTestResult(JSON.stringify({ error: err instanceof Error ? err.message : 'Network error' }, null, 2));
    } finally {
      setTestBusy(false);
    }
  };

  const openSenderModal = async (c: AdminCafe) => {
    setSenderCafe({ id: c.id, name: c.name, slug: c.slug });
    try {
      const res = await apiFetch<{
        channels: {
          waMode: 'central' | 'dedicated';
          waWabaId: string;
          waPhoneNumberId: string;
          waDisplayPhone: string;
          waTokenHint: string;
          emailMode: 'central_brevo' | 'dedicated_brevo';
          emailSender: string;
          emailSenderName: string;
          emailSecretHint: string;
        };
        quota: {
          waMarketingRemaining: number;
          waUtilityRemaining: number;
          emailRemaining: number;
          smsRemaining: number;
        } | null;
      }>(`/api/admin/cafes/${c.id}/channels`, { scope: 'admin' });
      setSenderForm({
        ...res.channels,
        waAccessToken: '',
        brevoApiKey: '',
        waMarketingRemaining: res.quota?.waMarketingRemaining ?? 0,
        waUtilityRemaining: res.quota?.waUtilityRemaining ?? 0,
        emailRemaining: res.quota?.emailRemaining ?? 0,
        smsRemaining: res.quota?.smsRemaining ?? 0,
      });
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Could not load sender settings.', 'err');
    }
  };

  const saveSenderSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderCafe) return;
    setSenderBusy(true);
    try {
      await apiFetch(`/api/admin/cafes/${senderCafe.id}/channels`, {
        method: 'PUT',
        scope: 'admin',
        body: JSON.stringify({
          waMode: senderForm.waMode,
          waWabaId: senderForm.waWabaId,
          waPhoneNumberId: senderForm.waPhoneNumberId,
          waDisplayPhone: senderForm.waDisplayPhone,
          ...(senderForm.waAccessToken.trim() ? { waAccessToken: senderForm.waAccessToken.trim() } : {}),
          emailMode: senderForm.emailMode,
          emailSender: senderForm.emailSender,
          emailSenderName: senderForm.emailSenderName,
          ...(senderForm.brevoApiKey.trim() ? { brevoApiKey: senderForm.brevoApiKey.trim() } : {}),
          waMarketingRemaining: Number(senderForm.waMarketingRemaining),
          waUtilityRemaining: Number(senderForm.waUtilityRemaining),
          emailRemaining: Number(senderForm.emailRemaining),
          smsRemaining: Number(senderForm.smsRemaining),
        }),
      });
      flash(`Saved dedicated sender & limits for ${senderCafe.name}.`);
      setSenderCafe(null);
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Save failed.', 'err');
    } finally {
      setSenderBusy(false);
    }
  };

  const impersonateCafe = async (c: AdminCafe) => {
    try {
      const res = await apiFetch<{ token: string; slug: string; name?: string }>(`/api/admin/cafes/${c.id}/impersonate`, {
        method: 'POST',
        scope: 'admin',
        body: JSON.stringify({}),
      });
      setToken('owner', res.token, res.slug, res.name || c.name);
      window.open(`/c/${res.slug}/owner`, '_blank');
      flash(`Opened ${c.name} Owner Dashboard in a new tab.`);
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Impersonation failed.', 'err');
    }
  };

  const deleteCafe = async (c: AdminCafe) => {
    if (!window.confirm(`Permanently delete ${c.name} (/q/${c.slug}) and all its data?`)) return;
    try {
      await apiFetch(`/api/admin/cafes/${c.id}`, { method: 'DELETE', scope: 'admin' });
      flash(`Deleted ${c.name}.`);
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Delete failed.', 'err');
    }
  };

  const runCronDryRun = async (dryRun = true) => {
    try {
      const res = await apiFetch<Record<string, unknown>>('/api/admin/run-scheduled', {
        method: 'POST',
        scope: 'admin',
        body: JSON.stringify({ dryRun }),
      });
      setCronOutput(JSON.stringify(res, null, 2));
      flash(dryRun ? 'Scheduled cron dry-run completed.' : 'Live scheduled job executed.');
      loadAll();
    } catch (err) {
      setCronOutput(JSON.stringify({ error: err instanceof Error ? err.message : 'Failed' }, null, 2));
    }
  };

  if (!authed) {
    return (
      <div className="paper-grain flex min-h-screen items-center justify-center bg-[#FAF7F2] px-5 text-[#1F1A17]">
        <div className="tb-card w-full max-w-sm p-7 sm:p-8">
          <BrandLogo size="sm" subtext="Founder Console" />
          <h1 className="font-display mt-6 text-2xl font-semibold">Admin sign in</h1>
          <p className="mt-1 text-xs text-[#6B6056]">
            Restricted to TableBack administrators.
          </p>

          {authErr && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B24334]/25 bg-[#FAECEA] px-3 py-2.5 text-xs text-[#B24334]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{authErr}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Admin email</label>
              <input
                type="email"
                className="tb-input"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#6B6056]">Password</label>
              <input
                type="password"
                className="tb-input"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" disabled={authBusy} className="tb-btn-espresso w-full py-3 text-sm">
              {authBusy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingCount = payments.filter((p) => p.status === 'PENDING_VERIFICATION').length;

  const navItems: Array<{ id: AdminTab; label: string; icon: LucideIcon; badge?: number }> = [
    { id: 'cafes', label: 'Cafes', icon: Building2 },
    { id: 'payments', label: 'Payments', icon: CreditCard, badge: pendingCount || undefined },
    { id: 'plans', label: 'Plan caps', icon: SlidersHorizontal },
    { id: 'diagnostics', label: 'Diagnostics', icon: Activity },
    { id: 'logs', label: 'Logs & Cron', icon: ScrollText },
  ];

  const badgeClass = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'PASS' || s === 'OK' || s === 'SENT' || s === 'DELIVERED') return 'bg-[#EAF3EE] text-[#2D6A4F]';
    if (s === 'MISSING_CREDENTIAL') return 'bg-[#FBF2E6] text-[#B26A27]';
    return 'bg-[#FAECEA] text-[#B24334]';
  };

  return (
    <div className="paper-grain min-h-screen bg-[#FAF7F2] text-[#1F1A17]">
      <header className="border-b border-[#E6DFD3] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <BrandLogo size="sm" subtext="Founder Admin" />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                loadAll();
                runHealth();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1F1A17] hover:border-[#B58A42]"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setToken('admin', null);
                setAuthed(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[#6B6056] hover:bg-[#FAECEA] hover:text-[#B24334]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sign out
            </button>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 pb-2 sm:px-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active ? 'bg-[#F7F1E3] text-[#1F1A17]' : 'text-[#6B6056] hover:text-[#1F1A17]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {item.label}
                {item.badge && (
                  <span className="tabular-nums rounded-full bg-[#B58A42] px-1.5 py-0.5 text-[10px] text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {toast && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
              toast.type === 'ok'
                ? 'border-[#2D6A4F]/25 bg-[#EAF3EE] text-[#2D6A4F]'
                : 'border-[#B24334]/25 bg-[#FAECEA] text-[#B24334]'
            }`}
          >
            {toast.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* CAFES */}
        {tab === 'cafes' && (
          <div className="space-y-5">
            {adminKpis && (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="tb-card p-5">
                  <p className="text-xs text-[#6B6056]">Active Cafes</p>
                  <p className="font-display tabular-nums mt-1 text-3xl font-semibold text-[#1F1A17]">
                    {adminKpis.activeCafes} <span className="text-sm font-normal text-[#6B6056]">/ {adminKpis.totalCafes}</span>
                  </p>
                </div>
                <div className="tb-card p-5">
                  <p className="text-xs text-[#6B6056]">Est. Monthly MRR</p>
                  <p className="font-display tabular-nums mt-1 text-3xl font-semibold text-[#2D6A4F]">
                    {formatInr(adminKpis.mrrInr)}
                  </p>
                </div>
                <div className="tb-card p-5">
                  <p className="text-xs text-[#6B6056]">Pending UPI Approvals</p>
                  <p className="font-display tabular-nums mt-1 text-3xl font-semibold text-[#B26A27]">
                    {adminKpis.pendingUpiCount}
                  </p>
                </div>
                <div className="tb-card p-5">
                  <p className="text-xs text-[#6B6056]">Total Messages Logged</p>
                  <p className="font-display tabular-nums mt-1 text-3xl font-semibold text-[#1F1A17]">
                    {adminKpis.totalMessages.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-semibold">Cafes ({cafes.length})</h1>
              <button
                type="button"
                onClick={() => setShowCreate((v) => !v)}
                className="tb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Add cafe
              </button>
            </div>

            {showCreate && (
              <form onSubmit={createCafe} className="tb-card grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
                <input className="tb-input" placeholder="Cafe name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
                <input className="tb-input" placeholder="slug-handle" value={newSlug} onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} required />
                <input className="tb-input" placeholder="City" value={newCity} onChange={(e) => setNewCity(e.target.value)} required />
                <select className="tb-input" value={newPlan} onChange={(e) => setNewPlan(e.target.value as typeof newPlan)}>
                  <option value="test">Test Pass (₹5)</option>
                  <option value="starter">Starter (₹500)</option>
                  <option value="growth">Growth (₹1,000)</option>
                  <option value="pro">Pro (₹2,000)</option>
                </select>
                <input className="tb-input tabular-nums" placeholder="Owner PIN (4–8 digits)" value={newOwnerPin} onChange={(e) => setNewOwnerPin(e.target.value.replace(/\D/g, '').slice(0, 8))} required />
                <input className="tb-input tabular-nums" placeholder="Staff PIN (4–8 digits)" value={newCashierPin} onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, '').slice(0, 8))} required />
                <button type="submit" className="tb-btn-espresso py-2.5 text-sm sm:col-span-3">
                  Create cafe account
                </button>
              </form>
            )}

            <div className="tb-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                      <th className="px-5 py-3 font-medium">Cafe</th>
                      <th className="px-5 py-3 font-medium">Plan</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Guests</th>
                      <th className="px-5 py-3 font-medium">Expires</th>
                      <th className="px-5 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DFD3]">
                    {cafes.map((c) => (
                      <tr key={c.id}>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-[#1F1A17]">{c.name}</p>
                          <p className="text-[#6B6056]">/q/{c.slug} · {c.city}</p>
                        </td>
                        <td className="tabular-nums px-5 py-3.5 uppercase text-[#1F1A17]">
                          {c.planTier} ({formatInr(c.monthlyPriceInr)})
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`rounded-full px-2.5 py-0.5 font-medium ${c.planStatus === 'active' ? 'bg-[#EAF3EE] text-[#2D6A4F]' : 'bg-[#FAECEA] text-[#B24334]'}`}>
                            {c.planStatus}
                          </span>
                        </td>
                        <td className="tabular-nums px-5 py-3.5 text-[#1F1A17]">{c.guests}</td>
                        <td className="tabular-nums px-5 py-3.5 text-[#6B6056]">{formatShortDate(c.planExpiresAt)}</td>
                        <td className="space-x-1.5 whitespace-nowrap px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => impersonateCafe(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] px-2.5 py-1 font-medium text-[#1F1A17] hover:border-[#B58A42]"
                            title="Open Owner Dashboard"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => openSenderModal(c)}
                            className="rounded-lg border border-[#B58A42]/40 bg-[#F7F1E3] px-2.5 py-1 font-medium text-[#966F2F] hover:border-[#B58A42]"
                          >
                            Sender
                          </button>
                          <button
                            type="button"
                            onClick={() => cafeAction(c.id, 'extend_30d')}
                            className="rounded-lg border border-[#E6DFD3] px-2.5 py-1 font-medium hover:border-[#B58A42]"
                          >
                            +30d
                          </button>
                          <button
                            type="button"
                            onClick={() => cafeAction(c.id, c.planStatus === 'active' ? 'suspend' : 'activate')}
                            className="rounded-lg border border-[#E6DFD3] px-2.5 py-1 font-medium hover:border-[#B24334]"
                          >
                            {c.planStatus === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCafe(c)}
                            className="inline-flex items-center rounded-lg border border-[#E6DFD3] p-1 text-[#6B6056] hover:border-[#B24334] hover:text-[#B24334]"
                            title="Delete cafe"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PAYMENTS */}
        {tab === 'payments' && (
          <div className="space-y-5">
            <h1 className="font-display text-2xl font-semibold">Manual UPI queue &amp; Razorpay history</h1>
            <div className="tb-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                      <th className="px-5 py-3 font-medium">Invoice / Cafe</th>
                      <th className="px-5 py-3 font-medium">Plan</th>
                      <th className="px-5 py-3 font-medium">Amount</th>
                      <th className="px-5 py-3 font-medium">Method / UTR</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DFD3]">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-[#6B6056]">
                          No payments submitted yet.
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-5 py-3.5">
                            <p className="tabular-nums font-semibold text-[#1F1A17]">{p.invoiceNumber}</p>
                            <p className="text-[#6B6056]">{p.cafeName}</p>
                          </td>
                          <td className="px-5 py-3.5 text-[#1F1A17]">{p.planTier || p.kind} ({p.months}m)</td>
                          <td className="tabular-nums px-5 py-3.5 font-semibold text-[#1F1A17]">{formatInr(p.amountInr)}</td>
                          <td className="tabular-nums px-5 py-3.5 text-[#6B6056]">
                            {p.method}
                            {p.utrNumber ? ` · ${p.utrNumber}` : ''}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-medium ${
                                p.status === 'PENDING_VERIFICATION'
                                  ? 'bg-[#FBF2E6] text-[#B26A27]'
                                  : p.status === 'REJECTED'
                                    ? 'bg-[#FAECEA] text-[#B24334]'
                                    : 'bg-[#EAF3EE] text-[#2D6A4F]'
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="space-x-2 px-5 py-3.5 text-right">
                            {p.status === 'PENDING_VERIFICATION' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => decidePayment(p.id, true)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#2D6A4F] px-3 py-1.5 font-semibold text-white hover:bg-[#24553F]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => decidePayment(p.id, false)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#B24334]/30 px-2.5 py-1.5 font-medium text-[#B24334]"
                                >
                                  <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  Reject
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PLAN CAPS */}
        {tab === 'plans' && (
          <div className="space-y-5">
            <h1 className="font-display text-2xl font-semibold">Editable plan caps</h1>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((p, idx) => (
                <div key={p.tier} className="tb-card space-y-3 p-6">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A17]">{p.name}</h2>
                  {(
                    [
                      ['priceMonthlyInr', 'Monthly price (₹)'],
                      ['waMarketingCap', 'WA Marketing cap'],
                      ['waUtilityCap', 'WA Utility cap'],
                      ['emailCap', 'Brevo Email cap'],
                      ['smsCap', 'SMS cap'],
                    ] as Array<[keyof PlanRow, string]>
                  ).map(([key, label]) => (
                    <label key={key} className="block">
                      <span className="mb-1 block text-xs text-[#6B6056]">{label}</span>
                      <input
                        type="number"
                        className="tb-input tabular-nums"
                        value={p[key] as number}
                        onChange={(e) => {
                          const next = [...plans];
                          next[idx] = { ...p, [key]: Number(e.target.value) };
                          setPlans(next);
                        }}
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => savePlan(p)}
                    className="tb-btn-primary w-full py-2.5 text-xs"
                  >
                    Save {p.name}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LIVE CHANNEL DIAGNOSTICS */}
        {tab === 'diagnostics' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-semibold">Live Channel Diagnostics</h1>
                <p className="text-xs text-[#6B6056]">
                  Honest server-side checks against master `.env` credentials.
                </p>
              </div>
              <button
                type="button"
                disabled={healthBusy}
                onClick={runHealth}
                className="tb-btn-espresso inline-flex items-center gap-2 px-4 py-2 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${healthBusy ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                Re-check all channels
              </button>
            </div>

            {health && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: 'Database', data: health.database },
                  { label: 'Meta WhatsApp Cloud', data: health.whatsapp },
                  { label: 'Brevo Email', data: health.brevo },
                  { label: 'Indian DLT SMS', data: health.sms },
                  { label: 'Cron Secret', data: health.cron },
                ].map(({ label, data }) => (
                  <div key={label} className="tb-card p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1F1A17]">{label}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass(data.status)}`}>
                        {data.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#6B6056]">
                      {data.message || data.error || 'No details returned.'}
                    </p>
                    {data.httpStatus !== undefined && (
                      <p className="tabular-nums mt-1 text-[11px] text-[#6B6056]">
                        HTTP {data.httpStatus}
                      </p>
                    )}
                    {data.latencyMs !== undefined && (
                      <p className="tabular-nums mt-1 text-[11px] text-[#6B6056]">
                        Latency {data.latencyMs} ms
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={sendDiagnosticTest} className="tb-card space-y-4 p-6">
              <h2 className="font-display text-lg font-semibold">Live test send</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select className="tb-input" value={testChannel} onChange={(e) => setTestChannel(e.target.value as typeof testChannel)}>
                  <option value="brevo">Brevo Email</option>
                  <option value="whatsapp">Meta WhatsApp (Utility)</option>
                  <option value="sms">Indian DLT SMS</option>
                </select>
                <input
                  className="tb-input"
                  placeholder={testChannel === 'brevo' ? 'you@domain.com' : '9876543210'}
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  required
                />
                <button type="submit" disabled={testBusy} className="tb-btn-primary px-5 py-2.5 text-sm">
                  {testBusy ? 'Sending…' : 'Send real test'}
                </button>
              </div>
              {testResult && (
                <pre className="tb-inset max-h-64 overflow-auto p-4 text-[11px] text-[#1F1A17]">
                  {testResult}
                </pre>
              )}
            </form>
          </div>
        )}

        {/* LOGS & CRON */}
        {tab === 'logs' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-semibold">Logs, Credit Ledger &amp; Cron</h1>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => runCronDryRun(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2 text-xs font-semibold text-[#1F1A17] hover:border-[#B58A42]"
                >
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Cron Dry-Run
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Run live scheduled birthday & festival sends now?')) runCronDryRun(false);
                  }}
                  className="tb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Run Live Cron
                </button>
              </div>
            </div>

            {cronOutput && (
              <pre className="tb-inset max-h-64 overflow-auto p-4 text-[11px] text-[#1F1A17]">
                {cronOutput}
              </pre>
            )}

            <div className="tb-card overflow-hidden">
              <div className="border-b border-[#E6DFD3] px-5 py-3.5">
                <h2 className="font-display text-base font-semibold">Message logs ({msgLogs.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                      <th className="px-4 py-2.5">Cafe</th>
                      <th className="px-4 py-2.5">Channel</th>
                      <th className="px-4 py-2.5">Recipient</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">HTTP / Error</th>
                      <th className="px-4 py-2.5">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DFD3]">
                    {msgLogs.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-2.5 font-medium text-[#1F1A17]">{m.cafeSlug}</td>
                        <td className="px-4 py-2.5 uppercase text-[#6B6056]">{m.channel}</td>
                        <td className="tabular-nums px-4 py-2.5 text-[#1F1A17]">{m.recipient}</td>
                        <td className="px-4 py-2.5 font-medium">{m.status}</td>
                        <td className="max-w-xs truncate px-4 py-2.5 text-[#6B6056]">
                          {m.providerHttpStatus ? `HTTP ${m.providerHttpStatus} · ` : ''}
                          {m.providerErrorDetail || m.reason || '—'}
                        </td>
                        <td className="tabular-nums px-4 py-2.5 text-[#6B6056]">{formatShortDate(m.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="tb-card overflow-hidden">
              <div className="border-b border-[#E6DFD3] px-5 py-3.5">
                <h2 className="font-display text-base font-semibold">Prepaid Credit Ledger ({ledger.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                      <th className="px-4 py-2.5">Cafe</th>
                      <th className="px-4 py-2.5">Channel</th>
                      <th className="px-4 py-2.5">Delta</th>
                      <th className="px-4 py-2.5">Balance</th>
                      <th className="px-4 py-2.5">Reason</th>
                      <th className="px-4 py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DFD3]">
                    {ledger.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-[#6B6056]">No credit ledger entries yet.</td>
                      </tr>
                    ) : (
                      ledger.slice(0, 30).map((e) => (
                        <tr key={e.id}>
                          <td className="px-4 py-2.5 font-medium text-[#1F1A17]">{e.cafeSlug}</td>
                          <td className="px-4 py-2.5 uppercase text-[#6B6056]">{e.channel}</td>
                          <td className={`tabular-nums px-4 py-2.5 font-semibold ${e.delta >= 0 ? 'text-[#2D6A4F]' : 'text-[#B24334]'}`}>
                            {e.delta >= 0 ? `+${e.delta}` : e.delta}
                          </td>
                          <td className="tabular-nums px-4 py-2.5 text-[#1F1A17]">{e.balanceAfter}</td>
                          <td className="max-w-xs truncate px-4 py-2.5 text-[#6B6056]">{e.reason}</td>
                          <td className="tabular-nums px-4 py-2.5 text-[#6B6056]">{formatShortDate(e.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="tb-card overflow-hidden">
              <div className="border-b border-[#E6DFD3] px-5 py-3.5">
                <h2 className="font-display text-base font-semibold">Audit &amp; webhook inspector ({auditLogs.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-[#6B6056]">
                      <th className="px-4 py-2.5">Action</th>
                      <th className="px-4 py-2.5">Actor</th>
                      <th className="px-4 py-2.5">Cafe</th>
                      <th className="px-4 py-2.5">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DFD3]">
                    {auditLogs.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-2.5 font-medium text-[#1F1A17]">{a.action}</td>
                        <td className="px-4 py-2.5 text-[#6B6056]">{a.actorRole}</td>
                        <td className="px-4 py-2.5 text-[#6B6056]">{a.cafeSlug || '—'}</td>
                        <td className="tabular-nums px-4 py-2.5 text-[#6B6056]">{formatShortDate(a.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Option B: Dedicated Per-Cafe Sender & Limits Modal */}
      {senderCafe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/40 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={saveSenderSettings}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E6DFD3] bg-white p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E6DFD3] pb-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1F1A17]">
                  Sender &amp; limits — {senderCafe.name}
                </h2>
                <p className="text-xs text-[#6B6056]">
                  Encrypted at rest. Leave tokens blank to keep existing values; switch to central to use your master account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSenderCafe(null)}
                className="rounded-lg border border-[#E6DFD3] px-2.5 py-1 text-xs font-medium text-[#6B6056] hover:text-[#1F1A17]"
              >
                Close
              </button>
            </div>

            {/* Dedicated WhatsApp */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#1F1A17]">WhatsApp sender</span>
                <select
                  className="rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] px-2.5 py-1 text-xs"
                  value={senderForm.waMode}
                  onChange={(e) => setSenderForm({ ...senderForm, waMode: e.target.value as 'central' | 'dedicated' })}
                >
                  <option value="central">Shared central account</option>
                  <option value="dedicated">Dedicated cafe number</option>
                </select>
              </div>
              {senderForm.waMode === 'dedicated' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input className="tb-input text-xs" placeholder="Phone Number ID" value={senderForm.waPhoneNumberId} onChange={(e) => setSenderForm({ ...senderForm, waPhoneNumberId: e.target.value })} />
                  <input className="tb-input text-xs" placeholder="Display Phone (+91...)" value={senderForm.waDisplayPhone} onChange={(e) => setSenderForm({ ...senderForm, waDisplayPhone: e.target.value })} />
                  <input className="tb-input text-xs" placeholder="WABA ID (optional)" value={senderForm.waWabaId} onChange={(e) => setSenderForm({ ...senderForm, waWabaId: e.target.value })} />
                  <input
                    className="tb-input text-xs"
                    type="password"
                    placeholder={senderForm.waTokenHint ? `Saved (${senderForm.waTokenHint})` : 'Meta Access Token'}
                    value={senderForm.waAccessToken}
                    onChange={(e) => setSenderForm({ ...senderForm, waAccessToken: e.target.value })}
                  />
                </div>
              )}
            </div>

            {/* Dedicated Email */}
            <div className="space-y-2.5 border-t border-[#E6DFD3] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#1F1A17]">Email sender (Brevo)</span>
                <select
                  className="rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] px-2.5 py-1 text-xs"
                  value={senderForm.emailMode}
                  onChange={(e) => setSenderForm({ ...senderForm, emailMode: e.target.value as 'central_brevo' | 'dedicated_brevo' })}
                >
                  <option value="central_brevo">Shared central email</option>
                  <option value="dedicated_brevo">Dedicated cafe email</option>
                </select>
              </div>
              {senderForm.emailMode === 'dedicated_brevo' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input className="tb-input text-xs" placeholder="Cafe sender name" value={senderForm.emailSenderName} onChange={(e) => setSenderForm({ ...senderForm, emailSenderName: e.target.value })} />
                  <input className="tb-input text-xs" type="email" placeholder="hello@theircafe.com" value={senderForm.emailSender} onChange={(e) => setSenderForm({ ...senderForm, emailSender: e.target.value })} />
                  <input
                    className="tb-input text-xs sm:col-span-2"
                    type="password"
                    placeholder={senderForm.emailSecretHint ? `Saved (${senderForm.emailSecretHint})` : 'Brevo API Key for this cafe'}
                    value={senderForm.brevoApiKey}
                    onChange={(e) => setSenderForm({ ...senderForm, brevoApiKey: e.target.value })}
                  />
                </div>
              )}
            </div>

            {/* Custom Remaining Caps */}
            <div className="space-y-2.5 border-t border-[#E6DFD3] pt-4">
              <span className="text-sm font-semibold text-[#1F1A17]">Remaining message limits</span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-[#6B6056]">WA Mkt</span>
                  <input type="number" className="tb-input tabular-nums text-xs" value={senderForm.waMarketingRemaining} onChange={(e) => setSenderForm({ ...senderForm, waMarketingRemaining: Number(e.target.value) })} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-[#6B6056]">WA Util</span>
                  <input type="number" className="tb-input tabular-nums text-xs" value={senderForm.waUtilityRemaining} onChange={(e) => setSenderForm({ ...senderForm, waUtilityRemaining: Number(e.target.value) })} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-[#6B6056]">Email</span>
                  <input type="number" className="tb-input tabular-nums text-xs" value={senderForm.emailRemaining} onChange={(e) => setSenderForm({ ...senderForm, emailRemaining: Number(e.target.value) })} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-[#6B6056]">SMS</span>
                  <input type="number" className="tb-input tabular-nums text-xs" value={senderForm.smsRemaining} onChange={(e) => setSenderForm({ ...senderForm, smsRemaining: Number(e.target.value) })} />
                </label>
              </div>
            </div>

            <button type="submit" disabled={senderBusy} className="tb-btn-primary w-full py-3 text-sm">
              {senderBusy ? 'Saving…' : 'Save sender & limits'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

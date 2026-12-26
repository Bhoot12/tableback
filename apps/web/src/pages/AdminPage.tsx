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
  Pencil,
  Search,
  ShieldAlert,
  Lock,
  Unlock,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PremiumSelect } from '../components/PremiumSelect';
import { CityAutocompleteInput } from '../components/CityAutocompleteInput';
import { apiFetch, ApiError, formatInr, formatShortDate, getToken, setToken } from '../lib/api';

const PLAN_OPTIONS = [
  { value: 'test', label: 'Test Pass (₹5)' },
  { value: 'starter', label: 'Starter (₹500)' },
  { value: 'growth', label: 'Growth (₹1,000)' },
  { value: 'pro', label: 'Pro (₹2,000)' },
];

const WA_MODE_OPTIONS = [
  { value: 'central', label: 'Shared central account' },
  { value: 'embedded_signup', label: 'Meta Embedded Signup' },
  { value: 'dedicated', label: 'Dedicated cafe number' },
];

type AdminTab = 'cafes' | 'fleet' | 'payments' | 'plans' | 'diagnostics' | 'logs';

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
  topupPack?: string | null;
  months: number;
  amountInr: number;
  method: string;
  status: string;
  utrNumber: string | null;
  screenshotNote?: string | null;
  createdAt: string;
}

interface PlanRow {
  tier: 'test' | 'starter' | 'growth' | 'pro';
  name: string;
  priceMonthlyInr: number;
  waMarketingCap: number;
  waUtilityCap: number;
  hourlyBurstLimit: number;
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
  embeddedSignup: HealthItem;
  webhook: HealthItem;
  creditLine: HealthItem;
  cron: HealthItem;
}

interface FleetCafe {
  id: string;
  slug: string;
  name: string;
  city: string;
  planTier: string;
  planStatus: string;
  waApiLocked: boolean;
  waApiLockReason: string | null;
  waMode: string;
  waWabaId: string | null;
  waPhoneNumberId: string | null;
  waDisplayPhone: string | null;
  waVerificationStatus: string;
  waQualityRating: string;
  waCreditLineAttached: boolean;
  waMarketingRemaining: number;
  waMarketingUsed: number;
  waMarketingCap: number;
  waMarketingTopup: number;
  waUtilityRemaining: number;
  waUtilityUsed: number;
  waUtilityCap: number;
  waUtilityTopup: number;
}

interface GlobalWaStatus {
  paused: boolean;
  dailyCap: number;
  sentToday: number;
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
    lockedCafesCount?: number;
  } | null>(null);
  const [fleetCafes, setFleetCafes] = useState<FleetCafe[]>([]);
  const [globalWa, setGlobalWa] = useState<GlobalWaStatus>({ paused: false, dailyCap: 10000, sentToday: 0 });
  const [dailyCapInput, setDailyCapInput] = useState('10000');
  const [ledger, setLedger] = useState<
    Array<{ id: string; cafeSlug: string; channel: string; delta: number; balanceAfter: number; reason: string; createdAt: string }>
  >([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [healthBusy, setHealthBusy] = useState(false);
  const [msgLogs, setMsgLogs] = useState<MsgLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [webhookEvents, setWebhookEvents] = useState<
    Array<{ id: string; provider: string; eventId: string; eventType: string; signatureValid: number; createdAt: string }>
  >([]);

  // Create cafe form
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPlan, setNewPlan] = useState<'test' | 'starter' | 'growth' | 'pro'>('starter');
  const [newOwnerPin, setNewOwnerPin] = useState('');
  const [newCashierPin, setNewCashierPin] = useState('');

  // Diagnostics test-send state
  const [testChannel] = useState<'whatsapp'>('whatsapp');
  const [testTo, setTestTo] = useState('');
  const [testResult, setTestResult] = useState<string>('');
  const [testBusy, setTestBusy] = useState(false);

  // Per-cafe WhatsApp Sender & Quota Limits modal state
  const [senderCafe, setSenderCafe] = useState<{ id: string; name: string; slug: string } | null>(null);
  const [senderForm, setSenderForm] = useState({
    waMode: 'central' as 'central' | 'embedded_signup' | 'dedicated',
    waWabaId: '',
    waPhoneNumberId: '',
    waDisplayPhone: '',
    waAccessToken: '',
    waTokenHint: '',
    waVerificationStatus: 'not_connected',
    waQualityRating: 'UNKNOWN',
    waCreditLineAttached: false,
    waApiLocked: false,
    waApiLockReason: '',
    waMarketingRemaining: 250,
    waUtilityRemaining: 500,
  });
  const [senderBusy, setSenderBusy] = useState(false);

  // Cron dry-run output
  const [cronOutput, setCronOutput] = useState<string>('');
  const [confirmLiveCron, setConfirmLiveCron] = useState(false);

  // Cafes search & filter
  const [cafeQuery, setCafeQuery] = useState('');
  const [cafeStatusFilter, setCafeStatusFilter] = useState<'all' | 'active' | 'suspended' | 'expired'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Edit Cafe / PINs modal
  const [editCafe, setEditCafe] = useState<AdminCafe | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    city: '',
    planTier: 'starter' as 'test' | 'starter' | 'growth' | 'pro',
    refillQuota: false,
    ownerPin: '',
    cashierPin: '',
  });
  const [editBusy, setEditBusy] = useState(false);

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadAll = async () => {
    try {
      const [ov, c, p, pl, l, led, fl] = await Promise.all([
        apiFetch<{ kpis: NonNullable<typeof adminKpis> }>('/api/admin/overview', { scope: 'admin' }),
        apiFetch<{ cafes: AdminCafe[] }>('/api/admin/cafes', { scope: 'admin' }),
        apiFetch<{ payments: AdminPayment[] }>('/api/admin/payments/pending', { scope: 'admin' }),
        apiFetch<{ plans: PlanRow[] }>('/api/admin/plans', { scope: 'admin' }),
        apiFetch<{ messageLogs: MsgLog[]; auditLogs: AuditLog[]; webhookEvents?: typeof webhookEvents }>('/api/admin/logs', { scope: 'admin' }),
        apiFetch<{ entries: typeof ledger }>('/api/admin/ledger', { scope: 'admin' }),
        apiFetch<{ global: GlobalWaStatus; cafes: FleetCafe[] }>('/api/admin/whatsapp/fleet', { scope: 'admin' }),
      ]);
      setAdminKpis(ov.kpis || null);
      setCafes(c.cafes || []);
      setPayments(p.payments || []);
      setPlans(pl.plans || []);
      setMsgLogs(l.messageLogs || []);
      setAuditLogs(l.auditLogs || []);
      setWebhookEvents(l.webhookEvents || []);
      setLedger(led.entries || []);
      setFleetCafes(fl.cafes || []);
      if (fl.global) {
        setGlobalWa(fl.global);
        setDailyCapInput(String(fl.global.dailyCap));
      }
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

  // Escape closes modals
  useEffect(() => {
    if (!senderCafe && !editCafe) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSenderCafe(null);
        setEditCafe(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [senderCafe, editCafe]);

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
    if (!/^\d{4,8}$/.test(newOwnerPin) || !/^\d{4,8}$/.test(newCashierPin)) {
      flash('Owner PIN and Staff PIN must each be 4 to 8 digits.', 'err');
      return;
    }
    if (newOwnerPin === newCashierPin) {
      flash('Owner PIN and Staff PIN must be different.', 'err');
      return;
    }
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

  const cafeAction = async (id: string, action: 'suspend' | 'activate' | 'extend_30d' | 'lock_api' | 'unlock_api' | 'reset_quota') => {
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

  const updateGlobalControls = async (patch: { paused?: boolean; dailyCap?: number }) => {
    try {
      const res = await apiFetch<{ global: GlobalWaStatus }>('/api/admin/whatsapp/global-controls', {
        method: 'POST',
        scope: 'admin',
        body: JSON.stringify(patch),
      });
      setGlobalWa(res.global);
      setDailyCapInput(String(res.global.dailyCap));
      flash(patch.paused !== undefined ? (patch.paused ? 'GLOBAL KILL-SWITCH ENGAGED: all outbound WhatsApp paused.' : 'Global WhatsApp sending resumed.') : 'Global daily WhatsApp cap updated.');
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Could not update global controls.', 'err');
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
          hourlyBurstLimit: Number(row.hourlyBurstLimit || 60),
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
        cafe?: { waApiLocked: boolean; waApiLockReason: string };
        channels: {
          waMode: 'central' | 'embedded_signup' | 'dedicated';
          waWabaId: string;
          waPhoneNumberId: string;
          waDisplayPhone: string;
          waTokenHint: string;
          waVerificationStatus: string;
          waQualityRating: string;
          waCreditLineAttached: boolean;
        };
        quota: {
          waMarketingRemaining: number;
          waUtilityRemaining: number;
        } | null;
      }>(`/api/admin/cafes/${c.id}/channels`, { scope: 'admin' });
      setSenderForm({
        ...res.channels,
        waAccessToken: '',
        waApiLocked: Boolean(res.cafe?.waApiLocked),
        waApiLockReason: res.cafe?.waApiLockReason || '',
        waMarketingRemaining: res.quota?.waMarketingRemaining ?? 0,
        waUtilityRemaining: res.quota?.waUtilityRemaining ?? 0,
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
          waVerificationStatus: senderForm.waVerificationStatus,
          waQualityRating: senderForm.waQualityRating,
          waCreditLineAttached: senderForm.waCreditLineAttached,
          waApiLocked: senderForm.waApiLocked,
          waApiLockReason: senderForm.waApiLockReason,
          waMarketingRemaining: Number(senderForm.waMarketingRemaining),
          waUtilityRemaining: Number(senderForm.waUtilityRemaining),
        }),
      });
      flash(`Saved WhatsApp sender & limits for ${senderCafe.name}.`);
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

  const openEditModal = (c: AdminCafe) => {
    setEditCafe(c);
    setEditForm({
      name: c.name,
      city: c.city,
      planTier: (c.planTier as 'test' | 'starter' | 'growth' | 'pro') || 'starter',
      refillQuota: false,
      ownerPin: '',
      cashierPin: '',
    });
  };

  const saveEditCafe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCafe) return;
    setEditBusy(true);
    try {
      await apiFetch(`/api/admin/cafes/${editCafe.id}`, {
        method: 'PATCH',
        scope: 'admin',
        body: JSON.stringify({
          name: editForm.name.trim(),
          city: editForm.city.trim(),
          planTier: editForm.planTier,
          refillQuota: editForm.refillQuota,
          ...(editForm.ownerPin.trim() ? { ownerPin: editForm.ownerPin.trim() } : {}),
          ...(editForm.cashierPin.trim() ? { cashierPin: editForm.cashierPin.trim() } : {}),
        }),
      });
      flash(`Updated ${editForm.name.trim()}${editForm.cashierPin.trim() ? ' (Staff PIN reset & old sessions revoked)' : ''}.`);
      setEditCafe(null);
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Update failed.', 'err');
    } finally {
      setEditBusy(false);
    }
  };

  const grantTopupPack = async (packId: 'wa_250' | 'wa_600' | 'wa_util_500') => {
    if (!editCafe) return;
    setEditBusy(true);
    try {
      await apiFetch(`/api/admin/cafes/${editCafe.id}/action`, {
        method: 'POST',
        scope: 'admin',
        body: JSON.stringify({ action: 'grant_topup', packId }),
      });
      flash(`Granted ${packId} top-up pack to ${editCafe.name}.`);
      loadAll();
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Top-up grant failed.', 'err');
    } finally {
      setEditBusy(false);
    }
  };

  const deleteCafe = async (c: AdminCafe) => {
    try {
      await apiFetch(`/api/admin/cafes/${c.id}`, { method: 'DELETE', scope: 'admin' });
      setConfirmDeleteId(null);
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
      <div className="flex min-h-screen items-center justify-center bg-[#0D241C] px-5 py-10 text-[#0D241C]">
        <div className="w-full max-w-sm rounded-2xl border border-[#D7DDD5]/20 bg-white p-7 shadow-2xl sm:p-8">
          <BrandLogo size="sm" subtext="Founder Console" />
          <h1 className="font-display mt-6 text-3xl font-normal text-[#0D241C]">Admin sign in</h1>
          <p className="mt-1 text-xs text-[#465850]">
            Restricted to TableBack administrators.
          </p>

          {authErr && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#C62828]/25 bg-[#FEECEC] px-3 py-2.5 text-xs text-[#C62828]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{authErr}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#465850]">Admin ID</label>
              <input
                type="text"
                className="tb-input min-h-[44px]"
                autoComplete="username"
                placeholder="admin@tableback.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#465850]">Password</label>
              <input
                type="password"
                className="tb-input min-h-[44px]"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" disabled={authBusy} className="tb-btn-primary min-h-[46px] w-full py-3 text-sm font-semibold active:scale-[0.98]">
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
    { id: 'fleet', label: 'WhatsApp Fleet & Guard', icon: ShieldAlert, badge: adminKpis?.lockedCafesCount || undefined },
    { id: 'payments', label: 'Payments', icon: CreditCard, badge: pendingCount || undefined },
    { id: 'plans', label: 'Plan caps', icon: SlidersHorizontal },
    { id: 'diagnostics', label: 'Diagnostics', icon: Activity },
    { id: 'logs', label: 'Logs & Cron', icon: ScrollText },
  ];

  const badgeClass = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'PASS' || s === 'OK' || s === 'SENT' || s === 'DELIVERED') return 'bg-[#E8F6EE] text-[#146C43]';
    if (s === 'MISSING_CREDENTIAL') return 'bg-[#FEF3C7] text-[#B45309]';
    return 'bg-[#FEECEC] text-[#C62828]';
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#0D241C]">
      <header className="border-b border-white/10 bg-[#0D241C] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <BrandLogo size="sm" subtext="Founder Admin" inverted />
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                loadAll();
                runHealth();
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition active:scale-[0.97] hover:bg-white/15"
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
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-white/85 transition active:scale-[0.97] hover:bg-[#C62828] hover:border-[#C62828] hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sign out
            </button>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5 pb-3 sm:px-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition active:scale-[0.98] ${
                  active
                    ? 'bg-[#D94F2A] text-white shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {item.label}
                {item.badge && (
                  <span
                    className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? 'bg-white text-[#D94F2A]' : 'bg-[#D94F2A] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {toast && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
              toast.type === 'ok'
                ? 'border-[#146C43]/25 bg-[#E8F6EE] text-[#146C43]'
                : 'border-[#C62828]/25 bg-[#FEECEC] text-[#C62828]'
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
                  <p className="text-xs text-[#465850]">Active Cafes</p>
                  <p className="font-display tabular-nums mt-1 text-3xl font-normal text-[#0D241C]">
                    {adminKpis.activeCafes} <span className="font-sans text-sm font-normal text-[#465850]">/ {adminKpis.totalCafes}</span>
                  </p>
                </div>
                <div className="tb-card p-5">
                  <p className="text-xs text-[#465850]">Est. Monthly MRR</p>
                  <p className="font-display tabular-nums mt-1 text-3xl font-normal text-[#146C43]">
                    {formatInr(adminKpis.mrrInr)}
                  </p>
                </div>
                <div className="tb-card p-5">
                  <p className="text-xs text-[#465850]">Pending UPI Approvals</p>
                  <p className="font-display tabular-nums mt-1 text-3xl font-normal text-[#B45309]">
                    {adminKpis.pendingUpiCount}
                  </p>
                </div>
                <div className="tb-card p-5">
                  <p className="text-xs text-[#465850]">Total Messages Logged</p>
                  <p className="font-display tabular-nums mt-1 text-3xl font-normal text-[#0D241C]">
                    {adminKpis.totalMessages.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-normal">Cafes ({cafes.length})</h1>
              <button
                type="button"
                onClick={() => setShowCreate((v) => !v)}
                className="tb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Add cafe
              </button>
            </div>

            {/* Search & Status Filter Pills */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" strokeWidth={1.75} />
                <input
                  className="tb-input pl-10 text-sm"
                  placeholder="Search name, handle, or city..."
                  value={cafeQuery}
                  onChange={(e) => setCafeQuery(e.target.value)}
                />
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Active' },
                    { id: 'suspended', label: 'Suspended' },
                    { id: 'expired', label: 'Expired' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCafeStatusFilter(f.id)}
                    className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                      cafeStatusFilter === f.id
                        ? 'border-[#D94F2A] bg-[#FDF0EB] text-[#0D241C]'
                        : 'border-[#D7DDD5] bg-white text-[#465850] hover:text-[#0D241C]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {showCreate && (
              <form onSubmit={createCafe} className="tb-card grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
                <input className="tb-input" placeholder="Cafe name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
                <input className="tb-input" placeholder="slug-handle" value={newSlug} onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} required />
                <CityAutocompleteInput placeholder="City" value={newCity} onChange={setNewCity} required />
                <PremiumSelect
                  ariaLabel="Plan tier"
                  value={newPlan}
                  onChange={(v) => setNewPlan(v as typeof newPlan)}
                  options={PLAN_OPTIONS}
                />
                <input className="tb-input tabular-nums" placeholder="Owner PIN (4–8 digits)" value={newOwnerPin} onChange={(e) => setNewOwnerPin(e.target.value.replace(/\D/g, '').slice(0, 8))} required />
                <input className="tb-input tabular-nums" placeholder="Staff PIN (4–8 digits)" value={newCashierPin} onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, '').slice(0, 8))} required />
                <button type="submit" className="tb-btn-espresso py-2.5 text-sm sm:col-span-3">
                  Create cafe account
                </button>
              </form>
            )}

            <div className="tb-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D7DDD5] bg-[#F6F8F7] text-[#465850]">
                      <th className="px-3.5 py-3 font-medium">Cafe</th>
                      <th className="px-3 py-3 font-medium">Plan</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 font-medium">Guests</th>
                      <th className="px-3 py-3 font-medium">Expires</th>
                      <th className="px-3.5 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7DDD5]">
                    {(() => {
                      const filteredCafes = cafes.filter((c) => {
                        const q = cafeQuery.trim().toLowerCase();
                        if (q && !`${c.name} ${c.slug} ${c.city}`.toLowerCase().includes(q)) return false;
                        const isExp = new Date(c.planExpiresAt).getTime() < Date.now();
                        if (cafeStatusFilter === 'active') return c.planStatus === 'active' && !isExp;
                        if (cafeStatusFilter === 'suspended') return c.planStatus === 'suspended';
                        if (cafeStatusFilter === 'expired') return isExp;
                        return true;
                      });
                      if (filteredCafes.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className="px-5 py-10 text-center text-[#465850]">
                              No cafes match the current search or filter.
                            </td>
                          </tr>
                        );
                      }
                      return filteredCafes.map((c) => (
                      <tr key={c.id}>
                        <td className="px-3.5 py-3">
                          <p className="font-semibold text-[#0D241C]">{c.name}</p>
                          <p className="text-[#465850]">/q/{c.slug} · {c.city}</p>
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-3 py-3 uppercase text-[#0D241C]">
                          {c.planTier} ({formatInr(c.monthlyPriceInr)})
                        </td>
                        <td className="px-3 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 font-medium ${c.planStatus === 'active' ? 'bg-[#E8F6EE] text-[#146C43]' : 'bg-[#FEECEC] text-[#C62828]'}`}>
                            {c.planStatus}
                          </span>
                        </td>
                        <td className="tabular-nums px-3 py-3 text-[#0D241C]">{c.guests}</td>
                        <td className="tabular-nums whitespace-nowrap px-3 py-3 text-[#465850]">{formatShortDate(c.planExpiresAt)}</td>
                        <td className="px-3.5 py-3 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => impersonateCafe(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D7DDD5] bg-[#F6F8F7] px-2.5 py-1 font-medium text-[#0D241C] hover:border-[#D94F2A]"
                            title="Open Owner Dashboard"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D7DDD5] bg-white px-2.5 py-1 font-medium text-[#0D241C] hover:border-[#D94F2A]"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit / PINs
                          </button>
                          <button
                            type="button"
                            onClick={() => openSenderModal(c)}
                            className="rounded-lg border border-[#D94F2A]/40 bg-[#FDF0EB] px-2.5 py-1 font-medium text-[#BC3F1E] hover:border-[#D94F2A]"
                          >
                            Sender
                          </button>
                          <button
                            type="button"
                            onClick={() => cafeAction(c.id, 'extend_30d')}
                            className="rounded-lg border border-[#D7DDD5] px-2.5 py-1 font-medium hover:border-[#D94F2A]"
                          >
                            +30d
                          </button>
                          <button
                            type="button"
                            onClick={() => cafeAction(c.id, c.planStatus === 'active' ? 'suspend' : 'activate')}
                            className="rounded-lg border border-[#D7DDD5] px-2.5 py-1 font-medium hover:border-[#C62828]"
                          >
                            {c.planStatus === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                          {confirmDeleteId === c.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => deleteCafe(c)}
                                className="rounded-lg bg-[#C62828] px-2 py-1 text-[11px] font-semibold text-white"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-[#D7DDD5] px-2 py-1 text-[11px] text-[#465850]"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(c.id)}
                              className="inline-flex items-center rounded-lg border border-[#D7DDD5] p-1 text-[#465850] hover:border-[#C62828] hover:text-[#C62828]"
                              title="Delete cafe"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          </div>
                        </td>
                      </tr>
                    ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* WHATSAPP FLEET & 24/7 GUARD */}
        {tab === 'fleet' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-normal">WhatsApp Fleet &amp; 24/7 Guard</h1>
                <p className="text-xs text-[#465850]">
                  Central kill-switch, platform daily send cap, and per-cafe Meta verification &amp; hard API locks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateGlobalControls({ paused: !globalWa.paused })}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition ${
                  globalWa.paused ? 'bg-[#146C43] hover:bg-[#0F5132]' : 'bg-[#C62828] hover:bg-[#9E1F1F]'
                }`}
              >
                {globalWa.paused ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                {globalWa.paused ? 'Resume All WhatsApp Sending' : 'ENGAGE GLOBAL KILL-SWITCH'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className={`tb-card p-5 ${globalWa.paused ? 'border-[#C62828] bg-[#FEECEC]' : ''}`}>
                <p className="text-xs text-[#465850]">Global Switch</p>
                <p className={`font-display mt-1 text-2xl font-normal ${globalWa.paused ? 'text-[#C62828]' : 'text-[#146C43]'}`}>
                  {globalWa.paused ? 'PAUSED (LOCKED)' : 'LIVE 24/7'}
                </p>
              </div>
              <div className="tb-card p-5">
                <p className="text-xs text-[#465850]">Sent Today vs Daily Cap</p>
                <p className="font-display tabular-nums mt-1 text-2xl font-normal text-[#0D241C]">
                  {globalWa.sentToday.toLocaleString('en-IN')} / {globalWa.dailyCap.toLocaleString('en-IN')}
                </p>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EEF1EC]">
                  <div
                    className={`h-full rounded-full ${globalWa.sentToday >= globalWa.dailyCap ? 'bg-[#C62828]' : 'bg-[#146C43]'}`}
                    style={{ width: `${Math.min(100, globalWa.dailyCap > 0 ? Math.round((globalWa.sentToday / globalWa.dailyCap) * 100) : 100)}%` }}
                  />
                </div>
              </div>
              <div className="tb-card flex flex-col justify-between gap-2 p-5">
                <label className="text-xs text-[#465850]">Platform Daily WhatsApp Cap</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    max={1000000}
                    className="tb-input tabular-nums text-sm"
                    value={dailyCapInput}
                    onChange={(e) => setDailyCapInput(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => updateGlobalControls({ dailyCap: Math.max(0, Number(dailyCapInput) || 0) })}
                    className="tb-btn-espresso shrink-0 px-4 text-xs"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>

            <div className="tb-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D7DDD5] bg-[#F6F8F7] text-[#465850]">
                      <th className="px-4 py-3 font-medium">Cafe</th>
                      <th className="px-3 py-3 font-medium">Mode / Number</th>
                      <th className="px-3 py-3 font-medium">Meta Verification</th>
                      <th className="px-3 py-3 font-medium">Mkt Remaining</th>
                      <th className="px-3 py-3 font-medium">Util Remaining</th>
                      <th className="px-3 py-3 font-medium">API Guard</th>
                      <th className="px-4 py-3 text-right font-medium">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7DDD5]">
                    {fleetCafes.map((fc) => (
                      <tr key={fc.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0D241C]">{fc.name}</p>
                          <p className="text-[#465850]">/q/{fc.slug} · {fc.planTier.toUpperCase()}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-medium text-[#0D241C]">{fc.waMode}</p>
                          <p className="tabular-nums text-[#465850]">{fc.waDisplayPhone || 'Shared line'}</p>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`rounded-full px-2 py-0.5 font-semibold ${fc.waVerificationStatus === 'verified' ? 'bg-[#E8F6EE] text-[#146C43]' : 'bg-[#FEF3C7] text-[#B45309]'}`}>
                            {fc.waVerificationStatus}
                          </span>
                          <span className="ml-1.5 text-[10px] text-[#465850]">{fc.waQualityRating}</span>
                        </td>
                        <td className="tabular-nums px-3 py-3">
                          <span className="font-semibold text-[#0D241C]">{fc.waMarketingRemaining}</span>
                          <span className="text-[#465850]"> / {fc.waMarketingCap}{fc.waMarketingTopup > 0 ? ` (+${fc.waMarketingTopup} topup)` : ''}</span>
                        </td>
                        <td className="tabular-nums px-3 py-3">
                          <span className="font-semibold text-[#0D241C]">{fc.waUtilityRemaining}</span>
                          <span className="text-[#465850]"> / {fc.waUtilityCap}{fc.waUtilityTopup > 0 ? ` (+${fc.waUtilityTopup} topup)` : ''}</span>
                        </td>
                        <td className="px-3 py-3">
                          {fc.waApiLocked ? (
                            <span className="rounded-full bg-[#FEECEC] px-2.5 py-0.5 font-semibold text-[#C62828]" title={fc.waApiLockReason || ''}>
                              LOCKED
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#E8F6EE] px-2.5 py-0.5 font-semibold text-[#146C43]">
                              OPEN
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => cafeAction(fc.id, fc.waApiLocked ? 'unlock_api' : 'lock_api')}
                              className={`rounded-lg border px-2.5 py-1 font-semibold ${
                                fc.waApiLocked
                                  ? 'border-[#146C43]/40 bg-[#E8F6EE] text-[#146C43]'
                                  : 'border-[#C62828]/40 bg-[#FEECEC] text-[#C62828]'
                              }`}
                            >
                              {fc.waApiLocked ? 'Unlock API' : 'Lock API'}
                            </button>
                            <button
                              type="button"
                              onClick={() => cafeAction(fc.id, 'reset_quota')}
                              className="rounded-lg border border-[#D7DDD5] bg-white px-2.5 py-1 font-medium text-[#0D241C] hover:border-[#D94F2A]"
                            >
                              Reset Quota
                            </button>
                          </div>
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
            <h1 className="font-display text-2xl font-normal">Manual UPI queue &amp; Razorpay history</h1>
            <div className="tb-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D7DDD5] bg-[#F6F8F7] text-[#465850]">
                      <th className="px-3.5 py-3 font-medium">Invoice / Cafe</th>
                      <th className="px-3 py-3 font-medium">Plan</th>
                      <th className="px-3 py-3 font-medium">Amount</th>
                      <th className="px-3 py-3 font-medium">Method / UTR</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3.5 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7DDD5]">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-[#465850]">
                          No payments submitted yet.
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-3.5 py-3">
                            <p className="tabular-nums font-semibold text-[#0D241C]">{p.invoiceNumber}</p>
                            <p className="text-[#465850]">{p.cafeName}</p>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-[#0D241C]">
                            {p.kind === 'topup' ? `Top-Up (${p.topupPack || 'pack'})` : `${p.planTier || p.kind} (${p.months}m)`}
                          </td>
                          <td className="tabular-nums whitespace-nowrap px-3 py-3 font-semibold text-[#0D241C]">{formatInr(p.amountInr)}</td>
                          <td className="tabular-nums px-3 py-3 text-[#465850]">
                            <p>{p.method}{p.utrNumber ? ` · ${p.utrNumber}` : ''}</p>
                            {p.screenshotNote && <p className="text-[11px] text-[#64746C]">{p.screenshotNote}</p>}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 font-medium ${
                                p.status === 'PENDING_VERIFICATION'
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : p.status === 'REJECTED'
                                    ? 'bg-[#FEECEC] text-[#C62828]'
                                    : 'bg-[#E8F6EE] text-[#146C43]'
                              }`}
                            >
                              {p.status === 'PENDING_VERIFICATION' ? 'PENDING' : p.status}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                            {p.status === 'PENDING_VERIFICATION' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => decidePayment(p.id, true)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#146C43] px-2.5 py-1.5 font-semibold text-white hover:bg-[#0F5132]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => decidePayment(p.id, false)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#C62828]/30 px-2.5 py-1.5 font-medium text-[#C62828]"
                                >
                                  <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  Reject
                                </button>
                              </>
                            )}
                            </div>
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
            <h1 className="font-display text-2xl font-normal">Editable plan caps</h1>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((p, idx) => (
                <div key={p.tier} className="tb-card space-y-3 p-6">
                  <h2 className="font-display text-xl font-normal text-[#0D241C]">{p.name}</h2>
                  {(
                    [
                      ['priceMonthlyInr', 'Monthly price (₹)'],
                      ['waMarketingCap', 'WA Campaigns cap'],
                      ['waUtilityCap', 'WA Pass Receipts cap'],
                      ['hourlyBurstLimit', 'Hourly Burst Shield (/hr)'],
                    ] as Array<[keyof PlanRow, string]>
                  ).map(([key, label]) => (
                    <label key={key} className="block">
                      <span className="mb-1 block text-xs text-[#465850]">{label}</span>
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
                <h1 className="font-display text-2xl font-normal">Live Channel Diagnostics</h1>
                <p className="text-xs text-[#465850]">
                  Honest server-side checks against master server credentials.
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
                  { label: 'Master Meta WA Cloud', data: health.whatsapp },
                  { label: 'Meta Embedded Signup', data: health.embeddedSignup },
                  { label: 'Meta Webhook Signature', data: health.webhook },
                  { label: 'Meta Credit Line', data: health.creditLine },
                  { label: 'Cron Secret', data: health.cron },
                ].map(({ label, data }) => (
                  <div key={label} className="tb-card p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0D241C]">{label}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass(data.status)}`}>
                        {data.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#465850]">
                      {data.message || data.error || 'No details returned.'}
                    </p>
                    {data.httpStatus !== undefined && (
                      <p className="tabular-nums mt-1 text-[11px] text-[#465850]">
                        HTTP {data.httpStatus}
                      </p>
                    )}
                    {data.latencyMs !== undefined && (
                      <p className="tabular-nums mt-1 text-[11px] text-[#465850]">
                        Latency {data.latencyMs} ms
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={sendDiagnosticTest} className="tb-card space-y-4 p-6">
              <h2 className="font-display text-lg font-normal">Live Meta WhatsApp test send</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="tb-input flex items-center text-sm font-semibold text-[#146C43]">
                  Meta WhatsApp Cloud
                </div>
                <input
                  className="tb-input tabular-nums"
                  placeholder="10-digit WhatsApp number"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  required
                />
                <button type="submit" disabled={testBusy} className="tb-btn-primary px-5 py-2.5 text-sm">
                  {testBusy ? 'Sending…' : 'Send real WA test'}
                </button>
              </div>
              {testResult && (
                <pre className="tb-inset max-h-64 overflow-auto p-4 text-[11px] text-[#0D241C]">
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
              <h1 className="font-display text-2xl font-normal">Logs, Credit Ledger &amp; Cron</h1>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => runCronDryRun(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7DDD5] bg-white px-4 py-2 text-xs font-semibold text-[#0D241C] hover:border-[#D94F2A]"
                >
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Cron Dry-Run
                </button>
                {confirmLiveCron ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmLiveCron(false);
                        runCronDryRun(false);
                      }}
                      className="rounded-xl bg-[#C62828] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      Confirm Live Send
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLiveCron(false)}
                      className="rounded-xl border border-[#D7DDD5] bg-white px-3 py-2 text-xs font-medium text-[#465850]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmLiveCron(true)}
                    className="tb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                  >
                    <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Run Live Cron
                  </button>
                )}
              </div>
            </div>

            {cronOutput && (
              <pre className="tb-inset max-h-64 overflow-auto p-4 text-[11px] text-[#0D241C]">
                {cronOutput}
              </pre>
            )}

            <div className="tb-card overflow-hidden">
              <div className="border-b border-[#D7DDD5] px-5 py-3.5">
                <h2 className="font-display text-base font-normal">Message logs ({msgLogs.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D7DDD5] bg-[#F6F8F7] text-[#465850]">
                      <th className="px-4 py-2.5">Cafe</th>
                      <th className="px-4 py-2.5">Channel</th>
                      <th className="px-4 py-2.5">Recipient</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">HTTP / Error</th>
                      <th className="px-4 py-2.5">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7DDD5]">
                    {msgLogs.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-2.5 font-medium text-[#0D241C]">{m.cafeSlug}</td>
                        <td className="px-4 py-2.5 uppercase text-[#465850]">{m.channel}</td>
                        <td className="tabular-nums px-4 py-2.5 text-[#0D241C]">{m.recipient}</td>
                        <td className="px-4 py-2.5 font-medium">{m.status}</td>
                        <td className="max-w-xs truncate px-4 py-2.5 text-[#465850]">
                          {m.providerHttpStatus ? `HTTP ${m.providerHttpStatus} · ` : ''}
                          {m.providerErrorDetail || m.reason || '—'}
                        </td>
                        <td className="tabular-nums px-4 py-2.5 text-[#465850]">{formatShortDate(m.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="tb-card overflow-hidden">
              <div className="border-b border-[#D7DDD5] px-5 py-3.5">
                <h2 className="font-display text-base font-normal">Prepaid Credit Ledger ({ledger.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D7DDD5] bg-[#F6F8F7] text-[#465850]">
                      <th className="px-4 py-2.5">Cafe</th>
                      <th className="px-4 py-2.5">Channel</th>
                      <th className="px-4 py-2.5">Delta</th>
                      <th className="px-4 py-2.5">Balance</th>
                      <th className="px-4 py-2.5">Reason</th>
                      <th className="px-4 py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7DDD5]">
                    {ledger.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-[#465850]">No credit ledger entries yet.</td>
                      </tr>
                    ) : (
                      ledger.slice(0, 30).map((e) => (
                        <tr key={e.id}>
                          <td className="px-4 py-2.5 font-medium text-[#0D241C]">{e.cafeSlug}</td>
                          <td className="px-4 py-2.5 uppercase text-[#465850]">{e.channel}</td>
                          <td className={`tabular-nums px-4 py-2.5 font-semibold ${e.delta >= 0 ? 'text-[#146C43]' : 'text-[#C62828]'}`}>
                            {e.delta >= 0 ? `+${e.delta}` : e.delta}
                          </td>
                          <td className="tabular-nums px-4 py-2.5 text-[#0D241C]">{e.balanceAfter}</td>
                          <td className="max-w-xs truncate px-4 py-2.5 text-[#465850]">{e.reason}</td>
                          <td className="tabular-nums px-4 py-2.5 text-[#465850]">{formatShortDate(e.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="tb-card overflow-hidden">
              <div className="border-b border-[#D7DDD5] px-5 py-3.5">
                <h2 className="font-display text-base font-normal">Inbound Webhook Events ({webhookEvents.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D7DDD5] bg-[#F6F8F7] text-[#465850]">
                      <th className="px-4 py-2.5">Provider</th>
                      <th className="px-4 py-2.5">Event Type</th>
                      <th className="px-4 py-2.5">Signature</th>
                      <th className="px-4 py-2.5">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7DDD5]">
                    {webhookEvents.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-[#465850]">No webhook events received yet.</td>
                      </tr>
                    ) : (
                      webhookEvents.map((w) => (
                        <tr key={w.id}>
                          <td className="px-4 py-2.5 font-semibold uppercase text-[#0D241C]">{w.provider}</td>
                          <td className="px-4 py-2.5 text-[#465850]">{w.eventType}</td>
                          <td className="px-4 py-2.5">
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${w.signatureValid ? 'bg-[#E8F6EE] text-[#146C43]' : 'bg-[#FEECEC] text-[#C62828]'}`}>
                              {w.signatureValid ? 'Verified' : 'Invalid'}
                            </span>
                          </td>
                          <td className="tabular-nums px-4 py-2.5 text-[#465850]">{formatShortDate(w.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="tb-card overflow-hidden">
              <div className="border-b border-[#D7DDD5] px-5 py-3.5">
                <h2 className="font-display text-base font-normal">Audit log ({auditLogs.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D7DDD5] bg-[#F6F8F7] text-[#465850]">
                      <th className="px-4 py-2.5">Action</th>
                      <th className="px-4 py-2.5">Actor</th>
                      <th className="px-4 py-2.5">Cafe</th>
                      <th className="px-4 py-2.5">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7DDD5]">
                    {auditLogs.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-2.5 font-medium text-[#0D241C]">{a.action}</td>
                        <td className="px-4 py-2.5 text-[#465850]">{a.actorRole}</td>
                        <td className="px-4 py-2.5 text-[#465850]">{a.cafeSlug || '—'}</td>
                        <td className="tabular-nums px-4 py-2.5 text-[#465850]">{formatShortDate(a.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Edit Cafe, PIN Reset & Top-Up Grant Modal */}
      {editCafe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D241C]/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditCafe(null)}
        >
          <form
            onSubmit={saveEditCafe}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-[#D7DDD5] bg-white p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#D7DDD5] pb-3">
              <div>
                <h2 className="font-display text-xl font-normal text-[#0D241C]">
                  Edit &amp; PINs — {editCafe.name}
                </h2>
                <p className="text-xs text-[#465850]">/q/{editCafe.slug}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditCafe(null)}
                className="rounded-lg border border-[#D7DDD5] px-2.5 py-1 text-xs font-medium text-[#465850] hover:text-[#0D241C]"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#465850]">Cafe Name</span>
                <input className="tb-input text-sm" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
              </label>
              <div className="block">
                <span className="mb-1 block text-xs font-medium text-[#465850]">City</span>
                <CityAutocompleteInput value={editForm.city} onChange={(val) => setEditForm({ ...editForm, city: val })} required />
              </div>
            </div>

            <div className="space-y-2 border-t border-[#D7DDD5] pt-4">
              <div className="block">
                <span className="mb-1 block text-xs font-medium text-[#465850]">Plan Tier</span>
                <PremiumSelect
                  ariaLabel="Edit plan tier"
                  value={editForm.planTier}
                  onChange={(v) => setEditForm({ ...editForm, planTier: v as typeof editForm.planTier })}
                  options={PLAN_OPTIONS}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#465850]">
                <input
                  type="checkbox"
                  checked={editForm.refillQuota}
                  onChange={(e) => setEditForm({ ...editForm, refillQuota: e.target.checked })}
                  className="h-4 w-4 accent-[#D94F2A]"
                />
                Also reset monthly credits to new plan caps
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[#D7DDD5] pt-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#465850]">Reset Owner PIN (optional)</span>
                <input
                  type="password"
                  inputMode="numeric"
                  className="tb-input tabular-nums text-sm"
                  placeholder="4–8 digits"
                  value={editForm.ownerPin}
                  onChange={(e) => setEditForm({ ...editForm, ownerPin: e.target.value.replace(/\D/g, '').slice(0, 8) })}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#465850]">Reset Staff PIN (optional)</span>
                <input
                  type="password"
                  inputMode="numeric"
                  className="tb-input tabular-nums text-sm"
                  placeholder="4–8 digits"
                  value={editForm.cashierPin}
                  onChange={(e) => setEditForm({ ...editForm, cashierPin: e.target.value.replace(/\D/g, '').slice(0, 8) })}
                />
              </label>
            </div>

            <button type="submit" disabled={editBusy} className="tb-btn-primary w-full py-3 text-sm">
              {editBusy ? 'Saving…' : 'Save Cafe Changes'}
            </button>

            <div className="space-y-2 border-t border-[#D7DDD5] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#BC3F1E]">Grant WhatsApp Top-Up Pack</p>
              <div className="flex flex-wrap gap-2">
                {(['wa_250', 'wa_600', 'wa_util_500'] as const).map((pack) => (
                  <button
                    key={pack}
                    type="button"
                    disabled={editBusy}
                    onClick={() => grantTopupPack(pack)}
                    className="rounded-xl border border-[#D7DDD5] bg-[#F6F8F7] px-3 py-2 text-xs font-semibold text-[#0D241C] hover:border-[#D94F2A]"
                  >
                    + {pack.replace('_', ' ').toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Option B: Dedicated Per-Cafe Sender & Limits Modal */}
      {senderCafe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D241C]/40 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={saveSenderSettings}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#D7DDD5] bg-white p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#D7DDD5] pb-3">
              <div>
                <h2 className="font-display text-xl font-normal text-[#0D241C]">
                  Sender &amp; limits — {senderCafe.name}
                </h2>
                <p className="text-xs text-[#465850]">
                  Encrypted at rest. Leave tokens blank to keep existing values; switch to central to use your master account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSenderCafe(null)}
                className="rounded-lg border border-[#D7DDD5] px-2.5 py-1 text-xs font-medium text-[#465850] hover:text-[#0D241C]"
              >
                Close
              </button>
            </div>

            {/* Meta WhatsApp Sender */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#0D241C]">Meta WhatsApp sender</span>
                <div className="w-56 shrink-0">
                  <PremiumSelect
                    size="sm"
                    ariaLabel="WhatsApp sender mode"
                    value={senderForm.waMode}
                    onChange={(v) => setSenderForm({ ...senderForm, waMode: v as 'central' | 'embedded_signup' | 'dedicated' })}
                    options={WA_MODE_OPTIONS}
                  />
                </div>
              </div>
              {senderForm.waMode !== 'central' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input className="tb-input text-xs" placeholder="Phone Number ID" value={senderForm.waPhoneNumberId} onChange={(e) => setSenderForm({ ...senderForm, waPhoneNumberId: e.target.value })} />
                  <input className="tb-input text-xs" placeholder="Display Phone (+91...)" value={senderForm.waDisplayPhone} onChange={(e) => setSenderForm({ ...senderForm, waDisplayPhone: e.target.value })} />
                  <input className="tb-input text-xs" placeholder="WABA ID" value={senderForm.waWabaId} onChange={(e) => setSenderForm({ ...senderForm, waWabaId: e.target.value })} />
                  <input
                    className="tb-input text-xs"
                    type="password"
                    placeholder={senderForm.waTokenHint ? `Saved (${senderForm.waTokenHint})` : 'Meta Access Token'}
                    value={senderForm.waAccessToken}
                    onChange={(e) => setSenderForm({ ...senderForm, waAccessToken: e.target.value })}
                  />
                </div>
              )}
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#C62828]">
                <input
                  type="checkbox"
                  checked={senderForm.waApiLocked}
                  onChange={(e) => setSenderForm({ ...senderForm, waApiLocked: e.target.checked })}
                  className="h-4 w-4 accent-[#C62828]"
                />
                Lock WhatsApp API for this cafe (strict restriction)
              </label>
              {senderForm.waApiLocked && (
                <input
                  className="tb-input text-xs"
                  placeholder="Lock reason (e.g. Monthly cap reached)"
                  value={senderForm.waApiLockReason}
                  onChange={(e) => setSenderForm({ ...senderForm, waApiLockReason: e.target.value })}
                />
              )}
            </div>

            {/* Custom Remaining Caps */}
            <div className="space-y-2.5 border-t border-[#D7DDD5] pt-4">
              <span className="text-sm font-semibold text-[#0D241C]">Remaining WhatsApp limits</span>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-[#465850]">WA Campaigns</span>
                  <input type="number" className="tb-input tabular-nums text-xs" value={senderForm.waMarketingRemaining} onChange={(e) => setSenderForm({ ...senderForm, waMarketingRemaining: Number(e.target.value) })} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-[#465850]">WA Pass Receipts</span>
                  <input type="number" className="tb-input tabular-nums text-xs" value={senderForm.waUtilityRemaining} onChange={(e) => setSenderForm({ ...senderForm, waUtilityRemaining: Number(e.target.value) })} />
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

import { Router } from 'express';
import { z } from 'zod';
import type { AppDb } from '../db/client.js';
import { apiError, requireRole, SESSION_COOKIE_NAME, signSession } from '../lib/auth.js';
import { encryptSecret, hashPin, maskSecret, newId, verifyPin } from '../lib/crypto.js';
import { clearLoginLockout } from '../lib/securityHelpers.js';
import { listPlanConfigs, PLANS, TOPUP_PACKS, updatePlanConfig, type PlanTier, type TopUpPackId } from '../services/plans.js';
import { getCurrentMonthKey, getQuotaSnapshot } from '../services/quota.js';
import { addTopUpCredits, ensureTenantQuota, refillTenantQuotaForPlan } from '../services/creditGate.js';
import { finalizeApprovedPayment } from '../adapters/payments.js';
import { runAutomationsForCafe } from '../services/automations.js';
import { runScheduledJobs } from '../services/scheduler.js';
import { checkWhatsAppHealth, sendWhatsAppMessage } from '../adapters/whatsapp.js';
import { checkBrevoHealth, sendEmailMessage } from '../adapters/email.js';
import { checkSmsHealth, sendDltSms } from '../services/sms/index.js';
import { checkDatabaseHealth } from '../db/client.js';

export function createAdminRouter(db: AppDb): Router {
  const router = Router();
  router.use(requireRole(['admin']));

  router.get('/overview', (_req, res) => {
    const cafes = db.prepare('SELECT id, name, slug, plan_tier, plan_status, plan_expires_at FROM cafes').all() as Array<{
      id: string;
      name: string;
      slug: string;
      plan_tier: PlanTier;
      plan_status: string;
      plan_expires_at: string;
    }>;

    const planConfigs = listPlanConfigs(db);
    const priceByTier = new Map(planConfigs.map((p) => [p.tier, p.priceMonthlyInr]));
    let mrrInr = 0;
    const nearCapCafes: Array<{ id: string; name: string; slug: string; channel: string; used: number; limit: number }> = [];
    for (const c of cafes) {
      if (c.plan_status === 'active') {
        mrrInr += priceByTier.get(c.plan_tier) ?? PLANS[c.plan_tier]?.priceMonthlyInr ?? 0;
      }
      const q = getQuotaSnapshot(db, c.id);
      if (q) {
        if (q.whatsapp.totalLimit > 0 && q.whatsapp.used / q.whatsapp.totalLimit >= 0.75) {
          nearCapCafes.push({ id: c.id, name: c.name, slug: c.slug, channel: 'whatsapp', used: q.whatsapp.used, limit: q.whatsapp.totalLimit });
        }
        if (q.email.totalLimit > 0 && q.email.used / q.email.totalLimit >= 0.75) {
          nearCapCafes.push({ id: c.id, name: c.name, slug: c.slug, channel: 'email', used: q.email.used, limit: q.email.totalLimit });
        }
      }
    }

    const pendingUpiCount = (db.prepare("SELECT COUNT(*) as c FROM payments WHERE status = 'PENDING_VERIFICATION' AND method = 'upi_manual'").get() as { c: number }).c;
    const totalMessages = (db.prepare('SELECT COUNT(*) as c FROM message_logs').get() as { c: number }).c;

    res.json({
      kpis: {
        activeCafes: cafes.filter((c) => c.plan_status === 'active').length,
        totalCafes: cafes.length,
        mrrInr,
        pendingUpiCount,
        totalMessages,
        nearCapCount: nearCapCafes.length,
      },
      nearCapCafes,
    });
  });

  router.get('/cafes', (_req, res) => {
    const planConfigs = listPlanConfigs(db);
    const planPriceMap = new Map(planConfigs.map((p) => [p.tier, p.priceMonthlyInr]));
    const cafes = db
      .prepare('SELECT id, slug, name, city, accent_color as accentColor, logo_initials as logoInitials, logo_url as logoUrl, plan_tier as planTier, plan_status as planStatus, plan_expires_at as planExpiresAt, created_at as createdAt FROM cafes ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;

    const enriched = cafes.map((c) => {
      const ch = db.prepare('SELECT wa_mode, wa_token_enc, email_mode, email_secret_enc, sms_mode, sms_secret_enc FROM cafe_channels WHERE cafe_id = ?').get(c.id as string) as Record<string, string | null> | undefined;
      const guests = (db.prepare('SELECT COUNT(*) as cnt FROM customers WHERE cafe_id = ?').get(c.id as string) as { cnt: number }).cnt;
      const optedIn = (db.prepare('SELECT COUNT(*) as cnt FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL').get(c.id as string) as { cnt: number }).cnt;
      const redemptions = db.prepare('SELECT COUNT(*) as cnt, COALESCE(SUM(bill_amount),0) as rev FROM redemptions WHERE cafe_id = ?').get(c.id as string) as { cnt: number; rev: number };
      const campaignCount = (db.prepare('SELECT COUNT(*) as cnt FROM campaigns WHERE cafe_id = ?').get(c.id as string) as { cnt: number }).cnt;
      return {
        ...c,
        guests,
        optedIn,
        redemptionsCount: redemptions.cnt,
        repeatRevenueInr: redemptions.rev,
        campaignCount,
        monthlyPriceInr: planPriceMap.get(c.planTier as PlanTier) ?? PLANS[c.planTier as PlanTier]?.priceMonthlyInr ?? 500,
        quota: getQuotaSnapshot(db, c.id as string),
        channels: {
          wa: ch?.wa_mode || 'central',
          email: ch?.email_mode || 'central_brevo',
          sms: ch?.sms_mode || 'central_dlt',
        },
      };
    });

    res.json({ cafes: enriched });
  });

  router.get('/campaigns', (_req, res) => {
    const campaigns = db
      .prepare(`
        SELECT cp.id, cp.cafe_id as cafeId, c.name as cafeName, c.slug as cafeSlug, c.plan_tier as planTier,
               cp.title, cp.channel, cp.body, cp.recipient_count as recipientCount,
               cp.sent_count as sentCount, cp.blocked_count as blockedCount, cp.status, cp.created_at as createdAt
        FROM campaigns cp
        JOIN cafes c ON c.id = cp.cafe_id
        ORDER BY cp.created_at DESC
        LIMIT 80
      `)
      .all();
    res.json({ campaigns });
  });

  router.post('/cafes', (req, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80),
        slug: z.string().trim().min(2).max(40).regex(/^[a-z0-9-]+$/),
        city: z.string().trim().min(2).max(60).default('Bengaluru'),
        planTier: z.enum(['test', 'starter', 'growth', 'pro']).default('starter'),
        ownerPin: z.string().trim().regex(/^\d{4,8}$/, 'Owner PIN must be 4 to 8 digits').default('1234'),
        cashierPin: z.string().trim().regex(/^\d{4,8}$/, 'Staff PIN must be 4 to 8 digits').default('0000'),
        welcomeOfferTitle: z.string().min(2).max(80).default('20% OFF your next visit'),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid cafe details');
      return;
    }
    const d = parsed.data;
    if (d.ownerPin === d.cashierPin) {
      apiError(res, 422, 'SAME_PIN', 'Owner PIN and Staff PIN must be different.');
      return;
    }
    const exists = db.prepare('SELECT 1 FROM cafes WHERE slug = ?').get(d.slug);
    if (exists) {
      apiError(res, 409, 'SLUG_TAKEN', `Slug '${d.slug}' is already in use`);
      return;
    }

    const id = newId('cafe');
    const now = new Date().toISOString();
    const expires = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
    const initials = d.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'TB';
    const prefix = d.slug.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase();

    const ownerHash = hashPin(d.ownerPin);
    const cashierHash = hashPin(d.cashierPin);
    db.prepare(`
      INSERT INTO cafes (id, slug, name, city, logo_initials, welcome_offer_title, coupon_prefix, plan_tier, plan_status, plan_expires_at, billing_cycle_start, owner_pin_hash, cashier_pin_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)
    `).run(id, d.slug, d.name, d.city, initials, d.welcomeOfferTitle, prefix, d.planTier, expires, now, ownerHash, cashierHash, now);

    db.prepare('INSERT INTO users (id, cafe_id, role, name, pin_hash, is_active, created_at) VALUES (?, ?, \'cafe_owner\', ?, ?, 1, ?)').run(newId('usr'), id, `${d.name} Owner`, ownerHash, now);
    db.prepare('INSERT INTO users (id, cafe_id, role, name, pin_hash, is_active, created_at) VALUES (?, ?, \'cashier\', ?, ?, 1, ?)').run(newId('usr'), id, `${d.name} Cashier`, cashierHash, now);
    db.prepare('INSERT INTO cafe_quotas (cafe_id, month_key, updated_at) VALUES (?, ?, ?)').run(id, getCurrentMonthKey(), now);
    ensureTenantQuota(db, id);
    db.prepare('INSERT INTO cafe_channels (cafe_id, updated_at) VALUES (?, ?)').run(id, now);
    db.prepare('INSERT INTO automations (cafe_id, updated_at) VALUES (?, ?)').run(id, now);
    db.prepare("INSERT INTO cafe_tables (id, cafe_id, code, label, scan_count, created_at) VALUES (?, ?, 'T01', 'Table 1', 0, ?)").run(newId('tbl'), id, now);
    db.prepare("INSERT INTO cafe_tables (id, cafe_id, code, label, scan_count, created_at) VALUES (?, ?, 'COUNTER', 'Billing Counter', 0, ?)").run(newId('tbl'), id, now);

    res.status(201).json({
      ok: true,
      cafe: { id, slug: d.slug, name: d.name, planTier: d.planTier, ownerPin: d.ownerPin, cashierPin: d.cashierPin },
    });
  });

  router.post('/cafes/:id/action', (req, res) => {
    const cafeId = req.params.id;
    const action = req.body?.action as string;
    const cafe = db.prepare('SELECT id, plan_expires_at FROM cafes WHERE id = ?').get(cafeId) as
      | { id: string; plan_expires_at: string }
      | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }

    const now = new Date();
    if (action === 'suspend') {
      db.prepare("UPDATE cafes SET plan_status = 'suspended' WHERE id = ?").run(cafeId);
    } else if (action === 'activate') {
      db.prepare("UPDATE cafes SET plan_status = 'active' WHERE id = ?").run(cafeId);
    } else if (action === 'extend_30d') {
      const base = Math.max(new Date(cafe.plan_expires_at).getTime(), now.getTime());
      db.prepare("UPDATE cafes SET plan_status = 'active', plan_expires_at = ? WHERE id = ?").run(
        new Date(base + 30 * 86400 * 1000).toISOString(),
        cafeId
      );
    } else if (action === 'grant_topup') {
      const packId = (req.body?.packId as TopUpPackId) || 'wa_250';
      const pack = TOPUP_PACKS[packId];
      if (!pack) {
        apiError(res, 400, 'INVALID_PACK', 'Invalid top-up pack');
        return;
      }
      const col = pack.channel === 'whatsapp' ? 'wa_topup' : pack.channel === 'sms' ? 'sms_topup' : 'email_topup';
      db.prepare(`UPDATE cafe_quotas SET ${col} = ${col} + ?, updated_at = ? WHERE cafe_id = ?`).run(
        pack.amount, now.toISOString(), cafeId
      );
      addTopUpCredits(db, cafeId, pack.creditChannel, pack.amount, `Admin grant: ${pack.label}`, undefined, now);
    } else {
      apiError(res, 400, 'UNKNOWN_ACTION', 'Unknown action');
      return;
    }

    db.prepare("INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'admin', ?, ?, ?)").run(
      newId('aud'), cafeId, `ADMIN_${action.toUpperCase()}`, JSON.stringify(req.body || {}), now.toISOString()
    );
    res.json({ ok: true, quota: getQuotaSnapshot(db, cafeId) });
  });

  router.post('/cafes/:id/impersonate', (req, res) => {
    const cafe = db.prepare('SELECT id, slug, name FROM cafes WHERE id = ?').get(req.params.id) as
      | { id: string; slug: string; name: string }
      | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }
    const token = signSession({ role: 'owner', cafeId: cafe.id, slug: cafe.slug, name: cafe.name, impersonated: true });
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 3600 * 1000,
    });
    res.json({ ok: true, token, slug: cafe.slug, name: cafe.name });
  });

  router.get('/payments/pending', (_req, res) => {
    const rows = db
      .prepare(`
        SELECT p.id, p.cafe_id as cafeId, c.name as cafeName, c.slug as cafeSlug,
               p.invoice_number as invoiceNumber, p.kind, p.plan_tier as planTier,
               p.months, p.topup_pack as topupPack, p.amount_inr as amountInr,
               p.setup_fee_waived as setupFeeWaived, p.method, p.status,
               p.utr_number as utrNumber, p.screenshot_note as screenshotNote,
               p.created_at as createdAt
        FROM payments p JOIN cafes c ON c.id = p.cafe_id
        ORDER BY CASE WHEN p.status = 'PENDING_VERIFICATION' THEN 0 ELSE 1 END, p.created_at DESC
        LIMIT 50
      `)
      .all();
    res.json({ payments: rows });
  });

  router.post('/payments/:id/approve', (req, res) => {
    const result = finalizeApprovedPayment(db, req.params.id, {
      actorRole: 'admin',
      adminNote: typeof req.body?.adminNote === 'string' ? req.body.adminNote : 'Verified by Super-Admin',
    });
    if (!result.ok) {
      apiError(res, 404, 'PAYMENT_NOT_FOUND', result.error || 'Could not approve payment');
      return;
    }
    res.json({ ok: true, payment: result.payment });
  });

  router.post('/payments/:id/reject', (req, res) => {
    const note = typeof req.body?.adminNote === 'string' && req.body.adminNote.trim()
      ? req.body.adminNote.trim().slice(0, 200)
      : 'UTR could not be verified';
    const existing = db.prepare('SELECT id, cafe_id, status FROM payments WHERE id = ?').get(req.params.id) as
      | { id: string; cafe_id: string; status: string }
      | undefined;
    if (!existing) {
      apiError(res, 404, 'PAYMENT_NOT_FOUND', 'Payment not found');
      return;
    }
    if (existing.status !== 'PENDING_VERIFICATION') {
      apiError(res, 409, 'ALREADY_PROCESSED', `Payment is already ${existing.status} and cannot be rejected.`);
      return;
    }
    const now = new Date().toISOString();
    db.prepare("UPDATE payments SET status = 'REJECTED', admin_note = ?, verified_at = ? WHERE id = ?").run(
      note,
      now,
      req.params.id
    );
    db.prepare(
      "INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'admin', 'PAYMENT_REJECTED', ?, ?)"
    ).run(newId('aud'), existing.cafe_id, JSON.stringify({ paymentId: existing.id, note }), now);
    res.json({ ok: true });
  });

  router.get('/system', (_req, res) => {
    const countTable = (name: string) =>
      (db.prepare(`SELECT COUNT(*) as c FROM ${name}`).get() as { c: number }).c;

    res.json({
      runtime: {
        nodeEnv: process.env.NODE_ENV || 'development',
        demoMode: process.env.DEMO_MODE !== 'false',
        dbEngine: 'node:sqlite (WAL)',
        uptimeSeconds: Math.round(process.uptime()),
        port: Number(process.env.PORT || 4000),
      },
      integrations: {
        metaWhatsApp: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET),
        razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        razorpayWebhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
        supabaseUrl: Boolean(process.env.SUPABASE_URL || process.env.DATABASE_URL),
        platformUpiId: process.env.PLATFORM_UPI_ID || 'tableback@upi',
      },
      tables: {
        cafes: countTable('cafes'),
        customers: countTable('customers'),
        redemptions: countTable('redemptions'),
        campaigns: countTable('campaigns'),
        message_logs: countTable('message_logs'),
        payments: countTable('payments'),
        audit_logs: countTable('audit_logs'),
        cafe_tables: countTable('cafe_tables'),
      },
    });
  });

  router.patch('/cafes/:id', (req, res) => {
    const cafeId = req.params.id;
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80).optional(),
        city: z.string().trim().min(2).max(60).optional(),
        planTier: z.enum(['test', 'starter', 'growth', 'pro']).optional(),
        planStatus: z.enum(['active', 'suspended']).optional(),
        refillQuota: z.boolean().optional(),
        ownerPin: z.string().trim().regex(/^\d{4,8}$/, 'Owner PIN must be 4 to 8 digits').optional(),
        cashierPin: z.string().trim().regex(/^\d{4,8}$/, 'Staff PIN must be 4 to 8 digits').optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid cafe update fields');
      return;
    }
    const d = parsed.data;
    if (d.ownerPin && d.cashierPin && d.ownerPin === d.cashierPin) {
      apiError(res, 422, 'SAME_PIN', 'Owner PIN and Staff PIN must be different.');
      return;
    }
    const existing = db.prepare('SELECT id, slug, plan_tier, owner_pin_hash, cashier_pin_hash FROM cafes WHERE id = ?').get(cafeId) as
      | { id: string; slug: string; plan_tier: PlanTier; owner_pin_hash: string; cashier_pin_hash: string }
      | undefined;
    if (!existing) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }
    if (d.ownerPin && !d.cashierPin && verifyPin(d.ownerPin, existing.cashier_pin_hash)) {
      apiError(res, 422, 'SAME_PIN', 'Owner PIN cannot match the current Staff PIN.');
      return;
    }
    if (d.cashierPin && !d.ownerPin && verifyPin(d.cashierPin, existing.owner_pin_hash)) {
      apiError(res, 422, 'SAME_PIN', 'Staff PIN cannot match the current Owner PIN.');
      return;
    }

    if (d.name) db.prepare('UPDATE cafes SET name = ? WHERE id = ?').run(d.name, cafeId);
    if (d.city) db.prepare('UPDATE cafes SET city = ? WHERE id = ?').run(d.city, cafeId);
    if (d.planStatus) db.prepare('UPDATE cafes SET plan_status = ? WHERE id = ?').run(d.planStatus, cafeId);
    if (d.planTier) {
      db.prepare('UPDATE cafes SET plan_tier = ? WHERE id = ?').run(d.planTier, cafeId);
      if (d.refillQuota) {
        refillTenantQuotaForPlan(db, cafeId, d.planTier, 'Admin plan switch');
      }
    }
    if (d.ownerPin) {
      const ownerHash = hashPin(d.ownerPin);
      db.prepare(
        'UPDATE cafes SET owner_pin_hash = ?, owner_pin_version = COALESCE(owner_pin_version, 1) + 1 WHERE id = ?'
      ).run(ownerHash, cafeId);
      db.prepare("UPDATE users SET pin_hash = ? WHERE cafe_id = ? AND role = 'cafe_owner'").run(ownerHash, cafeId);
      clearLoginLockout(`cafe:${existing.slug}:owner`);
    }
    if (d.cashierPin) {
      const cashierHash = hashPin(d.cashierPin);
      db.prepare(
        'UPDATE cafes SET cashier_pin_hash = ?, staff_pin_version = COALESCE(staff_pin_version, 1) + 1 WHERE id = ?'
      ).run(cashierHash, cafeId);
      db.prepare("UPDATE users SET pin_hash = ? WHERE cafe_id = ? AND role = 'cashier'").run(cashierHash, cafeId);
      clearLoginLockout(`cafe:${existing.slug}:cashier`);
    }

    db.prepare("INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'admin', 'ADMIN_UPDATE_CAFE', ?, ?)").run(
      newId('aud'), cafeId, JSON.stringify({ fields: Object.keys(d) }), new Date().toISOString()
    );
    res.json({ ok: true });
  });

  router.delete('/cafes/:id', (req, res) => {
    const cafeId = req.params.id;
    const info = db.prepare('DELETE FROM cafes WHERE id = ?').run(cafeId);
    if (info.changes === 0) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }
    db.prepare("INSERT INTO audit_logs (id, actor_role, action, details_json, created_at) VALUES (?, 'admin', 'ADMIN_DELETE_CAFE', ?, ?)").run(
      newId('aud'), JSON.stringify({ cafeId }), new Date().toISOString()
    );
    res.json({ ok: true });
  });

  router.post('/run-all-automations', async (req, res) => {
    const dryRun = req.body?.dryRun !== false;
    const cafes = db.prepare("SELECT id, slug, name FROM cafes WHERE plan_status = 'active'").all() as Array<{
      id: string;
      slug: string;
      name: string;
    }>;
    const results = [];
    for (const c of cafes) {
      const r = await runAutomationsForCafe(db, c.id, { dryRun });
      results.push({ slug: c.slug, name: c.name, ...r });
    }
    res.json({ ok: true, dryRun, results });
  });

  router.post('/run-scheduled', async (req, res) => {
    const dryRun = req.body?.dryRun !== false;
    const summary = await runScheduledJobs(db, { dryRun });
    res.json({ ok: true, ...summary });
  });

  router.get('/logs', (_req, res) => {
    const auditLogs = db
      .prepare(`
        SELECT a.id, a.actor_role as actorRole, a.action, a.details_json as detailsJson, a.created_at as createdAt, c.slug as cafeSlug
        FROM audit_logs a LEFT JOIN cafes c ON c.id = a.cafe_id
        ORDER BY a.created_at DESC LIMIT 60
      `)
      .all();
      const messageLogs = db
      .prepare(`
        SELECT m.id, c.slug as cafeSlug, m.channel, m.adapter, m.recipient, m.status, m.reason,
               m.provider_http_status as providerHttpStatus, m.provider_error_code as providerErrorCode,
               m.provider_error_detail as providerErrorDetail, m.created_at as createdAt
        FROM message_logs m JOIN cafes c ON c.id = m.cafe_id
        ORDER BY m.created_at DESC LIMIT 40
      `)
      .all();
    const webhookEvents = db
      .prepare(`
        SELECT id, provider, event_id as eventId, event_type as eventType,
               signature_valid as signatureValid, processed_at as processedAt, created_at as createdAt
        FROM webhook_events
        ORDER BY created_at DESC LIMIT 40
      `)
      .all();
    res.json({ auditLogs, messageLogs, webhookEvents });
  });

  // --- LIVE CHANNEL DIAGNOSTICS (MASTER SERVER .ENV) ---
  router.get('/channels/health', async (_req, res) => {
    const [database, whatsapp, brevo, sms] = await Promise.all([
      checkDatabaseHealth(db),
      checkWhatsAppHealth(),
      checkBrevoHealth(),
      checkSmsHealth(),
    ]);
    res.json({
      checkedAt: new Date().toISOString(),
      database: {
        status: database.ok ? 'PASS' : 'FAIL',
        engine: database.engine,
        latencyMs: database.latencyMs,
        message: database.ok ? `Connected (${database.engine})` : database.error || 'DB error',
      },
      whatsapp,
      brevo,
      sms,
      cron: {
        status: process.env.CRON_SECRET?.trim() ? 'PASS' : 'MISSING_CREDENTIAL',
        message: process.env.CRON_SECRET?.trim() ? 'CRON_SECRET configured' : 'CRON_SECRET not set',
      },
    });
  });

  router.post('/channels/test', async (req, res) => {
    const parsed = z
      .object({
        channel: z.enum(['whatsapp', 'brevo', 'sms']),
        to: z.string().trim().min(5).max(120),
        message: z.string().trim().min(2).max(500).optional(),
        category: z.enum(['UTILITY', 'MARKETING']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'channel and recipient (to) required');
      return;
    }

    const { channel, to, message, category } = parsed.data;
    if (channel === 'whatsapp') {
      const result = await sendWhatsAppMessage({
        to,
        body: message || 'TableBack test verification receipt.',
        category: category || 'UTILITY',
        bodyParams: ['Admin', 'TableBack', 'TEST-01'],
      });
      res.status(result.ok ? 200 : 502).json({ ok: result.ok, channel, result });
      return;
    }
    if (channel === 'brevo') {
      const result = await sendEmailMessage({
        cafeName: 'TableBack HQ',
        accentColor: '#B85A2B',
        to,
        subject: 'TableBack Brevo Live Diagnostic Test',
        body: message || 'This is a live test email from TableBack master Brevo credentials.',
        couponCode: 'TEST-01',
      });
      res.status(result.ok ? 200 : 502).json({ ok: result.ok, channel, result });
      return;
    }
    const result = await sendDltSms({
      to,
      body: message || 'TableBack test verification code 1234.',
      variableValues: ['1234', 'TableBack'],
      kind: 'otp',
    });
    res.status(result.ok ? 200 : 502).json({ ok: result.ok, channel, result });
  });

  // --- SUPER-ADMIN EDITABLE PLAN CONFIGS ---
  router.get('/plans', (_req, res) => {
    res.json({ plans: listPlanConfigs(db) });
  });

  router.put('/plans/:tier', (req, res) => {
    const tier = req.params.tier as PlanTier;
    if (!['test', 'starter', 'growth', 'pro'].includes(tier)) {
      apiError(res, 404, 'PLAN_NOT_FOUND', 'Unknown plan tier');
      return;
    }
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(40).optional(),
        priceMonthlyInr: z.number().int().min(0).max(100000).optional(),
        waMarketingCap: z.number().int().min(0).max(1000000).optional(),
        waUtilityCap: z.number().int().min(0).max(1000000).optional(),
        emailCap: z.number().int().min(0).max(1000000).optional(),
        smsCap: z.number().int().min(0).max(1000000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid plan config');
      return;
    }
    const updated = updatePlanConfig(db, tier, parsed.data);
    db.prepare(
      "INSERT INTO audit_logs (id, actor_role, action, details_json, created_at) VALUES (?, 'super_admin', 'UPDATE_PLAN_CONFIG', ?, ?)"
    ).run(newId('aud'), JSON.stringify({ tier, ...parsed.data }), new Date().toISOString());
    res.json({ ok: true, plan: updated });
  });

  // --- OPTION B: DEDICATED PER-CAFE SENDER SETUP (FOUNDER-ONLY, ENCRYPTED) ---
  router.get('/cafes/:id/channels', (req, res) => {
    const cafeId = req.params.id;
    const cafe = db.prepare('SELECT id, name, slug FROM cafes WHERE id = ?').get(cafeId) as
      | { id: string; name: string; slug: string }
      | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }
    const ch = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafeId) as
      | Record<string, string | null>
      | undefined;
    const quota = db.prepare('SELECT * FROM tenant_quotas WHERE cafe_id = ?').get(cafeId) as
      | Record<string, number | string>
      | undefined;
    res.json({
      cafe,
      channels: {
        waMode: ch?.wa_mode || 'central',
        waWabaId: ch?.wa_waba_id || '',
        waPhoneNumberId: ch?.wa_phone_number_id || '',
        waDisplayPhone: ch?.wa_display_phone || '',
        waTokenHint: ch?.wa_token_hint || '',
        emailMode: ch?.email_mode || 'central_brevo',
        emailSender: ch?.email_sender || '',
        emailSenderName: ch?.email_sender_name || cafe.name,
        emailSecretHint: ch?.email_secret_hint || '',
      },
      quota: quota
        ? {
            waMarketingRemaining: Number(quota.wa_marketing_remaining ?? 0),
            waUtilityRemaining: Number(quota.wa_utility_remaining ?? 0),
            emailRemaining: Number(quota.email_remaining ?? 0),
            smsRemaining: Number(quota.sms_remaining ?? 0),
          }
        : null,
    });
  });

  router.put('/cafes/:id/channels', (req, res) => {
    const cafeId = req.params.id;
    const cafe = db.prepare('SELECT id, name FROM cafes WHERE id = ?').get(cafeId) as
      | { id: string; name: string }
      | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }
    const parsed = z
      .object({
        waMode: z.enum(['central', 'dedicated']).optional(),
        waWabaId: z.string().trim().max(100).optional(),
        waPhoneNumberId: z.string().trim().max(100).optional(),
        waDisplayPhone: z.string().trim().max(30).optional(),
        waAccessToken: z.string().trim().max(600).optional(),
        emailMode: z.enum(['central_brevo', 'dedicated_brevo']).optional(),
        emailSender: z.string().trim().email().optional().or(z.literal('')),
        emailSenderName: z.string().trim().max(80).optional(),
        brevoApiKey: z.string().trim().max(300).optional(),
        waMarketingRemaining: z.number().int().min(0).max(1000000).optional(),
        waUtilityRemaining: z.number().int().min(0).max(1000000).optional(),
        emailRemaining: z.number().int().min(0).max(1000000).optional(),
        smsRemaining: z.number().int().min(0).max(1000000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid channel settings');
      return;
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    db.prepare('INSERT OR IGNORE INTO cafe_channels (cafe_id, updated_at) VALUES (?, ?)').run(cafeId, now);

    const updates: Array<[string, string | null]> = [['updated_at', now]];
    if (d.waMode !== undefined) updates.push(['wa_mode', d.waMode]);
    if (d.waWabaId !== undefined) updates.push(['wa_waba_id', d.waWabaId || null]);
    if (d.waPhoneNumberId !== undefined) updates.push(['wa_phone_number_id', d.waPhoneNumberId || null]);
    if (d.waDisplayPhone !== undefined) updates.push(['wa_display_phone', d.waDisplayPhone || null]);
    if (d.waAccessToken) {
      updates.push(['wa_token_enc', encryptSecret(d.waAccessToken)]);
      updates.push(['wa_token_hint', maskSecret(d.waAccessToken)]);
    }
    if (d.emailMode !== undefined) updates.push(['email_mode', d.emailMode]);
    if (d.emailSender !== undefined) updates.push(['email_sender', d.emailSender || null]);
    if (d.emailSenderName !== undefined) updates.push(['email_sender_name', d.emailSenderName || null]);
    if (d.brevoApiKey) {
      updates.push(['email_secret_enc', encryptSecret(d.brevoApiKey)]);
      updates.push(['email_secret_hint', maskSecret(d.brevoApiKey)]);
    }

    const setSql = updates.map(([k]) => `${k} = ?`).join(', ');
    db.prepare(`UPDATE cafe_channels SET ${setSql} WHERE cafe_id = ?`).run(
      ...updates.map(([, v]) => v),
      cafeId
    );

    if (
      d.waMarketingRemaining !== undefined ||
      d.waUtilityRemaining !== undefined ||
      d.emailRemaining !== undefined ||
      d.smsRemaining !== undefined
    ) {
      ensureTenantQuota(db, cafeId);
      const qUpdates: Array<[string, number | string]> = [['updated_at', now]];
      if (d.waMarketingRemaining !== undefined) qUpdates.push(['wa_marketing_remaining', d.waMarketingRemaining]);
      if (d.waUtilityRemaining !== undefined) qUpdates.push(['wa_utility_remaining', d.waUtilityRemaining]);
      if (d.emailRemaining !== undefined) qUpdates.push(['email_remaining', d.emailRemaining]);
      if (d.smsRemaining !== undefined) qUpdates.push(['sms_remaining', d.smsRemaining]);
      const qSql = qUpdates.map(([k]) => `${k} = ?`).join(', ');
      db.prepare(`UPDATE tenant_quotas SET ${qSql} WHERE cafe_id = ?`).run(
        ...qUpdates.map(([, v]) => v),
        cafeId
      );
    }

    db.prepare(
      "INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'super_admin', 'UPDATE_CAFE_CHANNELS', ?, ?)"
    ).run(
      newId('aud'),
      cafeId,
      JSON.stringify({
        waMode: d.waMode,
        emailMode: d.emailMode,
        updatedWaToken: Boolean(d.waAccessToken),
        updatedBrevoKey: Boolean(d.brevoApiKey),
      }),
      now
    );

    res.json({ ok: true });
  });

  // --- CREDIT LEDGER AUDIT ---
  router.get('/ledger', (_req, res) => {
    const entries = db
      .prepare(
        `SELECT l.id, l.cafe_id as cafeId, c.slug as cafeSlug, l.channel, l.delta,
                l.balance_after as balanceAfter, l.reason, l.ref_id as refId, l.created_at as createdAt
         FROM credit_ledger l JOIN cafes c ON c.id = l.cafe_id
         ORDER BY l.created_at DESC LIMIT 100`
      )
      .all();
    res.json({ entries });
  });

  return router;
}

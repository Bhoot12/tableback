import { Router } from 'express';
import { z } from 'zod';
import type { AppDb } from '../db/client.js';
import { apiError, requireRole, SESSION_COOKIE_NAME, signSession } from '../lib/auth.js';
import { encryptSecret, hashPin, maskSecret, newId, verifyPin } from '../lib/crypto.js';
import { clearLoginLockout } from '../lib/securityHelpers.js';
import { listPlanConfigs, PLANS, TOPUP_PACKS, updatePlanConfig, type PlanTier, type TopUpPackId } from '../services/plans.js';
import { getCurrentMonthKey, getQuotaSnapshot } from '../services/quota.js';
import {
  addTopUpCredits,
  ensureTenantQuota,
  getGlobalWaStatus,
  refillTenantQuotaForPlan,
  setSystemSetting,
} from '../services/creditGate.js';
import { finalizeApprovedPayment } from '../adapters/payments.js';
import { runAutomationsForCafe } from '../services/automations.js';
import { runScheduledJobs } from '../services/scheduler.js';
import {
  checkWhatsAppHealth,
  getEmbeddedSignupPublicConfig,
  getMetaWaEnv,
  sendWhatsAppMessage,
} from '../adapters/whatsapp.js';
import { checkDatabaseHealth } from '../db/client.js';

export function createAdminRouter(db: AppDb): Router {
  const router = Router();
  router.use(requireRole(['admin']));

  router.get('/overview', (_req, res) => {
    const cafes = db.prepare('SELECT id, name, slug, plan_tier, plan_status, plan_expires_at, wa_api_locked FROM cafes').all() as Array<{
      id: string;
      name: string;
      slug: string;
      plan_tier: PlanTier;
      plan_status: string;
      plan_expires_at: string;
      wa_api_locked: number;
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
        if (q.waMarketing.totalLimit > 0 && q.waMarketing.used / q.waMarketing.totalLimit >= 0.75) {
          nearCapCafes.push({
            id: c.id,
            name: c.name,
            slug: c.slug,
            channel: 'wa_marketing',
            used: q.waMarketing.used,
            limit: q.waMarketing.totalLimit,
          });
        }
        if (q.waUtility.totalLimit > 0 && q.waUtility.used / q.waUtility.totalLimit >= 0.75) {
          nearCapCafes.push({
            id: c.id,
            name: c.name,
            slug: c.slug,
            channel: 'wa_utility',
            used: q.waUtility.used,
            limit: q.waUtility.totalLimit,
          });
        }
      }
    }

    const pendingUpiCount = (db.prepare("SELECT COUNT(*) as c FROM payments WHERE status = 'PENDING_VERIFICATION' AND method = 'upi_manual'").get() as { c: number }).c;
    const totalMessages = (db.prepare('SELECT COUNT(*) as c FROM message_logs').get() as { c: number }).c;
    const globalWa = getGlobalWaStatus(db);

    res.json({
      kpis: {
        activeCafes: cafes.filter((c) => c.plan_status === 'active').length,
        totalCafes: cafes.length,
        mrrInr,
        pendingUpiCount,
        totalMessages,
        nearCapCount: nearCapCafes.length,
        lockedCafesCount: cafes.filter((c) => c.wa_api_locked === 1).length,
      },
      globalWa,
      nearCapCafes,
    });
  });

  // --- 24/7 WHATSAPP FLEET & GUARD CONTROLS ---
  router.get('/whatsapp/fleet', (_req, res) => {
    const global = getGlobalWaStatus(db);
    const cafes = db
      .prepare(
        `SELECT c.id, c.slug, c.name, c.city, c.plan_tier as planTier, c.plan_status as planStatus,
                c.wa_api_locked as waApiLocked, c.wa_api_lock_reason as waApiLockReason,
                ch.wa_mode as waMode, ch.wa_waba_id as waWabaId, ch.wa_phone_number_id as waPhoneNumberId,
                ch.wa_display_phone as waDisplayPhone, ch.wa_verification_status as waVerificationStatus,
                ch.wa_quality_rating as waQualityRating, ch.wa_credit_line_attached as waCreditLineAttached,
                ch.wa_connected_at as waConnectedAt, ch.wa_last_health_check_at as waLastHealthCheckAt,
                ch.wa_last_error as waLastError
         FROM cafes c
         LEFT JOIN cafe_channels ch ON ch.cafe_id = c.id
         ORDER BY c.created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const fleet = cafes.map((row) => {
      const q = getQuotaSnapshot(db, String(row.id));
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        city: row.city,
        planTier: row.planTier,
        planStatus: row.planStatus,
        waApiLocked: row.waApiLocked === 1,
        waApiLockReason: row.waApiLockReason || null,
        waMode: row.waMode || 'central',
        waWabaId: row.waWabaId || null,
        waPhoneNumberId: row.waPhoneNumberId || null,
        waDisplayPhone: row.waDisplayPhone || null,
        waVerificationStatus: row.waVerificationStatus || 'not_connected',
        waQualityRating: row.waQualityRating || 'UNKNOWN',
        waCreditLineAttached: row.waCreditLineAttached === 1,
        waConnectedAt: row.waConnectedAt || null,
        waLastHealthCheckAt: row.waLastHealthCheckAt || null,
        waLastError: row.waLastError || null,
        waMarketingRemaining: q?.waMarketing.remaining ?? 0,
        waMarketingUsed: q?.waMarketing.used ?? 0,
        waMarketingCap: q?.waMarketing.baseLimit ?? 0,
        waMarketingTopup: q?.waMarketing.topupRemaining ?? 0,
        waUtilityRemaining: q?.waUtility.remaining ?? 0,
        waUtilityUsed: q?.waUtility.used ?? 0,
        waUtilityCap: q?.waUtility.baseLimit ?? 0,
        waUtilityTopup: q?.waUtility.topupRemaining ?? 0,
      };
    });

    res.json({
      global,
      embeddedSignup: getEmbeddedSignupPublicConfig(),
      cafes: fleet,
    });
  });

  router.post('/whatsapp/global-controls', (req, res) => {
    const parsed = z
      .object({
        paused: z.boolean().optional(),
        dailyCap: z.number().int().min(0).max(1_000_000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid global WhatsApp control settings.');
      return;
    }

    const now = new Date();
    if (parsed.data.paused !== undefined) {
      setSystemSetting(db, 'global_wa_paused', parsed.data.paused ? '1' : '0', now);
    }
    if (parsed.data.dailyCap !== undefined) {
      setSystemSetting(db, 'global_wa_daily_cap', String(parsed.data.dailyCap), now);
    }

    db.prepare(
      "INSERT INTO audit_logs (id, actor_role, action, details_json, created_at) VALUES (?, 'admin', 'GLOBAL_WA_CONTROLS_UPDATED', ?, ?)"
    ).run(newId('aud'), JSON.stringify(parsed.data), now.toISOString());

    res.json({ ok: true, global: getGlobalWaStatus(db, now) });
  });

  router.get('/cafes', (_req, res) => {
    const planConfigs = listPlanConfigs(db);
    const planPriceMap = new Map(planConfigs.map((p) => [p.tier, p.priceMonthlyInr]));
    const cafes = db
      .prepare(
        `SELECT id, slug, name, city, accent_color as accentColor, logo_initials as logoInitials, logo_url as logoUrl,
                plan_tier as planTier, plan_status as planStatus, plan_expires_at as planExpiresAt,
                wa_api_locked as waApiLocked, wa_api_lock_reason as waApiLockReason, created_at as createdAt
         FROM cafes ORDER BY created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const enriched = cafes.map((c) => {
      const ch = db
        .prepare('SELECT wa_mode, wa_display_phone, wa_verification_status, wa_quality_rating FROM cafe_channels WHERE cafe_id = ?')
        .get(c.id as string) as Record<string, string | null> | undefined;
      const guests = (db.prepare('SELECT COUNT(*) as cnt FROM customers WHERE cafe_id = ?').get(c.id as string) as { cnt: number }).cnt;
      const optedIn = (db.prepare('SELECT COUNT(*) as cnt FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL').get(c.id as string) as { cnt: number }).cnt;
      const redemptions = db.prepare('SELECT COUNT(*) as cnt, COALESCE(SUM(bill_amount),0) as rev FROM redemptions WHERE cafe_id = ?').get(c.id as string) as { cnt: number; rev: number };
      const campaignCount = (db.prepare('SELECT COUNT(*) as cnt FROM campaigns WHERE cafe_id = ?').get(c.id as string) as { cnt: number }).cnt;
      return {
        ...c,
        waApiLocked: c.waApiLocked === 1,
        guests,
        optedIn,
        redemptionsCount: redemptions.cnt,
        repeatRevenueInr: redemptions.rev,
        campaignCount,
        monthlyPriceInr: planPriceMap.get(c.planTier as PlanTier) ?? PLANS[c.planTier as PlanTier]?.priceMonthlyInr ?? 500,
        quota: getQuotaSnapshot(db, c.id as string),
        channels: {
          wa: ch?.wa_mode || 'central',
          displayPhone: ch?.wa_display_phone || null,
          verificationStatus: ch?.wa_verification_status || 'not_connected',
          qualityRating: ch?.wa_quality_rating || 'UNKNOWN',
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
    db.prepare("INSERT INTO cafe_channels (cafe_id, wa_mode, wa_verification_status, wa_quality_rating, updated_at) VALUES (?, 'central', 'not_connected', 'UNKNOWN', ?)").run(id, now);
    db.prepare("INSERT INTO automations (cafe_id, welcome_channel, bday7_channel, bday0_channel, winback_channel, updated_at) VALUES (?, 'whatsapp', 'whatsapp', 'whatsapp', 'whatsapp', ?)").run(id, now);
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
    const cafe = db.prepare('SELECT id, plan_tier, plan_expires_at FROM cafes WHERE id = ?').get(cafeId) as
      | { id: string; plan_tier: PlanTier; plan_expires_at: string }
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
    } else if (action === 'lock_api') {
      const reason =
        typeof req.body?.reason === 'string' && req.body.reason.trim()
          ? req.body.reason.trim().slice(0, 180)
          : 'WhatsApp API restricted by administrator';
      db.prepare('UPDATE cafes SET wa_api_locked = 1, wa_api_lock_reason = ? WHERE id = ?').run(reason, cafeId);
    } else if (action === 'unlock_api') {
      db.prepare('UPDATE cafes SET wa_api_locked = 0, wa_api_lock_reason = NULL WHERE id = ?').run(cafeId);
    } else if (action === 'extend_30d') {
      const base = Math.max(new Date(cafe.plan_expires_at).getTime(), now.getTime());
      db.prepare("UPDATE cafes SET plan_status = 'active', plan_expires_at = ? WHERE id = ?").run(
        new Date(base + 30 * 86400 * 1000).toISOString(),
        cafeId
      );
    } else if (action === 'reset_quota') {
      refillTenantQuotaForPlan(db, cafeId, cafe.plan_tier, 'Admin monthly quota reset', undefined, now);
    } else if (action === 'grant_topup') {
      const packId = (req.body?.packId as TopUpPackId) || 'wa_250';
      const pack = TOPUP_PACKS[packId];
      if (!pack) {
        apiError(res, 400, 'INVALID_PACK', 'Invalid WhatsApp top-up pack');
        return;
      }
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
    const env = getMetaWaEnv();

    res.json({
      runtime: {
        nodeEnv: process.env.NODE_ENV || 'development',
        demoMode: process.env.DEMO_MODE !== 'false',
        uptimeSeconds: Math.round(process.uptime()),
        port: Number(process.env.PORT || 4000),
      },
      integrations: {
        metaWhatsApp: Boolean(env.token && env.phoneNumberId),
        metaEmbeddedSignup: Boolean(env.appId && env.configId && env.appSecret),
        metaCreditLine: Boolean(env.creditLineId),
        razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        razorpayWebhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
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
        waApiLocked: z.boolean().optional(),
        waApiLockReason: z.string().trim().max(180).optional(),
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
    if (d.waApiLocked !== undefined) {
      db.prepare('UPDATE cafes SET wa_api_locked = ?, wa_api_lock_reason = ? WHERE id = ?').run(
        d.waApiLocked ? 1 : 0,
        d.waApiLocked ? d.waApiLockReason || 'Restricted by administrator' : null,
        cafeId
      );
    }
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
        ORDER BY m.created_at DESC LIMIT 60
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

  // --- LIVE META WHATSAPP CLOUD API DIAGNOSTICS ---
  router.get('/channels/health', async (_req, res) => {
    const [database, whatsapp] = await Promise.all([
      checkDatabaseHealth(db),
      checkWhatsAppHealth(),
    ]);
    const env = getMetaWaEnv();
    const embedded = getEmbeddedSignupPublicConfig();

    res.json({
      checkedAt: new Date().toISOString(),
      database: {
        status: database.ok ? 'PASS' : 'FAIL',
        engine: database.engine,
        latencyMs: database.latencyMs,
        message: database.ok ? `Connected (${database.engine})` : database.error || 'DB error',
      },
      whatsapp,
      embeddedSignup: {
        status: embedded.enabled ? 'PASS' : 'MISSING_CREDENTIAL',
        message: embedded.enabled
          ? `Ready (App ID: ${embedded.appId}, Graph ${embedded.graphVersion})`
          : 'Set META_APP_ID, META_APP_SECRET & META_CONFIG_ID for self-serve cafe number onboarding',
      },
      webhook: {
        status: env.verifyToken && env.appSecret ? 'PASS' : 'MISSING_CREDENTIAL',
        message:
          env.verifyToken && env.appSecret
            ? 'X-Hub-Signature-256 & verify token configured'
            : 'Missing META_WEBHOOK_VERIFY_TOKEN or META_APP_SECRET',
      },
      creditLine: {
        status: env.creditLineId ? 'PASS' : 'MISSING_CREDENTIAL',
        message: env.creditLineId
          ? `Credit Line configured (${env.creditLineId})`
          : 'Optional: set META_CREDIT_LINE_ID to share central billing across client WABAs',
      },
      cron: {
        status: process.env.CRON_SECRET?.trim() ? 'PASS' : 'MISSING_CREDENTIAL',
        message: process.env.CRON_SECRET?.trim() ? 'CRON_SECRET configured' : 'CRON_SECRET not set',
      },
    });
  });

  router.post('/channels/test', async (req, res) => {
    const parsed = z
      .object({
        channel: z.literal('whatsapp').default('whatsapp'),
        to: z.string().trim().min(10).max(20),
        message: z.string().trim().min(2).max(500).optional(),
        category: z.enum(['UTILITY', 'MARKETING']).default('UTILITY'),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Valid WhatsApp number required (10 digits)');
      return;
    }

    const { to, message, category } = parsed.data;
    const result = await sendWhatsAppMessage({
      to,
      body:
        message ||
        (category === 'UTILITY'
          ? 'TableBack test verification receipt.'
          : 'TableBack marketing campaign diagnostic test.'),
      category,
      bodyParams: ['Admin', 'TableBack', 'TEST-01'],
    });
    res.status(result.ok ? 200 : 502).json({ ok: result.ok, channel: 'whatsapp', result });
  });

  // --- SUPER-ADMIN EDITABLE WHATSAPP PLAN CONFIGS ---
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
        hourlyBurstLimit: z.number().int().min(1).max(10000).optional(),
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

  // --- PER-CAFE META WHATSAPP SENDER, VERIFICATION & QUOTA LIMITS ---
  router.get('/cafes/:id/channels', (req, res) => {
    const cafeId = req.params.id;
    const cafe = db
      .prepare('SELECT id, name, slug, wa_api_locked, wa_api_lock_reason FROM cafes WHERE id = ?')
      .get(cafeId) as
      | { id: string; name: string; slug: string; wa_api_locked: number; wa_api_lock_reason: string | null }
      | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }
    const ch = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafeId) as
      | Record<string, string | number | null>
      | undefined;
    const quota = getQuotaSnapshot(db, cafeId);
    res.json({
      cafe: {
        id: cafe.id,
        name: cafe.name,
        slug: cafe.slug,
        waApiLocked: cafe.wa_api_locked === 1,
        waApiLockReason: cafe.wa_api_lock_reason || '',
      },
      channels: {
        waMode: (ch?.wa_mode as string) || 'central',
        waWabaId: (ch?.wa_waba_id as string) || '',
        waPhoneNumberId: (ch?.wa_phone_number_id as string) || '',
        waDisplayPhone: (ch?.wa_display_phone as string) || '',
        waTokenHint: (ch?.wa_token_hint as string) || '',
        waVerificationStatus: (ch?.wa_verification_status as string) || 'not_connected',
        waQualityRating: (ch?.wa_quality_rating as string) || 'UNKNOWN',
        waCreditLineAttached: ch?.wa_credit_line_attached === 1,
      },
      quota: quota
        ? {
            waMarketingRemaining: quota.waMarketing.remaining,
            waUtilityRemaining: quota.waUtility.remaining,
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
        waMode: z.enum(['central', 'embedded_signup', 'dedicated']).optional(),
        waWabaId: z.string().trim().max(100).optional(),
        waPhoneNumberId: z.string().trim().max(100).optional(),
        waDisplayPhone: z.string().trim().max(30).optional(),
        waAccessToken: z.string().trim().max(600).optional(),
        waVerificationStatus: z.enum(['not_connected', 'pending_verification', 'verified', 'restricted', 'error']).optional(),
        waQualityRating: z.enum(['GREEN', 'YELLOW', 'RED', 'UNKNOWN']).optional(),
        waCreditLineAttached: z.boolean().optional(),
        waApiLocked: z.boolean().optional(),
        waApiLockReason: z.string().trim().max(180).optional(),
        waMarketingRemaining: z.number().int().min(0).max(1000000).optional(),
        waUtilityRemaining: z.number().int().min(0).max(1000000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid WhatsApp settings');
      return;
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    db.prepare('INSERT OR IGNORE INTO cafe_channels (cafe_id, updated_at) VALUES (?, ?)').run(cafeId, now);

    const updates: Array<[string, string | number | null]> = [['updated_at', now]];
    if (d.waMode !== undefined) updates.push(['wa_mode', d.waMode]);
    if (d.waWabaId !== undefined) updates.push(['wa_waba_id', d.waWabaId || null]);
    if (d.waPhoneNumberId !== undefined) updates.push(['wa_phone_number_id', d.waPhoneNumberId || null]);
    if (d.waDisplayPhone !== undefined) updates.push(['wa_display_phone', d.waDisplayPhone || null]);
    if (d.waVerificationStatus !== undefined) updates.push(['wa_verification_status', d.waVerificationStatus]);
    if (d.waQualityRating !== undefined) updates.push(['wa_quality_rating', d.waQualityRating]);
    if (d.waCreditLineAttached !== undefined) updates.push(['wa_credit_line_attached', d.waCreditLineAttached ? 1 : 0]);
    if (d.waAccessToken) {
      updates.push(['wa_token_enc', encryptSecret(d.waAccessToken)]);
      updates.push(['wa_token_hint', maskSecret(d.waAccessToken)]);
    }

    const setSql = updates.map(([k]) => `${k} = ?`).join(', ');
    db.prepare(`UPDATE cafe_channels SET ${setSql} WHERE cafe_id = ?`).run(
      ...updates.map(([, v]) => v),
      cafeId
    );

    if (d.waApiLocked !== undefined) {
      db.prepare('UPDATE cafes SET wa_api_locked = ?, wa_api_lock_reason = ? WHERE id = ?').run(
        d.waApiLocked ? 1 : 0,
        d.waApiLocked ? d.waApiLockReason || 'Restricted by administrator' : null,
        cafeId
      );
    }

    if (d.waMarketingRemaining !== undefined || d.waUtilityRemaining !== undefined) {
      ensureTenantQuota(db, cafeId);
      const qUpdates: Array<[string, number | string]> = [['updated_at', now]];
      if (d.waMarketingRemaining !== undefined) qUpdates.push(['wa_marketing_remaining', d.waMarketingRemaining]);
      if (d.waUtilityRemaining !== undefined) qUpdates.push(['wa_utility_remaining', d.waUtilityRemaining]);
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
        updatedWaToken: Boolean(d.waAccessToken),
        waApiLocked: d.waApiLocked,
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

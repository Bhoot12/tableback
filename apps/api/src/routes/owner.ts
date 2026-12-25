import { Router } from 'express';
import { z } from 'zod';
import type { AppDb } from '../db/client.js';
import { apiError, requireRole, SESSION_COOKIE_NAME, signSession } from '../lib/auth.js';
import { encryptSecret, hashPin, maskSecret, newId, verifyPin } from '../lib/crypto.js';
import {
  clearLoginLockout,
  ensureActiveVoucherForCustomer,
  isValidBirthdayString,
  isValidImageUrl,
  isValidWhatsAppUrl,
  mintUniquePassCode,
  sanitizeCsvCell,
} from '../lib/securityHelpers.js';
import { guestFormConfigSchema, parseGuestFormConfig } from '../lib/guestForm.js';
import { calculatePlanCheckout, PLANS, TOPUP_PACKS, type Channel, type PlanTier, type TopUpPackId } from '../services/plans.js';
import { enforceQuotaAndExpiry, getQuotaSnapshot, refundLegacyQuota } from '../services/quota.js';
import { analyzeSmsText, interpolateTemplate, isWithinPromoWindowIST, mapToDltTemplate } from '../services/smsParser.js';
import { isBirthdayMatch, runAutomationsForCafe } from '../services/automations.js';
import { sendWhatsAppMessage } from '../adapters/whatsapp.js';
import { sendEmailMessage } from '../adapters/email.js';
import { sendSmsMessage } from '../adapters/sms.js';
import { createRazorpayOrder, finalizeApprovedPayment, generateInvoiceNumber, verifyRazorpaySignature } from '../adapters/payments.js';
import { isPlausibleIndianPhone, normalizeIndianPhone } from './public.js';
import { INDIAN_FESTIVALS, previewScheduledForCafe } from '../services/scheduler.js';
import { deductCreditAtomic, ensureTenantQuota, refundCreditAtomic } from '../services/creditGate.js';
import { listPlanConfigs } from '../services/plans.js';

export function selectCampaignRecipients(
  db: AppDb,
  cafeId: string,
  channel: 'email' | 'whatsapp' | 'sms',
  audience: 'all' | 'unused' | 'redeemed' | 'dormant' | 'bday_month'
) {
  let sql =
    'SELECT id, name, phone, email, birthday, coupon_code, coupon_redeemed_at, last_visit_at, created_at FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL';
  if (channel === 'whatsapp') sql += ' AND wa_suppressed_at IS NULL';
  if (channel === 'email') sql += ' AND email IS NOT NULL AND email_suppressed_at IS NULL';

  const rows = db.prepare(sql).all(cafeId) as Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    birthday: string | null;
    coupon_code: string;
    coupon_redeemed_at: string | null;
    last_visit_at: string | null;
    created_at: string;
  }>;

  const currentIstMonth = new Date(Date.now() + 5.5 * 3600 * 1000).getUTCMonth() + 1;
  return rows.filter((r) => {
    if (audience === 'unused') return !r.coupon_redeemed_at;
    if (audience === 'redeemed') return !!r.coupon_redeemed_at;
    if (audience === 'dormant') {
      const last = new Date(r.last_visit_at || r.created_at).getTime();
      return Date.now() - last >= 30 * 86400 * 1000;
    }
    if (audience === 'bday_month') {
      if (!r.birthday) return false;
      const parts = r.birthday.split('-');
      const m = parts.length === 3 ? Number(parts[1]) : Number(parts[0]);
      return m === currentIstMonth;
    }
    return true;
  });
}

export function createOwnerRouter(db: AppDb): Router {
  const router = Router();
  router.use(requireRole(['owner']));

  // Verify cafe exists and revoke stale Owner JWTs when Owner PIN was rotated
  router.use((req, res, next) => {
    const cafeId = req.session!.cafeId;
    if (!cafeId) {
      apiError(res, 401, 'INVALID_SESSION', 'Session missing cafe context');
      return;
    }
    const cafe = db
      .prepare('SELECT id, owner_pin_version FROM cafes WHERE id = ?')
      .get(cafeId) as { id: string; owner_pin_version: number } | undefined;
    if (!cafe) {
      apiError(res, 401, 'CAFE_NOT_FOUND', 'This cafe account no longer exists. Please sign in again.');
      return;
    }
    if (
      !req.session!.impersonated &&
      req.session!.ownerPinVersion !== undefined &&
      req.session!.ownerPinVersion !== (cafe.owner_pin_version || 1)
    ) {
      apiError(res, 401, 'PIN_ROTATED', 'Your Owner PIN was changed. Please sign in again with the new PIN.');
      return;
    }
    next();
  });

  // --- OVERVIEW ---
  router.get('/overview', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const rangeDays = req.query.range === '7' ? 7 : req.query.range === '90' ? 90 : 30;
    const cafe = db.prepare(`
      SELECT id, slug, name, tagline, city, accent_color, logo_initials, logo_url, cover_image_url,
             welcome_offer_title, welcome_offer_desc, offer_discount_type, offer_discount_value,
             offer_min_bill, offer_valid_days, plan_tier, plan_status,
             plan_expires_at, stamp_card_enabled, stamp_target, stamp_reward,
             wa_community_url, guest_form_config_json, standee_theme, auto_fallback_email, owner_email
      FROM cafes WHERE id = ?
    `).get(cafeId) as Record<string, unknown>;

    const quota = getQuotaSnapshot(db, cafeId);
    const totalGuests = (db.prepare('SELECT COUNT(*) as c FROM customers WHERE cafe_id = ?').get(cafeId) as { c: number }).c;
    const optedInGuests = (db.prepare('SELECT COUNT(*) as c FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL').get(cafeId) as { c: number }).c;
    const redeemedCount = (db.prepare('SELECT COUNT(*) as c FROM redemptions WHERE cafe_id = ?').get(cafeId) as { c: number }).c;
    const revenueRow = db.prepare('SELECT COALESCE(SUM(bill_amount), 0) as total FROM redemptions WHERE cafe_id = ?').get(cafeId) as { total: number };
    const totalScans = (db.prepare('SELECT COALESCE(SUM(scan_count), 0) as s FROM cafe_tables WHERE cafe_id = ?').get(cafeId) as { s: number }).s;

    const msgStats = db
      .prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status IN ('SENT','DELIVERED','SANDBOX','FALLBACK_EMAIL') THEN 1 ELSE 0 END) as ok FROM message_logs WHERE cafe_id = ?")
      .get(cafeId) as { total: number; ok: number | null };
    const deliveryHealth = msgStats.total > 0 ? Math.round(((msgStats.ok || 0) / msgStats.total) * 100) : 100;

    // Real Daily Scans vs Redemptions series (zero synthetic/fake data)
    const series: Array<{ date: string; scans: number; redemptions: number }> = [];
    const points = rangeDays === 7 ? 7 : rangeDays === 90 ? 12 : 10;
    const stepDays = rangeDays === 90 ? 7 : rangeDays === 30 ? 3 : 1;
    const customerDates = db
      .prepare('SELECT created_at FROM customers WHERE cafe_id = ?')
      .all(cafeId) as Array<{ created_at: string }>;
    const redemptionDates = db
      .prepare('SELECT created_at FROM redemptions WHERE cafe_id = ?')
      .all(cafeId) as Array<{ created_at: string }>;

    for (let i = points - 1; i >= 0; i--) {
      const endMs = Date.now() - i * stepDays * 86400 * 1000;
      const startMs = endMs - stepDays * 86400 * 1000;
      const label = new Date(endMs).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const scanVal = customerDates.filter((c) => {
        const t = new Date(c.created_at).getTime();
        return t > startMs && t <= endMs;
      }).length;
      const redVal = redemptionDates.filter((r) => {
        const t = new Date(r.created_at).getTime();
        return t > startMs && t <= endMs;
      }).length;
      series.push({ date: label, scans: scanVal, redemptions: redVal });
    }

    // Upcoming Birthdays (next 10 days)
    const allCustomers = db
      .prepare('SELECT id, name, phone, email, birthday, coupon_code, opt_in FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL AND birthday IS NOT NULL')
      .all(cafeId) as Array<{ id: string; name: string; phone: string; email: string | null; birthday: string; coupon_code: string }>;

    const upcomingBirthdays: Array<{ id: string; name: string; phone: string; email: string | null; birthday: string; couponCode: string; daysAway: number }> = [];
    for (let d = 0; d <= 10; d++) {
      const targetDate = new Date(Date.now() + d * 86400 * 1000);
      for (const c of allCustomers) {
        if (isBirthdayMatch(c.birthday, targetDate)) {
          upcomingBirthdays.push({
            id: c.id,
            name: c.name,
            phone: c.phone,
            email: c.email,
            birthday: c.birthday,
            couponCode: c.coupon_code,
            daysAway: d,
          });
        }
      }
    }

    const topTables = db
      .prepare('SELECT code, label, scan_count as scans FROM cafe_tables WHERE cafe_id = ? ORDER BY scan_count DESC LIMIT 6')
      .all(cafeId);

    const recentRedemptions = db
      .prepare(`
        SELECT r.coupon_code as couponCode, r.bill_amount as billAmount, r.created_at as createdAt, c.name as customerName
        FROM redemptions r JOIN customers c ON c.id = r.customer_id
        WHERE r.cafe_id = ? ORDER BY r.created_at DESC LIMIT 6
      `)
      .all(cafeId);

    // Exact IST midnight calculation
    const istOffsetMs = 5.5 * 3600 * 1000;
    const istNow = new Date(Date.now() + istOffsetMs);
    istNow.setUTCHours(0, 0, 0, 0);
    const todayStartMs = istNow.getTime() - istOffsetMs;
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const todayScans = customerDates.filter((c) => new Date(c.created_at).getTime() >= todayStartMs).length;
    const redeemedThisMonth = redemptionDates.filter((r) => new Date(r.created_at).getTime() >= monthStart.getTime()).length;
    ensureTenantQuota(db, cafeId);
    const tenantQuota = db.prepare('SELECT * FROM tenant_quotas WHERE cafe_id = ?').get(cafeId) as Record<string, unknown> | undefined;
    const smsConfigured = Boolean(
      process.env.SMS_API_KEY?.trim() &&
      process.env.DLT_ENTITY_ID?.trim() &&
      process.env.DLT_TEMPLATE_ID?.trim() &&
      process.env.SMS_SENDER_ID?.trim()
    );
    const planConfigs = listPlanConfigs(db);
    const activePlanCfg = planConfigs.find((p) => p.tier === cafe.plan_tier) || planConfigs[0];

    res.json({
      cafe: {
        ...cafe,
        logoUrl: (cafe.logo_url as string | null) || null,
        coverImageUrl: (cafe.cover_image_url as string | null) || null,
        ownerEmail: (cafe.owner_email as string | null) || '',
        waCommunityUrl: (cafe.wa_community_url as string | null) || '',
        guestFormConfig: parseGuestFormConfig(cafe.guest_form_config_json as string | null | undefined),
        standeeTheme: (cafe.standee_theme as string) || 'cute_crew',
        accentColor: (cafe.accent_color as string) || '#B58A42',
        logoInitials: (cafe.logo_initials as string) || 'TB',
        stampCardEnabled: cafe.stamp_card_enabled === 1,
        autoFallbackEmail: cafe.auto_fallback_email === 1,
      },
      kpis: {
        totalGuests,
        optedInGuests,
        redeemedCount,
        todayScans,
        redeemedThisMonth,
        estRepeatVisits: redeemedCount,
        repeatRevenueInr: revenueRow.total,
        tableScansThisWeek: totalScans,
        deliveryHealth,
      },
      quota,
      credits: tenantQuota
        ? {
            monthKey: tenantQuota.month_key,
            waMarketingRemaining: Number(tenantQuota.wa_marketing_remaining ?? 0),
            waMarketingUsed: Number(tenantQuota.wa_marketing_used ?? 0),
            waMarketingCap: activePlanCfg?.waMarketingCap ?? 0,
            waUtilityRemaining: Number(tenantQuota.wa_utility_remaining ?? 0),
            waUtilityUsed: Number(tenantQuota.wa_utility_used ?? 0),
            waUtilityCap: activePlanCfg?.waUtilityCap ?? 0,
            emailRemaining: Number(tenantQuota.email_remaining ?? 0),
            emailUsed: Number(tenantQuota.email_used ?? 0),
            emailCap: activePlanCfg?.emailCap ?? 0,
            smsRemaining: Number(tenantQuota.sms_remaining ?? 0),
            smsUsed: Number(tenantQuota.sms_used ?? 0),
            smsCap: activePlanCfg?.smsCap ?? 0,
          }
        : null,
      smsConfigured,
      series,
      upcomingBirthdays,
      topTables,
      recentRedemptions,
    });
  });

  // --- SETTINGS ---
  router.patch('/settings', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        autoFallbackEmail: z.boolean().optional(),
        stampCardEnabled: z.boolean().optional(),
        stampTarget: z.number().int().min(3).max(12).optional(),
        stampReward: z.string().min(2).max(80).optional(),
        welcomeOfferTitle: z.string().min(2).max(80).optional(),
        welcomeOfferDesc: z.string().min(2).max(160).optional(),
        waCommunityUrl: z.string().max(250).optional().or(z.literal('')),
        standeeTheme: z.string().trim().max(40).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid settings values');
      return;
    }

    const d = parsed.data;
    if (d.waCommunityUrl !== undefined && !isValidWhatsAppUrl(d.waCommunityUrl)) {
      apiError(res, 422, 'INVALID_WA_URL', 'WhatsApp link must start with https://whatsapp.com/channel/, https://chat.whatsapp.com/, or https://wa.me/');
      return;
    }
    if (d.autoFallbackEmail !== undefined) {
      db.prepare('UPDATE cafes SET auto_fallback_email = ? WHERE id = ?').run(d.autoFallbackEmail ? 1 : 0, cafeId);
    }
    if (d.stampCardEnabled !== undefined) {
      db.prepare('UPDATE cafes SET stamp_card_enabled = ? WHERE id = ?').run(d.stampCardEnabled ? 1 : 0, cafeId);
    }
    if (d.stampTarget !== undefined) {
      db.prepare('UPDATE cafes SET stamp_target = ? WHERE id = ?').run(d.stampTarget, cafeId);
    }
    if (d.stampReward !== undefined) {
      db.prepare('UPDATE cafes SET stamp_reward = ? WHERE id = ?').run(d.stampReward, cafeId);
    }
    if (d.welcomeOfferTitle !== undefined) {
      db.prepare('UPDATE cafes SET welcome_offer_title = ? WHERE id = ?').run(d.welcomeOfferTitle, cafeId);
    }
    if (d.welcomeOfferDesc !== undefined) {
      db.prepare('UPDATE cafes SET welcome_offer_desc = ? WHERE id = ?').run(d.welcomeOfferDesc, cafeId);
    }
    if (d.waCommunityUrl !== undefined) {
      db.prepare('UPDATE cafes SET wa_community_url = ? WHERE id = ?').run(d.waCommunityUrl.trim() || null, cafeId);
    }
    if (d.standeeTheme !== undefined) {
      db.prepare('UPDATE cafes SET standee_theme = ? WHERE id = ?').run(d.standeeTheme, cafeId);
    }

    res.json({ ok: true });
  });

  // --- CUSTOMERS ---
  router.get('/customers', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';

    let rows = db
      .prepare(`
        SELECT id, name, phone, email, birthday, custom_answer as customAnswer, table_code as tableCode, opt_in as optIn,
               opt_in_at as optInAt, unsubscribed_at as unsubscribedAt, coupon_code as couponCode,
               coupon_redeemed_at as couponRedeemedAt, stamps_count as stampsCount,
               total_visits as totalVisits, total_spend as totalSpend, last_visit_at as lastVisitAt,
               created_at as createdAt
        FROM customers WHERE cafe_id = ? ORDER BY created_at DESC
      `)
      .all(cafeId) as Array<Record<string, unknown>>;

    const currentMonth = new Date().getMonth() + 1;
    rows = rows.filter((r) => {
      if (q) {
        const hay = `${r.name} ${r.phone} ${r.email || ''} ${r.couponCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === 'unused') return !r.couponRedeemedAt;
      if (filter === 'redeemed') return !!r.couponRedeemedAt;
      if (filter === 'opted_out') return r.optIn === 0 || !!r.unsubscribedAt;
      if (filter === 'bday_month') {
        if (typeof r.birthday !== 'string') return false;
        const parts = r.birthday.split('-');
        const m = parts.length === 3 ? Number(parts[1]) : Number(parts[0]);
        return m === currentMonth;
      }
      if (filter === 'dormant') {
        const last = new Date((r.lastVisitAt || r.createdAt) as string).getTime();
        return Date.now() - last >= 30 * 86400 * 1000;
      }
      return true;
    });

    res.json({ customers: rows, total: rows.length });
  });

  router.get('/customers/export.csv', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const rows = db
      .prepare('SELECT name, phone, email, birthday, custom_answer, table_code, coupon_code, coupon_redeemed_at, stamps_count, total_spend, opt_in, opt_in_at FROM customers WHERE cafe_id = ? ORDER BY created_at DESC')
      .all(cafeId) as Array<Record<string, unknown>>;

    const header = 'Name,Phone,Email,Birthday,CustomAnswer,Table,Coupon,RedeemedAt,Stamps,TotalSpendINR,OptIn,OptInAt';
    const lines = rows.map((r) =>
      [r.name, r.phone, r.email || '', r.birthday || '', r.custom_answer || '', r.table_code || '', r.coupon_code, r.coupon_redeemed_at || '', r.stamps_count, r.total_spend, r.opt_in === 1 ? 'YES' : 'NO', r.opt_in_at || '']
        .map(sanitizeCsvCell)
        .join(',')
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="tableback-${req.session!.slug}-customers.csv"`);
    res.send([header, ...lines].join('\n'));
  });

  router.get('/customers/:id', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const customer = db
      .prepare('SELECT * FROM customers WHERE id = ? AND cafe_id = ?')
      .get(req.params.id, cafeId) as Record<string, unknown> | undefined;
    if (!customer) {
      apiError(res, 404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
      return;
    }
    const messages = db
      .prepare('SELECT id, channel, adapter, subject, body, status, reason, created_at as createdAt FROM message_logs WHERE cafe_id = ? AND customer_id = ? ORDER BY created_at DESC LIMIT 20')
      .all(cafeId, req.params.id);
    const redemptions = db
      .prepare('SELECT id, coupon_code as couponCode, bill_amount as billAmount, stamp_added as stampAdded, created_at as createdAt FROM redemptions WHERE cafe_id = ? AND customer_id = ? ORDER BY created_at DESC')
      .all(cafeId, req.params.id);
    res.json({ customer, messages, redemptions });
  });

  router.post('/customers/import', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        rows: z.array(
          z.object({
            name: z.string().min(1),
            phone: z.string().min(10),
            email: z.string().optional(),
            birthday: z.string().optional(),
          })
        ).min(1).max(200),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid import rows');
      return;
    }
    const cafe = db.prepare('SELECT coupon_prefix, offer_valid_days FROM cafes WHERE id = ?').get(cafeId) as {
      coupon_prefix: string;
      offer_valid_days?: number;
    };
    let imported = 0;
    let skipped = 0;
    const now = new Date().toISOString();
    const validDays = Number(cafe.offer_valid_days || 30);
    const expiresAt = new Date(Date.now() + validDays * 86400 * 1000).toISOString();
    for (const r of parsed.data.rows) {
      const phone = normalizeIndianPhone(r.phone);
      if (!isPlausibleIndianPhone(phone)) {
        skipped++;
        continue;
      }
      const cleanEmail = r.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim()) ? r.email.trim().toLowerCase() : null;
      const cleanBday = r.birthday && isValidBirthdayString(r.birthday) ? r.birthday.trim() : null;
      const exists = db.prepare('SELECT 1 FROM customers WHERE cafe_id = ? AND phone = ?').get(cafeId, phone);
      if (exists) {
        skipped++;
        continue;
      }
      const custId = newId('cust');
      const couponCode = mintUniquePassCode(db, cafeId, cafe.coupon_prefix);
      db.prepare(`
        INSERT INTO customers (id, cafe_id, name, phone, email, birthday, opt_in, opt_in_at, unsubscribe_token, coupon_code, stamps_count, total_visits, last_visit_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 1, 1, ?, ?)
      `).run(custId, cafeId, r.name.trim(), phone, cleanEmail, cleanBday, now, newId('unsub'), couponCode, now, now);
      db.prepare(`
        INSERT OR IGNORE INTO qr_passes (id, cafe_id, customer_id, coupon_code, status, expires_at, created_at)
        VALUES (?, ?, ?, ?, 'active', ?, ?)
      `).run(newId('pass'), cafeId, custId, couponCode, expiresAt, now);
      imported++;
    }
    res.json({ ok: true, imported, skipped });
  });

  // --- CAMPAIGNS ---
  router.get('/campaigns', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const campaigns = db
      .prepare('SELECT id, title, channel, body, image_url as imageUrl, recipient_count as recipientCount, sent_count as sentCount, blocked_count as blockedCount, status, created_at as createdAt FROM campaigns WHERE cafe_id = ? ORDER BY created_at DESC')
      .all(cafeId);
    res.json({ campaigns });
  });

  router.post('/campaigns/estimate', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        channel: z.enum(['email', 'whatsapp', 'sms']),
        body: z.string().min(1),
        audience: z.enum(['all', 'unused', 'redeemed', 'dormant', 'bday_month']).default('all'),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid estimate payload');
      return;
    }

    const quota = getQuotaSnapshot(db, cafeId)!;
    ensureTenantQuota(db, cafeId);
    const tq = db.prepare('SELECT * FROM tenant_quotas WHERE cafe_id = ?').get(cafeId) as
      | { wa_marketing_remaining: number; email_remaining: number; sms_remaining: number }
      | undefined;
    const recipientCount = selectCampaignRecipients(db, cafeId, parsed.data.channel, parsed.data.audience).length;

    const smsAnalysis = analyzeSmsText(parsed.data.body);
    const unitsPerGuest = parsed.data.channel === 'sms' ? smsAnalysis.credits : 1;
    const totalUnits = recipientCount * unitsPerGuest;
    const channelQuota = quota[parsed.data.channel];
    const tenantRem =
      parsed.data.channel === 'whatsapp'
        ? Number(tq?.wa_marketing_remaining ?? channelQuota.remaining)
        : parsed.data.channel === 'email'
          ? Number(tq?.email_remaining ?? channelQuota.remaining)
          : Number(tq?.sms_remaining ?? channelQuota.remaining);
    const effectiveRemaining = Math.min(channelQuota.remaining, tenantRem);
    const windowCheck = isWithinPromoWindowIST();

    res.json({
      recipientCount,
      unitsPerGuest,
      totalUnits,
      remainingQuota: effectiveRemaining,
      totalLimit: channelQuota.totalLimit,
      usedQuota: channelQuota.used,
      wouldExceedCap: totalUnits > effectiveRemaining,
      maxSendableGuests: unitsPerGuest > 0 ? Math.floor(effectiveRemaining / unitsPerGuest) : 0,
      isExpired: quota.isExpired,
      smsAnalysis,
      dltPreview: mapToDltTemplate(parsed.data.body),
      promoWindow: windowCheck,
    });
  });

  router.post('/campaigns/send', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        title: z.string().min(2).max(100),
        channel: z.enum(['email', 'whatsapp', 'sms']),
        body: z.string().min(5).max(1200),
        imageUrl: z.string().max(1_500_000).optional().or(z.literal('')),
        audience: z.enum(['all', 'unused', 'redeemed', 'dormant', 'bday_month']).default('all'),
        sendUpToCap: z.boolean().default(false),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Please enter a campaign title and message');
      return;
    }
    if (!isValidImageUrl(parsed.data.imageUrl)) {
      apiError(res, 422, 'INVALID_IMAGE', 'Campaign flyer must be a valid PNG, JPEG, or WebP image.');
      return;
    }

    const cafe = db.prepare('SELECT id, name, accent_color, owner_email, coupon_prefix, offer_valid_days FROM cafes WHERE id = ?').get(cafeId) as {
      id: string;
      name: string;
      accent_color: string;
      owner_email: string | null;
      coupon_prefix: string;
      offer_valid_days: number;
    };
    const channels = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafeId) as Record<string, string | null> | undefined;

    const recipients = selectCampaignRecipients(db, cafeId, parsed.data.channel, parsed.data.audience);

    const smsAnalysis = analyzeSmsText(parsed.data.body);
    const unitsPerGuest = parsed.data.channel === 'sms' ? smsAnalysis.credits : 1;
    const quotaBefore = getQuotaSnapshot(db, cafeId)!;

    if (quotaBefore.isExpired) {
      apiError(res, 403, 'PLAN_EXPIRED', 'Your plan has expired. Renew to send campaigns.');
      return;
    }

    const maxGuests = Math.floor(quotaBefore[parsed.data.channel].remaining / Math.max(1, unitsPerGuest));
    if (recipients.length > maxGuests && !parsed.data.sendUpToCap) {
      apiError(res, 409, 'CAP_EXCEEDED', `Not enough ${parsed.data.channel.toUpperCase()} quota (${quotaBefore[parsed.data.channel].remaining} left, need ${recipients.length * unitsPerGuest}). Choose "Send up to cap" or buy a top-up pack.`, {
        remaining: quotaBefore[parsed.data.channel].remaining,
        needed: recipients.length * unitsPerGuest,
        maxGuests,
      });
      return;
    }

    const toSend = recipients.slice(0, maxGuests);
    const blockedCount = recipients.length - toSend.length;
    const campaignId = newId('cmp');
    const now = new Date().toISOString();

    if (toSend.length > 0) {
      const gate = enforceQuotaAndExpiry(db, {
        cafeId,
        channel: parsed.data.channel,
        count: toSend.length * unitsPerGuest,
      });
      if (!gate.allowed) {
        apiError(res, 409, gate.code || 'CAP_EXCEEDED', gate.message || 'Quota limit reached');
        return;
      }
    }

    // Insert campaign row BEFORE message_logs so foreign key constraint on campaign_id always succeeds
    db.prepare(`
      INSERT INTO campaigns (id, cafe_id, title, channel, body, image_url, recipient_count, sent_count, blocked_count, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'SENDING', ?)
    `).run(campaignId, cafeId, parsed.data.title, parsed.data.channel, parsed.data.body, parsed.data.imageUrl || null, recipients.length, blockedCount, now);

    let sentCount = 0;
    let failedCount = 0;
    const creditChannel =
      parsed.data.channel === 'whatsapp'
        ? 'wa_marketing'
        : parsed.data.channel === 'email'
          ? 'email'
          : 'sms';

    for (const r of toSend) {
      const activeCode = ensureActiveVoucherForCustomer(db, cafeId, r.id, cafe.coupon_prefix || 'TB', cafe.offer_valid_days || 30);
      const msgText = interpolateTemplate(parsed.data.body, {
        name: r.name.split(' ')[0],
        code: activeCode,
        cafe: cafe.name,
      });
      const msgId = newId('msg');
      const debit = deductCreditAtomic(db, {
        cafeId,
        channel: creditChannel,
        amount: unitsPerGuest,
        reason: `Campaign: ${parsed.data.title}`,
        refId: msgId,
        recipient: parsed.data.channel === 'email' ? r.email || r.phone : r.phone,
        body: msgText,
      });

      if (!debit.allowed) {
        failedCount++;
        refundLegacyQuota(db, cafeId, parsed.data.channel, unitsPerGuest);
        continue;
      }

      if (parsed.data.channel === 'email' && r.email) {
        const resEmail = await sendEmailMessage({
          channels,
          cafeName: cafe.name,
          accentColor: cafe.accent_color,
          ownerEmail: cafe.owner_email,
          to: r.email,
          subject: parsed.data.title,
          body: msgText,
          couponCode: activeCode,
        });
        db.prepare(`
          INSERT INTO message_logs (id, cafe_id, customer_id, campaign_id, channel, adapter, recipient, subject, body, html_body, status, reason, provider_message_id, provider_http_status, provider_error_code, provider_error_detail, created_at)
          VALUES (?, ?, ?, ?, 'email', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          msgId, cafeId, r.id, campaignId, resEmail.adapter, r.email, parsed.data.title, msgText,
          resEmail.htmlBody, resEmail.status, resEmail.error || null, resEmail.providerMessageId || null,
          resEmail.httpStatus || null, resEmail.errorCode || null, resEmail.rawError || resEmail.error || null, now
        );
        if (resEmail.ok) {
          sentCount++;
        } else {
          failedCount++;
          refundCreditAtomic(db, { cafeId, channel: creditChannel, amount: unitsPerGuest, reason: `Refund: ${resEmail.status}`, refId: msgId });
          refundLegacyQuota(db, cafeId, 'email', unitsPerGuest);
        }
      } else if (parsed.data.channel === 'whatsapp') {
        const resWa = await sendWhatsAppMessage({
          channels,
          to: r.phone,
          body: msgText,
          category: 'MARKETING',
          bodyParams: [r.name.split(' ')[0], cafe.name, activeCode],
        });
        db.prepare(`
          INSERT INTO message_logs (id, cafe_id, customer_id, campaign_id, channel, adapter, recipient, body, status, reason, provider_message_id, provider_http_status, provider_error_code, provider_error_detail, created_at)
          VALUES (?, ?, ?, ?, 'whatsapp', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          msgId, cafeId, r.id, campaignId, resWa.adapter, r.phone, msgText, resWa.status,
          resWa.error || null, resWa.providerMessageId || null, resWa.httpStatus || null,
          resWa.errorCode || null, resWa.rawError || resWa.error || null, now
        );
        if (resWa.ok) {
          sentCount++;
        } else {
          failedCount++;
          refundCreditAtomic(db, { cafeId, channel: creditChannel, amount: unitsPerGuest, reason: `Refund: ${resWa.status}`, refId: msgId });
          refundLegacyQuota(db, cafeId, 'whatsapp', unitsPerGuest);
        }
      } else {
        const resSms = await sendSmsMessage({ channels, to: r.phone, body: msgText, kind: 'promotional' });
        db.prepare(`
          INSERT INTO message_logs (id, cafe_id, customer_id, campaign_id, channel, adapter, recipient, body, sms_credits, status, reason, provider_message_id, provider_http_status, provider_error_code, provider_error_detail, created_at)
          VALUES (?, ?, ?, ?, 'sms', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          msgId, cafeId, r.id, campaignId, resSms.adapter, r.phone, msgText, resSms.credits,
          resSms.status, resSms.error || null, resSms.providerMessageId || null, resSms.httpStatus || null,
          resSms.errorCode || null, resSms.rawError || resSms.error || null, now
        );
        if (resSms.ok) {
          sentCount++;
        } else {
          failedCount++;
          refundCreditAtomic(db, { cafeId, channel: creditChannel, amount: unitsPerGuest, reason: `Refund: ${resSms.status}`, refId: msgId });
          refundLegacyQuota(db, cafeId, 'sms', unitsPerGuest);
        }
      }
    }

    const finalCampaignStatus = sentCount > 0 ? 'COMPLETED' : failedCount > 0 ? 'PROVIDER_UNCONFIGURED' : 'COMPLETED';
    db.prepare(`
      UPDATE campaigns SET sent_count = ?, blocked_count = ?, status = ? WHERE id = ? AND cafe_id = ?
    `).run(sentCount, blockedCount + failedCount, finalCampaignStatus, campaignId, cafeId);

    res.status(201).json({
      ok: true,
      campaign: {
        id: campaignId,
        sentCount,
        failedCount,
        blockedCount,
        status: finalCampaignStatus,
        channel: parsed.data.channel,
      },
      quota: getQuotaSnapshot(db, cafeId),
    });
  });

  // --- AUTOMATIONS ---
  router.get('/automations', (req, res) => {
    const cafeId = req.session!.cafeId!;
    let row = db.prepare('SELECT * FROM automations WHERE cafe_id = ?').get(cafeId) as Record<string, unknown> | undefined;
    if (!row) {
      db.prepare(`
        INSERT OR IGNORE INTO automations (cafe_id, welcome_enabled, welcome_channel, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
        VALUES (?, 1, 'whatsapp', 1, 'whatsapp', 1, 'whatsapp', 1, 30, 'whatsapp', ?)
      `).run(cafeId, new Date().toISOString());
      row = db.prepare('SELECT * FROM automations WHERE cafe_id = ?').get(cafeId) as Record<string, unknown>;
    }
    const cafe = db.prepare('SELECT auto_fallback_email FROM cafes WHERE id = ?').get(cafeId) as { auto_fallback_email: number };
    res.json({
      automations: {
        welcomeEnabled: row.welcome_enabled === 1,
        welcomeChannel: row.welcome_channel,
        bday7Enabled: row.bday7_enabled === 1,
        bday7Channel: row.bday7_channel,
        bday7Template: row.bday7_template,
        bday0Enabled: row.bday0_enabled === 1,
        bday0Channel: row.bday0_channel,
        bday0Template: row.bday0_template,
        winbackEnabled: row.winback_enabled === 1,
        winbackDays: row.winback_days,
        winbackChannel: row.winback_channel,
        winbackTemplate: row.winback_template,
        autoFallbackEmail: cafe.auto_fallback_email === 1,
      },
    });
  });

  router.patch('/automations', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        welcomeEnabled: z.boolean().optional(),
        welcomeChannel: z.enum(['email', 'whatsapp', 'sms']).optional(),
        bday7Enabled: z.boolean().optional(),
        bday7Channel: z.enum(['email', 'whatsapp', 'sms']).optional(),
        bday7Template: z.string().min(5).max(500).optional(),
        bday0Enabled: z.boolean().optional(),
        bday0Channel: z.enum(['email', 'whatsapp', 'sms']).optional(),
        bday0Template: z.string().min(5).max(500).optional(),
        winbackEnabled: z.boolean().optional(),
        winbackDays: z.union([z.literal(30), z.literal(45)]).optional(),
        winbackChannel: z.enum(['email', 'whatsapp', 'sms']).optional(),
        winbackTemplate: z.string().min(5).max(500).optional(),
        autoFallbackEmail: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid automation settings');
      return;
    }

    const d = parsed.data;
    const fields: Array<[string, string | number | null]> = [];
    if (d.welcomeEnabled !== undefined) fields.push(['welcome_enabled', d.welcomeEnabled ? 1 : 0]);
    if (d.welcomeChannel !== undefined) fields.push(['welcome_channel', d.welcomeChannel]);
    if (d.bday7Enabled !== undefined) fields.push(['bday7_enabled', d.bday7Enabled ? 1 : 0]);
    if (d.bday7Channel !== undefined) fields.push(['bday7_channel', d.bday7Channel]);
    if (d.bday7Template !== undefined) fields.push(['bday7_template', d.bday7Template]);
    if (d.bday0Enabled !== undefined) fields.push(['bday0_enabled', d.bday0Enabled ? 1 : 0]);
    if (d.bday0Channel !== undefined) fields.push(['bday0_channel', d.bday0Channel]);
    if (d.bday0Template !== undefined) fields.push(['bday0_template', d.bday0Template]);
    if (d.winbackEnabled !== undefined) fields.push(['winback_enabled', d.winbackEnabled ? 1 : 0]);
    if (d.winbackDays !== undefined) fields.push(['winback_days', d.winbackDays]);
    if (d.winbackChannel !== undefined) fields.push(['winback_channel', d.winbackChannel]);
    if (d.winbackTemplate !== undefined) fields.push(['winback_template', d.winbackTemplate]);

    if (fields.length > 0) {
      const setSql = fields.map(([k]) => `${k} = ?`).join(', ');
      db.prepare(`UPDATE automations SET ${setSql}, updated_at = ? WHERE cafe_id = ?`).run(
        ...fields.map(([, v]) => v),
        new Date().toISOString(),
        cafeId
      );
    }
    if (d.autoFallbackEmail !== undefined) {
      db.prepare('UPDATE cafes SET auto_fallback_email = ? WHERE id = ?').run(d.autoFallbackEmail ? 1 : 0, cafeId);
    }
    res.json({ ok: true });
  });

  router.post('/automations/run', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const dryRun = req.body?.dryRun !== false;
    const result = await runAutomationsForCafe(db, cafeId, { dryRun });
    res.json(result);
  });

  // --- TABLES & QR STUDIO ---
  router.get('/tables', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const tables = db
      .prepare('SELECT id, code, label, scan_count as scanCount, created_at as createdAt FROM cafe_tables WHERE cafe_id = ? ORDER BY code ASC')
      .all(cafeId);
    const cafe = db.prepare('SELECT slug, name, tagline, city, accent_color as accentColor, logo_initials as logoInitials, logo_url as logoUrl, cover_image_url as coverImageUrl, welcome_offer_title as welcomeOfferTitle, welcome_offer_desc as welcomeOfferDesc, standee_theme as standeeTheme FROM cafes WHERE id = ?').get(cafeId);
    res.json({ cafe, tables });
  });

  router.post('/tables', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z.object({ code: z.string().trim().min(1).max(16), label: z.string().trim().min(1).max(60) }).safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Table code and label required');
      return;
    }
    const code = parsed.data.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 1) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Table code must contain letters or numbers (e.g. T01)');
      return;
    }
    const exists = db.prepare('SELECT 1 FROM cafe_tables WHERE cafe_id = ? AND code = ?').get(cafeId, code);
    if (exists) {
      apiError(res, 409, 'DUPLICATE_TABLE', `Table ${code} already exists`);
      return;
    }
    const id = newId('tbl');
    db.prepare('INSERT INTO cafe_tables (id, cafe_id, code, label, scan_count, created_at) VALUES (?, ?, ?, ?, 0, ?)').run(
      id, cafeId, code, parsed.data.label, new Date().toISOString()
    );
    res.status(201).json({ table: { id, code, label: parsed.data.label, scanCount: 0 } });
  });

  router.post('/tables/bulk', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        prefix: z.string().trim().max(6).default('T'),
        start: z.number().int().min(1).max(200).default(1),
        count: z.number().int().min(1).max(30),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Provide a prefix, starting number, and count (1–30)');
      return;
    }
    const cleanPrefix = parsed.data.prefix.toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'T';
    const created: Array<{ id: string; code: string; label: string }> = [];
    let skipped = 0;
    const now = new Date().toISOString();
    for (let i = 0; i < parsed.data.count; i++) {
      const num = parsed.data.start + i;
      const code = `${cleanPrefix}${String(num).padStart(2, '0')}`;
      const exists = db.prepare('SELECT 1 FROM cafe_tables WHERE cafe_id = ? AND code = ?').get(cafeId, code);
      if (exists) {
        skipped++;
        continue;
      }
      const id = newId('tbl');
      const label = `Table ${num}`;
      db.prepare('INSERT INTO cafe_tables (id, cafe_id, code, label, scan_count, created_at) VALUES (?, ?, ?, ?, 0, ?)').run(
        id,
        cafeId,
        code,
        label,
        now
      );
      created.push({ id, code, label });
    }
    res.status(201).json({ ok: true, created, skipped });
  });

  router.patch('/tables/:id', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z.object({ label: z.string().trim().min(1).max(60) }).safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Table label is required (1–60 characters)');
      return;
    }
    const info = db
      .prepare('UPDATE cafe_tables SET label = ? WHERE id = ? AND cafe_id = ?')
      .run(parsed.data.label, req.params.id, cafeId);
    if (info.changes === 0) {
      apiError(res, 404, 'TABLE_NOT_FOUND', 'Table not found');
      return;
    }
    res.json({ ok: true });
  });

  router.delete('/tables/:id', (req, res) => {
    const cafeId = req.session!.cafeId!;
    db.prepare('DELETE FROM cafe_tables WHERE id = ? AND cafe_id = ?').run(req.params.id, cafeId);
    res.json({ ok: true });
  });

  // --- CHANNELS (NEVER return raw secrets) ---
  router.get('/channels', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const ch = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafeId) as Record<string, string | null>;
    const cafe = db.prepare('SELECT wa_community_url FROM cafes WHERE id = ?').get(cafeId) as { wa_community_url: string | null };
    const quota = db.prepare('SELECT sms_subwallet_enabled, sms_subwallet_balance FROM cafe_quotas WHERE cafe_id = ?').get(cafeId) as {
      sms_subwallet_enabled: number;
      sms_subwallet_balance: number;
    };

    res.json({
      channels: {
        waMode: ch.wa_mode,
        waWabaId: ch.wa_waba_id,
        waPhoneNumberId: ch.wa_phone_number_id,
        waDisplayPhone: ch.wa_display_phone,
        waConnected: !!ch.wa_token_enc,
        waTokenHint: ch.wa_token_hint,
        waCommunityUrl: cafe.wa_community_url,
        emailMode: ch.email_mode,
        emailSender: ch.email_sender,
        emailSenderName: ch.email_sender_name,
        emailConnected: !!ch.email_secret_enc,
        emailSecretHint: ch.email_secret_hint,
        smsMode: ch.sms_mode,
        smsSenderId: ch.sms_sender_id,
        smsEntityId: ch.sms_entity_id,
        smsTemplateId: ch.sms_template_id,
        smsConnected: !!ch.sms_secret_enc,
        smsSecretHint: ch.sms_secret_hint,
        smsSubwalletEnabled: quota.sms_subwallet_enabled === 1,
        smsSubwalletBalance: quota.sms_subwallet_balance,
      },
    });
  });

  router.patch('/channels', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        waMode: z.enum(['community', 'sandbox', 'meta_api']).optional(),
        waCommunityUrl: z.string().max(250).optional().or(z.literal('')),
        emailMode: z.enum(['sandbox', 'brevo', 'gmail_smtp', 'gmail_oauth']).optional(),
        emailSender: z.string().max(120).optional().or(z.literal('')),
        emailSenderName: z.string().max(120).optional().or(z.literal('')),
        emailSecret: z.string().max(300).optional(),
        smsMode: z.enum(['sim_tap', 'sandbox', 'fast2sms', 'msg91']).optional(),
        smsSenderId: z.string().max(10).optional().or(z.literal('')),
        smsEntityId: z.string().max(40).optional().or(z.literal('')),
        smsTemplateId: z.string().max(40).optional().or(z.literal('')),
        smsSecret: z.string().max(300).optional(),
        smsSubwalletEnabled: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid channel configuration');
      return;
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    if (d.waMode) db.prepare('UPDATE cafe_channels SET wa_mode = ?, updated_at = ? WHERE cafe_id = ?').run(d.waMode, now, cafeId);
    if (d.waCommunityUrl !== undefined) {
      if (!isValidWhatsAppUrl(d.waCommunityUrl)) {
        apiError(res, 422, 'INVALID_WA_URL', 'WhatsApp link must start with https://whatsapp.com/channel/, https://chat.whatsapp.com/, or https://wa.me/');
        return;
      }
      db.prepare('UPDATE cafes SET wa_community_url = ? WHERE id = ?').run(d.waCommunityUrl.trim() || null, cafeId);
    }
    if (d.emailMode) db.prepare('UPDATE cafe_channels SET email_mode = ?, updated_at = ? WHERE cafe_id = ?').run(d.emailMode, now, cafeId);
    if (d.emailSender !== undefined) db.prepare('UPDATE cafe_channels SET email_sender = ?, updated_at = ? WHERE cafe_id = ?').run(d.emailSender || null, now, cafeId);
    if (d.emailSenderName !== undefined) db.prepare('UPDATE cafe_channels SET email_sender_name = ?, updated_at = ? WHERE cafe_id = ?').run(d.emailSenderName || null, now, cafeId);
    if (d.emailSecret && d.emailSecret.trim().length > 0) {
      db.prepare('UPDATE cafe_channels SET email_secret_enc = ?, email_secret_hint = ?, updated_at = ? WHERE cafe_id = ?').run(
        encryptSecret(d.emailSecret.trim()), maskSecret(d.emailSecret.trim()), now, cafeId
      );
    }
    if (d.smsMode) db.prepare('UPDATE cafe_channels SET sms_mode = ?, updated_at = ? WHERE cafe_id = ?').run(d.smsMode, now, cafeId);
    if (d.smsSenderId !== undefined) db.prepare('UPDATE cafe_channels SET sms_sender_id = ?, updated_at = ? WHERE cafe_id = ?').run(d.smsSenderId.toUpperCase() || null, now, cafeId);
    if (d.smsEntityId !== undefined) db.prepare('UPDATE cafe_channels SET sms_entity_id = ?, updated_at = ? WHERE cafe_id = ?').run(d.smsEntityId || null, now, cafeId);
    if (d.smsTemplateId !== undefined) db.prepare('UPDATE cafe_channels SET sms_template_id = ?, updated_at = ? WHERE cafe_id = ?').run(d.smsTemplateId || null, now, cafeId);
    if (d.smsSecret && d.smsSecret.trim().length > 0) {
      db.prepare('UPDATE cafe_channels SET sms_secret_enc = ?, sms_secret_hint = ?, updated_at = ? WHERE cafe_id = ?').run(
        encryptSecret(d.smsSecret.trim()), maskSecret(d.smsSecret.trim()), now, cafeId
      );
    }
    if (d.smsSubwalletEnabled !== undefined) {
      db.prepare('UPDATE cafe_quotas SET sms_subwallet_enabled = ? WHERE cafe_id = ?').run(d.smsSubwalletEnabled ? 1 : 0, cafeId);
    }

    res.json({ ok: true });
  });

  router.post('/channels/whatsapp/embedded-signup', (_req, res) => {
    apiError(
      res,
      410,
      'CENTRALIZED_CHANNELS',
      'WhatsApp, Email, and SMS are managed centrally by TableBack. Cafe owners do not need to connect Meta WABA or enter API keys.'
    );
  });

  router.post('/channels/test-email', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const to = typeof req.body?.to === 'string' && req.body.to.includes('@') ? req.body.to : 'owner-test@tableback.sandbox';
    const cafe = db.prepare('SELECT name, accent_color FROM cafes WHERE id = ?').get(cafeId) as { name: string; accent_color: string };
    const ch = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafeId) as Record<string, string | null>;
    const result = await sendEmailMessage({
      channels: ch,
      cafeName: cafe.name,
      accentColor: cafe.accent_color,
      to,
      subject: `Test Email from ${cafe.name}`,
      body: 'Your TableBack email identity is connected and rendering cleanly.',
      couponCode: 'TEST-2026',
    });
    db.prepare(`
      INSERT INTO message_logs (id, cafe_id, channel, adapter, recipient, subject, body, html_body, status, created_at)
      VALUES (?, ?, 'email', ?, ?, ?, ?, ?, ?, ?)
    `).run(newId('msg'), cafeId, result.adapter, to, `Test Email from ${cafe.name}`, 'Test email verification', result.htmlBody, result.status, new Date().toISOString());
    res.json({ ok: result.status !== 'FAILED', result });
  });

  router.post('/channels/test-dlt', (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const analysis = analyzeSmsText(text);
    const dltTemplate = mapToDltTemplate(text);
    res.json({ ok: true, analysis, dltTemplate });
  });

  // --- BILLING & INVOICES ---
  router.get('/billing', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const quota = getQuotaSnapshot(db, cafeId);
    const payments = db
      .prepare('SELECT id, invoice_number as invoiceNumber, kind, plan_tier as planTier, months, topup_pack as topupPack, amount_inr as amountInr, setup_fee_waived as setupFeeWaived, method, status, utr_number as utrNumber, admin_note as adminNote, created_at as createdAt, verified_at as verifiedAt FROM payments WHERE cafe_id = ? ORDER BY created_at DESC')
      .all(cafeId);

    const planConfigs = listPlanConfigs(db);
    res.json({
      plans: planConfigs,
      legacyPlans: Object.values(PLANS),
      topups: Object.values(TOPUP_PACKS),
      quota,
      payments,
      upi: {
        upiId: process.env.PLATFORM_UPI_ID || 'tableback@upi',
        upiName: process.env.PLATFORM_UPI_NAME || 'TableBack Hospitality SaaS',
      },
    });
  });

  router.post('/billing/razorpay/order', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        kind: z.enum(['plan', 'topup']),
        planTier: z.enum(['test', 'starter', 'growth', 'pro']).optional(),
        months: z.union([z.literal(1), z.literal(3)]).optional(),
        topupPack: z.enum(['wa_250', 'sms_500', 'email_2000']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid checkout selection');
      return;
    }

    let amountInr = 0;
    let setupFeeWaived = 0;
    if (parsed.data.kind === 'plan') {
      const calc = calculatePlanCheckout(parsed.data.planTier || 'growth', parsed.data.months || 1, db);
      amountInr = calc.totalInr;
      setupFeeWaived = calc.setupFeeWaived ? 1 : 0;
    } else if (parsed.data.topupPack) {
      amountInr = TOPUP_PACKS[parsed.data.topupPack].priceInr;
    }

    const invoiceNumber = generateInvoiceNumber(db);
    const order = await createRazorpayOrder(amountInr, invoiceNumber);
    if (!order.ok || !order.orderId) {
      apiError(
        res,
        order.mode === 'unconfigured' ? 503 : 502,
        order.mode === 'unconfigured' ? 'MISSING_CREDENTIAL' : 'RAZORPAY_ERROR',
        order.error || 'Could not create Razorpay order. Please use manual UPI fallback.'
      );
      return;
    }
    const paymentId = newId('pay');

    db.prepare(`
      INSERT INTO payments (id, cafe_id, invoice_number, kind, plan_tier, months, topup_pack, amount_inr, setup_fee_waived, method, status, razorpay_order_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'razorpay', 'PENDING_VERIFICATION', ?, ?)
    `).run(
      paymentId, cafeId, invoiceNumber, parsed.data.kind,
      parsed.data.planTier || null, parsed.data.months || 1, parsed.data.topupPack || null,
      amountInr, setupFeeWaived, order.orderId, new Date().toISOString()
    );

    res.json({ paymentId, invoiceNumber, amountInr, setupFeeWaived: setupFeeWaived === 1, order });
  });

  router.post('/billing/razorpay/verify', (req, res) => {
    const { paymentId, razorpayPaymentId, signature } = req.body || {};
    if (!paymentId || typeof paymentId !== 'string' || !razorpayPaymentId || typeof razorpayPaymentId !== 'string' || !signature || typeof signature !== 'string') {
      apiError(res, 422, 'VALIDATION_ERROR', 'Missing Razorpay payment ID or signature.');
      return;
    }
    const payment = db.prepare('SELECT id, razorpay_order_id FROM payments WHERE id = ? AND cafe_id = ?').get(paymentId, req.session!.cafeId!) as
      | { id: string; razorpay_order_id: string | null }
      | undefined;
    if (!payment || !payment.razorpay_order_id) {
      apiError(res, 404, 'PAYMENT_NOT_FOUND', 'Order not found');
      return;
    }
    const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!secret) {
      apiError(res, 503, 'MISSING_CREDENTIAL', 'Razorpay secret is not configured on the server. Use manual UPI verification.');
      return;
    }
    const valid = verifyRazorpaySignature(`${payment.razorpay_order_id}|${razorpayPaymentId}`, signature, secret);
    if (!valid) {
      apiError(res, 400, 'INVALID_SIGNATURE', 'Payment signature verification failed');
      return;
    }
    const finalized = finalizeApprovedPayment(db, payment.id, {
      actorRole: 'razorpay_checkout',
      expectedCafeId: req.session!.cafeId!,
      razorpayPaymentId,
    });
    res.json({ ok: finalized.ok, payment: finalized.payment, quota: getQuotaSnapshot(db, req.session!.cafeId!) });
  });

  router.post('/billing/upi-submit', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        kind: z.enum(['plan', 'topup']),
        planTier: z.enum(['test', 'starter', 'growth', 'pro']).optional(),
        months: z.union([z.literal(1), z.literal(3)]).optional(),
        topupPack: z.enum(['wa_250', 'sms_500', 'email_2000']).optional(),
        utrNumber: z.string().trim().regex(/^\d{12}$/, 'Enter a valid 12-digit UTR number'),
        screenshotNote: z.string().trim().max(200).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid UTR submission');
      return;
    }

    // Prevent reusing the same UTR across multiple payment submissions
    const dupUtr = db
      .prepare("SELECT id, status FROM payments WHERE utr_number = ? AND status != 'REJECTED' LIMIT 1")
      .get(parsed.data.utrNumber) as { id: string; status: string } | undefined;
    if (dupUtr) {
      apiError(res, 409, 'DUPLICATE_UTR', 'This 12-digit UTR number has already been submitted.');
      return;
    }

    let amountInr = 0;
    let setupFeeWaived = 0;
    if (parsed.data.kind === 'plan') {
      const calc = calculatePlanCheckout(parsed.data.planTier || 'growth', parsed.data.months || 1, db);
      amountInr = calc.totalInr;
      setupFeeWaived = calc.setupFeeWaived ? 1 : 0;
    } else if (parsed.data.topupPack) {
      amountInr = TOPUP_PACKS[parsed.data.topupPack].priceInr;
    }

    const invoiceNumber = generateInvoiceNumber(db);
    const id = newId('pay');
    db.prepare(`
      INSERT INTO payments (id, cafe_id, invoice_number, kind, plan_tier, months, topup_pack, amount_inr, setup_fee_waived, method, status, utr_number, screenshot_note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'upi_manual', 'PENDING_VERIFICATION', ?, ?, ?)
    `).run(
      id, cafeId, invoiceNumber, parsed.data.kind,
      parsed.data.planTier || null, parsed.data.months || 1, parsed.data.topupPack || null,
      amountInr, setupFeeWaived, parsed.data.utrNumber, parsed.data.screenshotNote || null, new Date().toISOString()
    );

    res.status(201).json({ ok: true, paymentId: id, invoiceNumber, status: 'PENDING_VERIFICATION' });
  });

  // --- MONTHLY WIN REPORT ---
  router.get('/win-report', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const month =
      typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 7);
    const cafe = db.prepare('SELECT name, city, accent_color, logo_initials, plan_tier FROM cafes WHERE id = ?').get(cafeId) as {
      name: string;
      city: string;
      accent_color: string;
      logo_initials: string;
      plan_tier: PlanTier;
    };
    const newGuests = (db.prepare('SELECT COUNT(*) as c FROM customers WHERE cafe_id = ? AND substr(created_at, 1, 7) = ?').get(cafeId, month) as { c: number }).c;
    const redemptions = db.prepare('SELECT COUNT(*) as c, COALESCE(SUM(bill_amount),0) as rev FROM redemptions WHERE cafe_id = ? AND substr(created_at, 1, 7) = ?').get(cafeId, month) as { c: number; rev: number };
    const allTimeGuests = (db.prepare('SELECT COUNT(*) as c FROM customers WHERE cafe_id = ?').get(cafeId) as { c: number }).c;
    const allTimeRed = db.prepare('SELECT COUNT(*) as c, COALESCE(SUM(bill_amount),0) as rev FROM redemptions WHERE cafe_id = ?').get(cafeId) as { c: number; rev: number };
    const bestTable = db.prepare('SELECT code, label, scan_count as scans FROM cafe_tables WHERE cafe_id = ? ORDER BY scan_count DESC LIMIT 1').get(cafeId);
    const messagesSent = (db.prepare("SELECT COUNT(*) as c FROM message_logs WHERE cafe_id = ? AND substr(created_at, 1, 7) = ? AND status IN ('SENT','DELIVERED','SANDBOX','FALLBACK_EMAIL')").get(cafeId, month) as { c: number }).c;

    const nextMonthNum = ((Number(month.split('-')[1]) || 1) % 12) + 1;
    const allBdays = db.prepare('SELECT birthday FROM customers WHERE cafe_id = ? AND birthday IS NOT NULL').all(cafeId) as Array<{ birthday: string }>;
    const nextMonthBirthdays = allBdays.filter((b) => {
      const parts = b.birthday.split('-');
      const m = parts.length === 3 ? Number(parts[1]) : Number(parts[0]);
      return m === nextMonthNum;
    }).length;

    const planConfigs = listPlanConfigs(db);
    const activeCfg = planConfigs.find((p) => p.tier === cafe.plan_tier);
    const planCost = activeCfg?.priceMonthlyInr ?? PLANS[cafe.plan_tier]?.priceMonthlyInr ?? 1000;
    const roiMultiple = planCost > 0 ? Number((redemptions.rev / planCost).toFixed(1)) : 0;

    res.json({
      report: {
        month,
        cafe,
        newGuests,
        couponsRedeemed: redemptions.c,
        repeatRevenueInr: redemptions.rev,
        allTimeGuests,
        allTimeRedemptions: allTimeRed.c,
        allTimeRevenueInr: allTimeRed.rev,
        planCostInr: planCost,
        roiMultiple,
        bestTable,
        messagesSent,
        nextMonthBirthdays,
      },
    });
  });

  // --- OFFERS & DISCOUNT BUILDER ---
  router.get('/offers', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const row = db
      .prepare(`
        SELECT welcome_offer_title as welcomeOfferTitle, welcome_offer_desc as welcomeOfferDesc,
               offer_discount_type as discountType, offer_discount_value as discountValue,
               offer_min_bill as minBill, offer_audience as audience, offer_valid_days as validDays,
               stamp_card_enabled as stampCardEnabled, stamp_target as stampTarget, stamp_reward as stampReward,
               wa_community_url as waCommunityUrl, guest_form_config_json as guestFormConfigJson
        FROM cafes WHERE id = ?
      `)
      .get(cafeId) as Record<string, unknown>;
    res.json({
      offer: {
        ...row,
        waCommunityUrl: (row.waCommunityUrl as string | null) || '',
        guestFormConfig: parseGuestFormConfig(row.guestFormConfigJson as string | null | undefined),
        stampCardEnabled: row.stampCardEnabled === 1,
      },
    });
  });

  router.patch('/offers', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        discountType: z.enum(['percent', 'flat', 'free_item']),
        discountValue: z.number().int().min(0).max(50000),
        customLabel: z.string().trim().max(80).optional(),
        minBill: z.number().int().min(0).max(100000).default(0),
        audience: z.enum(['all', 'first_time', 'returning', 'birthday']).default('all'),
        validDays: z.number().int().min(1).max(365).default(30),
        stampCardEnabled: z.boolean().optional(),
        stampTarget: z.number().int().min(2).max(15).optional(),
        stampReward: z.string().trim().min(2).max(80).optional(),
        waCommunityUrl: z.string().trim().max(300).optional().or(z.literal('')),
        guestFormConfig: guestFormConfigSchema.optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid offer settings');
      return;
    }
    const d = parsed.data;
    if (d.discountType === 'percent' && d.discountValue > 100) {
      apiError(res, 422, 'INVALID_PERCENT', 'Percentage discount cannot exceed 100%');
      return;
    }
    const cleanWaUrl = d.waCommunityUrl !== undefined ? (d.waCommunityUrl.trim() || null) : undefined;
    if (
      cleanWaUrl &&
      !/^https:\/\/(whatsapp\.com\/channel\/|chat\.whatsapp\.com\/|wa\.me\/)/i.test(cleanWaUrl)
    ) {
      apiError(res, 422, 'INVALID_WA_URL', 'WhatsApp link must start with https://whatsapp.com/channel/, https://chat.whatsapp.com/, or https://wa.me/');
      return;
    }
    if (d.guestFormConfig) {
      const cfg = d.guestFormConfig;
      if (cfg.offerBannerUrl && !isValidImageUrl(cfg.offerBannerUrl)) {
        apiError(res, 422, 'INVALID_IMAGE', 'Offer banner must be a valid PNG, JPEG, or WebP image.');
        return;
      }
      if (cfg.socialUrl && !/^https:\/\/[^\s]+$/i.test(cfg.socialUrl)) {
        apiError(res, 422, 'INVALID_SOCIAL_URL', 'Social / Review link must start with https://');
        return;
      }
      const existingWaRow = db.prepare('SELECT wa_community_url FROM cafes WHERE id = ?').get(cafeId) as { wa_community_url: string | null } | undefined;
      const effectiveWaUrl = cleanWaUrl !== undefined ? cleanWaUrl : existingWaRow?.wa_community_url || null;
      const hasAnyCapture =
        cfg.showPhone ||
        cfg.showEmail ||
        (cfg.showWaJoin && Boolean(effectiveWaUrl));
      if (!hasAnyCapture) {
        apiError(
          res,
          422,
          'EMPTY_GUEST_FORM',
          'Enable at least one guest requirement: Mobile Number, Email/Gmail, or WhatsApp Channel (with a valid WhatsApp link).'
        );
        return;
      }
    }
    const title =
      d.discountType === 'percent'
        ? `${d.discountValue}% OFF your next visit`
        : d.discountType === 'flat'
          ? `₹${d.discountValue} OFF your bill`
          : (d.customLabel?.trim() || 'Free welcome treat');
    const descParts: string[] = [];
    if (d.minBill > 0) descParts.push(`Min bill ₹${d.minBill}`);
    descParts.push(`Valid for ${d.validDays} days`);
    if (d.audience === 'first_time') descParts.push('First-time guests');
    else if (d.audience === 'returning') descParts.push('Returning regulars');
    else if (d.audience === 'birthday') descParts.push('Birthday guests');
    const desc = descParts.join(' · ');

    db.prepare(`
      UPDATE cafes
      SET welcome_offer_title = ?, welcome_offer_desc = ?,
          offer_discount_type = ?, offer_discount_value = ?,
          offer_min_bill = ?, offer_audience = ?, offer_valid_days = ?,
          stamp_card_enabled = COALESCE(?, stamp_card_enabled),
          stamp_target = COALESCE(?, stamp_target),
          stamp_reward = COALESCE(?, stamp_reward),
          wa_community_url = CASE WHEN ? THEN ? ELSE wa_community_url END,
          guest_form_config_json = COALESCE(?, guest_form_config_json)
      WHERE id = ?
    `).run(
      title,
      desc,
      d.discountType,
      d.discountValue,
      d.minBill,
      d.audience,
      d.validDays,
      d.stampCardEnabled !== undefined ? (d.stampCardEnabled ? 1 : 0) : null,
      d.stampTarget ?? null,
      d.stampReward ?? null,
      cleanWaUrl !== undefined ? 1 : 0,
      cleanWaUrl ?? null,
      d.guestFormConfig ? JSON.stringify(d.guestFormConfig) : null,
      cafeId
    );

    res.json({ ok: true, offer: { welcomeOfferTitle: title, welcomeOfferDesc: desc, ...d } });
  });

  // --- SECURITY: OWNER ID/PIN (WITH VERIFICATION) & STAFF PIN ---
  router.get('/security', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const cafe = db
      .prepare('SELECT id, slug, name, owner_email as ownerEmail, staff_pin_version as staffPinVersion FROM cafes WHERE id = ?')
      .get(cafeId) as { id: string; slug: string; name: string; ownerEmail: string | null; staffPinVersion: number };
    res.json({
      security: {
        slug: cafe.slug,
        name: cafe.name,
        ownerEmail: cafe.ownerEmail || '',
        staffPinVersion: cafe.staffPinVersion || 1,
        staffCounterPath: `/c/${cafe.slug}/cashier`,
        guestPassPath: `/c/${cafe.slug}?table=T01`,
      },
    });
  });

  router.post('/security/request-code', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const cafe = db.prepare('SELECT name, owner_email, accent_color FROM cafes WHERE id = ?').get(cafeId) as { name: string; owner_email: string | null; accent_color: string };
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date();
    const expires = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO security_codes (id, cafe_id, code, purpose, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      newId('otp'),
      cafeId,
      code,
      'owner_credential_change',
      expires,
      now.toISOString()
    );
    let emailStatus = 'NOT_SENT';
    let emailAdapter = 'brevo';
    if (cafe.owner_email && cafe.owner_email.includes('@')) {
      const mailRes = await sendEmailMessage({
        cafeName: cafe.name,
        accentColor: cafe.accent_color || '#B58A42',
        to: cafe.owner_email,
        subject: `Your ${cafe.name} security code`,
        body: `Your 6-digit TableBack verification code is ${code}. It expires in 10 minutes.`,
      });
      emailStatus = mailRes.status;
      emailAdapter = mailRes.adapter;
    }
    db.prepare(`
      INSERT INTO message_logs (id, cafe_id, automation_type, channel, adapter, recipient, subject, body, status, created_at)
      VALUES (?, ?, 'SECURITY_OTP', 'email', ?, ?, ?, ?, ?, ?)
    `).run(
      newId('msg'),
      cafeId,
      emailAdapter,
      cafe.owner_email || 'owner@business.local',
      `Your ${cafe.name} verification code`,
      `Your 6-digit verification code is ${code}. It expires in 10 minutes.`,
      emailStatus,
      now.toISOString()
    );
    res.json({
      ok: true,
      expiresInMinutes: 10,
      emailStatus,
      // Sandbox preview code returned only in non-production so verification can be tested without SMTP
      ...(process.env.NODE_ENV !== 'production' ? { sandboxCode: code } : {}),
    });
  });

  router.patch('/security/owner-credentials', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        currentPin: z.string().optional(),
        verificationCode: z.string().optional(),
        newSlug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{3,40}$/).optional(),
        newOwnerPin: z.string().trim().min(4).max(16).optional(),
        ownerEmail: z.string().trim().email().optional().or(z.literal('')),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Check your new ID/PIN format (min 4 chars for PIN, lowercase letters/numbers/hyphens for ID).');
      return;
    }

    const d = parsed.data;
    const cafe = db.prepare('SELECT id, slug, name, owner_pin_hash, cashier_pin_hash, owner_pin_version FROM cafes WHERE id = ?').get(cafeId) as {
      id: string;
      slug: string;
      name: string;
      owner_pin_hash: string;
      cashier_pin_hash: string;
      owner_pin_version: number;
    };

    let verified = false;
    if (d.currentPin && verifyPin(d.currentPin, cafe.owner_pin_hash)) {
      verified = true;
    } else if (d.verificationCode) {
      const otp = db
        .prepare("SELECT id, expires_at FROM security_codes WHERE cafe_id = ? AND code = ? AND purpose = 'owner_credential_change' AND used_at IS NULL ORDER BY created_at DESC LIMIT 1")
        .get(cafeId, d.verificationCode.trim()) as { id: string; expires_at: string } | undefined;
      if (otp && new Date(otp.expires_at).getTime() >= Date.now()) {
        db.prepare('UPDATE security_codes SET used_at = ? WHERE id = ?').run(new Date().toISOString(), otp.id);
        verified = true;
      }
    }

    if (!verified) {
      apiError(res, 401, 'VERIFICATION_FAILED', 'Enter your correct current PIN or a valid 6-digit verification code.');
      return;
    }

    if (d.newOwnerPin && verifyPin(d.newOwnerPin, cafe.cashier_pin_hash)) {
      apiError(res, 422, 'SAME_PIN', 'Owner PIN cannot be the same as your Staff PIN.');
      return;
    }

    let finalSlug = cafe.slug;
    if (d.newSlug && d.newSlug !== cafe.slug) {
      const taken = db.prepare('SELECT 1 FROM cafes WHERE slug = ? AND id != ?').get(d.newSlug, cafeId);
      if (taken) {
        apiError(res, 409, 'SLUG_TAKEN', `The handle "${d.newSlug}" is already taken by another business.`);
        return;
      }
      db.prepare('UPDATE cafes SET slug = ? WHERE id = ?').run(d.newSlug, cafeId);
      finalSlug = d.newSlug;
    }

    let nextOwnerPinVersion = cafe.owner_pin_version || 1;
    if (d.newOwnerPin) {
      const nextHash = hashPin(d.newOwnerPin);
      nextOwnerPinVersion += 1;
      db.prepare('UPDATE cafes SET owner_pin_hash = ?, owner_pin_version = ? WHERE id = ?').run(
        nextHash,
        nextOwnerPinVersion,
        cafeId
      );
      db.prepare("UPDATE users SET pin_hash = ? WHERE cafe_id = ? AND role = 'cafe_owner'").run(nextHash, cafeId);
      clearLoginLockout(`cafe:${finalSlug}:owner`);
      clearLoginLockout(`cafe:${cafe.slug}:owner`);
    }
    if (d.ownerEmail !== undefined) {
      db.prepare('UPDATE cafes SET owner_email = ? WHERE id = ?').run(d.ownerEmail || null, cafeId);
    }

    db.prepare("INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'owner', 'OWNER_CREDENTIALS_UPDATED', ?, ?)").run(
      newId('aud'), cafeId, JSON.stringify({ changedSlug: finalSlug !== cafe.slug, changedPin: !!d.newOwnerPin }), new Date().toISOString()
    );

    // Issue fresh session token with updated slug & ownerPinVersion so this device stays logged in while older sessions are revoked
    const newSession = {
      role: 'owner' as const,
      cafeId: cafe.id,
      slug: finalSlug,
      name: cafe.name,
      ownerPinVersion: nextOwnerPinVersion,
    };
    const token = signSession(newSession);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 86400 * 1000,
    });
    res.json({ ok: true, slug: finalSlug, token });
  });

  router.patch('/security/staff-pin', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        newStaffPin: z.string().trim().regex(/^\d{4,8}$/, 'Staff PIN must be 4 to 8 digits'),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Staff PIN must be 4 to 8 digits');
      return;
    }
    const ownerRow = db.prepare('SELECT owner_pin_hash FROM cafes WHERE id = ?').get(cafeId) as { owner_pin_hash: string } | undefined;
    if (ownerRow && verifyPin(parsed.data.newStaffPin, ownerRow.owner_pin_hash)) {
      apiError(res, 422, 'SAME_PIN', 'Staff PIN cannot be the same as your Owner PIN.');
      return;
    }
    const newStaffHash = hashPin(parsed.data.newStaffPin);
    db.prepare(`
      UPDATE cafes
      SET cashier_pin_hash = ?, staff_pin_version = COALESCE(staff_pin_version, 1) + 1
      WHERE id = ?
    `).run(newStaffHash, cafeId);
    db.prepare("UPDATE users SET pin_hash = ? WHERE cafe_id = ? AND role = 'cashier'").run(newStaffHash, cafeId);

    const row = db.prepare('SELECT staff_pin_version as staffPinVersion, slug FROM cafes WHERE id = ?').get(cafeId) as {
      staffPinVersion: number;
      slug: string;
    };
    clearLoginLockout(`cafe:${row.slug}:cashier`);
    db.prepare("INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'owner', 'STAFF_PIN_ROTATED', ?, ?)").run(
      newId('aud'), cafeId, JSON.stringify({ staffPinVersion: row.staffPinVersion }), new Date().toISOString()
    );
    res.json({ ok: true, staffPinVersion: row.staffPinVersion, staffCounterPath: `/c/${row.slug}/cashier` });
  });

  // --- SHOP PROFILE & BRANDING IMAGES (Name, Tagline, City, Accent, Logo, Cover Photo, WhatsApp Channel URL) ---
  router.put('/profile', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80).optional(),
        tagline: z.string().trim().max(120).optional(),
        city: z.string().trim().min(2).max(60).optional(),
        accentColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a valid hex code').optional(),
        logoUrl: z.string().max(800_000).nullable().optional(),
        coverImageUrl: z.string().max(1_800_000).nullable().optional(),
        waCommunityUrl: z.string().trim().max(300).optional().or(z.literal('')),
        standeeTheme: z.string().trim().max(40).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid profile details');
      return;
    }
    const d = parsed.data;
    if (!isValidImageUrl(d.logoUrl) || !isValidImageUrl(d.coverImageUrl)) {
      apiError(res, 422, 'INVALID_IMAGE', 'Logo and cover photo must be valid PNG, JPEG, or WebP images.');
      return;
    }

    const current = db
      .prepare('SELECT name, tagline, city, accent_color, logo_initials, logo_url, cover_image_url, wa_community_url, standee_theme FROM cafes WHERE id = ?')
      .get(cafeId) as {
      name: string;
      tagline: string;
      city: string;
      accent_color: string;
      logo_initials: string;
      logo_url: string | null;
      cover_image_url: string | null;
      wa_community_url: string | null;
      standee_theme: string | null;
    };
    const nextName = d.name ?? current.name;
    const nextTagline = d.tagline !== undefined ? (d.tagline || current.tagline) : current.tagline;
    const nextCity = d.city ?? current.city;
    const nextAccent = d.accentColor ?? current.accent_color;
    const nextLogo = d.logoUrl !== undefined ? (d.logoUrl || null) : current.logo_url;
    const nextCover = d.coverImageUrl !== undefined ? (d.coverImageUrl || null) : current.cover_image_url;
    const nextStandee = d.standeeTheme ?? current.standee_theme ?? 'cute_crew';
    const nextInitials =
      d.name
        ? d.name
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || current.logo_initials
        : current.logo_initials;
    const nextWa =
      d.waCommunityUrl !== undefined
        ? d.waCommunityUrl.trim() || null
        : current.wa_community_url;
    if (!isValidWhatsAppUrl(nextWa)) {
      apiError(res, 422, 'INVALID_WA_URL', 'WhatsApp link must start with https://whatsapp.com/channel/, https://chat.whatsapp.com/, or https://wa.me/');
      return;
    }
    db.prepare(`
      UPDATE cafes
      SET name = ?, tagline = ?, city = ?, accent_color = ?, logo_initials = ?, logo_url = ?, cover_image_url = ?, wa_community_url = ?, standee_theme = ?
      WHERE id = ?
    `).run(nextName, nextTagline, nextCity, nextAccent, nextInitials, nextLogo, nextCover, nextWa, nextStandee, cafeId);
    res.json({
      ok: true,
      name: nextName,
      tagline: nextTagline,
      city: nextCity,
      accentColor: nextAccent,
      logoInitials: nextInitials,
      logoUrl: nextLogo,
      coverImageUrl: nextCover,
      waCommunityUrl: nextWa,
      standeeTheme: nextStandee,
    });
  });

  // Update a single customer's details, consent, or stamps
  router.patch('/customers/:id', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(80).optional(),
        phone: z.string().trim().min(10).max(15).optional(),
        email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
        birthday: z.string().trim().max(20).optional().or(z.literal('')),
        optIn: z.boolean().optional(),
        stampsCount: z.number().int().min(0).max(100).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid guest details');
      return;
    }

    const existing = db
      .prepare('SELECT id, phone FROM customers WHERE id = ? AND cafe_id = ?')
      .get(req.params.id, cafeId) as { id: string; phone: string } | undefined;
    if (!existing) {
      apiError(res, 404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
      return;
    }

    const d = parsed.data;
    const sets: string[] = [];
    const vals: Array<string | number | null> = [];

    if (d.name !== undefined) {
      sets.push('name = ?');
      vals.push(d.name);
    }
    if (d.phone !== undefined) {
      const normalized = normalizeIndianPhone(d.phone);
      if (!/^[6-9]\d{9}$/.test(normalized)) {
        apiError(res, 422, 'INVALID_PHONE', 'Enter a valid 10-digit Indian mobile number starting with 6–9.');
        return;
      }
      if (normalized !== existing.phone) {
        const dup = db
          .prepare('SELECT 1 FROM customers WHERE cafe_id = ? AND phone = ? AND id != ?')
          .get(cafeId, normalized, existing.id);
        if (dup) {
          apiError(res, 409, 'DUPLICATE_PHONE', 'Another guest already uses this mobile number.');
          return;
        }
        sets.push('phone = ?');
        vals.push(normalized);
      }
    }
    if (d.email !== undefined) {
      sets.push('email = ?');
      vals.push(d.email ? d.email.toLowerCase() : null);
    }
    if (d.birthday !== undefined) {
      if (d.birthday && !isValidBirthdayString(d.birthday)) {
        apiError(res, 422, 'INVALID_BIRTHDAY', 'Birthday must be a valid calendar date (MM-DD or YYYY-MM-DD).');
        return;
      }
      sets.push('birthday = ?');
      vals.push(d.birthday || null);
    }
    if (d.optIn !== undefined) {
      if (d.optIn) {
        sets.push('opt_in = 1', 'unsubscribed_at = NULL', 'wa_suppressed_at = NULL', 'email_suppressed_at = NULL');
      } else {
        sets.push('opt_in = 0', 'unsubscribed_at = ?');
        vals.push(new Date().toISOString());
      }
    }
    if (d.stampsCount !== undefined) {
      sets.push('stamps_count = ?');
      vals.push(d.stampsCount);
    }

    if (sets.length > 0) {
      db.prepare(`UPDATE customers SET ${sets.join(', ')} WHERE id = ? AND cafe_id = ?`).run(
        ...vals,
        existing.id,
        cafeId
      );
    }

    const updated = db
      .prepare('SELECT * FROM customers WHERE id = ? AND cafe_id = ?')
      .get(existing.id, cafeId);
    res.json({ ok: true, customer: updated });
  });

  // Undo a mistaken redemption atomically and restore coupon/stamp/visit/spend
  router.post('/redemptions/:id/undo', (req, res) => {
    const cafeId = req.session!.cafeId!;
    db.exec('BEGIN IMMEDIATE');
    try {
      const red = db
        .prepare('SELECT * FROM redemptions WHERE id = ? AND cafe_id = ?')
        .get(req.params.id, cafeId) as
        | {
            id: string;
            customer_id: string;
            coupon_code: string;
            bill_amount: number;
            stamp_added: number;
          }
        | undefined;
      if (!red) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'REDEMPTION_NOT_FOUND', 'Redemption record not found');
        return;
      }

      const cafe = db
        .prepare('SELECT stamp_target FROM cafes WHERE id = ?')
        .get(cafeId) as { stamp_target: number } | undefined;
      const customer = db
        .prepare('SELECT id, coupon_code, stamps_count, total_visits, total_spend FROM customers WHERE id = ? AND cafe_id = ?')
        .get(red.customer_id, cafeId) as
        | { id: string; coupon_code: string; stamps_count: number; total_visits: number; total_spend: number }
        | undefined;

      db.prepare('DELETE FROM redemptions WHERE id = ? AND cafe_id = ?').run(red.id, cafeId);

      if (customer) {
        if (red.coupon_code === customer.coupon_code) {
          db.prepare('UPDATE customers SET coupon_redeemed_at = NULL WHERE id = ? AND cafe_id = ?').run(customer.id, cafeId);
        }
        if (!red.coupon_code.endsWith('-STAMP') && !red.coupon_code.endsWith('-REWARD')) {
          db.prepare("UPDATE qr_passes SET status = 'active', redeemed_at = NULL WHERE cafe_id = ? AND coupon_code = ?").run(
            cafeId,
            red.coupon_code
          );
        }
        const stampTarget = Math.max(1, Number(cafe?.stamp_target || 5));
        const nextStamps = red.coupon_code.endsWith('-REWARD')
          ? customer.stamps_count + stampTarget
          : Math.max(0, customer.stamps_count - Number(red.stamp_added || 0));

        db.prepare(`
          UPDATE customers
          SET stamps_count = ?,
              total_visits = MAX(1, total_visits - 1),
              total_spend = MAX(0, total_spend - ?)
          WHERE id = ? AND cafe_id = ?
        `).run(nextStamps, Number(red.bill_amount || 0), customer.id, cafeId);
      }

      db.prepare(
        "INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'owner', 'OWNER_UNDO_REDEMPTION', ?, ?)"
      ).run(
        newId('aud'),
        cafeId,
        JSON.stringify({ redemptionId: red.id, couponCode: red.coupon_code, billAmount: red.bill_amount }),
        new Date().toISOString()
      );

      db.exec('COMMIT');
      res.json({ ok: true });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  });

  // Delete a single customer (e.g. test entry)
  router.delete('/customers/:id', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const info = db.prepare('DELETE FROM customers WHERE id = ? AND cafe_id = ?').run(req.params.id, cafeId);
    if (info.changes === 0) {
      apiError(res, 404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
      return;
    }
    res.json({ ok: true });
  });

  // --- DRY-RUN SCHEDULED PREVIEW (Exact recipient counts + estimated credit deductions) ---
  router.post('/automations/dry-run', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const refDate = req.body?.date ? new Date(String(req.body.date)) : new Date();
    const safeDate = Number.isNaN(refDate.getTime()) ? new Date() : refDate;
    const preview = previewScheduledForCafe(db, cafeId, safeDate);
    res.json({ ok: true, ...preview });
  });

  // --- PREPAID CREDITS & LEDGER ---
  router.get('/credits', (req, res) => {
    const cafeId = req.session!.cafeId!;
    ensureTenantQuota(db, cafeId);
    const balance = db.prepare('SELECT * FROM tenant_quotas WHERE cafe_id = ?').get(cafeId);
    const ledger = db
      .prepare('SELECT id, channel, delta, balance_after as balanceAfter, reason, ref_id as refId, created_at as createdAt FROM credit_ledger WHERE cafe_id = ? ORDER BY created_at DESC LIMIT 60')
      .all(cafeId);
    res.json({ balance, ledger, plans: listPlanConfigs(db) });
  });

  // --- INDIAN FESTIVALS SELECTION ---
  router.get('/festivals', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const row = db.prepare('SELECT selected_festivals_json FROM cafes WHERE id = ?').get(cafeId) as { selected_festivals_json?: string } | undefined;
    let selected: string[] = [];
    try {
      selected = row?.selected_festivals_json ? JSON.parse(row.selected_festivals_json) : [];
    } catch {
      selected = [];
    }
    res.json({ available: INDIAN_FESTIVALS, selected });
  });

  router.put('/festivals', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z.object({ selected: z.array(z.string()).max(20) }).safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'selected must be an array of festival IDs');
      return;
    }
    db.prepare('UPDATE cafes SET selected_festivals_json = ? WHERE id = ?').run(JSON.stringify(parsed.data.selected), cafeId);
    res.json({ ok: true, selected: parsed.data.selected });
  });

  // --- SANDBOX OUTBOX ---
  router.get('/outbox', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const logs = db
      .prepare(`
        SELECT id, automation_type as automationType, channel, adapter, recipient, subject,
               body, html_body as htmlBody, sms_credits as smsCredits, status, reason, created_at as createdAt
        FROM message_logs WHERE cafe_id = ? ORDER BY created_at DESC LIMIT 80
      `)
      .all(cafeId);
    res.json({ logs });
  });

  return router;
}

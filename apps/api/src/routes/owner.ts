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
import { isGloballySuppressed } from '../lib/suppression.js';
import { resolveVerticalPreset } from '../lib/verticals.js';
import { guestFormConfigSchema, parseGuestFormConfig } from '../lib/guestForm.js';
import { calculatePlanCheckout, listPlanConfigs, PLANS, TOPUP_PACKS, type PlanTier, type TopUpPackId } from '../services/plans.js';
import { getQuotaSnapshot } from '../services/quota.js';
import { interpolateTemplate } from '../lib/template.js';
import { isBirthdayMatch, runAutomationsForCafe } from '../services/automations.js';
import {
  attachMetaCreditLine,
  checkTenantWhatsAppHealth,
  exchangeEmbeddedSignupCode,
  fetchMetaPhoneMetadata,
  getEmbeddedSignupPublicConfig,
  registerMetaPhoneNumber,
  sendWhatsAppMessage,
  subscribeAppToWaba,
} from '../adapters/whatsapp.js';
import { sendGuardedWhatsApp } from '../services/whatsappGateway.js';
import { createRazorpayOrder, finalizeApprovedPayment, generateInvoiceNumber, verifyRazorpaySignature } from '../adapters/payments.js';
import { isPlausibleIndianPhone, normalizeIndianPhone } from './public.js';
import { INDIAN_FESTIVALS, previewScheduledForCafe } from '../services/scheduler.js';
import { ensureTenantQuota } from '../services/creditGate.js';

export function persistDataUrlMedia(db: AppDb, cafeId: string, dataUrl: string): { id: string; relativeUrl: string } | null {
  const m = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!m) return null;
  const mimeType = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length === 0 || buf.length > 2_000_000) return null;
  const id = newId('img');
  db.prepare(
    'INSERT INTO uploaded_media (id, cafe_id, mime_type, data, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, cafeId, mimeType, buf, new Date().toISOString());
  return { id, relativeUrl: `/api/public/media/${id}` };
}

export function selectCampaignRecipients(
  db: AppDb,
  cafeId: string,
  audience: 'all' | 'unused' | 'redeemed' | 'dormant' | 'bday_month',
  customerIds?: string[]
) {
  const sql =
    "SELECT id, name, phone, birthday, coupon_code, coupon_redeemed_at, last_visit_at, created_at FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL AND wa_suppressed_at IS NULL AND phone NOT LIKE 'wa_%' AND phone NOT LIKE 'em_%'";

  const rows = db.prepare(sql).all(cafeId) as Array<{
    id: string;
    name: string;
    phone: string;
    birthday: string | null;
    coupon_code: string;
    coupon_redeemed_at: string | null;
    last_visit_at: string | null;
    created_at: string;
  }>;

  const pickedSet = customerIds && customerIds.length > 0 ? new Set(customerIds) : null;
  const currentIstMonth = new Date(Date.now() + 5.5 * 3600 * 1000).getUTCMonth() + 1;
  return rows.filter((r) => {
    if (isGloballySuppressed(db, r.phone)) return false;
    if (pickedSet) return pickedSet.has(r.id);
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
             wa_community_url, guest_form_config_json, standee_theme, owner_whatsapp,
             vertical_type, wa_link_kind,
             wa_api_locked, wa_api_lock_reason
      FROM cafes WHERE id = ?
    `).get(cafeId) as Record<string, unknown>;

    const quota = getQuotaSnapshot(db, cafeId);
    const totalGuests = (db.prepare('SELECT COUNT(*) as c FROM customers WHERE cafe_id = ?').get(cafeId) as { c: number }).c;
    const optedInGuests = (db.prepare('SELECT COUNT(*) as c FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL').get(cafeId) as { c: number }).c;
    const redeemedCount = (db.prepare('SELECT COUNT(*) as c FROM redemptions WHERE cafe_id = ?').get(cafeId) as { c: number }).c;
    const revenueRow = db.prepare('SELECT COALESCE(SUM(bill_amount), 0) as total FROM redemptions WHERE cafe_id = ?').get(cafeId) as { total: number };
    const totalScans = (db.prepare('SELECT COALESCE(SUM(scan_count), 0) as s FROM cafe_tables WHERE cafe_id = ?').get(cafeId) as { s: number }).s;

    const msgStats = db
      .prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status IN ('SENT','DELIVERED','READ') THEN 1 ELSE 0 END) as ok FROM message_logs WHERE cafe_id = ?")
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
      .prepare("SELECT id, name, phone, birthday, coupon_code, opt_in FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL AND wa_suppressed_at IS NULL AND birthday IS NOT NULL AND phone NOT LIKE 'wa_%'")
      .all(cafeId) as Array<{ id: string; name: string; phone: string; birthday: string; coupon_code: string }>;

    const upcomingBirthdays: Array<{ id: string; name: string; phone: string; birthday: string; couponCode: string; daysAway: number }> = [];
    for (let d = 0; d <= 10; d++) {
      const targetDate = new Date(Date.now() + d * 86400 * 1000);
      for (const c of allCustomers) {
        if (isBirthdayMatch(c.birthday, targetDate)) {
          upcomingBirthdays.push({
            id: c.id,
            name: c.name,
            phone: c.phone,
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
    const chRow = db
      .prepare('SELECT wa_mode, wa_display_phone, wa_verification_status, wa_quality_rating, wa_credit_line_attached FROM cafe_channels WHERE cafe_id = ?')
      .get(cafeId) as Record<string, string | number | null> | undefined;

    res.json({
      cafe: {
        ...cafe,
        logoUrl: (cafe.logo_url as string | null) || null,
        coverImageUrl: (cafe.cover_image_url as string | null) || null,
        ownerWhatsapp: (cafe.owner_whatsapp as string | null) || '',
        waCommunityUrl: (cafe.wa_community_url as string | null) || '',
        waLinkKind: (cafe.wa_link_kind as string | null) || 'channel',
        verticalType: resolveVerticalPreset(cafe.vertical_type as string | null).verticalType,
        guestFormConfig: parseGuestFormConfig(cafe.guest_form_config_json as string | null | undefined),
        standeeTheme: (cafe.standee_theme as string) || 'cute_crew',
        accentColor: (cafe.accent_color as string) || '#B58A42',
        logoInitials: (cafe.logo_initials as string) || 'TB',
        stampCardEnabled: cafe.stamp_card_enabled === 1,
        waApiLocked: cafe.wa_api_locked === 1,
        waApiLockReason: (cafe.wa_api_lock_reason as string | null) || null,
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
      credits: quota
        ? {
            monthKey: quota.monthKey,
            waMarketingRemaining: quota.waMarketing.remaining,
            waMarketingUsed: quota.waMarketing.used,
            waMarketingCap: quota.waMarketing.baseLimit,
            waMarketingTopupRemaining: quota.waMarketing.topupRemaining,
            waUtilityRemaining: quota.waUtility.remaining,
            waUtilityUsed: quota.waUtility.used,
            waUtilityCap: quota.waUtility.baseLimit,
            waUtilityTopupRemaining: quota.waUtility.topupRemaining,
            hourlyBurstLimit: quota.hourlyBurstLimit,
            waApiLocked: quota.apiLocked,
            waApiLockReason: quota.apiLockReason,
          }
        : null,
      waConnection: {
        mode: (chRow?.wa_mode as string) || 'central',
        displayPhone: (chRow?.wa_display_phone as string | null) || null,
        verificationStatus: (chRow?.wa_verification_status as string) || 'not_connected',
        qualityRating: (chRow?.wa_quality_rating as string) || 'UNKNOWN',
        creditLineAttached: chRow?.wa_credit_line_attached === 1,
      },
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
        stampCardEnabled: z.boolean().optional(),
        stampTarget: z.number().int().min(3).max(12).optional(),
        stampReward: z.string().min(2).max(80).optional(),
        welcomeOfferTitle: z.string().min(2).max(80).optional(),
        welcomeOfferDesc: z.string().min(2).max(160).optional(),
        waCommunityUrl: z.string().max(250).optional().or(z.literal('')),
        standeeTheme: z.string().trim().max(40).optional(),
        verticalType: z.enum(['cafe', 'sweets_snacks', 'gym', 'corner_shop', 'salon', 'generic']).optional(),
        waLinkKind: z.enum(['channel', 'community', 'group']).optional(),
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
    if (d.verticalType !== undefined) {
      db.prepare('UPDATE cafes SET vertical_type = ? WHERE id = ?').run(d.verticalType, cafeId);
    }
    if (d.waLinkKind !== undefined) {
      db.prepare('UPDATE cafes SET wa_link_kind = ? WHERE id = ?').run(d.waLinkKind, cafeId);
    }

    res.json({ ok: true });
  });

  // --- PUBLIC HTTPS MEDIA UPLOAD (so Meta actually delivers uploaded campaign/birthday photos) ---
  router.post('/media', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const saved = persistDataUrlMedia(db, cafeId, dataUrl);
    if (!saved) {
      apiError(res, 422, 'INVALID_MEDIA', 'Upload a valid PNG, JPEG, or WebP image under 2 MB.');
      return;
    }
    const origin = (process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    res.status(201).json({ ok: true, id: saved.id, url: saved.relativeUrl, publicUrl: `${origin}${saved.relativeUrl}` });
  });

  // --- CUSTOMERS ---
  router.get('/customers', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';
    const minVisits = Math.max(0, Number(req.query.minVisits || 0) || 0);
    const minSpend = Math.max(0, Number(req.query.minSpend || 0) || 0);
    const tableCode = typeof req.query.tableCode === 'string' ? req.query.tableCode.trim().toUpperCase() : '';
    const dormantDays = Math.max(0, Number(req.query.dormantDays || 0) || 0);
    const optInOnly = req.query.optInOnly === '1' || req.query.optInOnly === 'true';
    const bdayMonth = Math.max(0, Math.min(12, Number(req.query.bdayMonth || 0) || 0));

    let rows = db
      .prepare(`
        SELECT id, name, phone, birthday, custom_answer as customAnswer, table_code as tableCode, opt_in as optIn,
               opt_in_at as optInAt, unsubscribed_at as unsubscribedAt, wa_suppressed_at as waSuppressedAt,
               coupon_code as couponCode, coupon_redeemed_at as couponRedeemedAt, stamps_count as stampsCount,
               total_visits as totalVisits, total_spend as totalSpend, last_visit_at as lastVisitAt,
               created_at as createdAt
        FROM customers WHERE cafe_id = ? ORDER BY created_at DESC
      `)
      .all(cafeId) as Array<Record<string, unknown>>;

    const currentMonth = new Date(Date.now() + 5.5 * 3600 * 1000).getUTCMonth() + 1;
    rows = rows.filter((r) => {
      if (q) {
        const hay = `${r.name} ${r.phone} ${r.couponCode} ${r.tableCode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (optInOnly && (r.optIn !== 1 || !!r.unsubscribedAt || !!r.waSuppressedAt)) return false;
      if (minVisits > 0 && Number(r.totalVisits || 0) < minVisits) return false;
      if (minSpend > 0 && Number(r.totalSpend || 0) < minSpend) return false;
      if (tableCode && String(r.tableCode || '').toUpperCase() !== tableCode) return false;
      if (dormantDays > 0) {
        const last = new Date((r.lastVisitAt || r.createdAt) as string).getTime();
        if (Date.now() - last < dormantDays * 86400 * 1000) return false;
      }
      if (bdayMonth > 0) {
        if (typeof r.birthday !== 'string') return false;
        const parts = r.birthday.split('-');
        const m = parts.length === 3 ? Number(parts[1]) : Number(parts[0]);
        if (m !== bdayMonth) return false;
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
      .prepare('SELECT name, phone, birthday, custom_answer, table_code, coupon_code, coupon_redeemed_at, stamps_count, total_spend, opt_in, opt_in_at FROM customers WHERE cafe_id = ? ORDER BY created_at DESC')
      .all(cafeId) as Array<Record<string, unknown>>;

    const header = 'Name,WhatsAppMobile,Birthday,CustomAnswer,Table,Coupon,RedeemedAt,Stamps,TotalSpendINR,OptIn,OptInAt';
    const lines = rows.map((r) =>
      [r.name, r.phone, r.birthday || '', r.custom_answer || '', r.table_code || '', r.coupon_code, r.coupon_redeemed_at || '', r.stamps_count, r.total_spend, r.opt_in === 1 ? 'YES' : 'NO', r.opt_in_at || '']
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
        VALUES (?, ?, ?, ?, NULL, ?, 1, ?, ?, ?, 1, 1, ?, ?)
      `).run(custId, cafeId, r.name.trim(), phone, cleanBday, now, newId('unsub'), couponCode, now, now);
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
        channel: z.literal('whatsapp').default('whatsapp'),
        body: z.string().min(1),
        audience: z.enum(['all', 'unused', 'redeemed', 'dormant', 'bday_month']).default('all'),
        customerIds: z.array(z.string().min(1)).max(5000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'WHATSAPP_ONLY', 'TableBack operates strictly on Meta WhatsApp Cloud API.');
      return;
    }

    const quota = getQuotaSnapshot(db, cafeId)!;
    const recipientCount = selectCampaignRecipients(db, cafeId, parsed.data.audience, parsed.data.customerIds).length;
    const effectiveRemaining = quota.waMarketing.remaining;

    res.json({
      channel: 'whatsapp',
      recipientCount,
      unitsPerGuest: 1,
      totalUnits: recipientCount,
      estimatedWalletCostInr: Math.round(recipientCount * 1.35 * 100) / 100,
      remainingQuota: effectiveRemaining,
      totalLimit: quota.waMarketing.totalLimit,
      usedQuota: quota.waMarketing.used,
      wouldExceedCap: recipientCount > effectiveRemaining,
      maxSendableGuests: effectiveRemaining,
      isExpired: quota.isExpired,
      apiLocked: quota.apiLocked,
      apiLockReason: quota.apiLockReason,
    });
  });

  router.post('/campaigns/send', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        title: z.string().min(2).max(100),
        channel: z.literal('whatsapp').default('whatsapp'),
        body: z.string().min(5).max(1200),
        imageUrl: z.string().max(1_500_000).optional().or(z.literal('')),
        audience: z.enum(['all', 'unused', 'redeemed', 'dormant', 'bday_month']).default('all'),
        customerIds: z.array(z.string().min(1)).max(5000).optional(),
        sendUpToCap: z.boolean().default(false),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Enter a campaign title and message (WhatsApp only).');
      return;
    }
    if (!isValidImageUrl(parsed.data.imageUrl)) {
      apiError(res, 422, 'INVALID_IMAGE', 'Campaign flyer must be a valid PNG, JPEG, or WebP image.');
      return;
    }

    // Automatically persist base64 flyers on a public HTTPS endpoint so Meta Cloud API can fetch them
    let resolvedImageUrl: string | null = parsed.data.imageUrl || null;
    if (resolvedImageUrl && resolvedImageUrl.startsWith('data:image/')) {
      const saved = persistDataUrlMedia(db, cafeId, resolvedImageUrl);
      if (saved) {
        const origin = (process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
        resolvedImageUrl = `${origin}${saved.relativeUrl}`;
      }
    }

    const cafe = db.prepare('SELECT id, name, coupon_prefix, offer_valid_days FROM cafes WHERE id = ?').get(cafeId) as {
      id: string;
      name: string;
      coupon_prefix: string;
      offer_valid_days: number;
    };

    const recipients = selectCampaignRecipients(db, cafeId, parsed.data.audience, parsed.data.customerIds);
    const quotaBefore = getQuotaSnapshot(db, cafeId)!;

    if (quotaBefore.isExpired) {
      apiError(res, 403, 'PLAN_EXPIRED', 'Your plan has expired. Renew to send WhatsApp campaigns.');
      return;
    }
    if (quotaBefore.apiLocked) {
      apiError(res, 403, 'API_RESTRICTED', quotaBefore.apiLockReason || 'WhatsApp API access is restricted. Top up or contact TableBack HQ.');
      return;
    }

    const maxGuests = quotaBefore.waMarketing.remaining;
    if (recipients.length > maxGuests && !parsed.data.sendUpToCap) {
      apiError(
        res,
        409,
        'CAP_EXCEEDED',
        `Monthly WhatsApp Campaign limit reached (${maxGuests} left, need ${recipients.length}). Choose "Send up to cap" or buy a WhatsApp top-up pack.`,
        { remaining: maxGuests, needed: recipients.length, maxGuests }
      );
      return;
    }

    const toSend = recipients.slice(0, maxGuests);
    const blockedCount = recipients.length - toSend.length;
    const campaignId = newId('cmp');
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO campaigns (id, cafe_id, title, channel, body, image_url, recipient_count, sent_count, blocked_count, status, created_at)
      VALUES (?, ?, ?, 'whatsapp', ?, ?, ?, 0, ?, 'SENDING', ?)
    `).run(campaignId, cafeId, parsed.data.title, parsed.data.body, resolvedImageUrl, recipients.length, blockedCount, now);

    let sentCount = 0;
    let failedCount = 0;
    let gateBlockedCount = 0;

    for (const r of toSend) {
      const activeCode = ensureActiveVoucherForCustomer(db, cafeId, r.id, cafe.coupon_prefix || 'TB', cafe.offer_valid_days || 30);
      const msgText = interpolateTemplate(parsed.data.body, {
        name: r.name.split(' ')[0],
        code: activeCode,
        cafe: cafe.name,
      });

      const sendRes = await sendGuardedWhatsApp(db, {
        cafeId,
        customerId: r.id,
        campaignId,
        automationType: `CAMPAIGN_${parsed.data.title.slice(0, 24)}`,
        to: r.phone,
        body: msgText,
        category: 'MARKETING',
        bodyParams: [r.name.split(' ')[0], cafe.name, activeCode],
        headerImageUrl: resolvedImageUrl,
      });

      if (sendRes.ok) {
        sentCount++;
      } else if (sendRes.blocked) {
        gateBlockedCount++;
        break; // hard stop immediately when quota/lock/global guard triggers
      } else {
        failedCount++;
      }
    }

    const finalCampaignStatus =
      sentCount > 0
        ? 'COMPLETED'
        : gateBlockedCount > 0
          ? 'QUOTA_EXHAUSTED'
          : failedCount > 0
            ? 'PROVIDER_UNCONFIGURED'
            : 'COMPLETED';
    db.prepare(`
      UPDATE campaigns SET sent_count = ?, blocked_count = ?, status = ? WHERE id = ? AND cafe_id = ?
    `).run(sentCount, blockedCount + failedCount + gateBlockedCount, finalCampaignStatus, campaignId, cafeId);

    res.status(201).json({
      ok: true,
      campaign: {
        id: campaignId,
        sentCount,
        failedCount,
        blockedCount: blockedCount + gateBlockedCount,
        status: finalCampaignStatus,
        channel: 'whatsapp',
      },
      quota: getQuotaSnapshot(db, cafeId),
    });
  });

  // --- AUTOMATIONS (100% WhatsApp Cloud API) ---
  router.get('/automations', (req, res) => {
    const cafeId = req.session!.cafeId!;
    let row = db.prepare('SELECT * FROM automations WHERE cafe_id = ?').get(cafeId) as Record<string, unknown> | undefined;
    if (!row) {
      db.prepare(`
        INSERT OR IGNORE INTO automations (cafe_id, welcome_enabled, welcome_channel, owner_consent_enabled, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
        VALUES (?, 1, 'whatsapp', 0, 1, 'whatsapp', 1, 'whatsapp', 1, 30, 'whatsapp', ?)
      `).run(cafeId, new Date().toISOString());
      row = db.prepare('SELECT * FROM automations WHERE cafe_id = ?').get(cafeId) as Record<string, unknown>;
    }
    res.json({
      automations: {
        welcomeEnabled: row.welcome_enabled === 1,
        welcomeChannel: 'whatsapp',
        ownerConsentEnabled: row.owner_consent_enabled === 1,
        bday7Enabled: row.bday7_enabled === 1,
        bday7Channel: 'whatsapp',
        bday7Template: row.bday7_template,
        bday7ImageUrl: (row.bday7_image_url as string | null) || '',
        bday0Enabled: row.bday0_enabled === 1,
        bday0Channel: 'whatsapp',
        bday0Template: row.bday0_template,
        bday0ImageUrl: (row.bday0_image_url as string | null) || '',
        winbackEnabled: row.winback_enabled === 1,
        winbackDays: row.winback_days,
        winbackChannel: 'whatsapp',
        winbackTemplate: row.winback_template,
        winbackImageUrl: (row.winback_image_url as string | null) || '',
        communityPostText: (row.community_post_text as string | null) || '',
        communityPostImageUrl: (row.community_post_image_url as string | null) || '',
      },
    });
  });

  router.patch('/automations', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        welcomeEnabled: z.boolean().optional(),
        welcomeChannel: z.literal('whatsapp').optional(),
        ownerConsentEnabled: z.boolean().optional(),
        bday7Enabled: z.boolean().optional(),
        bday7Channel: z.literal('whatsapp').optional(),
        bday7Template: z.string().min(5).max(500).optional(),
        bday7ImageUrl: z.string().max(1_500_000).nullable().optional().or(z.literal('')),
        bday0Enabled: z.boolean().optional(),
        bday0Channel: z.literal('whatsapp').optional(),
        bday0Template: z.string().min(5).max(500).optional(),
        bday0ImageUrl: z.string().max(1_500_000).nullable().optional().or(z.literal('')),
        winbackEnabled: z.boolean().optional(),
        winbackDays: z.union([z.literal(30), z.literal(45)]).optional(),
        winbackChannel: z.literal('whatsapp').optional(),
        winbackTemplate: z.string().min(5).max(500).optional(),
        winbackImageUrl: z.string().max(1_500_000).nullable().optional().or(z.literal('')),
        communityPostText: z.string().max(1200).nullable().optional().or(z.literal('')),
        communityPostImageUrl: z.string().max(1_500_000).nullable().optional().or(z.literal('')),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid automation settings (WhatsApp only)');
      return;
    }

    const d = parsed.data;
    if (
      (d.bday7ImageUrl && !isValidImageUrl(d.bday7ImageUrl)) ||
      (d.bday0ImageUrl && !isValidImageUrl(d.bday0ImageUrl)) ||
      (d.winbackImageUrl && !isValidImageUrl(d.winbackImageUrl)) ||
      (d.communityPostImageUrl && !isValidImageUrl(d.communityPostImageUrl))
    ) {
      apiError(res, 422, 'INVALID_IMAGE', 'Automation and community images must be valid PNG, JPEG, or WebP images.');
      return;
    }

    const fields: Array<[string, string | number | null]> = [];
    if (d.welcomeEnabled !== undefined) fields.push(['welcome_enabled', d.welcomeEnabled ? 1 : 0]);
    if (d.welcomeChannel !== undefined) fields.push(['welcome_channel', 'whatsapp']);
    if (d.ownerConsentEnabled !== undefined) fields.push(['owner_consent_enabled', d.ownerConsentEnabled ? 1 : 0]);
    if (d.bday7Enabled !== undefined) fields.push(['bday7_enabled', d.bday7Enabled ? 1 : 0]);
    if (d.bday7Channel !== undefined) fields.push(['bday7_channel', 'whatsapp']);
    if (d.bday7Template !== undefined) fields.push(['bday7_template', d.bday7Template]);
    if (d.bday7ImageUrl !== undefined) fields.push(['bday7_image_url', d.bday7ImageUrl ? d.bday7ImageUrl : null]);
    if (d.bday0Enabled !== undefined) fields.push(['bday0_enabled', d.bday0Enabled ? 1 : 0]);
    if (d.bday0Channel !== undefined) fields.push(['bday0_channel', 'whatsapp']);
    if (d.bday0Template !== undefined) fields.push(['bday0_template', d.bday0Template]);
    if (d.bday0ImageUrl !== undefined) fields.push(['bday0_image_url', d.bday0ImageUrl ? d.bday0ImageUrl : null]);
    if (d.winbackEnabled !== undefined) fields.push(['winback_enabled', d.winbackEnabled ? 1 : 0]);
    if (d.winbackDays !== undefined) fields.push(['winback_days', d.winbackDays]);
    if (d.winbackChannel !== undefined) fields.push(['winback_channel', 'whatsapp']);
    if (d.winbackTemplate !== undefined) fields.push(['winback_template', d.winbackTemplate]);
    if (d.winbackImageUrl !== undefined) fields.push(['winback_image_url', d.winbackImageUrl ? d.winbackImageUrl : null]);
    if (d.communityPostText !== undefined) fields.push(['community_post_text', d.communityPostText ? d.communityPostText : null]);
    if (d.communityPostImageUrl !== undefined) fields.push(['community_post_image_url', d.communityPostImageUrl ? d.communityPostImageUrl : null]);

    if (fields.length > 0) {
      const setSql = fields.map(([k]) => `${k} = ?`).join(', ');
      db.prepare(`UPDATE automations SET ${setSql}, updated_at = ? WHERE cafe_id = ?`).run(
        ...fields.map(([, v]) => v),
        new Date().toISOString(),
        cafeId
      );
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

  // --- META WHATSAPP CLOUD API & EMBEDDED SIGNUP (TECH PROVIDER) ---
  router.get('/whatsapp/status', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const ch = db
      .prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?')
      .get(cafeId) as Record<string, string | number | null> | undefined;
    const cafe = db
      .prepare('SELECT wa_community_url FROM cafes WHERE id = ?')
      .get(cafeId) as { wa_community_url: string | null } | undefined;
    const quota = getQuotaSnapshot(db, cafeId);

    res.json({
      mode: (ch?.wa_mode as string) || 'central',
      verificationStatus: (ch?.wa_verification_status as string) || 'not_connected',
      displayPhone: (ch?.wa_display_phone as string | null) || null,
      wabaId: (ch?.wa_waba_id as string | null) || null,
      phoneNumberId: (ch?.wa_phone_number_id as string | null) || null,
      businessId: (ch?.wa_business_id as string | null) || null,
      qualityRating: (ch?.wa_quality_rating as string) || 'UNKNOWN',
      creditLineAttached: ch?.wa_credit_line_attached === 1,
      tokenConnected: Boolean(ch?.wa_token_enc),
      tokenHint: (ch?.wa_token_hint as string | null) || null,
      connectedAt: (ch?.wa_connected_at as string | null) || null,
      lastHealthCheckAt: (ch?.wa_last_health_check_at as string | null) || null,
      lastError: (ch?.wa_last_error as string | null) || null,
      waCommunityUrl: cafe?.wa_community_url || '',
      apiLocked: quota?.apiLocked ?? false,
      apiLockReason: quota?.apiLockReason ?? null,
      embeddedSignup: getEmbeddedSignupPublicConfig(),
      quota,
    });
  });

  router.post('/whatsapp/embedded-signup', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        code: z.string().trim().min(4).max(2000),
        wabaId: z.string().trim().min(4).max(100),
        phoneNumberId: z.string().trim().min(4).max(100),
        businessId: z.string().trim().max(100).optional(),
        pin: z.string().trim().regex(/^\d{6}$/).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Missing Meta authorization code, WABA ID, or Phone Number ID.');
      return;
    }

    const { code, wabaId, phoneNumberId, businessId, pin } = parsed.data;
    const exchange = await exchangeEmbeddedSignupCode(code);
    if (!exchange.ok || !exchange.accessToken) {
      apiError(res, 502, 'META_OAUTH_FAILED', exchange.error || 'Could not exchange Meta Embedded Signup code.');
      return;
    }

    const token = exchange.accessToken;
    const now = new Date().toISOString();

    const metaInfo = await fetchMetaPhoneMetadata(phoneNumberId, token);
    const subRes = await subscribeAppToWaba(wabaId, token);
    const regRes = await registerMetaPhoneNumber(phoneNumberId, token, pin || '123456');
    const creditRes = await attachMetaCreditLine(wabaId);

    const isVerified = metaInfo.ok;
    const status = isVerified ? 'verified' : 'pending_verification';
    const lastError = !metaInfo.ok
      ? metaInfo.error || null
      : !subRes.ok
        ? subRes.error || null
        : !regRes.ok
          ? regRes.error || null
          : null;

    db.prepare('INSERT OR IGNORE INTO cafe_channels (cafe_id, updated_at) VALUES (?, ?)').run(cafeId, now);
    db.prepare(
      `UPDATE cafe_channels
       SET wa_mode = 'embedded_signup',
           wa_waba_id = ?,
           wa_phone_number_id = ?,
           wa_business_id = ?,
           wa_display_phone = COALESCE(?, wa_display_phone),
           wa_token_enc = ?,
           wa_token_hint = ?,
           wa_verification_status = ?,
           wa_quality_rating = ?,
           wa_credit_line_attached = ?,
           wa_connected_at = ?,
           wa_last_health_check_at = ?,
           wa_last_error = ?,
           updated_at = ?
       WHERE cafe_id = ?`
    ).run(
      wabaId,
      phoneNumberId,
      businessId || null,
      metaInfo.displayPhoneNumber || null,
      encryptSecret(token),
      maskSecret(token),
      status,
      metaInfo.qualityRating || 'UNKNOWN',
      creditRes.ok ? 1 : 0,
      now,
      now,
      lastError,
      now,
      cafeId
    );

    db.prepare(
      "INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'owner', 'META_EMBEDDED_SIGNUP_CONNECTED', ?, ?)"
    ).run(
      newId('aud'),
      cafeId,
      JSON.stringify({
        wabaId,
        phoneNumberId,
        displayPhone: metaInfo.displayPhoneNumber || null,
        subscribed: subRes.ok,
        registered: regRes.ok,
        creditLineAttached: creditRes.ok,
      }),
      now
    );

    res.json({
      ok: true,
      mode: 'embedded_signup',
      verificationStatus: status,
      displayPhone: metaInfo.displayPhoneNumber || null,
      verifiedName: metaInfo.verifiedName || null,
      qualityRating: metaInfo.qualityRating || 'UNKNOWN',
      creditLineAttached: creditRes.ok,
      webhookSubscribed: subRes.ok,
      phoneRegistered: regRes.ok,
      warning: lastError || undefined,
    });
  });

  router.post('/whatsapp/verify-health', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const ch = db
      .prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?')
      .get(cafeId) as Record<string, string | number | null> | undefined;
    if (!ch || !ch.wa_phone_number_id) {
      apiError(res, 400, 'NOT_CONNECTED', 'Connect your WhatsApp number first or use TableBack shared Meta sender.');
      return;
    }

    const health = await checkTenantWhatsAppHealth(ch);
    const now = new Date().toISOString();
    const nextStatus = health.status === 'PASS' ? 'verified' : health.status === 'FAIL' ? 'error' : 'not_connected';

    db.prepare(
      `UPDATE cafe_channels
       SET wa_verification_status = ?,
           wa_quality_rating = COALESCE(?, wa_quality_rating),
           wa_display_phone = COALESCE(?, wa_display_phone),
           wa_last_health_check_at = ?,
           wa_last_error = ?,
           updated_at = ?
       WHERE cafe_id = ?`
    ).run(
      nextStatus,
      health.qualityRating || null,
      health.displayPhone || null,
      now,
      health.status === 'PASS' ? null : health.message,
      now,
      cafeId
    );

    res.json({ ok: health.status === 'PASS', health });
  });

  router.post('/whatsapp/disconnect', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE cafe_channels
       SET wa_mode = 'central',
           wa_token_enc = NULL,
           wa_token_hint = NULL,
           wa_waba_id = NULL,
           wa_phone_number_id = NULL,
           wa_display_phone = NULL,
           wa_business_id = NULL,
           wa_verification_status = 'not_connected',
           wa_quality_rating = 'UNKNOWN',
           wa_credit_line_attached = 0,
           wa_last_error = NULL,
           updated_at = ?
       WHERE cafe_id = ?`
    ).run(now, cafeId);

    db.prepare(
      "INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'owner', 'META_WA_DISCONNECTED', '{}', ?)"
    ).run(newId('aud'), cafeId, now);

    res.json({ ok: true, mode: 'central', verificationStatus: 'not_connected' });
  });

  // --- CHANNELS (NEVER return raw secrets; WhatsApp-only) ---
  router.get('/channels', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const ch = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafeId) as
      | Record<string, string | number | null>
      | undefined;
    const cafe = db.prepare('SELECT wa_community_url FROM cafes WHERE id = ?').get(cafeId) as {
      wa_community_url: string | null;
    };

    res.json({
      channels: {
        waMode: (ch?.wa_mode as string) || 'central',
        waWabaId: (ch?.wa_waba_id as string | null) || null,
        waPhoneNumberId: (ch?.wa_phone_number_id as string | null) || null,
        waDisplayPhone: (ch?.wa_display_phone as string | null) || null,
        waConnected: Boolean(ch?.wa_token_enc),
        waTokenHint: (ch?.wa_token_hint as string | null) || null,
        waVerificationStatus: (ch?.wa_verification_status as string) || 'not_connected',
        waQualityRating: (ch?.wa_quality_rating as string) || 'UNKNOWN',
        waCreditLineAttached: ch?.wa_credit_line_attached === 1,
        waCommunityUrl: cafe.wa_community_url,
      },
    });
  });

  router.patch('/channels', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        waCommunityUrl: z.string().max(250).optional().or(z.literal('')),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Only the WhatsApp Channel / Group link can be edited here.');
      return;
    }

    if (parsed.data.waCommunityUrl !== undefined) {
      if (!isValidWhatsAppUrl(parsed.data.waCommunityUrl)) {
        apiError(res, 422, 'INVALID_WA_URL', 'WhatsApp link must start with https://whatsapp.com/channel/, https://chat.whatsapp.com/, or https://wa.me/');
        return;
      }
      db.prepare('UPDATE cafes SET wa_community_url = ? WHERE id = ?').run(
        parsed.data.waCommunityUrl.trim() || null,
        cafeId
      );
    }

    res.json({ ok: true });
  });

  router.post('/channels/whatsapp/embedded-signup', (_req, res) => {
    apiError(
      res,
      410,
      'MOVED_ENDPOINT',
      'Use POST /api/owner/whatsapp/embedded-signup for Meta Tech Provider onboarding.'
    );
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
        topupPack: z.enum(['wa_250', 'wa_600', 'wa_util_500']).optional(),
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
        topupPack: z.enum(['wa_250', 'wa_600', 'wa_util_500']).optional(),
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
    const messagesSent = (db.prepare("SELECT COUNT(*) as c FROM message_logs WHERE cafe_id = ? AND substr(created_at, 1, 7) = ? AND status IN ('SENT','DELIVERED','READ')").get(cafeId, month) as { c: number }).c;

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
        discountValue: z.number().int().min(0).max(100000),
        customLabel: z.string().trim().max(80).optional(),
        offerBannerUrl: z.string().max(1_500_000).nullable().optional().or(z.literal('')),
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
    if (d.discountType === 'percent' && (d.discountValue < 1 || d.discountValue > 100)) {
      apiError(res, 422, 'INVALID_PERCENT', 'Percentage discount must be between 1% and 100%');
      return;
    }
    if (d.offerBannerUrl && !isValidImageUrl(d.offerBannerUrl)) {
      apiError(res, 422, 'INVALID_IMAGE', 'Offer banner must be a valid PNG, JPEG, or WebP image.');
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
      const hasAnyCapture = cfg.showPhone || (cfg.showWaJoin && Boolean(effectiveWaUrl));
      if (!hasAnyCapture) {
        apiError(
          res,
          422,
          'EMPTY_GUEST_FORM',
          'Enable at least one guest requirement: WhatsApp Mobile Number or WhatsApp Channel (with a valid WhatsApp link).'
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

    let nextGuestFormConfigJson: string | null = null;
    if (d.guestFormConfig) {
      nextGuestFormConfigJson = JSON.stringify(
        d.offerBannerUrl !== undefined
          ? { ...d.guestFormConfig, offerBannerUrl: d.offerBannerUrl || '' }
          : d.guestFormConfig
      );
    } else if (d.offerBannerUrl !== undefined) {
      const existingCfgRow = db
        .prepare('SELECT guest_form_config_json FROM cafes WHERE id = ?')
        .get(cafeId) as { guest_form_config_json: string | null } | undefined;
      const merged = parseGuestFormConfig(existingCfgRow?.guest_form_config_json);
      merged.offerBannerUrl = d.offerBannerUrl || '';
      nextGuestFormConfigJson = JSON.stringify(merged);
    }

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
      nextGuestFormConfigJson,
      cafeId
    );

    res.json({ ok: true, offer: { welcomeOfferTitle: title, welcomeOfferDesc: desc, ...d } });
  });

  // --- SECURITY: OWNER ID/PIN (WHATSAPP OTP VERIFICATION) & STAFF PIN ---
  router.get('/security', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const cafe = db
      .prepare('SELECT id, slug, name, owner_whatsapp as ownerWhatsapp, staff_pin_version as staffPinVersion FROM cafes WHERE id = ?')
      .get(cafeId) as { id: string; slug: string; name: string; ownerWhatsapp: string | null; staffPinVersion: number };
    res.json({
      security: {
        slug: cafe.slug,
        name: cafe.name,
        ownerWhatsapp: cafe.ownerWhatsapp || '',
        staffPinVersion: cafe.staffPinVersion || 1,
        staffCounterPath: `/c/${cafe.slug}/cashier`,
        guestPassPath: `/c/${cafe.slug}?table=T01`,
      },
    });
  });

  router.post('/security/request-code', async (req, res) => {
    const cafeId = req.session!.cafeId!;
    const cafe = db.prepare('SELECT name, owner_whatsapp FROM cafes WHERE id = ?').get(cafeId) as {
      name: string;
      owner_whatsapp: string | null;
    };
    const ch = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafeId) as
      | Record<string, string | number | null>
      | undefined;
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
    let waStatus = 'NOT_SENT';
    let waAdapter = 'meta_cloud_central';
    if (cafe.owner_whatsapp) {
      const waRes = await sendWhatsAppMessage({
        channels: ch,
        to: cafe.owner_whatsapp,
        body: `Your 6-digit TableBack verification code is ${code}. Valid for 10 minutes.`,
        category: 'UTILITY',
        bodyParams: ['Owner', cafe.name, code],
      });
      waStatus = waRes.status;
      waAdapter = waRes.adapter;
    }
    db.prepare(`
      INSERT INTO message_logs (id, cafe_id, automation_type, channel, adapter, recipient, body, status, created_at)
      VALUES (?, ?, 'SECURITY_OTP', 'wa_utility', ?, ?, ?, ?, ?)
    `).run(
      newId('msg'),
      cafeId,
      waAdapter,
      cafe.owner_whatsapp || 'owner',
      `Your 6-digit verification code is ${code}. It expires in 10 minutes.`,
      waStatus,
      now.toISOString()
    );
    res.json({
      ok: true,
      expiresInMinutes: 10,
      waStatus,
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
        ownerWhatsapp: z.string().trim().max(20).optional().or(z.literal('')),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Check your new ID/PIN format.');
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
      apiError(res, 401, 'VERIFICATION_FAILED', 'Enter your correct current PIN or a valid 6-digit WhatsApp verification code.');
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
    if (d.ownerWhatsapp !== undefined) {
      const cleanWa = d.ownerWhatsapp.trim() ? normalizeIndianPhone(d.ownerWhatsapp) : null;
      if (cleanWa && !/^[6-9]\d{9}$/.test(cleanWa)) {
        apiError(res, 422, 'INVALID_PHONE', 'Enter a valid 10-digit Indian WhatsApp number.');
        return;
      }
      db.prepare('UPDATE cafes SET owner_whatsapp = ? WHERE id = ?').run(cleanWa, cafeId);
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
        apiError(res, 422, 'INVALID_PHONE', 'Enter a valid 10-digit Indian WhatsApp number starting with 6–9.');
        return;
      }
      if (normalized !== existing.phone) {
        const dup = db
          .prepare('SELECT 1 FROM customers WHERE cafe_id = ? AND phone = ? AND id != ?')
          .get(cafeId, normalized, existing.id);
        if (dup) {
          apiError(res, 409, 'DUPLICATE_PHONE', 'Another guest already uses this WhatsApp number.');
          return;
        }
        sets.push('phone = ?');
        vals.push(normalized);
      }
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
        sets.push('opt_in = 1', 'unsubscribed_at = NULL', 'wa_suppressed_at = NULL');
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

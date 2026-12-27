import { Router } from 'express';
import { z } from 'zod';
import type { AppDb } from '../db/client.js';
import { apiError, extractToken, SESSION_COOKIE_NAME, signSession, verifySession } from '../lib/auth.js';
import { hashPin, newId, verifyPin } from '../lib/crypto.js';
import { checkLoginLockout, clearLoginLockout, isValidWhatsAppUrl, recordFailedLogin } from '../lib/securityHelpers.js';
import { resolveVerticalPreset } from '../lib/verticals.js';
import { getPlanConfig } from '../services/plans.js';

function slugifyShopName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return base || 'shop';
}

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function createAuthRouter(db: AppDb): Router {
  const router = Router();

  router.get('/shop-exists/:slug', (req, res) => {
    const slug = req.params.slug.toLowerCase().trim();
    const cafe = db
      .prepare('SELECT slug, name, city FROM cafes WHERE slug = ?')
      .get(slug) as { slug: string; name: string; city: string } | undefined;
    if (!cafe) {
      res.json({ exists: false });
      return;
    }
    res.json({ exists: true, slug: cafe.slug, name: cafe.name, city: cafe.city });
  });

  router.post('/register-shop', (req, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2, 'Enter your shop name (at least 2 characters)').max(80),
        city: z.string().trim().min(2, 'Enter your city or area').max(60),
        ownerPin: z.string().trim().regex(/^\d{4,8}$/, 'Owner PIN must be 4 to 8 digits'),
        cashierPin: z.string().trim().regex(/^\d{4,8}$/, 'Staff PIN must be 4 to 8 digits'),
        welcomeOfferTitle: z.string().trim().min(2).max(120).optional(),
        offerDiscountType: z.enum(['percent', 'flat', 'free_item']).optional(),
        offerDiscountValue: z.number().min(0).max(100000).optional(),
        offerMinBill: z.number().min(0).max(100000).optional(),
        stampCardEnabled: z.boolean().optional(),
        stampTarget: z.number().int().min(2).max(20).optional(),
        stampReward: z.string().trim().max(100).optional(),
        waCommunityUrl: z.string().trim().max(300).optional().or(z.literal('')),
        verticalType: z.enum(['cafe', 'sweets_snacks', 'gym', 'corner_shop', 'salon', 'generic']).optional(),
        waLinkKind: z.enum(['channel', 'community', 'group']).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Please check your shop details.');
      return;
    }

    const d = parsed.data;
    const vPreset = resolveVerticalPreset(d.verticalType);
    const waLinkKind = d.waLinkKind || (d.waCommunityUrl?.includes('chat.whatsapp.com') ? 'group' : 'channel');
    if (d.ownerPin === d.cashierPin) {
      apiError(res, 422, 'SAME_PIN', 'Owner PIN and Staff PIN must be different so staff cannot open your owner settings.');
      return;
    }
    const baseSlug = slugifyShopName(d.name);
    let slug = baseSlug;
    let attempts = 0;
    while (db.prepare('SELECT 1 FROM cafes WHERE slug = ?').get(slug)) {
      attempts += 1;
      slug = `${baseSlug}-${Math.floor(10 + Math.random() * 89)}`;
      if (attempts > 15) {
        slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
        break;
      }
    }

    const cafeId = newId('cafe');
    const now = new Date().toISOString();
    const trialExpires = new Date(Date.now() + 14 * 86400 * 1000).toISOString();
    const lettersOnly = d.name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const initials = (lettersOnly.slice(0, 2) || 'TB').padEnd(2, 'S');
    const prefix = (lettersOnly.slice(0, 3) || 'TBK').padEnd(3, 'X');
    const waUrl =
      d.waCommunityUrl && d.waCommunityUrl.trim()
        ? d.waCommunityUrl.trim()
        : null;
    if (!isValidWhatsAppUrl(waUrl)) {
      apiError(res, 422, 'INVALID_WA_URL', 'WhatsApp link must start with https://whatsapp.com/channel/, https://chat.whatsapp.com/, or https://wa.me/');
      return;
    }
    const discountType = d.offerDiscountType || (d.welcomeOfferTitle ? 'free_item' : 'percent');
    if (discountType === 'percent' && d.offerDiscountValue !== undefined && d.offerDiscountValue > 100) {
      apiError(res, 422, 'INVALID_PERCENT', 'Percentage discount cannot exceed 100%.');
      return;
    }
    const discountValue = d.offerDiscountValue ?? (discountType === 'percent' ? 10 : discountType === 'flat' ? 50 : 0);
    const offerTitle =
      d.welcomeOfferTitle?.trim() || vPreset.defaultOfferTitle;

    const ownerPinHash = hashPin(d.ownerPin);
    const cashierPinHash = hashPin(d.cashierPin);

    db.prepare(`
      INSERT INTO cafes (
        id, slug, name, tagline, city, accent_color, logo_initials,
        welcome_offer_title, welcome_offer_desc,
        offer_discount_type, offer_discount_value, offer_min_bill, offer_audience, offer_valid_days,
        coupon_prefix, plan_tier, plan_status, plan_expires_at, billing_cycle_start,
        stamp_card_enabled, stamp_target, stamp_reward, wa_community_url,
        vertical_type, wa_link_kind, pilot_started_at, pilot_ends_at,
        owner_pin_hash, cashier_pin_hash, staff_pin_version, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'all', 30, ?, 'starter', 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(
      cafeId,
      slug,
      d.name,
      d.city,
      d.city,
      '#B85A2B',
      initials,
      offerTitle,
      d.offerMinBill && d.offerMinBill > 0
        ? `Valid on orders above ₹${d.offerMinBill} within 30 days.`
        : 'Show this code at the billing counter within 30 days.',
      discountType,
      discountValue,
      d.offerMinBill ?? 0,
      prefix,
      trialExpires,
      now,
      d.stampCardEnabled ? 1 : 0,
      d.stampTarget ?? vPreset.defaultStampTarget,
      d.stampReward?.trim() || vPreset.defaultStampReward,
      waUrl,
      vPreset.verticalType,
      waLinkKind,
      now,
      trialExpires,
      ownerPinHash,
      cashierPinHash,
      now
    );

    db.prepare(`
      INSERT INTO users (id, cafe_id, role, name, pin_hash, is_active, created_at)
      VALUES (?, ?, 'cafe_owner', ?, ?, 1, ?)
    `).run(newId('usr'), cafeId, `${d.name} Owner`, ownerPinHash, now);

    db.prepare(`
      INSERT INTO users (id, cafe_id, role, name, pin_hash, is_active, created_at)
      VALUES (?, ?, 'cashier', ?, ?, 1, ?)
    `).run(newId('usr'), cafeId, `${d.name} Cashier`, cashierPinHash, now);

    db.prepare(`
      INSERT INTO cafe_quotas (cafe_id, month_key, email_used, email_topup, wa_used, wa_topup, sms_used, sms_topup, updated_at)
      VALUES (?, ?, 0, 0, 0, 0, 0, 0, ?)
    `).run(cafeId, currentMonthKey(), now);

    const starterCfg = getPlanConfig(db, 'starter');
    db.prepare(`
      INSERT INTO tenant_quotas (
        cafe_id, month_key,
        wa_marketing_remaining, wa_utility_remaining,
        wa_marketing_topup_remaining, wa_utility_topup_remaining,
        email_remaining, sms_remaining,
        wa_marketing_used, wa_utility_used, email_used, sms_used, updated_at
      )
      VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, ?)
    `).run(cafeId, currentMonthKey(), starterCfg.waMarketingCap, starterCfg.waUtilityCap, now);

    db.prepare(`
      INSERT INTO subscriptions (id, cafe_id, plan_tier, amount_inr, provider, status, starts_at, ends_at, created_at)
      VALUES (?, ?, 'starter', 0, 'trial', 'active', ?, ?, ?)
    `).run(newId('sub'), cafeId, now, trialExpires, now);

    db.prepare(`
      INSERT INTO cafe_channels (cafe_id, wa_mode, wa_verification_status, wa_quality_rating, updated_at)
      VALUES (?, 'central', 'not_connected', 'UNKNOWN', ?)
    `).run(cafeId, now);

    db.prepare(`
      INSERT INTO cafe_tables (id, cafe_id, code, label, scan_count, created_at)
      VALUES (?, ?, 'T01', 'Counter QR', 0, ?)
    `).run(newId('tbl'), cafeId, now);

    db.prepare(`
      INSERT INTO automations (cafe_id, welcome_enabled, welcome_channel, owner_consent_enabled, bday7_enabled, bday7_channel, bday0_enabled, bday0_channel, winback_enabled, winback_days, winback_channel, updated_at)
      VALUES (?, 0, 'whatsapp', 0, 1, 'whatsapp', 1, 'whatsapp', 1, 30, 'whatsapp', ?)
    `).run(cafeId, now);

    const sessionPayload = {
      role: 'owner' as const,
      cafeId,
      slug,
      name: d.name,
      ownerPinVersion: 1,
    };
    const token = signSession(sessionPayload);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 86400 * 1000,
    });
    res.status(201).json({
      token,
      session: sessionPayload,
      cafe: {
        slug,
        name: d.name,
        city: d.city,
        waCommunityUrl: waUrl,
      },
    });
  });

  router.post('/cafe-login', (req, res) => {
    const parsed = z
      .object({
        slug: z.string().min(2).max(60),
        role: z.enum(['owner', 'cashier']),
        pin: z.string().min(4).max(12),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Please enter a valid 4-digit PIN');
      return;
    }

    const lockKey = `cafe:${parsed.data.slug.toLowerCase()}:${parsed.data.role}`;
    const lockCheck = checkLoginLockout(lockKey);
    if (lockCheck.locked) {
      apiError(
        res,
        429,
        'ACCOUNT_LOCKED',
        `Too many incorrect PIN attempts. Try again in ${lockCheck.retryMinutes} minute(s).`
      );
      return;
    }

    const cafe = db
      .prepare('SELECT id, slug, name, owner_pin_hash, cashier_pin_hash, owner_pin_version, staff_pin_version FROM cafes WHERE slug = ?')
      .get(parsed.data.slug.toLowerCase()) as
      | { id: string; slug: string; name: string; owner_pin_hash: string; cashier_pin_hash: string; owner_pin_version: number; staff_pin_version: number }
      | undefined;

    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Business not found. Check your handle and try again.');
      return;
    }

    const hash = parsed.data.role === 'owner' ? cafe.owner_pin_hash : cafe.cashier_pin_hash;
    if (!verifyPin(parsed.data.pin, hash)) {
      const fail = recordFailedLogin(lockKey);
      apiError(
        res,
        fail.locked ? 429 : 401,
        fail.locked ? 'ACCOUNT_LOCKED' : 'INVALID_PIN',
        fail.locked
          ? 'Too many incorrect PIN attempts. Locked for 15 minutes.'
          : `Incorrect PIN. ${fail.attemptsRemaining} attempt(s) remaining.`
      );
      return;
    }

    clearLoginLockout(lockKey);

    const sessionPayload = {
      role: parsed.data.role,
      cafeId: cafe.id,
      slug: cafe.slug,
      name: cafe.name,
      ...(parsed.data.role === 'cashier'
        ? { staffPinVersion: cafe.staff_pin_version || 1 }
        : { ownerPinVersion: cafe.owner_pin_version || 1 }),
    };
    const token = signSession(sessionPayload);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 86400 * 1000,
    });
    res.json({ token, session: sessionPayload });
  });

  router.post('/admin-login', (req, res) => {
    const parsed = z
      .object({
        email: z.string().email(),
        password: z.string().min(4),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Valid email and password are required');
      return;
    }

    const adminLockKey = `admin:${parsed.data.email.toLowerCase()}`;
    const adminLock = checkLoginLockout(adminLockKey);
    if (adminLock.locked) {
      apiError(
        res,
        429,
        'ACCOUNT_LOCKED',
        `Too many failed admin login attempts. Try again in ${adminLock.retryMinutes} minute(s).`
      );
      return;
    }

    const admin = db
      .prepare('SELECT id, email, password_hash, name FROM admins WHERE email = ?')
      .get(parsed.data.email.toLowerCase()) as
      | { id: string; email: string; password_hash: string; name: string }
      | undefined;

    if (!admin || !verifyPin(parsed.data.password, admin.password_hash)) {
      const fail = recordFailedLogin(adminLockKey);
      apiError(
        res,
        fail.locked ? 429 : 401,
        fail.locked ? 'ACCOUNT_LOCKED' : 'INVALID_CREDENTIALS',
        fail.locked ? 'Admin login temporarily locked for 15 minutes.' : 'Invalid admin email or password'
      );
      return;
    }

    clearLoginLockout(adminLockKey);

    const sessionPayload = {
      role: 'admin' as const,
      name: admin.name,
      adminEmail: admin.email,
    };
    const token = signSession(sessionPayload);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 86400 * 1000,
    });
    res.json({ token, session: sessionPayload });
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE_NAME);
    res.json({ ok: true });
  });

  router.get('/me', (req, res) => {
    const token = extractToken(req);
    if (!token) {
      res.json({ session: null });
      return;
    }
    const payload = verifySession(token);
    if (!payload) {
      res.json({ session: null });
      return;
    }
    if (payload.cafeId && !payload.impersonated) {
      const cafe = db
        .prepare('SELECT id, slug, owner_pin_version, staff_pin_version FROM cafes WHERE id = ?')
        .get(payload.cafeId) as
        | { id: string; slug: string; owner_pin_version: number; staff_pin_version: number }
        | undefined;
      if (!cafe) {
        res.json({ session: null });
        return;
      }
      if (payload.role === 'cashier' && (payload.staffPinVersion || 1) !== (cafe.staff_pin_version || 1)) {
        res.json({ session: null });
        return;
      }
      if (
        (payload.role === 'owner' || payload.role === 'cafe_owner') &&
        payload.ownerPinVersion !== undefined &&
        payload.ownerPinVersion !== (cafe.owner_pin_version || 1)
      ) {
        res.json({ session: null });
        return;
      }
      res.json({ session: { ...payload, slug: cafe.slug } });
      return;
    }
    res.json({ session: payload });
  });

  return router;
}

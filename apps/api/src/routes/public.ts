import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import type { AppDb } from '../db/client.js';
import { apiError } from '../lib/auth.js';
import { newId } from '../lib/crypto.js';
import { parseGuestFormConfig } from '../lib/guestForm.js';
import {
  isValidBirthdayString,
  mintUniquePassCode,
  signPassToken,
  verifyPassToken,
} from '../lib/securityHelpers.js';
import { enforceQuotaAndExpiry, refundLegacyQuota } from '../services/quota.js';
import { sendEmailMessage } from '../adapters/email.js';
import { sendWhatsAppMessage } from '../adapters/whatsapp.js';
import { sendDltSms } from '../services/sms/index.js';
import { listPlanConfigs } from '../services/plans.js';

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

const FAKE_PHONES = new Set([
  '9999999999', '8888888888', '7777777777', '6666666666',
  '9876543210', '9123456789', '8765432109', '7654321098', '6789012345',
  '9988776655', '8877665544', '7766554433', '6655443322',
  '9898989898', '9090909090', '9191919191', '9292929292',
  '9000000000', '8000000000', '7000000000', '6000000000',
  '9876500000', '9876512345', '9999900000', '9999911111',
  '9111111111', '9222222222', '9333333333', '9444444444',
  '9555555555', '9666666666', '9777777777', '9888888888',
]);

function hasSequentialRun(digits: string, minRun = 6): boolean {
  let asc = 1;
  let desc = 1;
  for (let i = 1; i < digits.length; i++) {
    const prev = Number(digits[i - 1]);
    const curr = Number(digits[i]);
    if (curr === prev + 1) asc += 1;
    else asc = 1;
    if (curr === prev - 1) desc += 1;
    else desc = 1;
    if (asc >= minRun || desc >= minRun) return true;
  }
  return false;
}

export function isPlausibleIndianPhone(phone: string): boolean {
  if (!/^[6-9]\d{9}$/.test(phone)) return false;
  if (FAKE_PHONES.has(phone)) return false;
  if (/^(\d)\1{9}$/.test(phone)) return false;
  if (/^(\d\d)\1{4}$/.test(phone)) return false;
  if (/(\d)\1{4,}$/.test(phone)) return false;
  if (new Set(phone.split('')).size <= 3) return false;
  if (hasSequentialRun(phone, 6)) return false;
  return true;
}

function hasLiveOtpProvider(channels: Record<string, string | null> | undefined): boolean {
  const smsConfigured = Boolean(
    process.env.SMS_PROVIDER?.trim() &&
      process.env.SMS_API_KEY?.trim() &&
      process.env.SMS_SENDER_ID?.trim()
  );
  const waConfigured = Boolean(
    (process.env.META_WA_TOKEN?.trim() && process.env.META_PHONE_NUMBER_ID?.trim()) ||
      (channels?.wa_mode === 'dedicated' && channels?.wa_phone_number_id && channels?.wa_token_enc)
  );
  return smsConfigured || waConfigured;
}

function namesRoughlyMatch(entered: string, stored: string): boolean {
  const a = entered.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const b = stored.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (a.length < 2 || b.length < 2) return false;
  const aFirst = entered.trim().toLowerCase().split(/\s+/)[0] || '';
  const bFirst = stored.trim().toLowerCase().split(/\s+/)[0] || '';
  if (aFirst.length >= 2 && bFirst.startsWith(aFirst)) return true;
  if (bFirst.length >= 2 && aFirst.startsWith(bFirst)) return true;
  return a.slice(0, 3) === b.slice(0, 3);
}

// Per-IP signup throttle (blocks one device from farming dozens of fake-number coupons)
const ipSignupTracker = new Map<string, number[]>();
function checkIpSignupLimit(cafeId: string, ip: string): boolean {
  if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true') return true;
  const key = `${cafeId}:${ip || 'unknown'}`;
  const cutoff = Date.now() - 60 * 60 * 1000;
  const list = (ipSignupTracker.get(key) || []).filter((t) => t > cutoff);
  if (list.length >= 8) return false;
  list.push(Date.now());
  ipSignupTracker.set(key, list);
  return true;
}

export function createPublicRouter(db: AppDb): Router {
  const router = Router();

  router.get('/plans', (_req, res) => {
    const publicPlans = listPlanConfigs(db).filter((p) => p.tier !== 'test');
    res.json({ plans: publicPlans });
  });

  router.post('/:slug/send-otp', async (req, res) => {
    const slug = req.params.slug.toLowerCase();
    const cafe = db
      .prepare('SELECT id, name, accent_color, owner_email FROM cafes WHERE slug = ?')
      .get(slug) as { id: string; name: string; accent_color: string; owner_email: string | null } | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Business not found');
      return;
    }
    const phone = normalizeIndianPhone(String(req.body?.phone || ''));
    if (!isPlausibleIndianPhone(phone)) {
      apiError(res, 422, 'FAKE_OR_INVALID_PHONE', 'Please enter your real 10-digit Indian mobile number (starts with 6–9).');
      return;
    }

    // Per-phone OTP spam protection (max 5 OTPs per 10 minutes per phone per cafe)
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const recentCount = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM security_codes WHERE cafe_id = ? AND purpose = 'customer_phone_otp' AND code LIKE ? AND created_at >= ?"
        )
        .get(cafe.id, `${phone}:%`, tenMinAgo) as { c: number }
    ).c;
    if (recentCount >= 5) {
      apiError(res, 429, 'OTP_RATE_LIMITED', 'Too many OTP requests for this mobile number. Please wait 10 minutes.');
      return;
    }

    const emailRaw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const hasValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw);
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    const now = new Date();
    const nowIso = now.toISOString();
    const expires = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
    const otpText = `Your ${cafe.name} verification code is ${otp}. Valid for 10 min.`;

    // Invalidate all previous unused OTPs for this phone at this cafe
    db.prepare(
      "UPDATE security_codes SET used_at = ? WHERE cafe_id = ? AND purpose = 'customer_phone_otp' AND code LIKE ? AND used_at IS NULL"
    ).run(nowIso, cafe.id, `${phone}:%`);

    const smsRes = await sendDltSms({
      to: phone,
      body: otpText,
      variableValues: [otp, cafe.name],
      kind: 'otp',
    });

    let otpMode: 'sms' | 'whatsapp' | 'email' | 'pending_dlt' | 'failed' = smsRes.ok
      ? 'sms'
      : smsRes.status === 'MISSING_CREDENTIAL'
        ? 'pending_dlt'
        : 'failed';
    let channel: 'sms' | 'whatsapp' | 'email' = 'sms';
    let logAdapter: string = smsRes.adapter;
    let logStatus: string = smsRes.status;
    let logRecipient = phone;
    let logError = smsRes.error || null;
    let logProviderMsgId = smsRes.providerMessageId || null;
    let logHttpStatus = smsRes.httpStatus || null;
    let logErrorCode = smsRes.errorCode || null;
    let logRawError = smsRes.rawError || smsRes.error || null;

    if (smsRes.status === 'MISSING_CREDENTIAL') {
      const channels = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafe.id) as
        | Record<string, string | null>
        | undefined;
      const waConfigured = Boolean(
        (process.env.META_WA_TOKEN?.trim() && process.env.META_PHONE_NUMBER_ID?.trim()) ||
          (channels?.wa_mode === 'dedicated' && channels?.wa_phone_number_id && channels?.wa_token_enc)
      );
      const brevoConfigured = Boolean(
        process.env.BREVO_API_KEY?.trim() || (channels?.email_mode === 'dedicated_brevo' && channels?.email_secret_enc)
      );

      if (waConfigured) {
        const waRes = await sendWhatsAppMessage({
          channels,
          to: phone,
          body: otpText,
          category: 'UTILITY',
          bodyParams: ['Guest', cafe.name, otp],
        });
        channel = 'whatsapp';
        logAdapter = waRes.adapter;
        logStatus = waRes.status;
        logError = waRes.error || null;
        logProviderMsgId = waRes.providerMessageId || null;
        logHttpStatus = waRes.httpStatus || null;
        logErrorCode = waRes.errorCode || null;
        logRawError = waRes.rawError || waRes.error || null;
        if (waRes.ok) otpMode = 'whatsapp';
      } else if (hasValidEmail && brevoConfigured) {
        const mailRes = await sendEmailMessage({
          channels,
          cafeName: cafe.name,
          accentColor: cafe.accent_color || '#B58A42',
          ownerEmail: cafe.owner_email,
          to: emailRaw,
          subject: `Your ${cafe.name} verification code: ${otp}`,
          body: otpText,
        });
        channel = 'email';
        logRecipient = emailRaw;
        logAdapter = mailRes.adapter;
        logStatus = mailRes.status;
        logError = mailRes.error || null;
        logProviderMsgId = mailRes.providerMessageId || null;
        logHttpStatus = mailRes.httpStatus || null;
        logErrorCode = mailRes.errorCode || null;
        logRawError = mailRes.rawError || mailRes.error || null;
        if (mailRes.ok) otpMode = 'email';
      }
    }

    db.prepare(
      'INSERT INTO security_codes (id, cafe_id, code, purpose, expires_at, attempts, delivery_mode, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)'
    ).run(newId('otp'), cafe.id, `${phone}:${otp}`, 'customer_phone_otp', expires, otpMode, nowIso);

    db.prepare(`
      INSERT INTO message_logs (
        id, cafe_id, automation_type, channel, adapter, recipient, body, status,
        reason, provider_message_id, provider_http_status, provider_error_code, provider_error_detail, created_at
      ) VALUES (?, ?, 'PHONE_OTP', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newId('msg'),
      cafe.id,
      channel,
      logAdapter,
      logRecipient,
      otpText,
      logStatus,
      logError,
      logProviderMsgId,
      logHttpStatus,
      logErrorCode,
      logRawError,
      nowIso
    );

    res.json({
      ok: true,
      expiresInMinutes: 10,
      otpMode,
      smsStatus: smsRes.status,
      ...(smsRes.error ? { smsError: smsRes.error } : {}),
      ...(process.env.NODE_ENV !== 'production' ? { sandboxOtp: otp } : {}),
    });
  });

  router.get('/:slug', (req, res) => {
    const slug = req.params.slug.toLowerCase();
    const tableCode = typeof req.query.table === 'string' ? req.query.table.toUpperCase().slice(0, 16) : null;
    const cafe = db
      .prepare(`
        SELECT id, slug, name, tagline, city, accent_color, logo_initials, logo_url, cover_image_url,
               welcome_offer_title, welcome_offer_desc, offer_min_bill, offer_valid_days, offer_audience,
               plan_status, plan_expires_at,
               stamp_card_enabled, stamp_target, stamp_reward, wa_community_url, guest_form_config_json,
               standee_theme
        FROM cafes WHERE slug = ?
      `)
      .get(slug) as Record<string, unknown> | undefined;

    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe page not found');
      return;
    }

    if (tableCode) {
      db.prepare('UPDATE cafe_tables SET scan_count = scan_count + 1 WHERE cafe_id = ? AND code = ?').run(
        cafe.id as string,
        tableCode
      );
    }

    const channels = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafe.id as string) as
      | Record<string, string | null>
      | undefined;
    const isExpired =
      cafe.plan_status !== 'active' || new Date(cafe.plan_expires_at as string).getTime() < Date.now();

    res.json({
      cafe: {
        slug: cafe.slug,
        name: cafe.name,
        tagline: cafe.tagline,
        city: cafe.city,
        accentColor: cafe.accent_color,
        logoInitials: cafe.logo_initials,
        logoUrl: cafe.logo_url || null,
        coverImageUrl: cafe.cover_image_url || null,
        welcomeOfferTitle: cafe.welcome_offer_title,
        welcomeOfferDesc: cafe.welcome_offer_desc,
        offerMinBill: Number(cafe.offer_min_bill ?? 0),
        offerValidDays: Number(cafe.offer_valid_days ?? 30),
        offerAudience: (cafe.offer_audience as string) || 'all',
        stampCardEnabled: cafe.stamp_card_enabled === 1,
        stampTarget: cafe.stamp_target,
        stampReward: cafe.stamp_reward,
        waCommunityUrl: cafe.wa_community_url,
        guestFormConfig: parseGuestFormConfig(cafe.guest_form_config_json as string | null | undefined),
        standeeTheme: (cafe.standee_theme as string) || 'cute_crew',
        otpDeliveryAvailable: hasLiveOtpProvider(channels),
        tableCode,
        isLeadCaptureOnly: isExpired,
      },
    });
  });

  router.post('/:slug/signup', async (req, res) => {
    const slug = req.params.slug.toLowerCase();
    const parsed = z
      .object({
        name: z.string().trim().max(80).optional().or(z.literal('')),
        phone: z.string().trim().max(20).optional().or(z.literal('')),
        email: z.string().trim().email('Please enter a valid email address').optional().or(z.literal('')),
        birthday: z.string().trim().max(20).optional().or(z.literal('')),
        customAnswer: z.string().trim().max(160).optional().or(z.literal('')),
        tableCode: z.string().trim().max(16).optional(),
        otpCode: z.string().trim().optional().or(z.literal('')),
        deviceKey: z.string().trim().max(120).optional().or(z.literal('')),
        joinedWaChannel: z.boolean().optional(),
        optIn: z.literal(true, {
          errorMap: () => ({ message: 'Please agree to receive your coupon and updates' }),
        }),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid signup details', parsed.error.flatten());
      return;
    }

    if (parsed.data.birthday && !isValidBirthdayString(parsed.data.birthday)) {
      apiError(res, 422, 'INVALID_BIRTHDAY', 'Please select a valid birthday day and month.');
      return;
    }

    const cafe = db.prepare('SELECT * FROM cafes WHERE slug = ?').get(slug) as
      | {
          id: string;
          name: string;
          accent_color: string;
          coupon_prefix: string;
          welcome_offer_title: string;
          offer_min_bill?: number;
          offer_valid_days?: number;
          owner_email?: string | null;
          plan_status: string;
          plan_expires_at: string;
          stamp_card_enabled: number;
          stamp_target: number;
          stamp_reward: string;
          wa_community_url: string | null;
          guest_form_config_json?: string | null;
        }
      | undefined;

    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }

    if (cafe.plan_status === 'suspended') {
      apiError(res, 403, 'CAFE_SUSPENDED', 'This cafe loyalty page is temporarily paused.');
      return;
    }

    const formCfg = parseGuestFormConfig(cafe.guest_form_config_json);

    // 1. Name requirement (configurable)
    const rawName = (parsed.data.name || '').trim();
    if (formCfg.showName && formCfg.requireName && rawName.length < 2) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Please enter your full name');
      return;
    }

    // 2. Email & Phone requirements (supports Phone-only, Email/Gmail-only, WhatsApp-only, or combined)
    const rawPhone = (parsed.data.phone || '').trim();
    const cleanEmail = parsed.data.email ? parsed.data.email.trim().toLowerCase() : null;
    const isPhoneProvided = rawPhone.length > 0;
    const isPhoneNeeded = formCfg.showPhone && formCfg.requirePhone;

    if (isPhoneNeeded && !isPhoneProvided) {
      apiError(res, 422, 'INVALID_PHONE', 'Please enter your 10-digit Indian mobile number.');
      return;
    }
    if (formCfg.showEmail && formCfg.requireEmail && !cleanEmail) {
      apiError(res, 422, 'EMAIL_REQUIRED', 'Please enter your email address to unlock your reward.');
      return;
    }

    let phone = '';
    let hasRealPhone = false;
    if (isPhoneProvided) {
      phone = normalizeIndianPhone(rawPhone);
      if (!isPlausibleIndianPhone(phone)) {
        apiError(res, 422, 'INVALID_PHONE', 'Please enter a real 10-digit Indian mobile number (fake, sequential, or repeated numbers are blocked).');
        return;
      }
      hasRealPhone = true;
    } else if (cleanEmail) {
      // Email/Gmail-only capture: deterministic synthetic key per email keeps DB UNIQUE(cafe_id, phone) intact
      const hash = crypto.createHash('sha256').update(`${cafe.id}:${cleanEmail}`).digest('hex').slice(0, 12);
      phone = `em_${hash}`;
    } else if (cafe.wa_community_url && formCfg.showWaJoin) {
      // WhatsApp-Channel-only capture: require join confirmation + stable deviceKey/IP key so a device cannot farm infinite passes
      if (!parsed.data.joinedWaChannel) {
        apiError(res, 422, 'WA_JOIN_REQUIRED', 'Please join the shop WhatsApp Channel first to unlock your offer.');
        return;
      }
      const dk = (parsed.data.deviceKey || '').trim();
      const seed = dk.length >= 8 ? dk : `${req.ip || 'guest'}:${req.headers['user-agent'] || ''}`;
      const hash = crypto.createHash('sha256').update(`${cafe.id}:wa:${seed}`).digest('hex').slice(0, 12);
      phone = `wa_${hash}`;
    } else {
      apiError(res, 422, 'CONTACT_REQUIRED', 'Please enter your mobile number or email address to unlock your reward.');
      return;
    }

    // Derive a friendly display name when Name field is hidden or optional
    const finalName =
      rawName.length >= 2
        ? rawName
        : cleanEmail
          ? cleanEmail.split('@')[0].replace(/[._-]+/g, ' ').slice(0, 40) || 'Cafe Guest'
          : hasRealPhone
            ? `Guest ${phone.slice(-4)}`
            : 'VIP Guest';

    // Enforce remaining owner-configured required fields
    if (formCfg.showBirthday && formCfg.requireBirthday && !parsed.data.birthday) {
      apiError(res, 422, 'BIRTHDAY_REQUIRED', 'Please select your birthday day and month to unlock your reward.');
      return;
    }
    if (formCfg.customQuestionLabel && formCfg.requireCustomQuestion && !parsed.data.customAnswer) {
      apiError(res, 422, 'CUSTOM_ANSWER_REQUIRED', `Please answer: ${formCfg.customQuestionLabel}`);
      return;
    }

    // Require WhatsApp Channel join confirmation when configured
    if (cafe.wa_community_url && parsed.data.joinedWaChannel === false) {
      apiError(res, 422, 'WA_JOIN_REQUIRED', 'Please join the shop WhatsApp Channel first to unlock your offer.');
      return;
    }
    if (cafe.wa_community_url && formCfg.showWaJoin && formCfg.requireWaJoin && !parsed.data.joinedWaChannel) {
      apiError(res, 422, 'WA_JOIN_REQUIRED', 'Please join the shop WhatsApp Channel first to unlock your offer.');
      return;
    }

    // Strict OTP verification + brute-force protection (only applies when a real phone number is collected)
    const channels = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafe.id) as
      | Record<string, string | null>
      | undefined;
    const latestOtp = hasRealPhone
      ? (db
          .prepare(
            "SELECT id, code, expires_at, attempts, delivery_mode FROM security_codes WHERE cafe_id = ? AND purpose = 'customer_phone_otp' AND code LIKE ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1"
          )
          .get(cafe.id, `${phone}:%`) as
          | { id: string; code: string; expires_at: string; attempts: number; delivery_mode: string | null }
          | undefined)
      : undefined;

    const liveDeliveryAvailable = hasLiveOtpProvider(channels);
    const otpWasDelivered = Boolean(
      latestOtp &&
        (latestOtp.delivery_mode === 'sms' ||
          latestOtp.delivery_mode === 'whatsapp' ||
          latestOtp.delivery_mode === 'email')
    );
    const providedOtp = (parsed.data.otpCode || '').trim();
    const otpMustBeVerified =
      hasRealPhone &&
      (providedOtp.length > 0 || (formCfg.requirePhoneOtp && (liveDeliveryAvailable || otpWasDelivered)));

    let otpVerified = false;
    if (otpMustBeVerified) {
      if (!providedOtp) {
        apiError(res, 401, 'OTP_REQUIRED', 'Please tap "Send OTP" and enter the 4-digit verification code first.');
        return;
      }
      if (!latestOtp || new Date(latestOtp.expires_at).getTime() < Date.now()) {
        apiError(res, 401, 'INVALID_OTP', 'Your 4-digit OTP has expired or was not requested. Please tap Send OTP.');
        return;
      }
      if ((latestOtp.attempts || 0) >= 5) {
        db.prepare('UPDATE security_codes SET used_at = ? WHERE id = ?').run(new Date().toISOString(), latestOtp.id);
        apiError(res, 429, 'OTP_LOCKED', 'Too many incorrect OTP guesses. Please tap Resend OTP for a fresh code.');
        return;
      }
      if (latestOtp.code !== `${phone}:${providedOtp}`) {
        const nextAttempts = (latestOtp.attempts || 0) + 1;
        if (nextAttempts >= 5) {
          db.prepare('UPDATE security_codes SET attempts = ?, used_at = ? WHERE id = ?').run(
            nextAttempts,
            new Date().toISOString(),
            latestOtp.id
          );
          apiError(res, 429, 'OTP_LOCKED', 'Too many incorrect OTP guesses. Please tap Resend OTP for a fresh code.');
          return;
        }
        db.prepare('UPDATE security_codes SET attempts = ? WHERE id = ?').run(nextAttempts, latestOtp.id);
        apiError(res, 401, 'INVALID_OTP', `Incorrect 4-digit code (${5 - nextAttempts} tries left).`);
        return;
      }
      db.prepare('UPDATE security_codes SET used_at = ? WHERE id = ?').run(new Date().toISOString(), latestOtp.id);
      otpVerified = true;
    }

    // Duplicate shield (by phone/synthetic key OR by email in email-only mode)
    let existing = db
      .prepare('SELECT * FROM customers WHERE cafe_id = ? AND phone = ?')
      .get(cafe.id, phone) as
      | {
          id: string;
          name: string;
          phone: string;
          email: string | null;
          coupon_code: string;
          coupon_redeemed_at: string | null;
          stamps_count: number;
          total_visits: number;
          unsubscribe_token: string;
          created_at: string;
        }
      | undefined;

    if (!existing && !hasRealPhone && cleanEmail) {
      existing = db
        .prepare('SELECT * FROM customers WHERE cafe_id = ? AND LOWER(email) = ?')
        .get(cafe.id, cleanEmail) as typeof existing;
    }

    if (existing) {
      const ownerVerified =
        otpVerified ||
        phone.startsWith('wa_') ||
        (!formCfg.showName && !rawName) ||
        namesRoughlyMatch(finalName, existing.name);
      if (!ownerVerified) {
        apiError(
          res,
          409,
          'PHONE_ALREADY_REGISTERED',
          'This contact already has a reward pass. Switch to "Find my pass" and verify your registered details to open it.'
        );
        return;
      }
      const qrPass = db
        .prepare('SELECT expires_at FROM qr_passes WHERE cafe_id = ? AND coupon_code = ?')
        .get(cafe.id, existing.coupon_code) as { expires_at: string | null } | undefined;
      const validDays = Number(cafe.offer_valid_days || 30);
      const expiresAt =
        qrPass?.expires_at ||
        new Date(new Date(existing.created_at).getTime() + validDays * 86400 * 1000).toISOString();

      res.status(200).json({
        duplicate: true,
        message: 'Welcome back! Here is your existing pass and stamp progress.',
        pass: {
          name: existing.name,
          phone: existing.phone,
          email: existing.email || undefined,
          couponCode: existing.coupon_code,
          passToken: signPassToken(cafe.id, existing.phone, existing.coupon_code),
          redeemed: !!existing.coupon_redeemed_at,
          redeemedAt: existing.coupon_redeemed_at,
          expiresAt,
          totalVisits: Number(existing.total_visits || 1),
          offerTitle: cafe.welcome_offer_title,
          offerMinBill: Number(cafe.offer_min_bill ?? 0),
          stampsCount: existing.stamps_count,
          stampTarget: cafe.stamp_target,
          stampReward: cafe.stamp_reward,
          stampCardEnabled: cafe.stamp_card_enabled === 1,
          unsubscribeToken: existing.unsubscribe_token,
        },
      });
      return;
    }

    // Anti-farming per-IP check for brand-new guest signups
    if (!checkIpSignupLimit(cafe.id, req.ip || '')) {
      apiError(res, 429, 'SIGNUP_THROTTLED', 'Too many new passes created from this device recently. Please try again later.');
      return;
    }

    const now = new Date().toISOString();
    const couponCode = mintUniquePassCode(db, cafe.id, cafe.coupon_prefix);
    const customerId = newId('cust');
    const unsubToken = newId('unsub');
    const cleanBday = parsed.data.birthday || null;
    const cleanCustomAnswer = parsed.data.customAnswer ? parsed.data.customAnswer.trim() : null;

    db.prepare(`
      INSERT INTO customers (
        id, cafe_id, name, phone, email, birthday, custom_answer, table_code,
        opt_in, opt_in_at, unsubscribe_token, coupon_code, stamps_count,
        total_visits, total_spend, last_visit_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 1, 1, 0, ?, ?)
    `).run(
      customerId,
      cafe.id,
      finalName,
      phone,
      cleanEmail,
      cleanBday,
      cleanCustomAnswer,
      parsed.data.tableCode?.toUpperCase() || null,
      now,
      unsubToken,
      couponCode,
      now,
      now
    );

    const validDays = Number(cafe.offer_valid_days || 30);
    const passExpiresAt = new Date(Date.now() + validDays * 86400 * 1000).toISOString();
    db.prepare(`
      INSERT OR IGNORE INTO qr_passes (id, cafe_id, customer_id, coupon_code, status, expires_at, created_at)
      VALUES (?, ?, ?, ?, 'active', ?, ?)
    `).run(newId('pass'), cafe.id, customerId, couponCode, passExpiresAt, now);

    // Trigger welcome message only if automation enabled, plan active, and a deliverable channel exists
    const auto = db.prepare('SELECT welcome_enabled, welcome_channel FROM automations WHERE cafe_id = ?').get(cafe.id) as
      | { welcome_enabled: number; welcome_channel: 'email' | 'whatsapp' | 'sms' }
      | undefined;

    let delivery: {
      attempted: boolean;
      channel: 'email' | 'whatsapp' | 'none';
      status: 'SENT' | 'DELIVERED' | 'FAILED' | 'MISSING_CREDENTIAL' | 'QUOTA_EXHAUSTED' | 'NOT_SENT';
      detail: string;
    } = {
      attempted: false,
      channel: 'none',
      status: 'NOT_SENT',
      detail: 'Saved below — screenshot anytime',
    };

    if (auto?.welcome_enabled && (hasRealPhone || cleanEmail)) {
      const targetChannel: 'email' | 'whatsapp' | 'sms' = !hasRealPhone
        ? 'email'
        : auto.welcome_channel === 'email' && !cleanEmail
          ? 'whatsapp'
          : auto.welcome_channel;
      const gate = enforceQuotaAndExpiry(db, {
        cafeId: cafe.id,
        channel: targetChannel,
        count: 1,
        allowFallbackEmail: !!cleanEmail,
      });

      if (gate.allowed) {
        const firstName = finalName.split(' ')[0];
        const msgBody = `Welcome to ${cafe.name}, ${firstName}! Show code ${couponCode} at billing to enjoy: ${cafe.welcome_offer_title}.`;
        if (gate.effectiveChannel === 'email' && cleanEmail) {
          const emailRes = await sendEmailMessage({
            channels,
            cafeName: cafe.name,
            accentColor: cafe.accent_color,
            ownerEmail: cafe.owner_email,
            to: cleanEmail,
            subject: `Your ${cafe.name} welcome treat (${couponCode})`,
            body: msgBody,
            couponCode,
          });
          if (!emailRes.ok) refundLegacyQuota(db, cafe.id, 'email', 1);
          db.prepare(`
            INSERT INTO message_logs (id, cafe_id, customer_id, automation_type, channel, adapter, recipient, subject, body, html_body, status, reason, created_at)
            VALUES (?, ?, ?, 'WELCOME', 'email', ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            newId('msg'), cafe.id, customerId, emailRes.adapter, cleanEmail,
            `Your ${cafe.name} welcome treat`, msgBody, emailRes.htmlBody,
            gate.fallback && emailRes.ok ? 'FALLBACK_EMAIL' : emailRes.status, emailRes.error || null, now
          );
          delivery = {
            attempted: true,
            channel: 'email',
            status: emailRes.ok ? 'SENT' : emailRes.status === 'MISSING_CREDENTIAL' ? 'MISSING_CREDENTIAL' : 'FAILED',
            detail: emailRes.ok
              ? 'Sent to your email'
              : emailRes.status === 'MISSING_CREDENTIAL'
                ? 'Saved below — screenshot anytime'
                : 'Email delayed — saved below',
          };
        } else if (gate.effectiveChannel === 'whatsapp' && hasRealPhone) {
          const receiptBody = `Hi ${firstName}, your ${cafe.name} pass code ${couponCode} is ready to show at billing.`;
          const waRes = await sendWhatsAppMessage({
            channels,
            to: phone,
            body: receiptBody,
            category: 'UTILITY',
            bodyParams: [firstName, cafe.name, couponCode],
          });
          if (!waRes.ok) refundLegacyQuota(db, cafe.id, 'whatsapp', 1);
          db.prepare(`
            INSERT INTO message_logs (id, cafe_id, customer_id, automation_type, channel, adapter, recipient, body, status, reason, created_at)
            VALUES (?, ?, ?, 'WELCOME', 'whatsapp', ?, ?, ?, ?, ?, ?)
          `).run(newId('msg'), cafe.id, customerId, waRes.adapter, phone, receiptBody, waRes.status, waRes.error || null, now);
          delivery = {
            attempted: true,
            channel: 'whatsapp',
            status: waRes.ok ? 'SENT' : waRes.status === 'MISSING_CREDENTIAL' ? 'MISSING_CREDENTIAL' : 'FAILED',
            detail: waRes.ok
              ? 'Sent to WhatsApp'
              : waRes.status === 'MISSING_CREDENTIAL'
                ? 'Saved below — screenshot anytime'
                : 'WhatsApp delayed — saved below',
          };
        } else if (gate.effectiveChannel === 'sms' && hasRealPhone) {
          const smsRes = await sendDltSms({
            to: phone,
            body: msgBody,
            variableValues: [firstName, cafe.name, couponCode],
            kind: 'transactional',
          });
          if (!smsRes.ok) refundLegacyQuota(db, cafe.id, 'sms', 1);
          db.prepare(`
            INSERT INTO message_logs (id, cafe_id, customer_id, automation_type, channel, adapter, recipient, body, sms_credits, status, reason, created_at)
            VALUES (?, ?, ?, 'WELCOME', 'sms', ?, ?, ?, ?, ?, ?, ?)
          `).run(newId('msg'), cafe.id, customerId, smsRes.adapter, phone, msgBody, smsRes.credits || 1, smsRes.status, smsRes.error || null, now);
          delivery = {
            attempted: true,
            channel: 'none',
            status: smsRes.ok ? 'SENT' : smsRes.status === 'MISSING_CREDENTIAL' ? 'MISSING_CREDENTIAL' : 'FAILED',
            detail: smsRes.ok ? 'Sent via SMS' : 'Saved below — screenshot anytime',
          };
        }
      } else {
        delivery = {
          attempted: false,
          channel: 'none',
          status: 'QUOTA_EXHAUSTED',
          detail: 'Saved below — screenshot anytime',
        };
      }
    }

    res.status(201).json({
      duplicate: false,
      message: 'Your reward pass is ready below.',
      delivery,
      pass: {
        name: finalName,
        phone,
        email: cleanEmail || undefined,
        couponCode,
        passToken: signPassToken(cafe.id, phone, couponCode),
        redeemed: false,
        expiresAt: passExpiresAt,
        totalVisits: 1,
        offerTitle: cafe.welcome_offer_title,
        offerMinBill: Number(cafe.offer_min_bill ?? 0),
        stampsCount: 1,
        stampTarget: cafe.stamp_target,
        stampReward: cafe.stamp_reward,
        stampCardEnabled: cafe.stamp_card_enabled === 1,
        unsubscribeToken: unsubToken,
      },
    });
  });

  router.get('/:slug/pass/:phone', (req, res) => {
    const slug = req.params.slug.toLowerCase();
    const cafe = db
      .prepare('SELECT id, welcome_offer_title, offer_min_bill, offer_valid_days, stamp_card_enabled, stamp_target, stamp_reward FROM cafes WHERE slug = ?')
      .get(slug) as
      | {
          id: string;
          welcome_offer_title: string;
          offer_min_bill: number;
          offer_valid_days: number;
          stamp_card_enabled: number;
          stamp_target: number;
          stamp_reward: string;
        }
      | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }
    const rawLookup = decodeURIComponent(req.params.phone || '').trim();
    type PassCustRow = {
      id: string;
      name: string;
      phone: string;
      email: string | null;
      coupon_code: string;
      coupon_redeemed_at: string | null;
      stamps_count: number;
      total_visits: number;
      unsubscribe_token: string;
      created_at: string;
    };
    let customer: PassCustRow | undefined;
    if (rawLookup.includes('@')) {
      customer = db
        .prepare('SELECT * FROM customers WHERE cafe_id = ? AND LOWER(email) = ?')
        .get(cafe.id, rawLookup.toLowerCase()) as PassCustRow | undefined;
    } else if (rawLookup.startsWith('em_') || rawLookup.startsWith('wa_')) {
      customer = db
        .prepare('SELECT * FROM customers WHERE cafe_id = ? AND phone = ?')
        .get(cafe.id, rawLookup) as PassCustRow | undefined;
    } else {
      const phone = normalizeIndianPhone(rawLookup);
      customer = db
        .prepare('SELECT * FROM customers WHERE cafe_id = ? AND phone = ?')
        .get(cafe.id, phone) as PassCustRow | undefined;
    }
    if (!customer) {
      apiError(res, 404, 'PASS_NOT_FOUND', 'No pass found for that mobile number or email');
      return;
    }

    const tokenParam =
      (typeof req.query.passToken === 'string' ? req.query.passToken : '') ||
      (typeof req.headers['x-pass-token'] === 'string' ? req.headers['x-pass-token'] : '');
    const codeParam = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
    const nameParam = typeof req.query.name === 'string' ? req.query.name.trim() : '';

    const tokenVerified = verifyPassToken(cafe.id, customer.phone, customer.coupon_code, tokenParam);
    const codeVerified = Boolean(codeParam && codeParam === customer.coupon_code.toUpperCase());
    const nameVerified = Boolean(nameParam && namesRoughlyMatch(nameParam, customer.name));

    if (nameParam && !nameVerified && !tokenVerified && !codeVerified) {
      apiError(res, 403, 'PASS_VERIFICATION_FAILED', 'That name does not match the pass registered to this mobile number.');
      return;
    }

    const isVerified = tokenVerified || codeVerified || nameVerified;
    const isFullOwner = tokenVerified || codeVerified;

    // Check if guest has a newer active bonus voucher (birthday/festival/campaign) when welcome coupon is used
    const activeBonus = db
      .prepare(
        "SELECT coupon_code, expires_at FROM qr_passes WHERE cafe_id = ? AND customer_id = ? AND status = 'active' AND coupon_code != ? ORDER BY created_at DESC LIMIT 1"
      )
      .get(cafe.id, customer.id, customer.coupon_code) as { coupon_code: string; expires_at: string | null } | undefined;

    const qrPass = db
      .prepare('SELECT expires_at FROM qr_passes WHERE cafe_id = ? AND coupon_code = ?')
      .get(cafe.id, customer.coupon_code) as { expires_at: string | null } | undefined;
    const validDays = Number(cafe.offer_valid_days || 30);
    const expiresAt =
      qrPass?.expires_at ||
      new Date(new Date(customer.created_at).getTime() + validDays * 86400 * 1000).toISOString();

    const displayCode = customer.coupon_redeemed_at && activeBonus ? activeBonus.coupon_code : customer.coupon_code;
    const displayRedeemed = customer.coupon_redeemed_at && !activeBonus ? true : false;
    const displayExpiresAt = customer.coupon_redeemed_at && activeBonus?.expires_at ? activeBonus.expires_at : expiresAt;
    const isExpired = !displayRedeemed && new Date(displayExpiresAt).getTime() < Date.now();

    const maskedName = `${customer.name.slice(0, 1)}***`;

    res.json({
      pass: {
        name: isVerified ? customer.name : maskedName,
        phone: customer.phone,
        couponCode: isVerified ? displayCode : displayRedeemed ? 'REDEEMED' : '••••-••••',
        ...(isVerified ? { passToken: signPassToken(cafe.id, customer.phone, customer.coupon_code) } : {}),
        verified: isVerified,
        isBonusVoucher: Boolean(customer.coupon_redeemed_at && activeBonus),
        redeemed: displayRedeemed,
        isExpired,
        redeemedAt: customer.coupon_redeemed_at,
        expiresAt: displayExpiresAt,
        totalVisits: Number(customer.total_visits || 1),
        offerTitle: cafe.welcome_offer_title,
        offerMinBill: Number(cafe.offer_min_bill ?? 0),
        stampsCount: customer.stamps_count,
        stampTarget: cafe.stamp_target,
        stampReward: cafe.stamp_reward,
        stampCardEnabled: cafe.stamp_card_enabled === 1,
        unsubscribeToken: isFullOwner ? customer.unsubscribe_token : '',
      },
    });
  });

  router.post('/:slug/unsubscribe', (req, res) => {
    const slug = req.params.slug.toLowerCase();
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    const cafe = db.prepare('SELECT id, name FROM cafes WHERE slug = ?').get(slug) as { id: string; name: string } | undefined;
    if (!cafe || !token) {
      apiError(res, 400, 'INVALID_REQUEST', 'Invalid unsubscribe link');
      return;
    }
    const now = new Date().toISOString();
    const info = db
      .prepare('UPDATE customers SET opt_in = 0, unsubscribed_at = ? WHERE cafe_id = ? AND unsubscribe_token = ?')
      .run(now, cafe.id, token);
    if (info.changes === 0) {
      apiError(res, 404, 'TOKEN_NOT_FOUND', 'Unsubscribe link not found or already used');
      return;
    }
    res.json({ ok: true, message: `You have been unsubscribed from ${cafe.name} messages.` });
  });

  return router;
}

import { Router } from 'express';
import { z } from 'zod';
import type { AppDb } from '../db/client.js';
import { apiError, requireRole } from '../lib/auth.js';
import { newId } from '../lib/crypto.js';
import { resolveVerticalPreset } from '../lib/verticals.js';

export function computeDiscount(
  billAmount: number,
  discountType: string,
  discountValue: number,
  minBill: number
): { eligible: boolean; discountAmount: number; netPayable: number } {
  const safeBill = Math.max(0, Math.round(billAmount));
  if (safeBill < minBill) {
    return { eligible: false, discountAmount: 0, netPayable: safeBill };
  }
  let discountAmount = 0;
  if (discountType === 'percent') {
    discountAmount = Math.min(safeBill, Math.round((safeBill * Math.max(0, Math.min(100, discountValue))) / 100));
  } else if (discountType === 'flat') {
    discountAmount = Math.min(safeBill, Math.max(0, Math.round(discountValue)));
  }
  return { eligible: true, discountAmount, netPayable: Math.max(0, safeBill - discountAmount) };
}

interface LookupCustomerRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  birthday: string | null;
  coupon_code: string;
  coupon_redeemed_at: string | null;
  stamps_count: number;
  total_visits: number;
  total_spend: number;
  created_at: string;
}

function formatMaskedContact(phone: string): string {
  if (phone.startsWith('wa_')) return 'WhatsApp VIP';
  return `•••••${phone.slice(-4)}`;
}

interface ResolvedPass {
  customer: LookupCustomerRow;
  activeCode: string;
  isPrimaryCoupon: boolean;
  passId: string | null;
  passStatus: 'active' | 'redeemed' | 'expired';
  passExpiresAt: string | null;
  passRedeemedAt: string | null;
}

function normalizeCodeInput(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  return cleaned.includes('CODE=')
    ? cleaned.split('CODE=')[1].split('&')[0].trim()
    : cleaned.replace(/\s+/g, '');
}

function resolvePassByCodeOrPhone(db: AppDb, cafeId: string, raw: string): ResolvedPass | undefined {
  const code = normalizeCodeInput(raw);

  // 1. Check qr_passes directly (supports welcome codes AND single-use birthday/festival/campaign vouchers)
  const qrRow = db
    .prepare('SELECT id, customer_id, coupon_code, status, expires_at, redeemed_at FROM qr_passes WHERE cafe_id = ? AND coupon_code = ?')
    .get(cafeId, code) as
    | { id: string; customer_id: string; coupon_code: string; status: 'active' | 'redeemed' | 'expired'; expires_at: string | null; redeemed_at: string | null }
    | undefined;

  if (qrRow) {
    const cust = db
      .prepare(
        'SELECT id, name, phone, email, birthday, coupon_code, coupon_redeemed_at, stamps_count, total_visits, total_spend, created_at FROM customers WHERE id = ? AND cafe_id = ?'
      )
      .get(qrRow.customer_id, cafeId) as LookupCustomerRow | undefined;
    if (cust) {
      const isPrimary = qrRow.coupon_code === cust.coupon_code;
      const redeemedAt = isPrimary ? cust.coupon_redeemed_at || qrRow.redeemed_at : qrRow.redeemed_at;
      const status: 'active' | 'redeemed' | 'expired' = redeemedAt ? 'redeemed' : qrRow.status;
      return {
        customer: cust,
        activeCode: qrRow.coupon_code,
        isPrimaryCoupon: isPrimary,
        passId: qrRow.id,
        passStatus: status,
        passExpiresAt: qrRow.expires_at,
        passRedeemedAt: redeemedAt,
      };
    }
  }

  // 2. Fallback to customers.coupon_code (for legacy/imported rows)
  const byCode = db
    .prepare(
      'SELECT id, name, phone, email, birthday, coupon_code, coupon_redeemed_at, stamps_count, total_visits, total_spend, created_at FROM customers WHERE cafe_id = ? AND coupon_code = ?'
    )
    .get(cafeId, code) as LookupCustomerRow | undefined;
  if (byCode) {
    return {
      customer: byCode,
      activeCode: byCode.coupon_code,
      isPrimaryCoupon: true,
      passId: null,
      passStatus: byCode.coupon_redeemed_at ? 'redeemed' : 'active',
      passExpiresAt: null,
      passRedeemedAt: byCode.coupon_redeemed_at,
    };
  }

  // 3. Lookup by 10-digit Indian WhatsApp mobile number
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 10) {
    const phone10 = digits.slice(-10);
    if (/^[6-9]\d{9}$/.test(phone10)) {
      const byPhone = db
        .prepare(
          'SELECT id, name, phone, email, birthday, coupon_code, coupon_redeemed_at, stamps_count, total_visits, total_spend, created_at FROM customers WHERE cafe_id = ? AND phone = ?'
        )
        .get(cafeId, phone10) as LookupCustomerRow | undefined;
      if (byPhone) {
        // If welcome coupon was used, prefer any active bonus voucher in qr_passes!
        if (byPhone.coupon_redeemed_at) {
          const activeBonus = db
            .prepare(
              "SELECT id, coupon_code, status, expires_at, redeemed_at FROM qr_passes WHERE cafe_id = ? AND customer_id = ? AND status = 'active' AND coupon_code != ? ORDER BY created_at DESC LIMIT 1"
            )
            .get(cafeId, byPhone.id, byPhone.coupon_code) as
            | { id: string; coupon_code: string; status: 'active'; expires_at: string | null; redeemed_at: string | null }
            | undefined;
          if (activeBonus) {
            return {
              customer: byPhone,
              activeCode: activeBonus.coupon_code,
              isPrimaryCoupon: false,
              passId: activeBonus.id,
              passStatus: 'active',
              passExpiresAt: activeBonus.expires_at,
              passRedeemedAt: null,
            };
          }
        }
        const primaryQr = db
          .prepare('SELECT id, expires_at FROM qr_passes WHERE cafe_id = ? AND coupon_code = ?')
          .get(cafeId, byPhone.coupon_code) as { id: string; expires_at: string | null } | undefined;
        return {
          customer: byPhone,
          activeCode: byPhone.coupon_code,
          isPrimaryCoupon: true,
          passId: primaryQr?.id || null,
          passStatus: byPhone.coupon_redeemed_at ? 'redeemed' : 'active',
          passExpiresAt: primaryQr?.expires_at || null,
          passRedeemedAt: byPhone.coupon_redeemed_at,
        };
      }
    }
  }
  return undefined;
}

function isPassExpired(resolved: ResolvedPass, offerValidDays: number): boolean {
  if (resolved.passStatus === 'redeemed') return false;
  if (resolved.passStatus === 'expired') return true;
  if (resolved.passExpiresAt) {
    return new Date(resolved.passExpiresAt).getTime() < Date.now();
  }
  const ageDays = Math.floor((Date.now() - new Date(resolved.customer.created_at).getTime()) / (86400 * 1000));
  return ageDays > offerValidDays;
}

export function createCashierRouter(db: AppDb): Router {
  const router = Router();
  router.use(requireRole(['cashier', 'owner']));

  // Enforce cafe existence, PIN rotation revocation (both Staff & Owner), and suspension state
  router.use((req, res, next) => {
    const cafeId = req.session!.cafeId;
    if (!cafeId) {
      apiError(res, 401, 'INVALID_SESSION', 'Session missing cafe context');
      return;
    }
    const cafe = db
      .prepare('SELECT id, plan_status, owner_pin_version, staff_pin_version FROM cafes WHERE id = ?')
      .get(cafeId) as
      | { id: string; plan_status: string; owner_pin_version: number; staff_pin_version: number }
      | undefined;
    if (!cafe) {
      apiError(res, 401, 'CAFE_NOT_FOUND', 'This cafe account no longer exists. Please sign in again.');
      return;
    }
    if (req.session!.role === 'cashier' && (req.session!.staffPinVersion || 1) !== (cafe.staff_pin_version || 1)) {
      apiError(res, 401, 'PIN_ROTATED', 'The owner changed the Staff PIN. Please sign in again with the new PIN.');
      return;
    }
    if (
      (req.session!.role === 'owner' || req.session!.role === 'cafe_owner') &&
      !req.session!.impersonated &&
      req.session!.ownerPinVersion !== undefined &&
      req.session!.ownerPinVersion !== (cafe.owner_pin_version || 1)
    ) {
      apiError(res, 401, 'PIN_ROTATED', 'Your Owner PIN was changed. Please sign in again.');
      return;
    }
    next();
  });

  router.get('/me', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const cafe = db
      .prepare('SELECT id, slug, name, city, plan_status as planStatus, accent_color as accentColor, logo_initials as logoInitials, logo_url as logoUrl, stamp_card_enabled as stampCardEnabled, stamp_target as stampTarget, stamp_reward as stampReward, vertical_type as verticalType FROM cafes WHERE id = ?')
      .get(cafeId) as Record<string, unknown> | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Business not found');
      return;
    }
    const vPreset = resolveVerticalPreset(cafe.verticalType as string | null);
    res.json({
      cafe: {
        ...cafe,
        stampCardEnabled: cafe.stampCardEnabled === 1,
        verticalType: vPreset.verticalType,
        billPresets: vPreset.billPresets,
        memberLabel: vPreset.memberLabel,
        unitLabel: vPreset.unitLabel,
        counterDefaultMode: vPreset.counterDefaultMode,
      },
    });
  });

  // Safe masked guest search by name, pass code, or phone
  router.get('/search', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      res.json({ guests: [] });
      return;
    }
    const qLower = `%${q.toLowerCase()}%`;
    const qUpper = `%${q.toUpperCase()}%`;
    const qDigits = q.replace(/\D/g, '');
    const phonePattern = qDigits.length >= 2 ? `%${qDigits}%` : '__no_phone_match__';

    const rows = db
      .prepare(`
        SELECT id, name, phone, email, coupon_code, coupon_redeemed_at, stamps_count, total_visits
        FROM customers
        WHERE cafe_id = ?
          AND (LOWER(name) LIKE ? OR UPPER(coupon_code) LIKE ? OR phone LIKE ?)
        ORDER BY COALESCE(last_visit_at, created_at) DESC
        LIMIT 8
      `)
      .all(cafeId, qLower, qUpper, phonePattern) as Array<{
      id: string;
      name: string;
      phone: string;
      email: string | null;
      coupon_code: string;
      coupon_redeemed_at: string | null;
      stamps_count: number;
      total_visits: number;
    }>;

    res.json({
      guests: rows.map((r) => ({
        id: r.id,
        name: r.name,
        phoneMasked: formatMaskedContact(r.phone),
        couponCode: r.coupon_code,
        alreadyRedeemed: !!r.coupon_redeemed_at,
        stampsCount: r.stamps_count,
        totalVisits: r.total_visits,
      })),
    });
  });

  // Today's counter activity & recent redemptions
  router.get('/recent', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const istOffsetMs = 5.5 * 3600 * 1000;
    const istNow = new Date(Date.now() + istOffsetMs);
    istNow.setUTCHours(0, 0, 0, 0);
    const todayStartMs = istNow.getTime() - istOffsetMs;

    const rows = db
      .prepare(`
        SELECT r.id, r.coupon_code as couponCode, c.name as customerName,
               r.bill_amount as billAmount, r.stamp_added as stampAdded,
               r.redeemed_by as redeemedBy, r.created_at as createdAt
        FROM redemptions r
        JOIN customers c ON c.id = r.customer_id
        WHERE r.cafe_id = ?
        ORDER BY r.created_at DESC
        LIMIT 15
      `)
      .all(cafeId) as Array<{
      id: string;
      couponCode: string;
      customerName: string;
      billAmount: number;
      stampAdded: number;
      redeemedBy: string;
      createdAt: string;
    }>;

    const todayIso = new Date(todayStartMs).toISOString();
    const agg = db
      .prepare('SELECT COUNT(*) as cnt, COALESCE(SUM(bill_amount), 0) as total FROM redemptions WHERE cafe_id = ? AND created_at >= ?')
      .get(cafeId, todayIso) as { cnt: number; total: number } | undefined;

    const isCashier = req.session!.role === 'cashier';
    res.json({
      todayCount: agg ? agg.cnt : 0,
      // Security: NEVER leak revenue totals to Staff PIN cashier sessions
      ...(isCashier ? {} : { todayCollectedInr: agg ? agg.total : 0 }),
      items: isCashier
        ? rows.map(({ billAmount: _omit, ...rest }) => ({ ...rest, billAmount: 0 }))
        : rows,
    });
  });

  router.get('/lookup/:code', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const cafe = db
      .prepare(`
        SELECT name, welcome_offer_title, offer_discount_type, offer_discount_value,
               offer_min_bill, offer_audience, offer_valid_days, stamp_card_enabled, stamp_target, stamp_reward
        FROM cafes WHERE id = ?
      `)
      .get(cafeId) as
      | {
          name: string;
          welcome_offer_title: string;
          offer_discount_type: string;
          offer_discount_value: number;
          offer_min_bill: number;
          offer_audience: string;
          offer_valid_days: number;
          stamp_card_enabled: number;
          stamp_target: number;
          stamp_reward: string;
        }
      | undefined;

    const resolved = resolvePassByCodeOrPhone(db, cafeId, req.params.code);

    if (!resolved) {
      apiError(res, 404, 'COUPON_NOT_FOUND', 'No pass found for that code or phone number at this cafe.');
      return;
    }

    const { customer } = resolved;
    const validDays = cafe?.offer_valid_days || 30;
    const expired = isPassExpired(resolved, validDays);
    const stampTarget = cafe?.stamp_target || 5;
    const stampCardEnabled = cafe?.stamp_card_enabled === 1;

    // Audience eligibility note for staff clarity
    let audienceNote: string | null = null;
    if (cafe?.offer_audience === 'birthday') {
      const currMonth = new Date(Date.now() + 5.5 * 3600 * 1000).getUTCMonth() + 1;
      const bParts = customer.birthday ? customer.birthday.split('-') : [];
      const bMonth = bParts.length === 3 ? Number(bParts[1]) : bParts.length === 2 ? Number(bParts[0]) : 0;
      if (bMonth !== currMonth) {
        audienceNote = 'Note: Offer is configured for birthday-month guests.';
      }
    } else if (cafe?.offer_audience === 'returning' && customer.total_visits < 2) {
      audienceNote = 'Note: Offer is configured for returning regulars (2+ visits).';
    }

    res.json({
      coupon: {
        customerId: customer.id,
        code: resolved.activeCode,
        isBonusVoucher: !resolved.isPrimaryCoupon,
        customerName: customer.name,
        phoneMasked: formatMaskedContact(customer.phone),
        phoneLast4: customer.phone.startsWith('wa_') ? 'WA' : customer.phone.slice(-4),
        businessName: cafe?.name || '',
        offerTitle: cafe?.welcome_offer_title || 'Welcome offer',
        discountType: cafe?.offer_discount_type || 'percent',
        discountValue: cafe?.offer_discount_value ?? 20,
        minBill: cafe?.offer_min_bill ?? 0,
        audience: cafe?.offer_audience || 'all',
        audienceNote,
        validDays,
        isExpired: expired,
        alreadyRedeemed: resolved.passStatus === 'redeemed',
        redeemedAt: resolved.passRedeemedAt,
        stampsCount: customer.stamps_count,
        totalVisits: customer.total_visits,
        totalSpend: customer.total_spend,
        stampTarget,
        stampReward: cafe?.stamp_reward || 'Free reward',
        stampCardEnabled,
        stampRewardReady: stampCardEnabled && customer.stamps_count >= stampTarget,
      },
    });
  });

  router.post('/redeem', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const idemHeader = typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '';
    if (idemHeader) {
      const cached = db
        .prepare('SELECT response_json FROM cashier_idempotency WHERE key = ? AND cafe_id = ?')
        .get(`redeem:${idemHeader}`, cafeId) as { response_json: string } | undefined;
      if (cached) {
        res.json({ ...JSON.parse(cached.response_json), idempotentReplay: true });
        return;
      }
    }
    const parsed = z
      .object({
        code: z.string().trim().min(4).max(200),
        billAmount: z.number().min(0).max(500000).optional().default(0),
        addStamp: z.boolean().default(true),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Enter a valid coupon code and bill amount (0 to 5,00,000)');
      return;
    }

    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      const cafe = db
        .prepare('SELECT plan_status, offer_discount_type, offer_discount_value, offer_min_bill, offer_valid_days, stamp_card_enabled FROM cafes WHERE id = ?')
        .get(cafeId) as
        | { plan_status: string; offer_discount_type: string; offer_discount_value: number; offer_min_bill: number; offer_valid_days: number; stamp_card_enabled: number }
        | undefined;

      if (!cafe) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
        return;
      }
      if (cafe.plan_status === 'suspended') {
        db.exec('ROLLBACK');
        apiError(res, 403, 'CAFE_SUSPENDED', 'This cafe account is currently suspended. Contact TableBack support.');
        return;
      }

      const resolved = resolvePassByCodeOrPhone(db, cafeId, parsed.data.code);

      if (!resolved) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'COUPON_NOT_FOUND', 'Coupon code or phone number not found for this business');
        return;
      }

      const { customer, activeCode: code, isPrimaryCoupon } = resolved;

      if (resolved.passStatus === 'redeemed') {
        db.exec('ROLLBACK');
        apiError(
          res,
          409,
          'ALREADY_REDEEMED',
          `Coupon was already used on ${(resolved.passRedeemedAt || now).slice(0, 10)}`
        );
        return;
      }

      if (isPassExpired(resolved, cafe.offer_valid_days || 30)) {
        db.exec('ROLLBACK');
        apiError(res, 409, 'COUPON_EXPIRED', `Coupon expired after ${cafe.offer_valid_days} days`);
        return;
      }

      const calc = computeDiscount(
        parsed.data.billAmount,
        cafe.offer_discount_type || 'percent',
        cafe.offer_discount_value ?? 20,
        cafe.offer_min_bill ?? 0
      );

      if (!calc.eligible) {
        db.exec('ROLLBACK');
        apiError(
          res,
          422,
          'MIN_BILL_NOT_MET',
          `Minimum bill of ₹${cafe.offer_min_bill} required for this offer (entered ₹${Math.round(parsed.data.billAmount)})`
        );
        return;
      }

      const stampInc = parsed.data.addStamp ? 1 : 0;
      if (isPrimaryCoupon) {
        db.prepare(`
          UPDATE customers
          SET coupon_redeemed_at = ?,
              total_visits = total_visits + 1,
              total_spend = total_spend + ?,
              stamps_count = stamps_count + ?,
              last_visit_at = ?
          WHERE id = ? AND cafe_id = ?
        `).run(now, calc.netPayable, stampInc, now, customer.id, cafeId);
      } else {
        db.prepare(`
          UPDATE customers
          SET total_visits = total_visits + 1,
              total_spend = total_spend + ?,
              stamps_count = stamps_count + ?,
              last_visit_at = ?
          WHERE id = ? AND cafe_id = ?
        `).run(calc.netPayable, stampInc, now, customer.id, cafeId);
      }

      db.prepare(`
        UPDATE qr_passes
        SET status = 'redeemed', redeemed_at = ?
        WHERE cafe_id = ? AND coupon_code = ?
      `).run(now, cafeId, code);

      db.prepare(`
        INSERT INTO redemptions (id, cafe_id, customer_id, coupon_code, bill_amount, stamp_added, redeemed_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(newId('red'), cafeId, customer.id, code, calc.netPayable, stampInc, req.session!.role, now);

      const payload = {
        ok: true,
        redemption: {
          code,
          customerName: customer.name,
          phoneLast4: customer.phone.startsWith('wa_') ? 'WA' : customer.phone.slice(-4),
          billAmount: calc.netPayable,
          originalBill: Math.round(parsed.data.billAmount),
          discountAmount: calc.discountAmount,
          newStampCount: customer.stamps_count + stampInc,
          redeemedAt: now,
        },
      };
      if (idemHeader) {
        db.prepare(
          'INSERT OR IGNORE INTO cashier_idempotency (key, cafe_id, response_json, created_at) VALUES (?, ?, ?, ?)'
        ).run(`redeem:${idemHeader}`, cafeId, JSON.stringify(payload), now);
      }
      db.exec('COMMIT');
      res.json(payload);
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  });

  // Allow staff/owner to add a repeat visit stamp atomically with full audit log + anti-farming cooldown
  router.post('/stamp', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const idemHeader = typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '';
    if (idemHeader) {
      const cached = db
        .prepare('SELECT response_json FROM cashier_idempotency WHERE key = ? AND cafe_id = ?')
        .get(`stamp:${idemHeader}`, cafeId) as { response_json: string } | undefined;
      if (cached) {
        res.json({ ...JSON.parse(cached.response_json), idempotentReplay: true });
        return;
      }
    }
    const parsed = z
      .object({
        code: z.string().trim().min(4).max(200),
        billAmount: z.number().min(0).max(500000).optional().default(0),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid code or bill amount');
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      const cafe = db
        .prepare('SELECT plan_status, stamp_card_enabled FROM cafes WHERE id = ?')
        .get(cafeId) as { plan_status: string; stamp_card_enabled: number } | undefined;

      if (!cafe) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
        return;
      }
      if (cafe.plan_status === 'suspended') {
        db.exec('ROLLBACK');
        apiError(res, 403, 'CAFE_SUSPENDED', 'This cafe account is currently suspended.');
        return;
      }
      if (cafe.stamp_card_enabled !== 1) {
        db.exec('ROLLBACK');
        apiError(res, 409, 'STAMP_CARD_DISABLED', 'Stamp cards are currently turned off for this cafe.');
        return;
      }

      const resolved = resolvePassByCodeOrPhone(db, cafeId, parsed.data.code);
      if (!resolved) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'COUPON_NOT_FOUND', 'Customer pass not found');
        return;
      }
      const { customer } = resolved;
      const code = customer.coupon_code;

      // Prevent cashier accidental double-tap or rapid stamp farming on same guest within 60s
      if (req.session!.role === 'cashier') {
        const sixtySecAgo = new Date(now.getTime() - 60 * 1000).toISOString();
        const recentStamp = db
          .prepare(
            "SELECT id FROM redemptions WHERE cafe_id = ? AND customer_id = ? AND coupon_code LIKE '%-STAMP' AND created_at >= ? LIMIT 1"
          )
          .get(cafeId, customer.id, sixtySecAgo);
        if (recentStamp) {
          db.exec('ROLLBACK');
          apiError(
            res,
            429,
            'STAMP_COOLDOWN',
            'A visit stamp was just added for this guest. Please wait 1 minute before adding another stamp.'
          );
          return;
        }
      }

      const safeBill = Math.round(parsed.data.billAmount);
      db.prepare(`
        UPDATE customers
        SET stamps_count = stamps_count + 1,
            total_visits = total_visits + 1,
            total_spend = total_spend + ?,
            last_visit_at = ?
        WHERE id = ? AND cafe_id = ?
      `).run(safeBill, nowIso, customer.id, cafeId);

      // Always audit every stamp addition (even when billAmount is 0) so owner can track & undo
      db.prepare(`
        INSERT INTO redemptions (id, cafe_id, customer_id, coupon_code, bill_amount, stamp_added, redeemed_by, created_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?)
      `).run(newId('red'), cafeId, customer.id, `${code}-STAMP`, safeBill, req.session!.role, nowIso);

      const payload = {
        ok: true,
        customerName: customer.name,
        phoneLast4: customer.phone.startsWith('wa_') ? 'WA' : customer.phone.slice(-4),
        newStampCount: customer.stamps_count + 1,
        billAmount: safeBill,
      };
      if (idemHeader) {
        db.prepare(
          'INSERT OR IGNORE INTO cashier_idempotency (key, cafe_id, response_json, created_at) VALUES (?, ?, ?, ?)'
        ).run(`stamp:${idemHeader}`, cafeId, JSON.stringify(payload), nowIso);
      }
      db.exec('COMMIT');
      res.json(payload);
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  });

  // Claim a completed stamp card reward atomically
  router.post('/claim-stamp-reward', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        code: z.string().trim().min(4).max(200),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Enter a valid pass code or phone number');
      return;
    }
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      const cafe = db
        .prepare('SELECT plan_status, stamp_card_enabled, stamp_target, stamp_reward FROM cafes WHERE id = ?')
        .get(cafeId) as { plan_status: string; stamp_card_enabled: number; stamp_target: number; stamp_reward: string } | undefined;

      if (!cafe || cafe.stamp_card_enabled !== 1) {
        db.exec('ROLLBACK');
        apiError(res, 409, 'STAMP_CARD_DISABLED', 'Stamp card rewards are currently turned off for this cafe.');
        return;
      }
      if (cafe.plan_status === 'suspended') {
        db.exec('ROLLBACK');
        apiError(res, 403, 'CAFE_SUSPENDED', 'This cafe account is currently suspended.');
        return;
      }

      const resolved = resolvePassByCodeOrPhone(db, cafeId, parsed.data.code);
      if (!resolved) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'COUPON_NOT_FOUND', 'Customer pass not found');
        return;
      }
      const { customer } = resolved;

      const target = Math.max(1, Number(cafe.stamp_target || 5));
      if (customer.stamps_count < target) {
        db.exec('ROLLBACK');
        apiError(res, 409, 'INSUFFICIENT_STAMPS', `Need ${target} stamps, guest has ${customer.stamps_count}.`);
        return;
      }

      const remainingStamps = customer.stamps_count - target;
      db.prepare(`
        UPDATE customers
        SET stamps_count = ?,
            total_visits = total_visits + 1,
            last_visit_at = ?
        WHERE id = ? AND cafe_id = ?
      `).run(remainingStamps, now, customer.id, cafeId);

      db.prepare(`
        INSERT INTO redemptions (id, cafe_id, customer_id, coupon_code, bill_amount, stamp_added, redeemed_by, created_at)
        VALUES (?, ?, ?, ?, 0, 0, ?, ?)
      `).run(newId('red'), cafeId, customer.id, `${customer.coupon_code}-REWARD`, req.session!.role, now);

      db.exec('COMMIT');
      res.json({
        ok: true,
        customerName: customer.name,
        rewardTitle: cafe.stamp_reward || 'Free reward',
        remainingStamps,
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  });

  return router;
}

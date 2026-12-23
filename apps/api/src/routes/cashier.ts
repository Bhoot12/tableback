import { Router } from 'express';
import { z } from 'zod';
import type { AppDb } from '../db/client.js';
import { apiError, requireRole } from '../lib/auth.js';
import { newId } from '../lib/crypto.js';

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
  coupon_code: string;
  coupon_redeemed_at: string | null;
  stamps_count: number;
  total_visits: number;
  total_spend: number;
  created_at: string;
}

function normalizeCodeInput(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  return cleaned.includes('CODE=')
    ? cleaned.split('CODE=')[1].split('&')[0].trim()
    : cleaned.replace(/\s+/g, '');
}

function findCustomerByCodeOrPhone(db: AppDb, cafeId: string, raw: string): LookupCustomerRow | undefined {
  const code = normalizeCodeInput(raw);
  const byCode = db
    .prepare(
      'SELECT id, name, phone, coupon_code, coupon_redeemed_at, stamps_count, total_visits, total_spend, created_at FROM customers WHERE cafe_id = ? AND coupon_code = ?'
    )
    .get(cafeId, code) as LookupCustomerRow | undefined;
  if (byCode) return byCode;

  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 10) {
    const phone10 = digits.slice(-10);
    if (/^[6-9]\d{9}$/.test(phone10)) {
      return db
        .prepare(
          'SELECT id, name, phone, coupon_code, coupon_redeemed_at, stamps_count, total_visits, total_spend, created_at FROM customers WHERE cafe_id = ? AND phone = ?'
        )
        .get(cafeId, phone10) as LookupCustomerRow | undefined;
    }
  }
  return undefined;
}

export function createCashierRouter(db: AppDb): Router {
  const router = Router();
  router.use(requireRole(['cashier', 'owner']));

  // Kick out staff sessions immediately if owner rotated the shared Staff PIN
  router.use((req, res, next) => {
    if (req.session!.role === 'cashier') {
      const cafe = db
        .prepare('SELECT staff_pin_version FROM cafes WHERE id = ?')
        .get(req.session!.cafeId!) as { staff_pin_version: number } | undefined;
      if (!cafe || (req.session!.staffPinVersion || 1) !== (cafe.staff_pin_version || 1)) {
        apiError(res, 401, 'PIN_ROTATED', 'The owner changed the Staff PIN. Please sign in again with the new PIN.');
        return;
      }
    }
    next();
  });

  router.get('/me', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const cafe = db
      .prepare('SELECT id, slug, name, city, accent_color as accentColor, logo_initials as logoInitials, logo_url as logoUrl, stamp_card_enabled as stampCardEnabled, stamp_target as stampTarget, stamp_reward as stampReward FROM cafes WHERE id = ?')
      .get(cafeId) as Record<string, unknown> | undefined;
    if (!cafe) {
      apiError(res, 404, 'CAFE_NOT_FOUND', 'Cafe not found');
      return;
    }
    res.json({
      cafe: {
        ...cafe,
        stampCardEnabled: cafe.stampCardEnabled === 1,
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
        SELECT id, name, phone, coupon_code, coupon_redeemed_at, stamps_count, total_visits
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
      coupon_code: string;
      coupon_redeemed_at: string | null;
      stamps_count: number;
      total_visits: number;
    }>;

    res.json({
      guests: rows.map((r) => ({
        id: r.id,
        name: r.name,
        phoneMasked: `•••••${r.phone.slice(-4)}`,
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

    const todayRows = rows.filter((r) => new Date(r.createdAt).getTime() >= todayStartMs);
    const todayCount = todayRows.length;
    const todayCollectedInr = todayRows.reduce((sum, r) => sum + Number(r.billAmount || 0), 0);

    // Accurate full-day totals in case >15 actions occurred today
    const todayIso = new Date(todayStartMs).toISOString();
    const agg = db
      .prepare('SELECT COUNT(*) as cnt, COALESCE(SUM(bill_amount), 0) as total FROM redemptions WHERE cafe_id = ? AND created_at >= ?')
      .get(cafeId, todayIso) as { cnt: number; total: number } | undefined;

    res.json({
      todayCount: agg ? agg.cnt : todayCount,
      todayCollectedInr: agg ? agg.total : todayCollectedInr,
      items: rows,
    });
  });

  router.get('/lookup/:code', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const cafe = db
      .prepare(`
        SELECT name, welcome_offer_title, offer_discount_type, offer_discount_value,
               offer_min_bill, offer_valid_days, stamp_card_enabled, stamp_target, stamp_reward
        FROM cafes WHERE id = ?
      `)
      .get(cafeId) as
      | {
          name: string;
          welcome_offer_title: string;
          offer_discount_type: string;
          offer_discount_value: number;
          offer_min_bill: number;
          offer_valid_days: number;
          stamp_card_enabled: number;
          stamp_target: number;
          stamp_reward: string;
        }
      | undefined;

    const customer = findCustomerByCodeOrPhone(db, cafeId, req.params.code);

    if (!customer) {
      apiError(res, 404, 'COUPON_NOT_FOUND', 'No pass found for that code or phone number at this cafe.');
      return;
    }

    const ageDays = Math.floor((Date.now() - new Date(customer.created_at).getTime()) / (86400 * 1000));
    const validDays = cafe?.offer_valid_days || 30;
    const isExpired = !customer.coupon_redeemed_at && ageDays > validDays;
    const stampTarget = cafe?.stamp_target || 5;
    const stampCardEnabled = cafe?.stamp_card_enabled === 1;

    res.json({
      coupon: {
        customerId: customer.id,
        code: customer.coupon_code,
        customerName: customer.name,
        phoneMasked: `•••••${customer.phone.slice(-4)}`,
        businessName: cafe?.name || '',
        offerTitle: cafe?.welcome_offer_title || 'Welcome offer',
        discountType: cafe?.offer_discount_type || 'percent',
        discountValue: cafe?.offer_discount_value ?? 20,
        minBill: cafe?.offer_min_bill ?? 0,
        validDays,
        isExpired,
        alreadyRedeemed: !!customer.coupon_redeemed_at,
        redeemedAt: customer.coupon_redeemed_at,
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
    const parsed = z
      .object({
        code: z.string().trim().min(4).max(200),
        billAmount: z.number().min(0).max(500000),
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
        .prepare('SELECT offer_discount_type, offer_discount_value, offer_min_bill, offer_valid_days FROM cafes WHERE id = ?')
        .get(cafeId) as
        | { offer_discount_type: string; offer_discount_value: number; offer_min_bill: number; offer_valid_days: number }
        | undefined;

      const customer = findCustomerByCodeOrPhone(db, cafeId, parsed.data.code);

      if (!customer) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'COUPON_NOT_FOUND', 'Coupon code or phone number not found for this business');
        return;
      }

      const code = customer.coupon_code;

      if (customer.coupon_redeemed_at) {
        db.exec('ROLLBACK');
        apiError(res, 409, 'ALREADY_REDEEMED', `Coupon was already used on ${customer.coupon_redeemed_at.slice(0, 10)}`);
        return;
      }

      const ageDays = Math.floor((Date.now() - new Date(customer.created_at).getTime()) / (86400 * 1000));
      if (cafe && ageDays > cafe.offer_valid_days) {
        db.exec('ROLLBACK');
        apiError(res, 409, 'COUPON_EXPIRED', `Coupon expired after ${cafe.offer_valid_days} days`);
        return;
      }

      const calc = computeDiscount(
        parsed.data.billAmount,
        cafe?.offer_discount_type || 'percent',
        cafe?.offer_discount_value ?? 20,
        cafe?.offer_min_bill ?? 0
      );

      if (!calc.eligible) {
        db.exec('ROLLBACK');
        apiError(
          res,
          422,
          'MIN_BILL_NOT_MET',
          `Minimum bill of ₹${cafe?.offer_min_bill} required for this offer (entered ₹${Math.round(parsed.data.billAmount)})`
        );
        return;
      }

      const stampInc = parsed.data.addStamp ? 1 : 0;
      db.prepare(`
        UPDATE customers
        SET coupon_redeemed_at = ?,
            total_visits = total_visits + 1,
            total_spend = total_spend + ?,
            stamps_count = stamps_count + ?,
            last_visit_at = ?
        WHERE id = ? AND cafe_id = ?
      `).run(now, calc.netPayable, stampInc, now, customer.id, cafeId);

      db.prepare(`
        UPDATE qr_passes
        SET status = 'redeemed', redeemed_at = ?
        WHERE cafe_id = ? AND coupon_code = ?
      `).run(now, cafeId, code);

      db.prepare(`
        INSERT INTO redemptions (id, cafe_id, customer_id, coupon_code, bill_amount, stamp_added, redeemed_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(newId('red'), cafeId, customer.id, code, calc.netPayable, stampInc, req.session!.role, now);

      db.exec('COMMIT');
      res.json({
        ok: true,
        redemption: {
          code,
          customerName: customer.name,
          billAmount: calc.netPayable,
          originalBill: Math.round(parsed.data.billAmount),
          discountAmount: calc.discountAmount,
          newStampCount: customer.stamps_count + stampInc,
          redeemedAt: now,
        },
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

  // Allow staff to add a repeat visit stamp even after welcome coupon is already used
  router.post('/stamp', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const parsed = z
      .object({
        code: z.string().trim().min(4).max(200),
        billAmount: z.number().min(0).max(500000).default(0),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 422, 'VALIDATION_ERROR', 'Invalid code or bill amount');
      return;
    }
    const customer = findCustomerByCodeOrPhone(db, cafeId, parsed.data.code);
    if (!customer) {
      apiError(res, 404, 'COUPON_NOT_FOUND', 'Customer pass not found');
      return;
    }
    const code = customer.coupon_code;
    const now = new Date().toISOString();
    const safeBill = Math.round(parsed.data.billAmount);
    db.prepare(`
      UPDATE customers
      SET stamps_count = stamps_count + 1,
          total_visits = total_visits + 1,
          total_spend = total_spend + ?,
          last_visit_at = ?
      WHERE id = ? AND cafe_id = ?
    `).run(safeBill, now, customer.id, cafeId);

    if (safeBill > 0) {
      db.prepare(`
        INSERT INTO redemptions (id, cafe_id, customer_id, coupon_code, bill_amount, stamp_added, redeemed_by, created_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?)
      `).run(newId('red'), cafeId, customer.id, `${code}-STAMP`, safeBill, req.session!.role, now);
    }
    res.json({ ok: true, customerName: customer.name, newStampCount: customer.stamps_count + 1, billAmount: safeBill });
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
        .prepare('SELECT stamp_card_enabled, stamp_target, stamp_reward FROM cafes WHERE id = ?')
        .get(cafeId) as { stamp_card_enabled: number; stamp_target: number; stamp_reward: string } | undefined;

      if (!cafe || cafe.stamp_card_enabled !== 1) {
        db.exec('ROLLBACK');
        apiError(res, 409, 'STAMP_CARD_DISABLED', 'Stamp card rewards are currently turned off for this cafe.');
        return;
      }

      const customer = findCustomerByCodeOrPhone(db, cafeId, parsed.data.code);
      if (!customer) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'COUPON_NOT_FOUND', 'Customer pass not found');
        return;
      }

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

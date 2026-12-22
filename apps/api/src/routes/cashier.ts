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

  router.get('/lookup/:code', (req, res) => {
    const cafeId = req.session!.cafeId!;
    const raw = req.params.code.trim().toUpperCase();
    // Accept QR URL payloads as well as raw coupon codes
    const code = raw.includes('CODE=') ? raw.split('CODE=')[1].split('&')[0] : raw.replace(/\s+/g, '');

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

    const customer = db
      .prepare('SELECT id, name, phone, coupon_code, coupon_redeemed_at, stamps_count, total_visits, created_at FROM customers WHERE cafe_id = ? AND coupon_code = ?')
      .get(cafeId, code) as
      | {
          id: string;
          name: string;
          phone: string;
          coupon_code: string;
          coupon_redeemed_at: string | null;
          stamps_count: number;
          total_visits: number;
          created_at: string;
        }
      | undefined;

    if (!customer) {
      apiError(res, 404, 'COUPON_NOT_FOUND', 'Coupon code not found for this business. Check the code and try again.');
      return;
    }

    const ageDays = Math.floor((Date.now() - new Date(customer.created_at).getTime()) / (86400 * 1000));
    const validDays = cafe?.offer_valid_days || 30;
    const isExpired = !customer.coupon_redeemed_at && ageDays > validDays;

    res.json({
      coupon: {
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
        stampTarget: cafe?.stamp_target || 5,
        stampReward: cafe?.stamp_reward || 'Free reward',
        stampCardEnabled: cafe?.stamp_card_enabled === 1,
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

    const rawCode = parsed.data.code.toUpperCase();
    const code = rawCode.includes('CODE=')
      ? rawCode.split('CODE=')[1].split('&')[0].trim()
      : rawCode.replace(/\s+/g, '');
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      const cafe = db
        .prepare('SELECT offer_discount_type, offer_discount_value, offer_min_bill, offer_valid_days FROM cafes WHERE id = ?')
        .get(cafeId) as
        | { offer_discount_type: string; offer_discount_value: number; offer_min_bill: number; offer_valid_days: number }
        | undefined;

      const customer = db
        .prepare('SELECT id, name, coupon_code, coupon_redeemed_at, stamps_count, created_at FROM customers WHERE cafe_id = ? AND coupon_code = ?')
        .get(cafeId, code) as
        | { id: string; name: string; coupon_code: string; coupon_redeemed_at: string | null; stamps_count: number; created_at: string }
        | undefined;

      if (!customer) {
        db.exec('ROLLBACK');
        apiError(res, 404, 'COUPON_NOT_FOUND', 'Coupon code not found for this business');
        return;
      }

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
    const rawCode = parsed.data.code.toUpperCase();
    const code = rawCode.includes('CODE=')
      ? rawCode.split('CODE=')[1].split('&')[0].trim()
      : rawCode.replace(/\s+/g, '');
    const customer = db
      .prepare('SELECT id, name, stamps_count FROM customers WHERE cafe_id = ? AND coupon_code = ?')
      .get(cafeId, code) as { id: string; name: string; stamps_count: number } | undefined;
    if (!customer) {
      apiError(res, 404, 'COUPON_NOT_FOUND', 'Customer pass not found');
      return;
    }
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

  return router;
}

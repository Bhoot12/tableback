import crypto from 'node:crypto';
import type { AppDb } from '../db/client.js';
import { TOPUP_PACKS, type PlanTier, type TopUpPackId } from '../services/plans.js';
import { newId } from '../lib/crypto.js';

export function verifyRazorpaySignature(payload: string, signature: string, secret: string): boolean {
  if (!payload || !signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  try {
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function generateInvoiceNumber(db: AppDb): string {
  const now = new Date();
  const ym = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const count = (db.prepare('SELECT COUNT(*) as cnt FROM payments').get() as { cnt: number }).cnt;
  return `TB-${ym}-${String(count + 101).padStart(4, '0')}`;
}

export async function createRazorpayOrder(amountInr: number, receipt: string): Promise<{
  mode: 'live' | 'sandbox';
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const amountPaise = amountInr * 100;

  if (keyId && keySecret && !keyId.startsWith('rzp_test_sandbox')) {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt }),
    });
    if (res.ok) {
      const data = (await res.json()) as { id: string };
      return { mode: 'live', orderId: data.id, amountPaise, currency: 'INR', keyId };
    }
  }

  return {
    mode: 'sandbox',
    orderId: `order_sandbox_${crypto.randomBytes(6).toString('hex')}`,
    amountPaise,
    currency: 'INR',
    keyId: keyId || 'rzp_test_sandbox_tableback',
  };
}

/**
 * Atomically approves a pending payment (UPI UTR or Razorpay capture),
 * extends plan_expires_at, upgrades plan_tier or adds top-up bonus, and marks PAID.
 */
export function finalizeApprovedPayment(
  db: AppDb,
  paymentId: string,
  options: { actorRole: string; adminNote?: string; razorpayPaymentId?: string; now?: Date }
): { ok: boolean; error?: string; payment?: Record<string, unknown> } {
  const now = options.now || new Date();
  db.exec('BEGIN IMMEDIATE');
  try {
    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as
      | {
          id: string;
          cafe_id: string;
          kind: 'plan' | 'topup';
          plan_tier: PlanTier | null;
          months: number;
          topup_pack: TopUpPackId | null;
          status: string;
        }
      | undefined;

    if (!payment) {
      db.exec('ROLLBACK');
      return { ok: false, error: 'Payment not found' };
    }
    if (payment.status === 'PAID') {
      db.exec('COMMIT');
      return { ok: true, payment: payment as unknown as Record<string, unknown> };
    }

    const cafe = db.prepare('SELECT id, plan_expires_at FROM cafes WHERE id = ?').get(payment.cafe_id) as
      | { id: string; plan_expires_at: string }
      | undefined;
    if (!cafe) {
      db.exec('ROLLBACK');
      return { ok: false, error: 'Cafe not found' };
    }

    if (payment.kind === 'plan' && payment.plan_tier) {
      const currentExpiryMs = new Date(cafe.plan_expires_at).getTime();
      const baseMs = Math.max(currentExpiryMs, now.getTime());
      const newExpiry = new Date(baseMs + payment.months * 30 * 86400 * 1000).toISOString();
      db.prepare(`
        UPDATE cafes
        SET plan_tier = ?, plan_status = 'active', plan_expires_at = ?, billing_cycle_start = ?
        WHERE id = ?
      `).run(payment.plan_tier, newExpiry, now.toISOString(), payment.cafe_id);
    } else if (payment.kind === 'topup' && payment.topup_pack) {
      const pack = TOPUP_PACKS[payment.topup_pack];
      if (pack) {
        const col = pack.channel === 'whatsapp' ? 'wa_topup' : pack.channel === 'sms' ? 'sms_topup' : 'email_topup';
        db.prepare(`UPDATE cafe_quotas SET ${col} = ${col} + ?, updated_at = ? WHERE cafe_id = ?`).run(
          pack.amount,
          now.toISOString(),
          payment.cafe_id
        );
      }
    }

    db.prepare(`
      UPDATE payments
      SET status = 'PAID',
          verified_at = ?,
          admin_note = COALESCE(?, admin_note),
          razorpay_payment_id = COALESCE(?, razorpay_payment_id)
      WHERE id = ?
    `).run(now.toISOString(), options.adminNote || null, options.razorpayPaymentId || null, paymentId);

    db.prepare(`
      INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at)
      VALUES (?, ?, ?, 'PAYMENT_APPROVED', ?, ?)
    `).run(newId('aud'), payment.cafe_id, options.actorRole, JSON.stringify({ paymentId }), now.toISOString());

    const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as Record<string, unknown>;
    db.exec('COMMIT');
    return { ok: true, payment: updated };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }
}

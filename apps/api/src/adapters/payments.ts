import crypto from 'node:crypto';
import type { AppDb } from '../db/client.js';
import { TOPUP_PACKS, type PlanTier, type TopUpPackId } from '../services/plans.js';
import { addTopUpCredits, refillTenantQuotaForPlan } from '../services/creditGate.js';
import { newId } from '../lib/crypto.js';

export function verifyRazorpaySignature(payload: string | Buffer, signature: string, secret: string): boolean {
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
  ok: boolean;
  mode: 'live' | 'unconfigured' | 'error';
  orderId?: string;
  amountPaise: number;
  currency: string;
  keyId?: string;
  httpStatus?: number;
  error?: string;
}> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const amountPaise = Math.round(amountInr * 100);

  if (!keyId || !keySecret) {
    return {
      ok: false,
      mode: 'unconfigured',
      amountPaise,
      currency: 'INR',
      error: 'Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured. Use manual UPI fallback.',
    };
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt }),
      signal: AbortSignal.timeout(10_000),
    });

    const rawText = await res.text();
    let data: { id?: string; error?: { description?: string } } = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = {};
    }

    if (!res.ok || !data.id) {
      return {
        ok: false,
        mode: 'error',
        amountPaise,
        currency: 'INR',
        httpStatus: res.status,
        error: data.error?.description || `Razorpay order creation failed (HTTP ${res.status})`,
      };
    }

    return { ok: true, mode: 'live', orderId: data.id, amountPaise, currency: 'INR', keyId };
  } catch (err) {
    return {
      ok: false,
      mode: 'error',
      amountPaise,
      currency: 'INR',
      error: err instanceof Error ? err.message : 'Razorpay network error',
    };
  }
}

/**
 * Atomically approves a pending payment (UPI UTR or Razorpay capture):
 * - Idempotent on payment status AND provider_payment_id (never double-credits).
 * - Extends plan_expires_at, creates subscription record, refills tenant_quotas from DB plan_configs,
 *   updates legacy cafe_quotas topups, and logs to audit_logs.
 */
export function finalizeApprovedPayment(
  db: AppDb,
  paymentId: string,
  options: {
    actorRole: string;
    expectedCafeId?: string;
    adminNote?: string;
    razorpayPaymentId?: string;
    now?: Date;
  }
): { ok: boolean; alreadyPaid?: boolean; error?: string; payment?: Record<string, unknown> } {
  const now = options.now || new Date();
  const ts = now.toISOString();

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
          amount_inr: number;
          method: string;
          utr_number: string | null;
          status: string;
        }
      | undefined;

    if (!payment) {
      db.exec('ROLLBACK');
      return { ok: false, error: 'Payment not found' };
    }
    if (options.expectedCafeId && payment.cafe_id !== options.expectedCafeId) {
      db.exec('ROLLBACK');
      return { ok: false, error: 'Payment does not belong to this cafe' };
    }
    if (payment.status === 'PAID') {
      db.exec('COMMIT');
      return { ok: true, alreadyPaid: true, payment: payment as unknown as Record<string, unknown> };
    }

    // Check duplicate provider_payment_id in subscriptions
    if (options.razorpayPaymentId) {
      const dupSub = db
        .prepare('SELECT id FROM subscriptions WHERE provider_payment_id = ?')
        .get(options.razorpayPaymentId);
      if (dupSub) {
        db.exec('COMMIT');
        return { ok: true, alreadyPaid: true, payment: payment as unknown as Record<string, unknown> };
      }
    }

    const cafe = db
      .prepare('SELECT id, plan_expires_at FROM cafes WHERE id = ?')
      .get(payment.cafe_id) as { id: string; plan_expires_at: string } | undefined;
    if (!cafe) {
      db.exec('ROLLBACK');
      return { ok: false, error: 'Cafe not found' };
    }

    let newExpiryIso: string | null = null;
    if (payment.kind === 'plan' && payment.plan_tier) {
      const currentExpiryMs = new Date(cafe.plan_expires_at).getTime();
      const baseMs = Math.max(currentExpiryMs, now.getTime());
      newExpiryIso = new Date(baseMs + payment.months * 30 * 86400 * 1000).toISOString();

      db.prepare(
        `UPDATE cafes
         SET plan_tier = ?, plan_status = 'active', plan_expires_at = ?, billing_cycle_start = ?
         WHERE id = ?`
      ).run(payment.plan_tier, newExpiryIso, ts, payment.cafe_id);

      db.prepare(
        `INSERT INTO subscriptions (id, cafe_id, plan_tier, amount_inr, provider, provider_payment_id, utr_number, status, starts_at, ends_at, approved_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`
      ).run(
        newId('sub'),
        payment.cafe_id,
        payment.plan_tier,
        payment.amount_inr,
        payment.method === 'razorpay' ? 'razorpay' : 'upi_manual',
        options.razorpayPaymentId || null,
        payment.utr_number || null,
        ts,
        newExpiryIso,
        options.actorRole,
        ts
      );
    } else if (payment.kind === 'topup' && payment.topup_pack) {
      const pack = TOPUP_PACKS[payment.topup_pack];
      if (pack) {
        db.prepare('UPDATE cafe_quotas SET wa_topup = wa_topup + ?, updated_at = ? WHERE cafe_id = ?').run(
          pack.amount,
          ts,
          payment.cafe_id
        );
      }
    }

    db.prepare(
      `UPDATE payments
       SET status = 'PAID',
           verified_at = ?,
           admin_note = COALESCE(?, admin_note),
           razorpay_payment_id = COALESCE(?, razorpay_payment_id)
       WHERE id = ?`
    ).run(ts, options.adminNote || null, options.razorpayPaymentId || null, paymentId);

    db.prepare(
      `INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at)
       VALUES (?, ?, ?, 'PAYMENT_APPROVED', ?, ?)`
    ).run(
      newId('aud'),
      payment.cafe_id,
      options.actorRole,
      JSON.stringify({ paymentId, kind: payment.kind, planTier: payment.plan_tier, topupPack: payment.topup_pack }),
      ts
    );

    // Clear quota-exhaustion lock on plan activation
    if (payment.kind === 'plan' && payment.plan_tier) {
      db.prepare(
        `UPDATE cafes
         SET wa_api_locked = CASE WHEN wa_api_lock_reason LIKE '%limit%' OR wa_api_lock_reason LIKE '%quota%' THEN 0 ELSE wa_api_locked END,
             wa_api_lock_reason = CASE WHEN wa_api_lock_reason LIKE '%limit%' OR wa_api_lock_reason LIKE '%quota%' THEN NULL ELSE wa_api_lock_reason END
         WHERE id = ?`
      ).run(payment.cafe_id);
    }

    const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as Record<string, unknown>;
    db.exec('COMMIT');

    // Refill prepaid tenant_quotas & write credit_ledger outside the inner transaction
    if (payment.kind === 'plan' && payment.plan_tier) {
      refillTenantQuotaForPlan(db, payment.cafe_id, payment.plan_tier, `Plan ${payment.plan_tier} activated`, paymentId, now);
    } else if (payment.kind === 'topup' && payment.topup_pack) {
      const pack = TOPUP_PACKS[payment.topup_pack];
      if (pack) {
        addTopUpCredits(db, payment.cafe_id, pack.creditChannel, pack.amount, `Top-up ${pack.label}`, paymentId, now);
      }
    }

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

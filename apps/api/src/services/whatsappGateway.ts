import type { AppDb } from '../db/client.js';
import { newId } from '../lib/crypto.js';
import { isGloballySuppressed } from '../lib/suppression.js';
import { sendWhatsAppMessage, type WaTemplateCategory } from '../adapters/whatsapp.js';
import { deductCreditAtomic, refundCreditAtomic, type CreditGateResult } from './creditGate.js';
import type { CreditChannel } from './plans.js';

export interface GuardedWhatsAppInput {
  cafeId: string;
  customerId?: string | null;
  campaignId?: string | null;
  automationType?: string | null;
  to: string;
  body: string;
  category: WaTemplateCategory;
  templateName?: string;
  bodyParams?: string[];
  headerImageUrl?: string | null;
  idempotencyKey?: string;
  skipRateLimit?: boolean;
  now?: Date;
}

export interface GuardedWhatsAppResult {
  ok: boolean;
  skippedDuplicate?: boolean;
  blocked?: boolean;
  gateCode?: CreditGateResult['code'];
  upgradeRequired?: boolean;
  status: string;
  adapter: string;
  providerMessageId?: string;
  httpStatus?: number;
  errorCode?: string;
  error?: string;
  balanceAfter?: number;
  refunded?: boolean;
  msgId?: string;
}

/**
 * Single enforced gateway for ALL outbound Meta WhatsApp Cloud API messages.
 * Guarantees:
 * 1. Idempotency check (never double-sends or double-charges on duplicate triggers).
 * 2. Atomic prepaid credit deduction + global kill-switch + daily cap + per-cafe lock + hourly velocity check.
 * 3. Routes via tenant's Meta-verified Embedded Signup number (if connected) or founder's master WABA.
 * 4. Full delivery/error audit logging in `message_logs`.
 * 5. Automatic compensating credit refund on any Meta failure / missing credential.
 */
export async function sendGuardedWhatsApp(
  db: AppDb,
  input: GuardedWhatsAppInput
): Promise<GuardedWhatsAppResult> {
  const now = input.now || new Date();
  const ts = now.toISOString();
  const creditChannel: CreditChannel = input.category === 'UTILITY' ? 'wa_utility' : 'wa_marketing';

  // 1. Idempotency guard
  if (input.idempotencyKey) {
    const dup = db
      .prepare('SELECT id FROM message_logs WHERE idempotency_key = ?')
      .get(input.idempotencyKey);
    if (dup) {
      return {
        ok: true,
        skippedDuplicate: true,
        status: 'SKIPPED_DUPLICATE',
        adapter: 'meta_cloud_gateway',
      };
    }
  }

  // 1b. Cross-tenant global STOP ALL suppression guard (composite PK vCurr + vPrev)
  if (input.automationType !== 'PHONE_OTP' && isGloballySuppressed(db, input.to)) {
    return {
      ok: false,
      blocked: true,
      status: 'GLOBALLY_SUPPRESSED',
      adapter: 'suppression_gate',
      errorCode: 'GLOBALLY_SUPPRESSED',
      error: 'Recipient opted out globally via STOP ALL.',
    };
  }

  const msgId = newId('msg');

  // 2. Atomic credit & restriction gate BEFORE calling Meta API
  const gate = deductCreditAtomic(db, {
    cafeId: input.cafeId,
    channel: creditChannel,
    amount: 1,
    reason: input.automationType || (input.category === 'UTILITY' ? 'WA Utility Receipt' : 'WA Campaign'),
    refId: msgId,
    recipient: input.to,
    body: input.body,
    skipRateLimit: input.skipRateLimit,
    now,
  });

  if (!gate.allowed) {
    return {
      ok: false,
      blocked: true,
      gateCode: gate.code,
      upgradeRequired: gate.upgradeRequired,
      status: gate.code || 'quota_exhausted',
      adapter: 'credit_gate',
      errorCode: gate.code,
      error: gate.message,
      balanceAfter: gate.balanceAfter,
    };
  }

  // 3. Load tenant channel config & dispatch through Meta Cloud API
  const channels = db
    .prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?')
    .get(input.cafeId) as Record<string, string | number | null> | undefined;

  const res = await sendWhatsAppMessage({
    channels,
    to: input.to,
    body: input.body,
    category: input.category,
    templateName: input.templateName,
    bodyParams: input.bodyParams,
    headerImageUrl: input.headerImageUrl,
  });

  // 4. Persist full audit trail in message_logs
  db.prepare(
    `INSERT INTO message_logs (
      id, cafe_id, customer_id, campaign_id, automation_type, channel, adapter,
      recipient, body, status, reason, provider_message_id, provider_http_status,
      provider_error_code, provider_error_detail, idempotency_key, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    msgId,
    input.cafeId,
    input.customerId || null,
    input.campaignId || null,
    input.automationType || null,
    creditChannel,
    res.adapter,
    input.to,
    input.body,
    res.status,
    res.error || null,
    res.providerMessageId || null,
    res.httpStatus || null,
    res.errorCode || null,
    res.rawError || res.error || null,
    input.idempotencyKey || null,
    ts
  );

  // 5. Flag expired tenant token cleanly & refund credit automatically on failure
  if (!res.ok) {
    if (res.tokenExpired && channels?.wa_mode && channels.wa_mode !== 'central') {
      db.prepare(
        "UPDATE cafe_channels SET wa_verification_status = 'error', wa_last_error = ?, updated_at = ? WHERE cafe_id = ?"
      ).run(res.error || 'Meta token expired — reconnect via Embedded Signup', ts, input.cafeId);
    }

    const balAfterRefund = refundCreditAtomic(db, {
      cafeId: input.cafeId,
      channel: creditChannel,
      amount: 1,
      reason: `Refund: ${res.errorCode || res.status} on ${input.automationType || 'WhatsApp send'}`,
      refId: msgId,
      now,
    });

    return {
      ok: false,
      status: res.status,
      adapter: res.adapter,
      httpStatus: res.httpStatus,
      errorCode: res.errorCode,
      error: res.error,
      balanceAfter: balAfterRefund,
      refunded: true,
      msgId,
    };
  }

  return {
    ok: true,
    status: res.status,
    adapter: res.adapter,
    providerMessageId: res.providerMessageId,
    httpStatus: res.httpStatus,
    balanceAfter: gate.balanceAfter,
    msgId,
  };
}

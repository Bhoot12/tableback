import { Router } from 'express';
import crypto from 'node:crypto';
import type { AppDb } from '../db/client.js';
import { getMetaWaEnv, verifyMetaSignature } from '../adapters/whatsapp.js';
import { finalizeApprovedPayment, verifyRazorpaySignature } from '../adapters/payments.js';
import { newId } from '../lib/crypto.js';
import { recordGlobalSuppression } from '../lib/suppression.js';
import { refundCreditAtomic } from '../services/creditGate.js';
import type { CreditChannel } from '../services/plans.js';

function recordWebhookEvent(
  db: AppDb,
  provider: 'meta' | 'razorpay',
  eventId: string,
  eventType: string,
  payloadJson: string,
  signatureValid: boolean
): boolean {
  const exists = db.prepare('SELECT id FROM webhook_events WHERE event_id = ?').get(eventId);
  if (exists) return false;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO webhook_events (id, provider, event_id, event_type, payload_json, signature_valid, processed_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(newId('wh'), provider, eventId, eventType, payloadJson.slice(0, 8000), signatureValid ? 1 : 0, now, now);
  return true;
}

export function createWebhooksRouter(db: AppDb): Router {
  const router = Router();

  // --- 1. META WHATSAPP WEBHOOK VERIFICATION (GET) ---
  router.get('/meta', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const { verifyToken } = getMetaWaEnv();

    if (!verifyToken) {
      res.status(503).json({ error: { code: 'MISSING_CREDENTIAL', message: 'META_WEBHOOK_VERIFY_TOKEN not configured' } });
      return;
    }

    if (mode === 'subscribe' && token === verifyToken) {
      res.status(200).send(String(challenge || ''));
      return;
    }
    res.status(403).send('Verification token mismatch');
  });

  // --- 2. META WHATSAPP MULTI-TENANT WEBHOOK (POST) ---
  // Routes delivery receipts, STOP opt-outs, phone quality alerts & account updates across hundreds of cafes.
  router.post('/meta', (req, res) => {
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const sig = req.headers['x-hub-signature-256'] as string | undefined;
    const valid = verifyMetaSignature(rawBody, sig);

    if (!valid) {
      res.status(401).json({ error: { code: 'INVALID_META_SIGNATURE', message: 'Invalid X-Hub-Signature-256 signature' } });
      return;
    }

    const rawText = rawBody.toString('utf8');
    let payload: {
      entry?: Array<{
        id?: string;
        changes?: Array<{
          field?: string;
          value?: {
            event?: string;
            display_phone_number?: string;
            current_limit?: string;
            quality_rating?: string;
            metadata?: { phone_number_id?: string; display_phone_number?: string };
            statuses?: Array<{
              id?: string;
              status?: string;
              recipient_id?: string;
              errors?: Array<{ code?: number; title?: string; message?: string }>;
            }>;
            messages?: Array<{
              id?: string;
              from?: string;
              text?: { body?: string };
            }>;
          };
        }>;
      }>;
    } = {};

    try {
      payload = JSON.parse(rawText);
    } catch {
      res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body' } });
      return;
    }

    const eventHash = `meta_${crypto.createHash('sha256').update(rawBody).digest('hex').slice(0, 24)}`;
    const isNew = recordWebhookEvent(db, 'meta', eventHash, 'whatsapp_webhook', rawText, true);
    if (!isNew) {
      res.status(200).json({ ok: true, duplicate: true });
      return;
    }

    const now = new Date().toISOString();
    let updatedStatuses = 0;
    let suppressedContacts = 0;
    let qualityUpdates = 0;

    for (const entry of payload.entry || []) {
      const wabaId = entry.id ? String(entry.id) : null;

      for (const change of entry.changes || []) {
        const val = change.value;
        if (!val) continue;

        const phoneNumberId = val.metadata?.phone_number_id ? String(val.metadata.phone_number_id) : null;

        // Resolve matching tenant cafe_id for multi-tenant routing
        let matchedCafeId: string | null = null;
        if (phoneNumberId) {
          const chRow = db
            .prepare('SELECT cafe_id FROM cafe_channels WHERE wa_phone_number_id = ? LIMIT 1')
            .get(phoneNumberId) as { cafe_id: string } | undefined;
          matchedCafeId = chRow?.cafe_id || null;
        }
        if (!matchedCafeId && wabaId) {
          const chRow = db
            .prepare('SELECT cafe_id FROM cafe_channels WHERE wa_waba_id = ? LIMIT 1')
            .get(wabaId) as { cafe_id: string } | undefined;
          matchedCafeId = chRow?.cafe_id || null;
        }

        // A. Phone Number Quality & Account Update events
        if (change.field === 'phone_number_quality_update' && matchedCafeId) {
          const newQuality = (val.event || val.quality_rating || 'UNKNOWN').toUpperCase();
          const mappedQuality = newQuality.includes('GREEN')
            ? 'GREEN'
            : newQuality.includes('YELLOW') || newQuality.includes('FLAGGED')
              ? 'YELLOW'
              : newQuality.includes('RED') || newQuality.includes('BANNED')
                ? 'RED'
                : newQuality;
          db.prepare(
            'UPDATE cafe_channels SET wa_quality_rating = ?, wa_last_health_check_at = ?, updated_at = ? WHERE cafe_id = ?'
          ).run(mappedQuality, now, now, matchedCafeId);
          db.prepare(
            "INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'meta_webhook', 'WA_QUALITY_UPDATE', ?, ?)"
          ).run(newId('aud'), matchedCafeId, JSON.stringify({ quality: mappedQuality, currentLimit: val.current_limit }), now);
          qualityUpdates++;
        }

        if (change.field === 'account_update' && matchedCafeId) {
          const evt = String(val.event || '').toUpperCase();
          const nextStatus =
            evt.includes('BAN') || evt.includes('DISABLE') || evt.includes('RESTRICT')
              ? 'restricted'
              : evt.includes('VERIF') || evt.includes('APPROV')
                ? 'verified'
                : null;
          if (nextStatus) {
            db.prepare(
              'UPDATE cafe_channels SET wa_verification_status = ?, updated_at = ? WHERE cafe_id = ?'
            ).run(nextStatus, now, matchedCafeId);
          }
          db.prepare(
            "INSERT INTO audit_logs (id, cafe_id, actor_role, action, details_json, created_at) VALUES (?, ?, 'meta_webhook', 'WA_ACCOUNT_UPDATE', ?, ?)"
          ).run(newId('aud'), matchedCafeId, JSON.stringify({ event: evt }), now);
        }

        // B. Delivery statuses: sent, delivered, read, failed (+ automated credit refund reversal!)
        for (const st of val.statuses || []) {
          if (!st.id || !st.status) continue;
          const mappedStatus = st.status.toUpperCase();
          const errObj = st.errors?.[0];
          db.prepare(
            `UPDATE message_logs
             SET status = ?,
                 provider_error_code = COALESCE(?, provider_error_code),
                 provider_error_detail = COALESCE(?, provider_error_detail)
             WHERE provider_message_id = ?`
          ).run(
            mappedStatus,
            errObj?.code ? String(errObj.code) : null,
            errObj ? `${errObj.title || ''}${errObj.message ? `: ${errObj.message}` : ''}`.trim() || null : null,
            st.id
          );
          if (mappedStatus === 'FAILED') {
            const logRow = db
              .prepare(
                `SELECT id, cafe_id, channel, COALESCE(credit_refunded, 0) as credit_refunded
                 FROM message_logs WHERE provider_message_id = ? LIMIT 1`
              )
              .get(st.id) as
              | { id: string; cafe_id: string; channel: string; credit_refunded: number }
              | undefined;
            if (
              logRow &&
              logRow.credit_refunded === 0 &&
              (logRow.channel === 'wa_marketing' || logRow.channel === 'wa_utility')
            ) {
              const upd = db
                .prepare('UPDATE message_logs SET credit_refunded = 1 WHERE id = ? AND COALESCE(credit_refunded, 0) = 0')
                .run(logRow.id);
              if (Number(upd.changes) > 0) {
                refundCreditAtomic(db, {
                  cafeId: logRow.cafe_id,
                  channel: logRow.channel as CreditChannel,
                  amount: 1,
                  reason: `Auto-refund: Meta webhook FAILED (${errObj?.code || 'delivery_failed'})`,
                  refId: logRow.id,
                });
              }
            }
          }
          updatedStatuses++;
        }

        // C. Auto-suppress on incoming STOP / STOP ALL / UNSUBSCRIBE message
        for (const msg of val.messages || []) {
          const text = (msg.text?.body || '').trim().toUpperCase().replace(/\s+/g, ' ');
          if (msg.from && (text === 'STOP ALL' || text === 'STOPALL')) {
            const phone10 = msg.from.replace(/\D/g, '').slice(-10);
            recordGlobalSuppression(db, phone10);
            const info = db
              .prepare(
                'UPDATE customers SET opt_in = 0, marketing_opt_in = 0, unsubscribed_at = ?, wa_suppressed_at = ? WHERE phone = ?'
              )
              .run(now, now, phone10);
            if (Number(info.changes) > 0) suppressedContacts += Number(info.changes);
          } else if (msg.from && (text === 'STOP' || text === 'UNSUBSCRIBE' || text === 'OPT OUT')) {
            const phone10 = msg.from.replace(/\D/g, '').slice(-10);
            const info = matchedCafeId
              ? db
                  .prepare(
                    'UPDATE customers SET opt_in = 0, marketing_opt_in = 0, unsubscribed_at = ?, wa_suppressed_at = ? WHERE cafe_id = ? AND phone = ?'
                  )
                  .run(now, now, matchedCafeId, phone10)
              : db
                  .prepare(
                    'UPDATE customers SET opt_in = 0, marketing_opt_in = 0, unsubscribed_at = ?, wa_suppressed_at = ? WHERE phone = ?'
                  )
                  .run(now, now, phone10);
            if (Number(info.changes) > 0) suppressedContacts += Number(info.changes);
          }
        }
      }
    }

    res.status(200).json({ ok: true, updatedStatuses, suppressedContacts, qualityUpdates });
  });

  // --- 3. RAZORPAY BILLING WEBHOOK (POST) ---
  router.post('/razorpay', (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!secret) {
      res.status(503).json({
        error: { code: 'MISSING_CREDENTIAL', message: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server.' },
      });
      return;
    }

    const signature = (req.headers['x-razorpay-signature'] as string) || '';
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body || {});

    if (!verifyRazorpaySignature(rawBody, signature, secret)) {
      res.status(401).json({ error: { code: 'INVALID_WEBHOOK_SIGNATURE', message: 'Invalid X-Razorpay-Signature HMAC' } });
      return;
    }

    let payload: {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
    } = {};
    try {
      payload = JSON.parse(rawBody);
    } catch {
      res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body' } });
      return;
    }

    const orderId = payload?.payload?.payment?.entity?.order_id;
    const payId = payload?.payload?.payment?.entity?.id;
    const eventKey = `rzp_${payId || ''}_${payload.event || 'event'}`;

    const isNew = recordWebhookEvent(db, 'razorpay', eventKey, payload.event || 'webhook', rawBody, true);
    if (!isNew) {
      res.status(200).json({ ok: true, duplicate: true });
      return;
    }

    let approved = false;
    if (orderId) {
      const row = db.prepare('SELECT id FROM payments WHERE razorpay_order_id = ?').get(orderId) as { id: string } | undefined;
      if (row) {
        const result = finalizeApprovedPayment(db, row.id, {
          actorRole: 'razorpay_webhook',
          razorpayPaymentId: payId,
        });
        approved = result.ok;
      }
    }

    db.prepare(
      "INSERT INTO audit_logs (id, actor_role, action, details_json, created_at) VALUES (?, 'razorpay_webhook', ?, ?, ?)"
    ).run(newId('aud'), payload.event || 'webhook', rawBody.slice(0, 500), new Date().toISOString());

    res.status(200).json({ ok: true, approved });
  });

  return router;
}

import crypto from 'node:crypto';
import { normalizeIndianMobile10 } from '../services/sms/types.js';
import { decryptSecret } from '../lib/crypto.js';

export type WaTemplateCategory = 'UTILITY' | 'MARKETING';

export interface SendResult {
  ok: boolean;
  adapter: string;
  category?: WaTemplateCategory;
  status: 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' | 'MISSING_CREDENTIAL';
  providerMessageId?: string;
  httpStatus?: number;
  errorCode?: string;
  error?: string;
  rawError?: string;
}

const PROMO_KEYWORDS_REGEX = /\b(off|discount|coupon|sale|deal|offer|flat\s*₹|%\s*off|free\s+item|buy\s*1\s*get\s*1|promo|festival|diwali|holi)\b/i;
const META_TIMEOUT_MS = 10_000;

export function getMetaWaEnv() {
  const token = process.env.META_WA_TOKEN?.trim() || null;
  const phoneNumberId = process.env.META_PHONE_NUMBER_ID?.trim() || null;
  const wabaId = process.env.META_WABA_ID?.trim() || null;
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN?.trim() || null;
  const appSecret = process.env.META_APP_SECRET?.trim() || null;
  const graphVersion = (process.env.META_GRAPH_VERSION || 'v21.0').trim();

  const missing: string[] = [];
  if (!token) missing.push('META_WA_TOKEN');
  if (!phoneNumberId) missing.push('META_PHONE_NUMBER_ID');

  return { token, phoneNumberId, wabaId, verifyToken, appSecret, graphVersion, missing };
}

/**
 * Verifies Meta X-Hub-Signature-256 header against the raw request body using HMAC-SHA256.
 */
export function verifyMetaSignature(rawBody: string | Buffer, signatureHeader: string | undefined): boolean {
  const { appSecret } = getMetaWaEnv();
  if (!appSecret || !signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const providedHex = signatureHeader.slice(7).trim();
  const expectedHex = crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  try {
    const a = Buffer.from(expectedHex, 'hex');
    const b = Buffer.from(providedHex, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Direct Meta WhatsApp Cloud API send using master server credentials.
 * Strictly separates UTILITY (receipts) from MARKETING (birthday/festival promos).
 */
export async function sendWhatsAppMessage(input: {
  channels?: Record<string, string | null>;
  to: string;
  body: string;
  category?: WaTemplateCategory;
  templateName?: string;
  languageCode?: string;
  bodyParams?: string[];
}): Promise<SendResult> {
  const category: WaTemplateCategory = input.category || 'MARKETING';

  // Enforce strict Meta category rule: never mix promo copy into UTILITY template payloads
  if (category === 'UTILITY' && PROMO_KEYWORDS_REGEX.test(input.body)) {
    return {
      ok: false,
      adapter: 'meta_cloud',
      category,
      status: 'FAILED',
      errorCode: 'UTILITY_PROMO_REJECTED',
      error: 'Promotional discount copy cannot be sent inside a UTILITY template. Use MARKETING category instead.',
    };
  }

  // Option B: prefer dedicated per-cafe Meta WhatsApp sender only when explicitly enabled
  const waMode = input.channels?.wa_mode || 'central';
  const dedicatedToken = decryptSecret(input.channels?.wa_token_enc);
  const dedicatedPhoneId = input.channels?.wa_phone_number_id?.trim() || null;
  const useDedicated = Boolean(
    (waMode === 'dedicated' || waMode === 'meta_api') && dedicatedToken && dedicatedPhoneId
  );

  const env = getMetaWaEnv();
  const activeToken = useDedicated ? dedicatedToken : env.token;
  const activePhoneId = useDedicated ? dedicatedPhoneId : env.phoneNumberId;

  if (!activeToken || !activePhoneId) {
    return {
      ok: false,
      adapter: useDedicated ? 'meta_cloud_dedicated' : 'meta_cloud',
      category,
      status: 'MISSING_CREDENTIAL',
      errorCode: 'MISSING_CREDENTIAL',
      error: `WhatsApp Cloud API not configured — missing env var(s): ${env.missing.join(', ')}`,
    };
  }

  const mobile10 = normalizeIndianMobile10(input.to);
  if (!mobile10) {
    return {
      ok: false,
      adapter: 'meta_cloud',
      category,
      status: 'FAILED',
      errorCode: 'INVALID_INDIAN_MOBILE',
      error: 'Invalid Indian mobile number (must be 10 digits starting with 6–9).',
    };
  }

  const waPhone = `91${mobile10}`;
  const templateName =
    input.templateName ||
    (category === 'UTILITY'
      ? process.env.META_WA_UTILITY_TEMPLATE || 'qr_claim_receipt'
      : process.env.META_WA_MARKETING_TEMPLATE || 'cafe_promo_offer');

  const payload = {
    messaging_product: 'whatsapp',
    to: waPhone,
    type: 'template',
    template: {
      name: templateName,
      language: { code: input.languageCode || 'en' },
      components:
        input.bodyParams && input.bodyParams.length > 0
          ? [
              {
                type: 'body',
                parameters: input.bodyParams.map((text) => ({ type: 'text', text: String(text) })),
              },
            ]
          : undefined,
    },
  };

  try {
    const res = await fetch(`https://graph.facebook.com/${env.graphVersion}/${activePhoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${activeToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(META_TIMEOUT_MS),
    });

    const rawText = await res.text();
    let data: {
      messages?: Array<{ id?: string }>;
      error?: { message?: string; code?: number; error_subcode?: number; type?: string };
    } = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = {};
    }

    if (!res.ok) {
      return {
        ok: false,
        adapter: 'meta_cloud',
        category,
        status: 'FAILED',
        httpStatus: res.status,
        errorCode: data.error?.code ? String(data.error.code) : `HTTP_${res.status}`,
        error: data.error?.message || `Meta WhatsApp API error (HTTP ${res.status})`,
        rawError: rawText.slice(0, 600),
      };
    }

    return {
      ok: true,
      adapter: 'meta_cloud',
      category,
      status: 'SENT',
      httpStatus: res.status,
      providerMessageId: data.messages?.[0]?.id,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Meta WhatsApp network error';
    return {
      ok: false,
      adapter: 'meta_cloud',
      category,
      status: 'FAILED',
      errorCode: 'NETWORK_ERROR',
      error: msg,
      rawError: msg,
    };
  }
}

export async function checkWhatsAppHealth(): Promise<{
  status: 'PASS' | 'FAIL' | 'MISSING_CREDENTIAL';
  graphVersion: string;
  phoneNumberId: string | null;
  wabaIdConfigured: boolean;
  webhookVerifyTokenConfigured: boolean;
  appSecretConfigured: boolean;
  httpStatus?: number;
  message: string;
}> {
  const env = getMetaWaEnv();
  if (env.missing.length > 0) {
    return {
      status: 'MISSING_CREDENTIAL',
      graphVersion: env.graphVersion,
      phoneNumberId: env.phoneNumberId,
      wabaIdConfigured: Boolean(env.wabaId),
      webhookVerifyTokenConfigured: Boolean(env.verifyToken),
      appSecretConfigured: Boolean(env.appSecret),
      message: `Missing env var(s): ${env.missing.join(', ')}`,
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${env.graphVersion}/${env.phoneNumberId}?fields=verified_name,display_phone_number,quality_rating`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${env.token}` },
        signal: AbortSignal.timeout(META_TIMEOUT_MS),
      }
    );
    const raw = await res.text();
    let data: { verified_name?: string; display_phone_number?: string; quality_rating?: string; error?: { message?: string } } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
    if (!res.ok) {
      return {
        status: 'FAIL',
        graphVersion: env.graphVersion,
        phoneNumberId: env.phoneNumberId,
        wabaIdConfigured: Boolean(env.wabaId),
        webhookVerifyTokenConfigured: Boolean(env.verifyToken),
        appSecretConfigured: Boolean(env.appSecret),
        httpStatus: res.status,
        message: data.error?.message || `Meta Graph API returned HTTP ${res.status}`,
      };
    }
    return {
      status: 'PASS',
      graphVersion: env.graphVersion,
      phoneNumberId: env.phoneNumberId,
      wabaIdConfigured: Boolean(env.wabaId),
      webhookVerifyTokenConfigured: Boolean(env.verifyToken),
      appSecretConfigured: Boolean(env.appSecret),
      httpStatus: res.status,
      message: `Verified: ${data.verified_name || 'WABA'} (${data.display_phone_number || 'active'}, quality: ${data.quality_rating || 'n/a'})`,
    };
  } catch (err) {
    return {
      status: 'FAIL',
      graphVersion: env.graphVersion,
      phoneNumberId: env.phoneNumberId,
      wabaIdConfigured: Boolean(env.wabaId),
      webhookVerifyTokenConfigured: Boolean(env.verifyToken),
      appSecretConfigured: Boolean(env.appSecret),
      message: err instanceof Error ? err.message : 'Meta WhatsApp health check failed',
    };
  }
}

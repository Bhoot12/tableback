import crypto from 'node:crypto';
import { normalizeIndianMobile10 } from '../lib/phone.js';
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
  tokenExpired?: boolean;
  billingIssue?: boolean;
  rateLimited?: boolean;
}

const PROMO_KEYWORDS_REGEX = /\b(off|discount|coupon|sale|deal|offer|flat\s*₹|%\s*off|free\s+item|buy\s*1\s*get\s*1|promo|festival|diwali|holi)\b/i;
const META_TIMEOUT_MS = 10_000;

export function getMetaWaEnv() {
  const appId = process.env.META_APP_ID?.trim() || null;
  const appSecret = process.env.META_APP_SECRET?.trim() || null;
  const configId = process.env.META_CONFIG_ID?.trim() || null;
  const token = process.env.META_WA_TOKEN?.trim() || null;
  const systemUserToken = process.env.META_SYSTEM_USER_TOKEN?.trim() || null;
  const phoneNumberId = process.env.META_PHONE_NUMBER_ID?.trim() || null;
  const wabaId = process.env.META_WABA_ID?.trim() || null;
  const creditLineId = process.env.META_CREDIT_LINE_ID?.trim() || null;
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN?.trim() || null;
  const graphVersion = (process.env.META_GRAPH_VERSION || 'v21.0').trim();
  const utilityTemplate = (process.env.META_WA_UTILITY_TEMPLATE || 'qr_claim_receipt').trim();
  const marketingTemplate = (process.env.META_WA_MARKETING_TEMPLATE || 'cafe_promo_offer').trim();
  const otpTemplate = (process.env.META_WA_OTP_TEMPLATE || utilityTemplate).trim();

  const missing: string[] = [];
  if (!token && !systemUserToken) missing.push('META_WA_TOKEN');
  if (!phoneNumberId) missing.push('META_PHONE_NUMBER_ID');

  return {
    appId,
    appSecret,
    configId,
    token: token || systemUserToken,
    systemUserToken,
    phoneNumberId,
    wabaId,
    creditLineId,
    verifyToken,
    graphVersion,
    utilityTemplate,
    marketingTemplate,
    otpTemplate,
    missing,
  };
}

/**
 * Safe public configuration for Meta Embedded Signup JS SDK (never leaks secrets!).
 */
export function getEmbeddedSignupPublicConfig() {
  const env = getMetaWaEnv();
  return {
    enabled: Boolean(env.appId && env.configId && env.appSecret),
    appId: env.appId,
    configId: env.configId,
    graphVersion: env.graphVersion,
    creditLineEnabled: Boolean(env.creditLineId),
  };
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
 * Server-to-server OAuth code exchange for Meta Embedded Signup (Tech Provider flow).
 */
export async function exchangeEmbeddedSignupCode(code: string): Promise<{
  ok: boolean;
  accessToken?: string;
  error?: string;
  httpStatus?: number;
}> {
  const env = getMetaWaEnv();
  if (!env.appId || !env.appSecret) {
    return {
      ok: false,
      error: 'Meta Tech Provider credentials missing on server (META_APP_ID / META_APP_SECRET).',
    };
  }
  try {
    const url = new URL(`https://graph.facebook.com/${env.graphVersion}/oauth/access_token`);
    url.searchParams.set('client_id', env.appId);
    url.searchParams.set('client_secret', env.appSecret);
    url.searchParams.set('code', code);

    const res = await fetch(url.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(META_TIMEOUT_MS),
    });
    const raw = await res.text();
    let data: { access_token?: string; error?: { message?: string } } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
    if (!res.ok || !data.access_token) {
      return {
        ok: false,
        httpStatus: res.status,
        error: data.error?.message || `Meta OAuth exchange failed (HTTP ${res.status})`,
      };
    }
    return { ok: true, accessToken: data.access_token, httpStatus: res.status };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Meta OAuth network error' };
  }
}

/**
 * Fetches verified phone metadata from Meta Graph API for a connected cafe number.
 */
export async function fetchMetaPhoneMetadata(
  phoneNumberId: string,
  token: string
): Promise<{
  ok: boolean;
  verifiedName?: string;
  displayPhoneNumber?: string;
  qualityRating?: string;
  codeVerificationStatus?: string;
  nameStatus?: string;
  httpStatus?: number;
  error?: string;
}> {
  const env = getMetaWaEnv();
  try {
    const res = await fetch(
      `https://graph.facebook.com/${env.graphVersion}/${encodeURIComponent(phoneNumberId)}?fields=verified_name,display_phone_number,quality_rating,code_verification_status,name_status`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(META_TIMEOUT_MS),
      }
    );
    const raw = await res.text();
    let data: {
      verified_name?: string;
      display_phone_number?: string;
      quality_rating?: string;
      code_verification_status?: string;
      name_status?: string;
      error?: { message?: string };
    } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
    if (!res.ok) {
      return {
        ok: false,
        httpStatus: res.status,
        error: data.error?.message || `Meta phone lookup failed (HTTP ${res.status})`,
      };
    }
    return {
      ok: true,
      httpStatus: res.status,
      verifiedName: data.verified_name,
      displayPhoneNumber: data.display_phone_number,
      qualityRating: data.quality_rating || 'UNKNOWN',
      codeVerificationStatus: data.code_verification_status,
      nameStatus: data.name_status,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Meta metadata fetch error' };
  }
}

/**
 * Subscribes TableBack's Meta App webhooks to a tenant's WABA so delivery & STOP events route automatically.
 */
export async function subscribeAppToWaba(
  wabaId: string,
  token: string
): Promise<{ ok: boolean; error?: string; httpStatus?: number }> {
  const env = getMetaWaEnv();
  try {
    const res = await fetch(
      `https://graph.facebook.com/${env.graphVersion}/${encodeURIComponent(wabaId)}/subscribed_apps`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(META_TIMEOUT_MS),
      }
    );
    const raw = await res.text();
    let data: { success?: boolean; error?: { message?: string } } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
    if (!res.ok || !data.success) {
      return {
        ok: false,
        httpStatus: res.status,
        error: data.error?.message || `WABA webhook subscribe failed (HTTP ${res.status})`,
      };
    }
    return { ok: true, httpStatus: res.status };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'WABA subscribe network error' };
  }
}

/**
 * Registers a newly verified cafe phone number on Meta Cloud API (with 2-step PIN).
 */
export async function registerMetaPhoneNumber(
  phoneNumberId: string,
  token: string,
  pin = '123456'
): Promise<{ ok: boolean; error?: string; httpStatus?: number }> {
  const env = getMetaWaEnv();
  try {
    const res = await fetch(
      `https://graph.facebook.com/${env.graphVersion}/${encodeURIComponent(phoneNumberId)}/register`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messaging_product: 'whatsapp', pin }),
        signal: AbortSignal.timeout(META_TIMEOUT_MS),
      }
    );
    const raw = await res.text();
    let data: { success?: boolean; error?: { message?: string } } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
    if (!res.ok) {
      return {
        ok: false,
        httpStatus: res.status,
        error: data.error?.message || `Phone registration failed (HTTP ${res.status})`,
      };
    }
    return { ok: true, httpStatus: res.status };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Phone register network error' };
  }
}

/**
 * Attaches founder's Meta Extended Credit Line (Solution Partner / Multi-Partner) to a client WABA
 * so TableBack pays Meta centrally in INR while enforcing strict tenant quotas inside the app.
 */
export async function attachMetaCreditLine(
  wabaId: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string; httpStatus?: number }> {
  const env = getMetaWaEnv();
  const billingToken = env.systemUserToken || env.token;
  if (!env.creditLineId || !billingToken) {
    return {
      ok: false,
      skipped: true,
      error: 'META_CREDIT_LINE_ID not configured — tenant billing must be attached in Meta Business Suite or via a Solution Partner.',
    };
  }
  try {
    const url = new URL(
      `https://graph.facebook.com/${env.graphVersion}/${encodeURIComponent(env.creditLineId)}/whatsapp_credit_sharing_and_attach`
    );
    url.searchParams.set('waba_currency', 'INR');
    url.searchParams.set('waba_id', wabaId);

    const res = await fetch(url.toString(), {
      method: 'POST',
      headers: { Authorization: `Bearer ${billingToken}` },
      signal: AbortSignal.timeout(META_TIMEOUT_MS),
    });
    const raw = await res.text();
    let data: { allocation_config_id?: string; error?: { message?: string } } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
    if (!res.ok) {
      return {
        ok: false,
        httpStatus: res.status,
        error: data.error?.message || `Credit line attach failed (HTTP ${res.status})`,
      };
    }
    return { ok: true, httpStatus: res.status };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Credit line network error' };
  }
}

/**
 * Direct Meta WhatsApp Cloud API send supporting:
 * - 'central': founder's master WABA credentials
 * - 'embedded_signup' / 'dedicated': tenant's Meta-verified Phone Number ID with encrypted token or shared System User token
 * Strictly separates UTILITY (receipts/OTPs) from MARKETING (campaigns/birthdays/festivals).
 */
export async function sendWhatsAppMessage(input: {
  channels?: Record<string, string | number | null | undefined>;
  to: string;
  body: string;
  category?: WaTemplateCategory;
  templateName?: string;
  languageCode?: string;
  bodyParams?: string[];
  headerImageUrl?: string | null;
}): Promise<SendResult> {
  const category: WaTemplateCategory = input.category || 'MARKETING';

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

  const env = getMetaWaEnv();
  const waMode = String(input.channels?.wa_mode || 'central');
  const dedicatedToken = decryptSecret(
    typeof input.channels?.wa_token_enc === 'string' ? input.channels.wa_token_enc : null
  );
  const dedicatedPhoneId =
    typeof input.channels?.wa_phone_number_id === 'string' ? input.channels.wa_phone_number_id.trim() : null;

  const isTenantSender =
    (waMode === 'embedded_signup' || waMode === 'dedicated' || waMode === 'meta_api') && Boolean(dedicatedPhoneId);
  const activeToken = isTenantSender ? dedicatedToken || env.systemUserToken || env.token : env.token;
  const activePhoneId = isTenantSender ? dedicatedPhoneId : env.phoneNumberId;
  const adapterLabel = isTenantSender ? `meta_cloud_${waMode}` : 'meta_cloud_central';

  if (!activeToken || !activePhoneId) {
    return {
      ok: false,
      adapter: adapterLabel,
      category,
      status: 'MISSING_CREDENTIAL',
      errorCode: 'MISSING_CREDENTIAL',
      error: `Meta WhatsApp Cloud API not configured — missing env var(s): ${env.missing.join(', ') || 'META_WA_TOKEN, META_PHONE_NUMBER_ID'}`,
    };
  }

  const mobile10 = normalizeIndianMobile10(input.to);
  if (!mobile10) {
    return {
      ok: false,
      adapter: adapterLabel,
      category,
      status: 'FAILED',
      errorCode: 'INVALID_INDIAN_MOBILE',
      error: 'Invalid Indian WhatsApp mobile number (must be 10 digits starting with 6–9).',
    };
  }

  const waPhone = `91${mobile10}`;
  const templateName =
    input.templateName || (category === 'UTILITY' ? env.utilityTemplate : env.marketingTemplate);

  const components: Array<Record<string, unknown>> = [];
  const cleanHeaderImg = typeof input.headerImageUrl === 'string' ? input.headerImageUrl.trim() : '';
  if (cleanHeaderImg && cleanHeaderImg.startsWith('https://')) {
    components.push({
      type: 'header',
      parameters: [{ type: 'image', image: { link: cleanHeaderImg } }],
    });
  }
  if (input.bodyParams && input.bodyParams.length > 0) {
    components.push({
      type: 'body',
      parameters: input.bodyParams.map((text) => ({ type: 'text', text: String(text) })),
    });
  }

  const payload = {
    messaging_product: 'whatsapp',
    to: waPhone,
    type: 'template',
    template: {
      name: templateName,
      language: { code: input.languageCode || 'en' },
      components: components.length > 0 ? components : undefined,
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
      const codeNum = data.error?.code;
      return {
        ok: false,
        adapter: adapterLabel,
        category,
        status: 'FAILED',
        httpStatus: res.status,
        errorCode: codeNum ? String(codeNum) : `HTTP_${res.status}`,
        error: data.error?.message || `Meta WhatsApp API error (HTTP ${res.status})`,
        rawError: rawText.slice(0, 600),
        tokenExpired: codeNum === 190,
        billingIssue: codeNum === 131042,
        rateLimited: codeNum === 130429 || res.status === 429,
      };
    }

    return {
      ok: true,
      adapter: adapterLabel,
      category,
      status: 'SENT',
      httpStatus: res.status,
      providerMessageId: data.messages?.[0]?.id,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Meta WhatsApp network error';
    return {
      ok: false,
      adapter: adapterLabel,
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
  embeddedSignupConfigured: boolean;
  creditLineConfigured: boolean;
  httpStatus?: number;
  message: string;
}> {
  const env = getMetaWaEnv();
  const common = {
    graphVersion: env.graphVersion,
    phoneNumberId: env.phoneNumberId,
    wabaIdConfigured: Boolean(env.wabaId),
    webhookVerifyTokenConfigured: Boolean(env.verifyToken),
    appSecretConfigured: Boolean(env.appSecret),
    embeddedSignupConfigured: Boolean(env.appId && env.configId && env.appSecret),
    creditLineConfigured: Boolean(env.creditLineId),
  };

  if (env.missing.length > 0) {
    return {
      status: 'MISSING_CREDENTIAL',
      ...common,
      message: `Missing env var(s): ${env.missing.join(', ')}`,
    };
  }

  const meta = await fetchMetaPhoneMetadata(env.phoneNumberId!, env.token!);
  if (!meta.ok) {
    return {
      status: 'FAIL',
      ...common,
      httpStatus: meta.httpStatus,
      message: meta.error || 'Meta Graph API check failed',
    };
  }
  return {
    status: 'PASS',
    ...common,
    httpStatus: meta.httpStatus,
    message: `Verified: ${meta.verifiedName || 'WABA'} (${meta.displayPhoneNumber || 'active'}, quality: ${meta.qualityRating || 'UNKNOWN'})`,
  };
}

export async function checkTenantWhatsAppHealth(
  channels: Record<string, string | number | null | undefined>
): Promise<{
  status: 'PASS' | 'FAIL' | 'MISSING_CREDENTIAL';
  displayPhone?: string;
  verifiedName?: string;
  qualityRating?: string;
  httpStatus?: number;
  message: string;
}> {
  const env = getMetaWaEnv();
  const phoneId =
    typeof channels.wa_phone_number_id === 'string' ? channels.wa_phone_number_id.trim() : '';
  const token =
    decryptSecret(typeof channels.wa_token_enc === 'string' ? channels.wa_token_enc : null) ||
    env.systemUserToken ||
    env.token;

  if (!phoneId || !token) {
    return { status: 'MISSING_CREDENTIAL', message: 'Cafe WhatsApp number or token not connected yet.' };
  }

  const meta = await fetchMetaPhoneMetadata(phoneId, token);
  if (!meta.ok) {
    return { status: 'FAIL', httpStatus: meta.httpStatus, message: meta.error || 'Verification check failed.' };
  }
  return {
    status: 'PASS',
    httpStatus: meta.httpStatus,
    displayPhone: meta.displayPhoneNumber,
    verifiedName: meta.verifiedName,
    qualityRating: meta.qualityRating,
    message: `Verified: ${meta.verifiedName || 'Business'} (${meta.displayPhoneNumber || phoneId}, quality: ${meta.qualityRating || 'UNKNOWN'})`,
  };
}

import { decryptSecret } from '../lib/crypto.js';

export function buildBrandedEmailHtml(input: {
  cafeName: string;
  accentColor: string;
  subject: string;
  body: string;
  couponCode?: string;
}): string {
  const safeBody = input.body
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');

  return `
  <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#F7F3EC;padding:28px 16px;color:#141210;">
    <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E5DCD0;border-radius:12px;overflow:hidden;">
      <div style="padding:20px 24px;border-bottom:1px solid #E5DCD0;background:#EFE9DF;">
        <div style="font-family:Georgia,serif;font-size:20px;font-weight:700;color:#141210;">${input.cafeName}</div>
        <div style="font-size:12px;color:#6B5B4E;margin-top:2px;">${input.subject}</div>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;color:#141210;">
        <p style="margin:0 0 18px;">${safeBody}</p>
        ${
          input.couponCode
            ? `<div style="border:1.5px dashed ${input.accentColor};background:#FBF7F2;border-radius:8px;padding:14px;text-align:center;margin:16px 0;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#6B5B4E;margin-bottom:4px;">Show this code at billing</div>
                <div style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:700;color:${input.accentColor};letter-spacing:0.08em;">${input.couponCode}</div>
              </div>`
            : ''
        }
        <p style="margin:20px 0 0;font-size:11px;color:#6B5B4E;">Sent via TableBack on behalf of ${input.cafeName}. Use your pass link to unsubscribe anytime.</p>
      </div>
    </div>
  </div>`.trim();
}

const BREVO_TIMEOUT_MS = 10_000;

export function getBrevoEnv() {
  const apiKey = process.env.BREVO_API_KEY?.trim() || null;
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || null;
  const missing: string[] = [];
  if (!apiKey) missing.push('BREVO_API_KEY');
  if (!senderEmail) missing.push('BREVO_SENDER_EMAIL');
  return { apiKey, senderEmail, missing };
}

/**
 * Centralized Brevo Transactional Email Adapter (master server .env credentials).
 * Dynamic From display name: "[Cafe Name] via TableBack"
 * Reply-To: cafe owner's email address
 */
export async function sendEmailMessage(input: {
  channels?: Record<string, string | null>;
  cafeName: string;
  accentColor: string;
  ownerEmail?: string | null;
  to: string;
  subject: string;
  body: string;
  couponCode?: string;
}): Promise<{
  ok: boolean;
  adapter: string;
  status: 'SENT' | 'FAILED' | 'MISSING_CREDENTIAL';
  providerMessageId?: string;
  httpStatus?: number;
  errorCode?: string;
  htmlBody: string;
  error?: string;
  rawError?: string;
}> {
  const htmlBody = buildBrandedEmailHtml({
    cafeName: input.cafeName,
    accentColor: input.accentColor,
    subject: input.subject,
    body: input.body,
    couponCode: input.couponCode,
  });

  // Option B: prefer dedicated per-cafe Brevo sender only when explicitly enabled
  const emailMode = input.channels?.email_mode || 'central_brevo';
  const dedicatedKey = decryptSecret(input.channels?.email_secret_enc);
  const dedicatedSender = input.channels?.email_sender?.trim() || null;
  const dedicatedName = input.channels?.email_sender_name?.trim() || input.cafeName;
  const useDedicated = Boolean(
    (emailMode === 'dedicated_brevo' || emailMode === 'brevo') && dedicatedKey && dedicatedSender
  );

  const env = getBrevoEnv();
  const activeKey = useDedicated ? dedicatedKey : env.apiKey;
  const activeSender = useDedicated ? dedicatedSender : env.senderEmail;

  if (!activeKey || !activeSender) {
    return {
      ok: false,
      adapter: useDedicated ? 'brevo_dedicated' : 'brevo',
      status: 'MISSING_CREDENTIAL',
      errorCode: 'MISSING_CREDENTIAL',
      htmlBody,
      error: `Brevo Email not configured — missing env var(s): ${env.missing.join(', ')}`,
    };
  }

  const displayName = useDedicated ? dedicatedName : `${input.cafeName} via TableBack`;
  const payload: Record<string, unknown> = {
    sender: { name: displayName, email: activeSender },
    to: [{ email: input.to }],
    subject: input.subject,
    htmlContent: htmlBody,
  };
  if (input.ownerEmail && input.ownerEmail.includes('@')) {
    payload.replyTo = { email: input.ownerEmail, name: input.cafeName };
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': activeKey,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
    });

    const rawText = await res.text();
    let parsed: { messageId?: string; message?: string; code?: string } = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = {};
    }

    if (!res.ok) {
      return {
        ok: false,
        adapter: 'brevo',
        status: 'FAILED',
        httpStatus: res.status,
        errorCode: parsed.code || `HTTP_${res.status}`,
        htmlBody,
        error: parsed.message || `Brevo API error (HTTP ${res.status})`,
        rawError: rawText.slice(0, 500),
      };
    }

    return {
      ok: true,
      adapter: 'brevo',
      status: 'SENT',
      httpStatus: res.status,
      providerMessageId: parsed.messageId,
      htmlBody,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Brevo network error';
    return {
      ok: false,
      adapter: 'brevo',
      status: 'FAILED',
      errorCode: 'NETWORK_ERROR',
      htmlBody,
      error: msg,
      rawError: msg,
    };
  }
}

export async function checkBrevoHealth(): Promise<{
  status: 'PASS' | 'FAIL' | 'MISSING_CREDENTIAL';
  senderEmail: string | null;
  httpStatus?: number;
  message: string;
}> {
  const env = getBrevoEnv();
  if (env.missing.length > 0) {
    return {
      status: 'MISSING_CREDENTIAL',
      senderEmail: env.senderEmail,
      message: `Missing env var(s): ${env.missing.join(', ')}`,
    };
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/account', {
      method: 'GET',
      headers: {
        'api-key': env.apiKey!,
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
    });
    const raw = await res.text();
    let data: { email?: string; companyName?: string; message?: string } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
    if (!res.ok) {
      return {
        status: 'FAIL',
        senderEmail: env.senderEmail,
        httpStatus: res.status,
        message: data.message || `Brevo auth failed (HTTP ${res.status})`,
      };
    }
    return {
      status: 'PASS',
      senderEmail: env.senderEmail,
      httpStatus: res.status,
      message: `Verified account: ${data.email || data.companyName || 'ok'}`,
    };
  } catch (err) {
    return {
      status: 'FAIL',
      senderEmail: env.senderEmail,
      message: err instanceof Error ? err.message : 'Brevo health check failed',
    };
  }
}

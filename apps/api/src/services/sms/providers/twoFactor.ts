import { SMS_TIMEOUT_MS, type SmsEnvConfig, type SmsSendInput, type SmsSendResult } from '../types.js';
import { analyzeSmsText } from '../../smsParser.js';

/**
 * 2Factor India DLT Transactional SMS API
 * Docs: POST https://2factor.in/API/V1/{api_key}/ADDON_SERVICES/SEND/TSMS
 * Phone format: 10-digit Indian mobile (XXXXXXXXXX)
 */
export async function sendViaTwoFactor(
  cfg: SmsEnvConfig,
  mobile10: string,
  input: SmsSendInput
): Promise<SmsSendResult> {
  const credits = Math.max(1, analyzeSmsText(input.body || '').credits);
  const templateId =
    input.templateId || (input.kind === 'otp' ? cfg.otpTemplateId : cfg.templateId) || '';

  try {
    const url = `https://2factor.in/API/V1/${encodeURIComponent(cfg.apiKey!)}/ADDON_SERVICES/SEND/TSMS`;
    const body = new URLSearchParams({
      From: cfg.senderId || '',
      To: mobile10,
      Msg: input.body || '',
      TemplateName: templateId,
    });

    if (input.variableValues) {
      input.variableValues.forEach((v, i) => body.set(`VAR${i + 1}`, v));
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
    });

    const rawText = await res.text();
    let parsed: { Status?: string; Details?: string } = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = {};
    }

    if (!res.ok || parsed.Status !== 'Success') {
      return {
        ok: false,
        adapter: '2factor',
        status: 'FAILED',
        credits,
        httpStatus: res.status,
        errorCode: parsed.Status || `HTTP_${res.status}`,
        error: parsed.Details || `2Factor rejected request (HTTP ${res.status})`,
        rawError: rawText.slice(0, 500),
      };
    }

    return {
      ok: true,
      adapter: '2factor',
      status: 'SENT',
      credits,
      httpStatus: res.status,
      providerMessageId: parsed.Details,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '2Factor network error';
    return {
      ok: false,
      adapter: '2factor',
      status: 'FAILED',
      credits,
      errorCode: 'NETWORK_ERROR',
      error: msg,
      rawError: msg,
    };
  }
}

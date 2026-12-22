import { SMS_TIMEOUT_MS, type SmsEnvConfig, type SmsSendInput, type SmsSendResult } from '../types.js';
import { analyzeSmsText } from '../../smsParser.js';

/**
 * Fast2SMS DLT Route (India TRAI DLT)
 * Docs: POST https://www.fast2sms.com/dev/bulkV2
 * Phone format: 10-digit Indian mobile (XXXXXXXXXX)
 * NOTE: On route='dlt', `message` is the DLT Template ID and `variables_values` are pipe-separated.
 */
export async function sendViaFast2SmsDlt(
  cfg: SmsEnvConfig,
  mobile10: string,
  input: SmsSendInput
): Promise<SmsSendResult> {
  const credits = Math.max(1, analyzeSmsText(input.body || '').credits);
  const templateId =
    input.templateId || (input.kind === 'otp' ? cfg.otpTemplateId : cfg.templateId) || '';

  const variablesValues =
    input.variableValues && input.variableValues.length > 0
      ? input.variableValues.join('|')
      : input.variables && Object.keys(input.variables).length > 0
        ? Object.values(input.variables).join('|')
        : input.body || '';

  const payload = {
    route: 'dlt',
    sender_id: cfg.senderId,
    message: templateId,
    variables_values: variablesValues,
    entity_id: cfg.entityId,
    flash: 0,
    numbers: mobile10,
  };

  try {
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: cfg.apiKey!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
    });

    const rawText = await res.text();
    let parsed: { return?: boolean; request_id?: string; message?: string | string[]; status_code?: number } = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = {};
    }

    const msgText = Array.isArray(parsed.message) ? parsed.message.join('; ') : parsed.message;

    // Fast2SMS can return HTTP 200 with { "return": false, "message": "..." }
    if (!res.ok || parsed.return !== true) {
      return {
        ok: false,
        adapter: 'fast2sms_dlt',
        status: 'FAILED',
        credits,
        httpStatus: res.status,
        errorCode: parsed.status_code ? String(parsed.status_code) : `HTTP_${res.status}`,
        error: msgText || `Fast2SMS DLT rejected request (HTTP ${res.status})`,
        rawError: rawText.slice(0, 500),
      };
    }

    return {
      ok: true,
      adapter: 'fast2sms_dlt',
      status: 'SENT',
      credits,
      httpStatus: res.status,
      providerMessageId: parsed.request_id,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Fast2SMS network error';
    return {
      ok: false,
      adapter: 'fast2sms_dlt',
      status: 'FAILED',
      credits,
      errorCode: 'NETWORK_ERROR',
      error: msg,
      rawError: msg,
    };
  }
}

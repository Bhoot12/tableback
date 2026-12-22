import { SMS_TIMEOUT_MS, type SmsEnvConfig, type SmsSendInput, type SmsSendResult } from '../types.js';
import { analyzeSmsText } from '../../smsParser.js';

/**
 * MSG91 Flow v5 (India DLT)
 * Docs: POST https://control.msg91.com/api/v5/flow/
 * Phone format: 12 digits without '+' (91XXXXXXXXXX)
 */
export async function sendViaMsg91(
  cfg: SmsEnvConfig,
  mobile10: string,
  input: SmsSendInput
): Promise<SmsSendResult> {
  const credits = Math.max(1, analyzeSmsText(input.body || '').credits);
  const templateId =
    input.templateId || (input.kind === 'otp' ? cfg.otpTemplateId : cfg.templateId) || '';

  const recipientVars: Record<string, string> = {
    mobiles: `91${mobile10}`,
    ...(input.variables || {}),
  };

  if (!input.variables && input.variableValues && input.variableValues.length > 0) {
    input.variableValues.forEach((val, idx) => {
      recipientVars[`var${idx + 1}`] = val;
    });
  }

  try {
    const res = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: {
        authkey: cfg.apiKey!,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        template_id: templateId,
        short_url: '0',
        sender: cfg.senderId,
        DLT_TE_ID: templateId,
        recipients: [recipientVars],
      }),
      signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
    });

    const rawText = await res.text();
    let parsed: { type?: string; message?: string; request_id?: string } = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = {};
    }

    if (!res.ok || parsed.type === 'error') {
      return {
        ok: false,
        adapter: 'msg91',
        status: 'FAILED',
        credits,
        httpStatus: res.status,
        errorCode: parsed.type || `HTTP_${res.status}`,
        error: parsed.message || `MSG91 rejected request (HTTP ${res.status})`,
        rawError: rawText.slice(0, 500),
      };
    }

    return {
      ok: true,
      adapter: 'msg91',
      status: 'SENT',
      credits,
      httpStatus: res.status,
      providerMessageId: parsed.request_id || parsed.message,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'MSG91 network error';
    return {
      ok: false,
      adapter: 'msg91',
      status: 'FAILED',
      credits,
      errorCode: 'NETWORK_ERROR',
      error: msg,
      rawError: msg,
    };
  }
}

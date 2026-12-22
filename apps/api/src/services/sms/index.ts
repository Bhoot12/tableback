import {
  getSmsEnvConfig,
  normalizeIndianMobile10,
  redactSecret,
  SMS_TIMEOUT_MS,
  type SmsSendInput,
  type SmsSendResult,
} from './types.js';
import { sendViaMsg91 } from './providers/msg91.js';
import { sendViaFast2SmsDlt } from './providers/fast2sms.js';
import { sendViaTwoFactor } from './providers/twoFactor.js';

export type { SmsSendInput, SmsSendResult, SmsProviderName } from './types.js';
export { normalizeIndianMobile10, getSmsEnvConfig, redactSecret } from './types.js';

/**
 * Pluggable Indian DLT SMS Router (Centralized Master .env credentials).
 * Strictly honest: NEVER fakes 200 OK or marks unconfigured SMS as connected.
 */
export async function sendDltSms(input: SmsSendInput): Promise<SmsSendResult> {
  const cfg = getSmsEnvConfig();

  if (cfg.missing.length > 0 || !cfg.provider) {
    return {
      ok: false,
      adapter: cfg.provider || 'sms_unconfigured',
      status: 'MISSING_CREDENTIAL',
      credits: 0,
      errorCode: 'MISSING_CREDENTIAL',
      error: `Pending DLT Setup — missing env var(s): ${cfg.missing.join(', ')}`,
    };
  }

  const mobile10 = normalizeIndianMobile10(input.to);
  if (!mobile10) {
    return {
      ok: false,
      adapter: cfg.provider,
      status: 'FAILED',
      credits: 0,
      errorCode: 'INVALID_INDIAN_MOBILE',
      error: 'Invalid Indian mobile number (must be 10 digits starting with 6–9).',
    };
  }

  // Redacted diagnostic log (never prints raw API key)
  if (process.env.NODE_ENV !== 'test') {
    console.log(
      `[SMS:${cfg.provider}] sending kind=${input.kind || 'transactional'} to=***${mobile10.slice(-4)} sender=${cfg.senderId} key=${redactSecret(cfg.apiKey)}`
    );
  }

  switch (cfg.provider) {
    case 'msg91':
      return sendViaMsg91(cfg, mobile10, input);
    case 'fast2sms_dlt':
      return sendViaFast2SmsDlt(cfg, mobile10, input);
    case '2factor':
      return sendViaTwoFactor(cfg, mobile10, input);
  }
}

export async function checkSmsHealth(): Promise<{
  status: 'PASS' | 'FAIL' | 'MISSING_CREDENTIAL';
  provider: string | null;
  senderId: string | null;
  entityIdConfigured: boolean;
  templateIdConfigured: boolean;
  httpStatus?: number;
  message: string;
}> {
  const cfg = getSmsEnvConfig();
  if (cfg.missing.length > 0 || !cfg.provider) {
    return {
      status: 'MISSING_CREDENTIAL',
      provider: cfg.provider,
      senderId: cfg.senderId,
      entityIdConfigured: Boolean(cfg.entityId),
      templateIdConfigured: Boolean(cfg.templateId),
      message: `Pending DLT Setup — missing: ${cfg.missing.join(', ')}`,
    };
  }

  try {
    if (cfg.provider === 'fast2sms_dlt') {
      const res = await fetch('https://www.fast2sms.com/dev/wallet', {
        method: 'GET',
        headers: { authorization: cfg.apiKey! },
        signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
      });
      const text = await res.text();
      let data: { return?: boolean; wallet?: string; message?: string } = {};
      try {
        data = JSON.parse(text);
      } catch {
        data = {};
      }
      if (!res.ok || data.return === false) {
        return {
          status: 'FAIL',
          provider: cfg.provider,
          senderId: cfg.senderId,
          entityIdConfigured: true,
          templateIdConfigured: true,
          httpStatus: res.status,
          message: data.message || `Fast2SMS auth failed (HTTP ${res.status})`,
        };
      }
      return {
        status: 'PASS',
        provider: cfg.provider,
        senderId: cfg.senderId,
        entityIdConfigured: true,
        templateIdConfigured: true,
        httpStatus: res.status,
        message: `Connected (wallet balance: ₹${data.wallet ?? 'ok'})`,
      };
    }

    if (cfg.provider === 'msg91') {
      const res = await fetch('https://control.msg91.com/api/balance.php?type=4', {
        method: 'GET',
        headers: { authkey: cfg.apiKey! },
        signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
      });
      const text = await res.text();
      if (!res.ok || /invalid|error/i.test(text)) {
        return {
          status: 'FAIL',
          provider: cfg.provider,
          senderId: cfg.senderId,
          entityIdConfigured: true,
          templateIdConfigured: true,
          httpStatus: res.status,
          message: text.slice(0, 180) || `MSG91 auth failed (HTTP ${res.status})`,
        };
      }
      return {
        status: 'PASS',
        provider: cfg.provider,
        senderId: cfg.senderId,
        entityIdConfigured: true,
        templateIdConfigured: true,
        httpStatus: res.status,
        message: `Connected (balance: ${text.trim().slice(0, 40)})`,
      };
    }

    // 2Factor balance check
    const res = await fetch(
      `https://2factor.in/API/V1/${encodeURIComponent(cfg.apiKey!)}/ADDON_SERVICES/BAL/TRANSACTIONAL_SMS`,
      { method: 'GET', signal: AbortSignal.timeout(SMS_TIMEOUT_MS) }
    );
    const text = await res.text();
    let data: { Status?: string; Details?: string } = {};
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
    if (!res.ok || data.Status !== 'Success') {
      return {
        status: 'FAIL',
        provider: cfg.provider,
        senderId: cfg.senderId,
        entityIdConfigured: true,
        templateIdConfigured: true,
        httpStatus: res.status,
        message: data.Details || `2Factor auth failed (HTTP ${res.status})`,
      };
    }
    return {
      status: 'PASS',
      provider: cfg.provider,
      senderId: cfg.senderId,
      entityIdConfigured: true,
      templateIdConfigured: true,
      httpStatus: res.status,
      message: `Connected (credits: ${data.Details})`,
    };
  } catch (err) {
    return {
      status: 'FAIL',
      provider: cfg.provider,
      senderId: cfg.senderId,
      entityIdConfigured: true,
      templateIdConfigured: true,
      message: err instanceof Error ? err.message : 'SMS provider health check failed',
    };
  }
}

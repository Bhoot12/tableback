export type SmsProviderName = 'msg91' | 'fast2sms_dlt' | '2factor';

export interface SmsSendInput {
  to: string;
  body?: string;
  templateId?: string;
  variables?: Record<string, string>;
  variableValues?: string[];
  kind?: 'otp' | 'transactional' | 'promotional';
}

export interface SmsSendResult {
  ok: boolean;
  adapter: string;
  status: 'SENT' | 'FAILED' | 'MISSING_CREDENTIAL';
  credits: number;
  providerMessageId?: string;
  httpStatus?: number;
  errorCode?: string;
  error?: string;
  rawError?: string;
}

export interface SmsEnvConfig {
  provider: SmsProviderName | null;
  apiKey: string | null;
  senderId: string | null;
  entityId: string | null;
  templateId: string | null;
  otpTemplateId: string | null;
  missing: string[];
}

export function normalizeIndianMobile10(raw: string): string | null {
  const digits = String(raw || '').replace(/\D/g, '');
  const last10 = digits.length > 10 ? digits.slice(-10) : digits;
  if (!/^[6-9]\d{9}$/.test(last10)) {
    return null;
  }
  return last10;
}

export function redactSecret(secret: string | null | undefined): string {
  if (!secret) return '<unset>';
  const trimmed = secret.trim();
  if (trimmed.length <= 6) return '***';
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-4)}`;
}

export function getSmsEnvConfig(): SmsEnvConfig {
  const rawProvider = (process.env.SMS_PROVIDER || '').trim().toLowerCase();
  const validProviders: SmsProviderName[] = ['msg91', 'fast2sms_dlt', '2factor'];
  const provider: SmsProviderName | null = validProviders.includes(rawProvider as SmsProviderName)
    ? (rawProvider as SmsProviderName)
    : null;

  const apiKey = process.env.SMS_API_KEY?.trim() || null;
  const senderId = process.env.SMS_SENDER_ID?.trim().toUpperCase() || null;
  const entityId = process.env.DLT_ENTITY_ID?.trim() || null;
  const templateId = process.env.DLT_TEMPLATE_ID?.trim() || null;
  const otpTemplateId = process.env.DLT_OTP_TEMPLATE_ID?.trim() || templateId;

  const missing: string[] = [];
  if (!provider) missing.push('SMS_PROVIDER (msg91 | fast2sms_dlt | 2factor)');
  if (!apiKey) missing.push('SMS_API_KEY');
  if (!senderId || !/^[A-Z0-9]{6}$/.test(senderId)) missing.push('SMS_SENDER_ID (6-char approved header)');
  if (!entityId) missing.push('DLT_ENTITY_ID');
  if (!templateId) missing.push('DLT_TEMPLATE_ID');

  return { provider, apiKey, senderId, entityId, templateId, otpTemplateId, missing };
}

export const SMS_TIMEOUT_MS = 10_000;

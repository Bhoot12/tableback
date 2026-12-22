import { sendDltSms, type SmsSendResult } from '../services/sms/index.js';

export { checkSmsHealth, sendDltSms } from '../services/sms/index.js';

/**
 * Wrapper preserving the legacy sendSmsMessage signature, routed strictly
 * through the centralized Indian DLT SMS adapter.
 */
export async function sendSmsMessage(input: {
  channels?: Record<string, string | null>;
  to: string;
  body: string;
  templateId?: string;
  variableValues?: string[];
  kind?: 'otp' | 'transactional' | 'promotional';
}): Promise<SmsSendResult> {
  return sendDltSms({
    to: input.to,
    body: input.body,
    templateId: input.templateId,
    variableValues: input.variableValues,
    kind: input.kind || 'transactional',
  });
}

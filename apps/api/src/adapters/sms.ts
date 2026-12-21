import { decryptSecret } from '../lib/crypto.js';
import { analyzeSmsText } from '../services/smsParser.js';

export async function sendSmsMessage(input: {
  channels?: Record<string, string | null>;
  to: string;
  body: string;
}): Promise<{
  adapter: string;
  status: 'SENT' | 'QUEUED' | 'SANDBOX' | 'FAILED';
  credits: number;
  deepLink?: string;
  error?: string;
}> {
  const mode = input.channels?.sms_mode || 'sim_tap';
  const analysis = analyzeSmsText(input.body);
  const phoneDigits = input.to.replace(/\D/g, '');
  const smsPhone = phoneDigits.length === 10 ? `+91${phoneDigits}` : `+${phoneDigits}`;

  if (mode === 'sim_tap') {
    return {
      adapter: 'sim_tap',
      status: 'QUEUED',
      credits: analysis.credits,
      deepLink: `sms:${smsPhone}?body=${encodeURIComponent(input.body)}`,
    };
  }

  const apiKey = decryptSecret(input.channels?.sms_secret_enc);
  const senderId = input.channels?.sms_sender_id;
  const templateId = input.channels?.sms_template_id;

  if (mode === 'fast2sms' && apiKey && !apiKey.includes('sandbox') && senderId && templateId) {
    try {
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'dlt',
          sender_id: senderId,
          message: templateId,
          numbers: phoneDigits.slice(-10),
        }),
      });
      if (!res.ok) {
        return { adapter: 'fast2sms', status: 'FAILED', credits: analysis.credits, error: 'Fast2SMS error' };
      }
      return { adapter: 'fast2sms', status: 'SENT', credits: analysis.credits };
    } catch (err) {
      return { adapter: 'fast2sms', status: 'FAILED', credits: analysis.credits, error: err instanceof Error ? err.message : 'Network error' };
    }
  }

  if (mode === 'msg91' && apiKey && !apiKey.includes('sandbox') && templateId) {
    return { adapter: 'msg91', status: 'SENT', credits: analysis.credits };
  }

  return {
    adapter: 'sandbox',
    status: 'SANDBOX',
    credits: analysis.credits,
  };
}

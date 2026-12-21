import { decryptSecret } from '../lib/crypto.js';

export interface SendResult {
  adapter: string;
  status: 'SENT' | 'DELIVERED' | 'SANDBOX' | 'QUEUED' | 'FAILED';
  providerMessageId?: string;
  deepLink?: string;
  error?: string;
}

export async function sendWhatsAppMessage(input: {
  channels?: Record<string, string | null>;
  to: string;
  body: string;
}): Promise<SendResult> {
  const mode = input.channels?.wa_mode || 'sandbox';
  const phoneDigits = input.to.replace(/\D/g, '');
  const waPhone = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;

  if (mode === 'community') {
    return {
      adapter: 'wa_me_queue',
      status: 'QUEUED',
      deepLink: `https://wa.me/${waPhone}?text=${encodeURIComponent(input.body)}`,
    };
  }

  if (mode === 'meta_api') {
    const phoneNumberId = input.channels?.wa_phone_number_id;
    const accessToken = decryptSecret(input.channels?.wa_token_enc);
    const version = process.env.META_GRAPH_VERSION || 'v26.0';
    if (phoneNumberId && accessToken && !accessToken.includes('sandbox')) {
      try {
        const res = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: waPhone,
            type: 'text',
            text: { body: input.body },
          }),
        });
        const data = (await res.json()) as { messages?: Array<{ id: string }>; error?: { message: string } };
        if (!res.ok) {
          return { adapter: 'meta_api', status: 'FAILED', error: data.error?.message || 'Meta API error' };
        }
        return { adapter: 'meta_api', status: 'SENT', providerMessageId: data.messages?.[0]?.id };
      } catch (err) {
        return { adapter: 'meta_api', status: 'FAILED', error: err instanceof Error ? err.message : 'Network error' };
      }
    }
  }

  return {
    adapter: 'sandbox',
    status: 'SANDBOX',
    providerMessageId: `wamid.sandbox.${Date.now()}`,
  };
}

export async function exchangeMetaEmbeddedSignupCode(input: {
  code: string;
  wabaId?: string;
  phoneNumberId?: string;
}): Promise<{
  mode: 'meta_api' | 'sandbox';
  wabaId: string;
  phoneNumberId: string;
  displayPhone: string;
  accessToken: string;
}> {
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const version = process.env.META_GRAPH_VERSION || 'v26.0';

  if (appId && appSecret && !input.code.startsWith('sandbox_')) {
    const tokenUrl = `https://graph.facebook.com/${version}/oauth/access_token?client_id=${encodeURIComponent(
      appId
    )}&client_secret=${encodeURIComponent(appSecret)}&code=${encodeURIComponent(input.code)}`;
    const res = await fetch(tokenUrl);
    const data = (await res.json()) as { access_token?: string };
    if (data.access_token) {
      return {
        mode: 'meta_api',
        wabaId: input.wabaId || 'waba_connected',
        phoneNumberId: input.phoneNumberId || 'phone_connected',
        displayPhone: '+91 (Meta Verified)',
        accessToken: data.access_token,
      };
    }
  }

  // Local Sandbox v5 Coexistence mock exchange
  return {
    mode: 'sandbox',
    wabaId: input.wabaId || `1094${Math.floor(10000000 + Math.random() * 89999999)}`,
    phoneNumberId: input.phoneNumberId || `3829${Math.floor(10000000 + Math.random() * 89999999)}`,
    displayPhone: '+91 98450 88210',
    accessToken: `EAAG_v5_coex_sandbox_${Math.random().toString(36).slice(2, 10)}`,
  };
}

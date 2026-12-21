import nodemailer from 'nodemailer';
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
  <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#F6F2EB;padding:28px 16px;color:#1E1611;">
    <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E5DCD0;border-radius:12px;overflow:hidden;">
      <div style="padding:20px 24px;border-bottom:1px solid #E5DCD0;background:#EFE9DF;">
        <div style="font-family:Georgia,serif;font-size:20px;font-weight:700;color:#1E1611;">${input.cafeName}</div>
        <div style="font-size:12px;color:#6B5B4E;margin-top:2px;">${input.subject}</div>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;color:#1E1611;">
        <p style="margin:0 0 18px;">${safeBody}</p>
        ${
          input.couponCode
            ? `<div style="border:1.5px dashed ${input.accentColor};background:#FBF7F2;border-radius:8px;padding:14px;text-align:center;margin:16px 0;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#6B5B4E;margin-bottom:4px;">Show this code at billing</div>
                <div style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:700;color:${input.accentColor};letter-spacing:0.08em;">${input.couponCode}</div>
              </div>`
            : ''
        }
        <p style="margin:20px 0 0;font-size:11px;color:#6B5B4E;">You received this because you opted in at ${input.cafeName}. Reply STOP or use your pass link to unsubscribe anytime.</p>
      </div>
    </div>
  </div>`.trim();
}

export async function sendEmailMessage(input: {
  channels?: Record<string, string | null>;
  cafeName: string;
  accentColor: string;
  to: string;
  subject: string;
  body: string;
  couponCode?: string;
}): Promise<{
  adapter: string;
  status: 'SENT' | 'SANDBOX' | 'FAILED';
  htmlBody: string;
  error?: string;
}> {
  const mode = input.channels?.email_mode || 'sandbox';
  const sender = input.channels?.email_sender || 'hello@tableback.sandbox';
  const senderName = input.channels?.email_sender_name || input.cafeName;
  const secret = decryptSecret(input.channels?.email_secret_enc);
  const htmlBody = buildBrandedEmailHtml({
    cafeName: input.cafeName,
    accentColor: input.accentColor,
    subject: input.subject,
    body: input.body,
    couponCode: input.couponCode,
  });

  if (mode === 'brevo' && secret && !secret.includes('sandbox')) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': secret,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: sender },
          to: [{ email: input.to }],
          subject: input.subject,
          htmlContent: htmlBody,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        return { adapter: 'brevo', status: 'FAILED', htmlBody, error: text.slice(0, 180) };
      }
      return { adapter: 'brevo', status: 'SENT', htmlBody };
    } catch (err) {
      return { adapter: 'brevo', status: 'FAILED', htmlBody, error: err instanceof Error ? err.message : 'Brevo error' };
    }
  }

  if (mode === 'gmail_smtp' && secret && sender && !secret.includes('sandbox')) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: sender, pass: secret },
      });
      await transporter.sendMail({
        from: `"${senderName}" <${sender}>`,
        to: input.to,
        subject: input.subject,
        text: input.body,
        html: htmlBody,
      });
      return { adapter: 'gmail_smtp', status: 'SENT', htmlBody };
    } catch (err) {
      return { adapter: 'gmail_smtp', status: 'FAILED', htmlBody, error: err instanceof Error ? err.message : 'SMTP error' };
    }
  }

  return {
    adapter: mode === 'gmail_oauth' ? 'gmail_oauth_sandbox' : 'sandbox',
    status: 'SANDBOX',
    htmlBody,
  };
}

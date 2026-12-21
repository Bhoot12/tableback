import type { AppDb } from '../db/client.js';
import { newId } from '../lib/crypto.js';
import { enforceQuotaAndExpiry } from './quota.js';
import { analyzeSmsText, interpolateTemplate } from './smsParser.js';
import { sendWhatsAppMessage } from '../adapters/whatsapp.js';
import { sendEmailMessage } from '../adapters/email.js';
import { sendSmsMessage } from '../adapters/sms.js';
import type { Channel } from './plans.js';

export function getISTParts(date = new Date()): { year: number; month: number; day: number } {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return {
    year: ist.getUTCFullYear(),
    month: ist.getUTCMonth() + 1,
    day: ist.getUTCDate(),
  };
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Matches YYYY-MM-DD or MM-DD against a target IST date.
 * Handles Feb 29 leap-year birthdays by triggering on Feb 28 in non-leap years.
 */
export function isBirthdayMatch(birthdayStr: string | null | undefined, targetDate = new Date()): boolean {
  if (!birthdayStr) return false;
  const parts = birthdayStr.trim().split('-');
  let bMonth = 0;
  let bDay = 0;
  if (parts.length === 3) {
    bMonth = Number(parts[1]);
    bDay = Number(parts[2]);
  } else if (parts.length === 2) {
    bMonth = Number(parts[0]);
    bDay = Number(parts[1]);
  } else {
    return false;
  }
  if (!bMonth || !bDay) return false;

  const ist = getISTParts(targetDate);
  if (bMonth === ist.month && bDay === ist.day) {
    return true;
  }
  // Leap-year rule: Feb 29 triggers on Feb 28 in non-leap years
  if (bMonth === 2 && bDay === 29 && !isLeapYear(ist.year) && ist.month === 2 && ist.day === 28) {
    return true;
  }
  return false;
}

export interface AutomationPreviewItem {
  customerId: string;
  customerName: string;
  phone: string;
  email: string | null;
  type: 'BDAY_7' | 'BDAY_0' | 'WINBACK';
  preferredChannel: Channel;
  message: string;
  status: string;
  reason?: string;
}

export async function runAutomationsForCafe(
  db: AppDb,
  cafeId: string,
  options: { dryRun: boolean; referenceDate?: Date }
): Promise<{ dryRun: boolean; referenceDateIST: string; totalMatched: number; sent: number; fallbacks: number; blocked: number; items: AutomationPreviewItem[] }> {
  const refDate = options.referenceDate || new Date();
  const refIST = getISTParts(refDate);
  const currentYear = refIST.year;
  const plus7Date = new Date(refDate.getTime() + 7 * 86400 * 1000);

  const cafe = db.prepare('SELECT * FROM cafes WHERE id = ?').get(cafeId) as
    | { id: string; name: string; auto_fallback_email: number; accent_color: string }
    | undefined;
  if (!cafe) throw new Error('Cafe not found');

  const auto = db.prepare('SELECT * FROM automations WHERE cafe_id = ?').get(cafeId) as
    | {
        bday7_enabled: number;
        bday7_channel: Channel;
        bday7_template: string;
        bday0_enabled: number;
        bday0_channel: Channel;
        bday0_template: string;
        winback_enabled: number;
        winback_days: number;
        winback_channel: Channel;
        winback_template: string;
      }
    | undefined;
  if (!auto) throw new Error('Automations config not found');

  const channels = db.prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?').get(cafeId) as Record<string, string | null> | undefined;

  const customers = db
    .prepare('SELECT * FROM customers WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL')
    .all(cafeId) as Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    birthday: string | null;
    coupon_code: string;
    last_visit_at: string | null;
    created_at: string;
    last_bday7_year: number | null;
    last_bday0_year: number | null;
    last_winback_at: string | null;
  }>;

  const candidates: Array<{
    customer: (typeof customers)[number];
    type: 'BDAY_7' | 'BDAY_0' | 'WINBACK';
    channel: Channel;
    template: string;
  }> = [];

  for (const c of customers) {
    if (auto.bday0_enabled && isBirthdayMatch(c.birthday, refDate) && c.last_bday0_year !== currentYear) {
      candidates.push({ customer: c, type: 'BDAY_0', channel: auto.bday0_channel, template: auto.bday0_template });
    }
    if (auto.bday7_enabled && isBirthdayMatch(c.birthday, plus7Date) && c.last_bday7_year !== currentYear) {
      candidates.push({ customer: c, type: 'BDAY_7', channel: auto.bday7_channel, template: auto.bday7_template });
    }
    if (auto.winback_enabled) {
      const lastVisitMs = new Date(c.last_visit_at || c.created_at).getTime();
      const daysIdle = (refDate.getTime() - lastVisitMs) / (86400 * 1000);
      const lastWbMs = c.last_winback_at ? new Date(c.last_winback_at).getTime() : 0;
      const daysSinceLastWb = lastWbMs ? (refDate.getTime() - lastWbMs) / (86400 * 1000) : 999;
      if (daysIdle >= auto.winback_days && daysSinceLastWb >= 30) {
        candidates.push({ customer: c, type: 'WINBACK', channel: auto.winback_channel, template: auto.winback_template });
      }
    }
  }

  let sent = 0;
  let fallbacks = 0;
  let blocked = 0;
  const items: AutomationPreviewItem[] = [];

  for (const cand of candidates) {
    const body = interpolateTemplate(cand.template, {
      name: cand.customer.name.split(' ')[0],
      code: cand.customer.coupon_code,
      cafe: cafe.name,
    });

    if (options.dryRun) {
      items.push({
        customerId: cand.customer.id,
        customerName: cand.customer.name,
        phone: cand.customer.phone,
        email: cand.customer.email,
        type: cand.type,
        preferredChannel: cand.channel,
        message: body,
        status: 'DRY_RUN_MATCH',
      });
      continue;
    }

    const smsCredits = cand.channel === 'sms' ? analyzeSmsText(body).credits : 1;
    const gate = enforceQuotaAndExpiry(db, {
      cafeId,
      channel: cand.channel,
      count: smsCredits,
      allowFallbackEmail: cand.type !== 'WINBACK' && cafe.auto_fallback_email === 1 && !!cand.customer.email,
      now: refDate,
    });

    if (!gate.allowed) {
      blocked++;
      db.prepare(`
        INSERT INTO message_logs (id, cafe_id, customer_id, automation_type, channel, adapter, recipient, body, status, reason, created_at)
        VALUES (?, ?, ?, ?, ?, 'gate', ?, ?, ?, ?, ?)
      `).run(
        newId('msg'),
        cafeId,
        cand.customer.id,
        cand.type,
        cand.channel,
        cand.customer.phone,
        body,
        gate.code === 'PLAN_EXPIRED' ? 'BLOCKED_CAP' : 'BLOCKED_CAP',
        gate.message || gate.code || 'Blocked',
        refDate.toISOString()
      );
      items.push({
        customerId: cand.customer.id,
        customerName: cand.customer.name,
        phone: cand.customer.phone,
        email: cand.customer.email,
        type: cand.type,
        preferredChannel: cand.channel,
        message: body,
        status: 'BLOCKED_CAP',
        reason: gate.message,
      });
      continue;
    }

    const effChannel = gate.effectiveChannel || cand.channel;
    let adapterUsed = 'sandbox';
    let finalStatus = gate.fallback ? 'FALLBACK_EMAIL' : 'SENT';
    let htmlBody: string | null = null;
    let recipient = cand.customer.phone;

    if (effChannel === 'whatsapp') {
      const res = await sendWhatsAppMessage({ channels, to: cand.customer.phone, body });
      adapterUsed = res.adapter;
      finalStatus = res.status;
    } else if (effChannel === 'email') {
      recipient = cand.customer.email || cand.customer.phone;
      const subject = cand.type === 'BDAY_0' ? `Happy Birthday from ${cafe.name}!` : cand.type === 'BDAY_7' ? `Your birthday week treat at ${cafe.name}` : `We miss you at ${cafe.name}`;
      const res = await sendEmailMessage({
        channels,
        cafeName: cafe.name,
        accentColor: cafe.accent_color,
        to: recipient,
        subject,
        body,
        couponCode: cand.customer.coupon_code,
      });
      adapterUsed = res.adapter;
      htmlBody = res.htmlBody;
      finalStatus = gate.fallback ? 'FALLBACK_EMAIL' : res.status;
    } else {
      const res = await sendSmsMessage({ channels, to: cand.customer.phone, body });
      adapterUsed = res.adapter;
      finalStatus = res.status;
    }

    db.prepare(`
      INSERT INTO message_logs (id, cafe_id, customer_id, automation_type, channel, adapter, recipient, body, html_body, sms_credits, status, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newId('msg'),
      cafeId,
      cand.customer.id,
      cand.type,
      effChannel,
      adapterUsed,
      recipient,
      body,
      htmlBody,
      effChannel === 'sms' ? smsCredits : 0,
      finalStatus,
      gate.fallback ? 'WhatsApp cap full — auto-fallback to Email' : null,
      refDate.toISOString()
    );

    if (cand.type === 'BDAY_0') {
      db.prepare('UPDATE customers SET last_bday0_year = ? WHERE id = ?').run(currentYear, cand.customer.id);
    } else if (cand.type === 'BDAY_7') {
      db.prepare('UPDATE customers SET last_bday7_year = ? WHERE id = ?').run(currentYear, cand.customer.id);
    } else if (cand.type === 'WINBACK') {
      db.prepare('UPDATE customers SET last_winback_at = ? WHERE id = ?').run(refDate.toISOString(), cand.customer.id);
    }

    if (gate.fallback) fallbacks++;
    else sent++;

    items.push({
      customerId: cand.customer.id,
      customerName: cand.customer.name,
      phone: cand.customer.phone,
      email: cand.customer.email,
      type: cand.type,
      preferredChannel: effChannel,
      message: body,
      status: finalStatus,
    });
  }

  return {
    dryRun: options.dryRun,
    referenceDateIST: `${refIST.year}-${String(refIST.month).padStart(2, '0')}-${String(refIST.day).padStart(2, '0')}`,
    totalMatched: candidates.length,
    sent,
    fallbacks,
    blocked,
    items,
  };
}

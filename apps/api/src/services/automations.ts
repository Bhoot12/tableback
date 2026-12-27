import type { AppDb } from '../db/client.js';
import { interpolateTemplate } from '../lib/template.js';
import { isGloballySuppressed } from '../lib/suppression.js';
import { sendGuardedWhatsApp } from './whatsappGateway.js';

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
  if (bMonth === 2 && bDay === 29 && !isLeapYear(ist.year) && ist.month === 2 && ist.day === 28) {
    return true;
  }
  return false;
}

export interface AutomationPreviewItem {
  customerId: string;
  customerName: string;
  phone: string;
  type: 'BDAY_7' | 'BDAY_0' | 'WINBACK';
  preferredChannel: 'whatsapp';
  message: string;
  status: string;
  reason?: string;
}

export async function runAutomationsForCafe(
  db: AppDb,
  cafeId: string,
  options: { dryRun: boolean; referenceDate?: Date }
): Promise<{
  dryRun: boolean;
  referenceDateIST: string;
  totalMatched: number;
  sent: number;
  blocked: number;
  consentRequired?: boolean;
  items: AutomationPreviewItem[];
}> {
  const refDate = options.referenceDate || new Date();
  const refIST = getISTParts(refDate);
  const currentYear = refIST.year;
  const plus7Date = new Date(refDate.getTime() + 7 * 86400 * 1000);
  const refDateStr = `${refIST.year}-${String(refIST.month).padStart(2, '0')}-${String(refIST.day).padStart(2, '0')}`;

  const cafe = db.prepare('SELECT id, name FROM cafes WHERE id = ?').get(cafeId) as
    | { id: string; name: string }
    | undefined;
  if (!cafe) throw new Error('Cafe not found');

  const auto = db.prepare('SELECT * FROM automations WHERE cafe_id = ?').get(cafeId) as
    | {
        owner_consent_enabled?: number;
        bday7_enabled: number;
        bday7_template: string;
        bday7_image_url?: string | null;
        bday0_enabled: number;
        bday0_template: string;
        bday0_image_url?: string | null;
        winback_enabled: number;
        winback_days: number;
        winback_template: string;
        winback_image_url?: string | null;
      }
    | undefined;
  if (!auto) throw new Error('Automations config not found');

  // Strict Owner Consent Gate: nothing fires without explicit owner consent
  if (auto.owner_consent_enabled !== 1) {
    return {
      dryRun: options.dryRun,
      referenceDateIST: refDateStr,
      totalMatched: 0,
      sent: 0,
      blocked: 0,
      consentRequired: true,
      items: [],
    };
  }

  const customers = db
    .prepare(
      `SELECT id, name, phone, birthday, coupon_code, last_visit_at, created_at,
              last_bday7_year, last_bday0_year, last_winback_at
       FROM customers
       WHERE cafe_id = ?
         AND opt_in = 1
         AND unsubscribed_at IS NULL
         AND wa_suppressed_at IS NULL
         AND phone NOT LIKE 'wa_%'
         AND phone NOT LIKE 'em_%'`
    )
    .all(cafeId) as Array<{
    id: string;
    name: string;
    phone: string;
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
    template: string;
    headerImageUrl?: string | null;
  }> = [];

  for (const c of customers) {
    if (isGloballySuppressed(db, c.phone)) continue;
    if (auto.bday0_enabled && isBirthdayMatch(c.birthday, refDate) && c.last_bday0_year !== currentYear) {
      candidates.push({ customer: c, type: 'BDAY_0', template: auto.bday0_template, headerImageUrl: auto.bday0_image_url });
    }
    if (auto.bday7_enabled && isBirthdayMatch(c.birthday, plus7Date) && c.last_bday7_year !== currentYear) {
      candidates.push({ customer: c, type: 'BDAY_7', template: auto.bday7_template, headerImageUrl: auto.bday7_image_url });
    }
    if (auto.winback_enabled) {
      const lastVisitMs = new Date(c.last_visit_at || c.created_at).getTime();
      const daysIdle = (refDate.getTime() - lastVisitMs) / (86400 * 1000);
      const lastWbMs = c.last_winback_at ? new Date(c.last_winback_at).getTime() : 0;
      const daysSinceLastWb = lastWbMs ? (refDate.getTime() - lastWbMs) / (86400 * 1000) : 999;
      if (daysIdle >= auto.winback_days && daysSinceLastWb >= 30) {
        candidates.push({ customer: c, type: 'WINBACK', template: auto.winback_template, headerImageUrl: auto.winback_image_url });
      }
    }
  }

  let sent = 0;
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
        type: cand.type,
        preferredChannel: 'whatsapp',
        message: body,
        status: 'DRY_RUN_MATCH',
      });
      continue;
    }

    const res = await sendGuardedWhatsApp(db, {
      cafeId,
      customerId: cand.customer.id,
      automationType: cand.type,
      to: cand.customer.phone,
      body,
      category: 'MARKETING',
      bodyParams: [cand.customer.name.split(' ')[0], cafe.name, cand.customer.coupon_code],
      headerImageUrl: cand.headerImageUrl || null,
      now: refDate,
    });

    if (res.blocked) {
      blocked++;
      items.push({
        customerId: cand.customer.id,
        customerName: cand.customer.name,
        phone: cand.customer.phone,
        type: cand.type,
        preferredChannel: 'whatsapp',
        message: body,
        status: res.gateCode || 'BLOCKED_CAP',
        reason: res.error,
      });
      continue;
    }

    // Always stamp annual dedup marker once attempted in non-dryRun automation run
    // to prevent birthday retry loops when credentials are still pending.
    if (cand.type === 'BDAY_0') {
      db.prepare('UPDATE customers SET last_bday0_year = ? WHERE id = ?').run(currentYear, cand.customer.id);
    } else if (cand.type === 'BDAY_7') {
      db.prepare('UPDATE customers SET last_bday7_year = ? WHERE id = ?').run(currentYear, cand.customer.id);
    } else if (cand.type === 'WINBACK' && res.ok) {
      db.prepare('UPDATE customers SET last_winback_at = ? WHERE id = ?').run(refDate.toISOString(), cand.customer.id);
    }

    if (res.ok) sent++;
    else blocked++;

    items.push({
      customerId: cand.customer.id,
      customerName: cand.customer.name,
      phone: cand.customer.phone,
      type: cand.type,
      preferredChannel: 'whatsapp',
      message: body,
      status: res.status,
      reason: res.error,
    });
  }

  return {
    dryRun: options.dryRun,
    referenceDateIST: refDateStr,
    totalMatched: candidates.length,
    sent,
    blocked,
    items,
  };
}

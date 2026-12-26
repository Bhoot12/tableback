import type { AppDb } from '../db/client.js';
import { ensureActiveVoucherForCustomer } from '../lib/securityHelpers.js';
import { interpolateTemplate } from '../lib/template.js';
import { getISTParts, isBirthdayMatch } from './automations.js';
import { sendGuardedWhatsApp } from './whatsappGateway.js';
import type { CreditChannel } from './plans.js';

export interface FestivalDef {
  id: string;
  name: string;
  mmdd: string; // IST MM-DD
  messageTemplate: string;
}

export const INDIAN_FESTIVALS: FestivalDef[] = [
  {
    id: 'new_year',
    name: 'New Year',
    mmdd: '01-01',
    messageTemplate: 'Happy New Year {{name}}! Start the year with a warm treat at {{cafe}}. Show code {{code}}.',
  },
  {
    id: 'holi',
    name: 'Holi',
    mmdd: '03-14',
    messageTemplate: 'Happy Holi {{name}}! Celebrate with us at {{cafe}}. Show code {{code}} for your festive offer.',
  },
  {
    id: 'independence_day',
    name: 'Independence Day',
    mmdd: '08-15',
    messageTemplate: 'Happy Independence Day {{name}}! Drop by {{cafe}} today with code {{code}}.',
  },
  {
    id: 'diwali',
    name: 'Diwali',
    mmdd: '10-20',
    messageTemplate: 'Happy Diwali {{name}}! Wishing you brightness and joy from {{cafe}}. Show code {{code}}.',
  },
];

function formatISTDate(date: Date): string {
  const ist = getISTParts(date);
  return `${ist.year}-${String(ist.month).padStart(2, '0')}-${String(ist.day).padStart(2, '0')}`;
}

export interface ScheduledTaskPreview {
  cafeId: string;
  cafeName: string;
  customerId: string;
  customerName: string;
  channel: 'whatsapp';
  creditChannel: CreditChannel;
  campaignKey: string;
  idempotencyKey: string;
  message: string;
  headerImageUrl?: string | null;
}

export interface ScheduledRunSummary {
  dryRun: boolean;
  sendDateIST: string;
  cafesProcessed: number;
  eligibleCount: number;
  estimatedCredits: Record<CreditChannel, number>;
  sentCount: number;
  failedCount: number;
  refundedCount: number;
  skippedDuplicateCount: number;
  quotaExhaustedCount: number;
  consentRequired?: boolean;
  items: Array<ScheduledTaskPreview & { status: string; error?: string }>;
}

function collectEligibleForCafe(
  db: AppDb,
  cafe: {
    id: string;
    name: string;
    selected_festivals_json: string | null;
  },
  refDate: Date
): { consentRequired: boolean; tasks: ScheduledTaskPreview[] } {
  const sendDateIST = formatISTDate(refDate);
  const plus7 = new Date(refDate.getTime() + 7 * 86400 * 1000);
  const ist = getISTParts(refDate);
  const todayMmdd = `${String(ist.month).padStart(2, '0')}-${String(ist.day).padStart(2, '0')}`;

  const auto = db.prepare('SELECT * FROM automations WHERE cafe_id = ?').get(cafe.id) as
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

  // Strict Owner Consent Gate: scheduled birthday/win-back/festival sends NEVER fire without explicit consent
  if (!auto || auto.owner_consent_enabled !== 1) {
    return { consentRequired: true, tasks: [] };
  }

  let selectedFestivals: string[] = [];
  try {
    selectedFestivals = cafe.selected_festivals_json ? JSON.parse(cafe.selected_festivals_json) : [];
  } catch {
    selectedFestivals = [];
  }
  const activeFestivals = INDIAN_FESTIVALS.filter((f) => selectedFestivals.includes(f.id) && f.mmdd === todayMmdd);

  const customers = db
    .prepare(
      `SELECT id, name, phone, birthday, coupon_code, last_visit_at, created_at, last_winback_at
       FROM customers
       WHERE cafe_id = ?
         AND opt_in = 1
         AND unsubscribed_at IS NULL
         AND wa_suppressed_at IS NULL
         AND phone NOT LIKE 'wa_%'
         AND phone NOT LIKE 'em_%'`
    )
    .all(cafe.id) as Array<{
    id: string;
    name: string;
    phone: string;
    birthday: string | null;
    coupon_code: string;
    last_visit_at: string | null;
    created_at: string;
    last_winback_at: string | null;
  }>;

  const tasks: ScheduledTaskPreview[] = [];

  for (const c of customers) {
    if (auto.bday7_enabled && isBirthdayMatch(c.birthday, plus7)) {
      const key = 'BDAY_7';
      tasks.push({
        cafeId: cafe.id,
        cafeName: cafe.name,
        customerId: c.id,
        customerName: c.name,
        channel: 'whatsapp',
        creditChannel: 'wa_marketing',
        campaignKey: key,
        idempotencyKey: `${cafe.id}:${c.id}:${key}:${sendDateIST}`,
        message: interpolateTemplate(auto.bday7_template, { name: c.name.split(' ')[0], code: c.coupon_code, cafe: cafe.name }),
        headerImageUrl: auto.bday7_image_url || null,
      });
    }

    if (auto.bday0_enabled && isBirthdayMatch(c.birthday, refDate)) {
      const key = 'BDAY_0';
      tasks.push({
        cafeId: cafe.id,
        cafeName: cafe.name,
        customerId: c.id,
        customerName: c.name,
        channel: 'whatsapp',
        creditChannel: 'wa_marketing',
        campaignKey: key,
        idempotencyKey: `${cafe.id}:${c.id}:${key}:${sendDateIST}`,
        message: interpolateTemplate(auto.bday0_template, { name: c.name.split(' ')[0], code: c.coupon_code, cafe: cafe.name }),
        headerImageUrl: auto.bday0_image_url || null,
      });
    }

    if (auto.winback_enabled) {
      const lastVisitMs = new Date(c.last_visit_at || c.created_at).getTime();
      const daysIdle = Math.floor((refDate.getTime() - lastVisitMs) / 86400000);
      const lastWbMs = c.last_winback_at ? new Date(c.last_winback_at).getTime() : 0;
      const daysSinceWb = lastWbMs ? Math.floor((refDate.getTime() - lastWbMs) / 86400000) : 9999;
      const minDays = Math.max(7, Number(auto.winback_days || 30));
      if (daysIdle >= minDays && daysSinceWb >= 30) {
        const key = 'WINBACK';
        const tpl =
          auto.winback_template ||
          'Hi {{name}}, we miss seeing you at {{cafe}}! Enjoy a treat on your next visit with code {{code}}.';
        tasks.push({
          cafeId: cafe.id,
          cafeName: cafe.name,
          customerId: c.id,
          customerName: c.name,
          channel: 'whatsapp',
          creditChannel: 'wa_marketing',
          campaignKey: key,
          idempotencyKey: `${cafe.id}:${c.id}:${key}:${sendDateIST}`,
          message: interpolateTemplate(tpl, {
            name: c.name.split(' ')[0],
            code: c.coupon_code,
            cafe: cafe.name,
          }),
          headerImageUrl: auto.winback_image_url || null,
        });
      }
    }

    for (const fest of activeFestivals) {
      const key = `FESTIVAL_${fest.id.toUpperCase()}`;
      tasks.push({
        cafeId: cafe.id,
        cafeName: cafe.name,
        customerId: c.id,
        customerName: c.name,
        channel: 'whatsapp',
        creditChannel: 'wa_marketing',
        campaignKey: key,
        idempotencyKey: `${cafe.id}:${c.id}:${key}:${sendDateIST}`,
        message: interpolateTemplate(fest.messageTemplate, { name: c.name.split(' ')[0], code: c.coupon_code, cafe: cafe.name }),
      });
    }
  }

  return { consentRequired: false, tasks };
}

export function previewScheduledForCafe(db: AppDb, cafeId: string, refDate = new Date()) {
  const cafe = db
    .prepare('SELECT id, name, selected_festivals_json FROM cafes WHERE id = ?')
    .get(cafeId) as { id: string; name: string; selected_festivals_json: string | null } | undefined;
  if (!cafe) throw new Error('Cafe not found');

  const { consentRequired, tasks } = collectEligibleForCafe(db, cafe, refDate);
  const estimatedCredits: Record<CreditChannel, number> = {
    wa_marketing: tasks.length,
    wa_utility: 0,
  };

  return {
    dryRun: true,
    sendDateIST: formatISTDate(refDate),
    eligibleCount: tasks.length,
    consentRequired,
    estimatedCredits,
    items: tasks.slice(0, 100),
  };
}

/**
 * Idempotent scheduled birthday, win-back & festival runner routed 100% through Meta WhatsApp Cloud API.
 */
export async function runScheduledJobs(
  db: AppDb,
  options: { dryRun?: boolean; cafeId?: string; referenceDate?: Date } = {}
): Promise<ScheduledRunSummary> {
  const refDate = options.referenceDate || new Date();
  const sendDateIST = formatISTDate(refDate);
  const dryRun = Boolean(options.dryRun);

  const cafes = options.cafeId
    ? (db
        .prepare("SELECT id, name, coupon_prefix, offer_valid_days, selected_festivals_json FROM cafes WHERE id = ? AND plan_status = 'active'")
        .all(options.cafeId) as Array<{
        id: string;
        name: string;
        coupon_prefix: string;
        offer_valid_days: number;
        selected_festivals_json: string | null;
      }>)
    : (db
        .prepare("SELECT id, name, coupon_prefix, offer_valid_days, selected_festivals_json FROM cafes WHERE plan_status = 'active'")
        .all() as Array<{
        id: string;
        name: string;
        coupon_prefix: string;
        offer_valid_days: number;
        selected_festivals_json: string | null;
      }>);

  const estimatedCredits: Record<CreditChannel, number> = { wa_marketing: 0, wa_utility: 0 };
  let eligibleCount = 0;
  let sentCount = 0;
  let failedCount = 0;
  let refundedCount = 0;
  let skippedDuplicateCount = 0;
  let quotaExhaustedCount = 0;
  const items: Array<ScheduledTaskPreview & { status: string; error?: string }> = [];

  let anyConsentRequired = false;
  for (const cafe of cafes) {
    const { consentRequired, tasks } = collectEligibleForCafe(db, cafe, refDate);
    if (consentRequired) anyConsentRequired = true;
    eligibleCount += tasks.length;

    for (const task of tasks) {
      estimatedCredits[task.creditChannel] += 1;

      if (dryRun) {
        items.push({ ...task, status: 'DRY_RUN_ELIGIBLE' });
        continue;
      }

      const cust = db
        .prepare('SELECT phone, coupon_code FROM customers WHERE id = ? AND cafe_id = ?')
        .get(task.customerId, cafe.id) as { phone: string; coupon_code: string } | undefined;
      if (!cust) continue;

      const activeVoucherCode = ensureActiveVoucherForCustomer(
        db,
        cafe.id,
        task.customerId,
        cafe.coupon_prefix || 'TB',
        cafe.offer_valid_days || 30
      );
      const finalMessage =
        activeVoucherCode !== cust.coupon_code
          ? task.message.split(cust.coupon_code).join(activeVoucherCode)
          : task.message;

      const res = await sendGuardedWhatsApp(db, {
        cafeId: cafe.id,
        customerId: task.customerId,
        automationType: task.campaignKey,
        to: cust.phone,
        body: finalMessage,
        category: 'MARKETING',
        bodyParams: [task.customerName.split(' ')[0], cafe.name, activeVoucherCode],
        headerImageUrl: task.headerImageUrl || null,
        idempotencyKey: task.idempotencyKey,
        now: refDate,
      });

      if (res.skippedDuplicate) {
        skippedDuplicateCount++;
        items.push({ ...task, message: finalMessage, status: 'SKIPPED_DUPLICATE' });
        continue;
      }

      if (res.blocked) {
        quotaExhaustedCount++;
        items.push({ ...task, message: finalMessage, status: res.gateCode || 'quota_exhausted', error: res.error });
        continue;
      }

      if (res.ok) {
        sentCount++;
        if (task.campaignKey === 'WINBACK') {
          db.prepare('UPDATE customers SET last_winback_at = ? WHERE id = ? AND cafe_id = ?').run(
            refDate.toISOString(),
            task.customerId,
            cafe.id
          );
        }
        items.push({ ...task, message: finalMessage, status: res.status });
      } else {
        failedCount++;
        if (res.refunded) refundedCount++;
        items.push({ ...task, message: finalMessage, status: res.status, error: res.error });
      }
    }
  }

  return {
    dryRun,
    sendDateIST,
    cafesProcessed: cafes.length,
    eligibleCount,
    estimatedCredits,
    sentCount,
    failedCount,
    refundedCount,
    skippedDuplicateCount,
    quotaExhaustedCount,
    ...(options.cafeId && anyConsentRequired ? { consentRequired: true } : {}),
    items,
  };
}

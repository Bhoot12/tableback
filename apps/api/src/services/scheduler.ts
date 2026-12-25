import type { AppDb } from '../db/client.js';
import { newId } from '../lib/crypto.js';
import { ensureActiveVoucherForCustomer } from '../lib/securityHelpers.js';
import { deductCreditAtomic, refundCreditAtomic } from './creditGate.js';
import { getISTParts, isBirthdayMatch } from './automations.js';
import { interpolateTemplate } from './smsParser.js';
import { sendWhatsAppMessage } from '../adapters/whatsapp.js';
import { sendEmailMessage } from '../adapters/email.js';
import { sendDltSms } from './sms/index.js';
import type { CreditChannel } from './plans.js';

export interface FestivalDef {
  id: string;
  name: string;
  mmdd: string; // IST MM-DD (overrideable via env/admin if lunar date shifts)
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
  channel: 'whatsapp' | 'email' | 'sms';
  creditChannel: CreditChannel;
  campaignKey: string;
  idempotencyKey: string;
  message: string;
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
  items: Array<ScheduledTaskPreview & { status: string; error?: string }>;
}

function collectEligibleForCafe(
  db: AppDb,
  cafe: {
    id: string;
    name: string;
    owner_email: string | null;
    accent_color: string;
    selected_festivals_json: string | null;
  },
  refDate: Date
): ScheduledTaskPreview[] {
  const sendDateIST = formatISTDate(refDate);
  const plus7 = new Date(refDate.getTime() + 7 * 86400 * 1000);
  const ist = getISTParts(refDate);
  const todayMmdd = `${String(ist.month).padStart(2, '0')}-${String(ist.day).padStart(2, '0')}`;

  const auto = db.prepare('SELECT * FROM automations WHERE cafe_id = ?').get(cafe.id) as
    | {
        bday7_enabled: number;
        bday7_channel: 'whatsapp' | 'email' | 'sms';
        bday7_template: string;
        bday0_enabled: number;
        bday0_channel: 'whatsapp' | 'email' | 'sms';
        bday0_template: string;
        winback_enabled: number;
        winback_days: number;
        winback_channel: 'whatsapp' | 'email' | 'sms';
        winback_template: string;
      }
    | undefined;

  let selectedFestivals: string[] = [];
  try {
    selectedFestivals = cafe.selected_festivals_json ? JSON.parse(cafe.selected_festivals_json) : [];
  } catch {
    selectedFestivals = [];
  }
  const activeFestivals = INDIAN_FESTIVALS.filter((f) => selectedFestivals.includes(f.id) && f.mmdd === todayMmdd);

  const customers = db
    .prepare(
      `SELECT id, name, phone, email, birthday, coupon_code, wa_suppressed_at, email_suppressed_at,
              last_visit_at, created_at, last_winback_at
       FROM customers
       WHERE cafe_id = ? AND opt_in = 1 AND unsubscribed_at IS NULL`
    )
    .all(cafe.id) as Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    birthday: string | null;
    coupon_code: string;
    wa_suppressed_at: string | null;
    email_suppressed_at: string | null;
    last_visit_at: string | null;
    created_at: string;
    last_winback_at: string | null;
  }>;

  const tasks: ScheduledTaskPreview[] = [];

  for (const c of customers) {
    // 7-day before birthday
    if (auto?.bday7_enabled && isBirthdayMatch(c.birthday, plus7)) {
      const ch = auto.bday7_channel;
      if ((ch === 'whatsapp' && c.wa_suppressed_at) || (ch === 'email' && (!c.email || c.email_suppressed_at))) {
        // suppressed or missing email
      } else {
        const key = 'BDAY_7';
        tasks.push({
          cafeId: cafe.id,
          cafeName: cafe.name,
          customerId: c.id,
          customerName: c.name,
          channel: ch,
          creditChannel: ch === 'whatsapp' ? 'wa_marketing' : ch,
          campaignKey: key,
          idempotencyKey: `${cafe.id}:${c.id}:${key}:${sendDateIST}`,
          message: interpolateTemplate(auto.bday7_template, { name: c.name.split(' ')[0], code: c.coupon_code, cafe: cafe.name }),
        });
      }
    }

    // Day-of birthday
    if (auto?.bday0_enabled && isBirthdayMatch(c.birthday, refDate)) {
      const ch = auto.bday0_channel;
      if ((ch === 'whatsapp' && c.wa_suppressed_at) || (ch === 'email' && (!c.email || c.email_suppressed_at))) {
        // suppressed or missing email
      } else {
        const key = 'BDAY_0';
        tasks.push({
          cafeId: cafe.id,
          cafeName: cafe.name,
          customerId: c.id,
          customerName: c.name,
          channel: ch,
          creditChannel: ch === 'whatsapp' ? 'wa_marketing' : ch,
          campaignKey: key,
          idempotencyKey: `${cafe.id}:${c.id}:${key}:${sendDateIST}`,
          message: interpolateTemplate(auto.bday0_template, { name: c.name.split(' ')[0], code: c.coupon_code, cafe: cafe.name }),
        });
      }
    }

    // Win-back for dormant guests
    if (auto?.winback_enabled) {
      const lastVisitMs = new Date(c.last_visit_at || c.created_at).getTime();
      const daysIdle = Math.floor((refDate.getTime() - lastVisitMs) / 86400000);
      const lastWbMs = c.last_winback_at ? new Date(c.last_winback_at).getTime() : 0;
      const daysSinceWb = lastWbMs ? Math.floor((refDate.getTime() - lastWbMs) / 86400000) : 9999;
      const minDays = Math.max(7, Number(auto.winback_days || 30));
      if (daysIdle >= minDays && daysSinceWb >= 30) {
        const ch = auto.winback_channel || 'email';
        const suppressed =
          (ch === 'whatsapp' && c.wa_suppressed_at) ||
          (ch === 'email' && (!c.email || c.email_suppressed_at));
        if (!suppressed) {
          const key = 'WINBACK';
          const tpl =
            auto.winback_template ||
            'Hi {{name}}, we miss seeing you at {{cafe}}! Enjoy a treat on your next visit with code {{code}}.';
          tasks.push({
            cafeId: cafe.id,
            cafeName: cafe.name,
            customerId: c.id,
            customerName: c.name,
            channel: ch,
            creditChannel: ch === 'whatsapp' ? 'wa_marketing' : ch,
            campaignKey: key,
            idempotencyKey: `${cafe.id}:${c.id}:${key}:${sendDateIST}`,
            message: interpolateTemplate(tpl, {
              name: c.name.split(' ')[0],
              code: c.coupon_code,
              cafe: cafe.name,
            }),
          });
        }
      }
    }

    // Selected Indian festivals
    for (const fest of activeFestivals) {
      if (c.wa_suppressed_at) continue;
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

  return tasks;
}

/**
 * Dry-run preview for a single cafe (returns exact eligible recipient counts and credit estimates).
 */
export function previewScheduledForCafe(db: AppDb, cafeId: string, refDate = new Date()) {
  const cafe = db
    .prepare('SELECT id, name, owner_email, accent_color, selected_festivals_json FROM cafes WHERE id = ?')
    .get(cafeId) as
    | { id: string; name: string; owner_email: string | null; accent_color: string; selected_festivals_json: string | null }
    | undefined;
  if (!cafe) throw new Error('Cafe not found');

  const tasks = collectEligibleForCafe(db, cafe, refDate);
  const estimatedCredits: Record<CreditChannel, number> = {
    wa_marketing: 0,
    wa_utility: 0,
    email: 0,
    sms: 0,
  };
  for (const t of tasks) {
    estimatedCredits[t.creditChannel] += 1;
  }

  return {
    dryRun: true,
    sendDateIST: formatISTDate(refDate),
    eligibleCount: tasks.length,
    estimatedCredits,
    items: tasks.slice(0, 100),
  };
}

/**
 * Idempotent scheduled birthday + festival runner across all active cafes (or a single cafe).
 * Triggered externally by HTTP cron (Cloud Scheduler / cron-job.org) via POST /api/jobs/run-scheduled.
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
        .prepare("SELECT id, name, owner_email, accent_color, coupon_prefix, offer_valid_days, selected_festivals_json FROM cafes WHERE id = ? AND plan_status = 'active'")
        .all(options.cafeId) as Array<{
        id: string;
        name: string;
        owner_email: string | null;
        accent_color: string;
        coupon_prefix: string;
        offer_valid_days: number;
        selected_festivals_json: string | null;
      }>)
    : (db
        .prepare("SELECT id, name, owner_email, accent_color, coupon_prefix, offer_valid_days, selected_festivals_json FROM cafes WHERE plan_status = 'active'")
        .all() as Array<{
        id: string;
        name: string;
        owner_email: string | null;
        accent_color: string;
        coupon_prefix: string;
        offer_valid_days: number;
        selected_festivals_json: string | null;
      }>);

  const estimatedCredits: Record<CreditChannel, number> = {
    wa_marketing: 0,
    wa_utility: 0,
    email: 0,
    sms: 0,
  };
  let eligibleCount = 0;
  let sentCount = 0;
  let failedCount = 0;
  let refundedCount = 0;
  let skippedDuplicateCount = 0;
  let quotaExhaustedCount = 0;
  const items: Array<ScheduledTaskPreview & { status: string; error?: string }> = [];

  for (const cafe of cafes) {
    const cafeChannels = db
      .prepare('SELECT * FROM cafe_channels WHERE cafe_id = ?')
      .get(cafe.id) as Record<string, string | null> | undefined;
    const tasks = collectEligibleForCafe(db, cafe, refDate);
    eligibleCount += tasks.length;

    for (const task of tasks) {
      estimatedCredits[task.creditChannel] += 1;

      if (dryRun) {
        items.push({ ...task, status: 'DRY_RUN_ELIGIBLE' });
        continue;
      }

      // Idempotency guard: skip if already logged for this cafe+customer+campaign+date
      const dup = db
        .prepare('SELECT id FROM message_logs WHERE idempotency_key = ?')
        .get(task.idempotencyKey);
      if (dup) {
        skippedDuplicateCount++;
        items.push({ ...task, status: 'SKIPPED_DUPLICATE' });
        continue;
      }

      const cust = db
        .prepare('SELECT phone, email, coupon_code FROM customers WHERE id = ? AND cafe_id = ?')
        .get(task.customerId, cafe.id) as { phone: string; email: string | null; coupon_code: string } | undefined;
      if (!cust) continue;

      // Ensure returning guests whose welcome pass was already used receive a fresh unique single-use voucher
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

      const msgId = newId('msg');
      const gate = deductCreditAtomic(db, {
        cafeId: cafe.id,
        channel: task.creditChannel,
        amount: 1,
        reason: `${task.campaignKey} (${sendDateIST})`,
        refId: msgId,
        recipient: task.channel === 'email' ? cust.email || cust.phone : cust.phone,
        body: finalMessage,
        now: refDate,
      });

      if (!gate.allowed) {
        quotaExhaustedCount++;
        items.push({ ...task, message: finalMessage, status: gate.code || 'quota_exhausted', error: gate.message });
        continue;
      }

      let ok = false;
      let status = 'FAILED';
      let adapter: string = task.channel;
      let providerMessageId: string | null = null;
      let httpStatus: number | null = null;
      let errorCode: string | null = null;
      let errorDetail: string | null = null;

      if (task.channel === 'whatsapp') {
        const res = await sendWhatsAppMessage({
          channels: cafeChannels,
          to: cust.phone,
          body: finalMessage,
          category: 'MARKETING',
          bodyParams: [task.customerName.split(' ')[0], cafe.name, activeVoucherCode],
        });
        ok = res.ok;
        status = res.status;
        adapter = res.adapter;
        providerMessageId = res.providerMessageId || null;
        httpStatus = res.httpStatus || null;
        errorCode = res.errorCode || null;
        errorDetail = res.error || null;
      } else if (task.channel === 'email' && cust.email) {
        const res = await sendEmailMessage({
          channels: cafeChannels,
          cafeName: cafe.name,
          accentColor: cafe.accent_color,
          ownerEmail: cafe.owner_email,
          to: cust.email,
          subject: `${cafe.name} — Special Greeting`,
          body: finalMessage,
          couponCode: activeVoucherCode,
        });
        ok = res.ok;
        status = res.status;
        adapter = res.adapter;
        providerMessageId = res.providerMessageId || null;
        httpStatus = res.httpStatus || null;
        errorCode = res.errorCode || null;
        errorDetail = res.error || null;
      } else {
        const res = await sendDltSms({
          to: cust.phone,
          body: finalMessage,
          variableValues: [task.customerName.split(' ')[0], cafe.name, activeVoucherCode],
          kind: 'promotional',
        });
        ok = res.ok;
        status = res.status;
        adapter = res.adapter;
        providerMessageId = res.providerMessageId || null;
        httpStatus = res.httpStatus || null;
        errorCode = res.errorCode || null;
        errorDetail = res.error || null;
      }

      db.prepare(
        `INSERT INTO message_logs (
          id, cafe_id, customer_id, automation_type, channel, adapter, recipient, body,
          status, reason, provider_message_id, provider_http_status, provider_error_code, provider_error_detail,
          idempotency_key, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        msgId,
        cafe.id,
        task.customerId,
        task.campaignKey,
        task.creditChannel,
        adapter,
        task.channel === 'email' ? cust.email || cust.phone : cust.phone,
        finalMessage,
        status,
        errorDetail,
        providerMessageId,
        httpStatus,
        errorCode,
        errorDetail,
        task.idempotencyKey,
        refDate.toISOString()
      );

      if (ok) {
        sentCount++;
        if (task.campaignKey === 'WINBACK') {
          db.prepare('UPDATE customers SET last_winback_at = ? WHERE id = ? AND cafe_id = ?').run(
            refDate.toISOString(),
            task.customerId,
            cafe.id
          );
        }
        items.push({ ...task, status });
      } else {
        failedCount++;
        refundCreditAtomic(db, {
          cafeId: cafe.id,
          channel: task.creditChannel,
          amount: 1,
          reason: `Refund: ${errorCode || status} on ${task.campaignKey}`,
          refId: msgId,
          now: refDate,
        });
        refundedCount++;
        items.push({ ...task, status, error: errorDetail || undefined });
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
    items,
  };
}

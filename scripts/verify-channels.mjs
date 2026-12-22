import 'dotenv/config';
import { createDb, initSchema, checkDatabaseHealth } from '../apps/api/dist/db/client.js';
import { checkWhatsAppHealth } from '../apps/api/dist/adapters/whatsapp.js';
import { checkBrevoHealth } from '../apps/api/dist/adapters/email.js';
import { checkSmsHealth } from '../apps/api/dist/services/sms/index.js';

function badge(status) {
  if (status === 'PASS') return '[PASS]              ';
  if (status === 'MISSING_CREDENTIAL') return '[MISSING_CREDENTIAL]';
  return '[FAIL]              ';
}

console.log('\n=== TableBack Live Channel & Infrastructure Diagnostics ===\n');

// 1. Database
let dbResult;
try {
  const db = createDb();
  initSchema(db);
  dbResult = await checkDatabaseHealth(db);
  console.log(
    `${badge(dbResult.ok ? 'PASS' : 'FAIL')} Database (${dbResult.engine}) — ${dbResult.ok ? `OK (${dbResult.latencyMs}ms)` : dbResult.error}`
  );
} catch (err) {
  console.log(`${badge('FAIL')} Database — ${err instanceof Error ? err.message : String(err)}`);
}

// 2. Meta WhatsApp Cloud API
const wa = await checkWhatsAppHealth();
console.log(
  `${badge(wa.status)} Meta WhatsApp (${wa.graphVersion}) — ${wa.httpStatus ? `HTTP ${wa.httpStatus} · ` : ''}${wa.message}`
);

// 3. Brevo Email
const brevo = await checkBrevoHealth();
console.log(
  `${badge(brevo.status)} Brevo Email — ${brevo.httpStatus ? `HTTP ${brevo.httpStatus} · ` : ''}${brevo.message}`
);

// 4. Indian DLT SMS
const sms = await checkSmsHealth();
console.log(
  `${badge(sms.status)} Indian DLT SMS (${sms.provider || 'unset'}) — ${sms.httpStatus ? `HTTP ${sms.httpStatus} · ` : ''}${sms.message}`
);

// 5. Cron Config
const cronOk = Boolean(process.env.CRON_SECRET && process.env.CRON_SECRET.trim().length >= 12);
console.log(
  `${badge(cronOk ? 'PASS' : 'MISSING_CREDENTIAL')} Cron Scheduler — ${cronOk ? 'CRON_SECRET configured' : 'CRON_SECRET missing (or < 12 chars)'}`
);

console.log('\nNote: No fake success is ever reported. Add missing keys to .env and re-run.\n');

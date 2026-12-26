import 'dotenv/config';
import { createDb, initSchema, checkDatabaseHealth } from '../apps/api/dist/db/client.js';
import { checkWhatsAppHealth, getEmbeddedSignupPublicConfig, getMetaWaEnv } from '../apps/api/dist/adapters/whatsapp.js';

function badge(status) {
  if (status === 'PASS') return '[PASS]              ';
  if (status === 'MISSING_CREDENTIAL') return '[MISSING_CREDENTIAL]';
  return '[FAIL]              ';
}

console.log('\n=== TableBack Meta WhatsApp Cloud API Diagnostics ===\n');

// 1. Database
try {
  const db = createDb();
  initSchema(db);
  const dbResult = await checkDatabaseHealth(db);
  console.log(
    `${badge(dbResult.ok ? 'PASS' : 'FAIL')} Database (${dbResult.engine}) — ${dbResult.ok ? `OK (${dbResult.latencyMs}ms)` : dbResult.error}`
  );
} catch (err) {
  console.log(`${badge('FAIL')} Database — ${err instanceof Error ? err.message : String(err)}`);
}

// 2. Master Meta WhatsApp Cloud API
const wa = await checkWhatsAppHealth();
console.log(
  `${badge(wa.status)} Master Meta WhatsApp (${wa.graphVersion}) — ${wa.httpStatus ? `HTTP ${wa.httpStatus} · ` : ''}${wa.message}`
);

// 3. Meta Embedded Signup (Tech Provider multi-cafe onboarding)
const embedded = getEmbeddedSignupPublicConfig();
console.log(
  `${badge(embedded.enabled ? 'PASS' : 'MISSING_CREDENTIAL')} Meta Embedded Signup — ${
    embedded.enabled
      ? `Ready (App ID: ${embedded.appId})`
      : 'Missing META_APP_ID, META_APP_SECRET, or META_CONFIG_ID'
  }`
);

// 4. Meta Webhook Signature Verification
const env = getMetaWaEnv();
const webhookOk = Boolean(env.verifyToken && env.appSecret);
console.log(
  `${badge(webhookOk ? 'PASS' : 'MISSING_CREDENTIAL')} Meta Webhook Guard — ${
    webhookOk
      ? 'Verify token & X-Hub-Signature-256 secret configured'
      : 'Missing META_WEBHOOK_VERIFY_TOKEN or META_APP_SECRET'
  }`
);

// 5. Meta Extended Credit Line (centralized billing for client WABAs)
console.log(
  `${badge(env.creditLineId ? 'PASS' : 'MISSING_CREDENTIAL')} Meta Credit Line — ${
    env.creditLineId
      ? `Configured (ID: ${env.creditLineId})`
      : 'META_CREDIT_LINE_ID unset (optional for shared central WABA)'
  }`
);

// 6. Cron Config
const cronOk = Boolean(process.env.CRON_SECRET && process.env.CRON_SECRET.trim().length >= 12);
console.log(
  `${badge(cronOk ? 'PASS' : 'MISSING_CREDENTIAL')} Cron Scheduler — ${cronOk ? 'CRON_SECRET configured' : 'CRON_SECRET missing (or < 12 chars)'}`
);

console.log('\nNote: No fake success is ever reported. Add missing Meta keys to .env and re-run.\n');

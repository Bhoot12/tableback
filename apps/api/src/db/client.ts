import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { checkPgHealth, hasPostgresConfig } from './pgClient.js';

export type AppDb = DatabaseSync;

export function createDb(dbPath?: string): AppDb {
  const targetPath = dbPath || process.env.SQLITE_PATH || path.resolve(process.cwd(), 'data', 'tableback.sqlite');
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }
  const db = new DatabaseSync(targetPath);
  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  return db;
}

export function initSchema(db: AppDb): void {
  db.exec(`
    -- 1. Cafes (Tenants)
    CREATE TABLE IF NOT EXISTS cafes (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT 'Specialty Coffee & Kitchen',
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      accent_color TEXT NOT NULL DEFAULT '#B85A2B',
      logo_initials TEXT NOT NULL,
      logo_url TEXT,
      cover_image_url TEXT,
      welcome_offer_title TEXT NOT NULL DEFAULT '20% OFF your next visit',
      welcome_offer_desc TEXT NOT NULL DEFAULT 'Show this code at billing within 30 days.',
      offer_discount_type TEXT NOT NULL DEFAULT 'percent',
      offer_discount_value INTEGER NOT NULL DEFAULT 20,
      offer_min_bill INTEGER NOT NULL DEFAULT 0,
      offer_audience TEXT NOT NULL DEFAULT 'all',
      offer_valid_days INTEGER NOT NULL DEFAULT 30,
      coupon_prefix TEXT NOT NULL DEFAULT 'TB',
      plan_tier TEXT NOT NULL DEFAULT 'starter',
      plan_status TEXT NOT NULL DEFAULT 'active',
      plan_expires_at TEXT NOT NULL,
      billing_cycle_start TEXT NOT NULL,
      stamp_card_enabled INTEGER NOT NULL DEFAULT 0,
      stamp_target INTEGER NOT NULL DEFAULT 5,
      stamp_reward TEXT NOT NULL DEFAULT 'Free cold coffee',
      wa_community_url TEXT,
      guest_form_config_json TEXT,
      selected_festivals_json TEXT NOT NULL DEFAULT '["diwali","holi","new_year"]',
      auto_fallback_email INTEGER NOT NULL DEFAULT 1,
      owner_email TEXT,
      owner_whatsapp TEXT,
      wa_api_locked INTEGER NOT NULL DEFAULT 0,
      wa_api_lock_reason TEXT,
      hourly_wa_limit INTEGER NOT NULL DEFAULT 60,
      owner_pin_hash TEXT NOT NULL,
      cashier_pin_hash TEXT NOT NULL,
      owner_pin_version INTEGER NOT NULL DEFAULT 1,
      staff_pin_version INTEGER NOT NULL DEFAULT 1,
      standee_theme TEXT NOT NULL DEFAULT 'cute_crew',
      created_at TEXT NOT NULL
    );

    -- 2. Users (RBAC: super_admin, cafe_owner, cashier)
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      cafe_id TEXT REFERENCES cafes(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('super_admin', 'cafe_owner', 'cashier')),
      email TEXT,
      name TEXT NOT NULL,
      password_hash TEXT,
      pin_hash TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    -- 3. DB-backed Plan Configs (Super-Admin editable)
    CREATE TABLE IF NOT EXISTS plan_configs (
      tier TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price_monthly_inr INTEGER NOT NULL,
      wa_marketing_cap INTEGER NOT NULL DEFAULT 0,
      wa_utility_cap INTEGER NOT NULL DEFAULT 0,
      email_cap INTEGER NOT NULL DEFAULT 0,
      sms_cap INTEGER NOT NULL DEFAULT 0,
      hourly_burst_limit INTEGER NOT NULL DEFAULT 60,
      updated_at TEXT NOT NULL
    );

    -- 4. Tenant Quotas (Centralized Prepaid WhatsApp Balances)
    CREATE TABLE IF NOT EXISTS tenant_quotas (
      cafe_id TEXT PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
      month_key TEXT NOT NULL,
      wa_marketing_remaining INTEGER NOT NULL DEFAULT 0,
      wa_utility_remaining INTEGER NOT NULL DEFAULT 0,
      wa_marketing_topup_remaining INTEGER NOT NULL DEFAULT 0,
      wa_utility_topup_remaining INTEGER NOT NULL DEFAULT 0,
      email_remaining INTEGER NOT NULL DEFAULT 0,
      sms_remaining INTEGER NOT NULL DEFAULT 0,
      wa_marketing_used INTEGER NOT NULL DEFAULT 0,
      wa_utility_used INTEGER NOT NULL DEFAULT 0,
      email_used INTEGER NOT NULL DEFAULT 0,
      sms_used INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    -- 5. Immutable Credit Ledger (Debits, Refunds & Refills)
    CREATE TABLE IF NOT EXISTS credit_ledger (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      channel TEXT NOT NULL CHECK (channel IN ('wa_marketing', 'wa_utility')),
      delta INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      reason TEXT NOT NULL,
      ref_id TEXT,
      created_at TEXT NOT NULL
    );

    -- 6. Customers
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      birthday TEXT,
      custom_answer TEXT,
      table_code TEXT,
      opt_in INTEGER NOT NULL DEFAULT 1,
      opt_in_at TEXT,
      unsubscribed_at TEXT,
      wa_suppressed_at TEXT,
      email_suppressed_at TEXT,
      unsubscribe_token TEXT NOT NULL UNIQUE,
      coupon_code TEXT NOT NULL,
      coupon_redeemed_at TEXT,
      stamps_count INTEGER NOT NULL DEFAULT 0,
      total_visits INTEGER NOT NULL DEFAULT 1,
      total_spend INTEGER NOT NULL DEFAULT 0,
      last_visit_at TEXT,
      last_bday7_year INTEGER,
      last_bday0_year INTEGER,
      last_winback_at TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(cafe_id, phone),
      UNIQUE(cafe_id, coupon_code)
    );

    -- 7. QR Passes
    CREATE TABLE IF NOT EXISTS qr_passes (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      coupon_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'expired')),
      expires_at TEXT,
      redeemed_at TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(cafe_id, coupon_code)
    );

    -- 8. Redemptions
    CREATE TABLE IF NOT EXISTS redemptions (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      coupon_code TEXT NOT NULL,
      bill_amount INTEGER NOT NULL DEFAULT 0,
      stamp_added INTEGER NOT NULL DEFAULT 0,
      redeemed_by TEXT NOT NULL DEFAULT 'cashier',
      created_at TEXT NOT NULL
    );

    -- 9. Campaigns
    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      channel TEXT NOT NULL,
      body TEXT NOT NULL,
      image_url TEXT,
      recipient_count INTEGER NOT NULL DEFAULT 0,
      sent_count INTEGER NOT NULL DEFAULT 0,
      blocked_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'COMPLETED',
      created_at TEXT NOT NULL
    );

    -- 10. Message Templates (Strict UTILITY vs MARKETING separation)
    CREATE TABLE IF NOT EXISTS message_templates (
      id TEXT PRIMARY KEY,
      cafe_id TEXT REFERENCES cafes(id) ON DELETE CASCADE,
      channel TEXT NOT NULL CHECK (channel IN ('whatsapp')),
      category TEXT NOT NULL CHECK (category IN ('UTILITY', 'MARKETING')),
      name TEXT NOT NULL,
      provider_template_id TEXT,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    -- 11. Subscriptions (Razorpay + Manual UPI)
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      plan_tier TEXT NOT NULL,
      amount_inr INTEGER NOT NULL,
      provider TEXT NOT NULL CHECK (provider IN ('razorpay', 'upi_manual', 'admin_grant', 'trial')),
      provider_payment_id TEXT UNIQUE,
      utr_number TEXT,
      status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'expired', 'failed')),
      starts_at TEXT,
      ends_at TEXT,
      approved_by TEXT,
      created_at TEXT NOT NULL
    );

    -- 12. Webhook Events (Audit + Idempotency)
    CREATE TABLE IF NOT EXISTS webhook_events (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL CHECK (provider IN ('meta', 'razorpay')),
      event_id TEXT NOT NULL UNIQUE,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      signature_valid INTEGER NOT NULL DEFAULT 0,
      processed_at TEXT,
      created_at TEXT NOT NULL
    );

    -- 13. Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      cafe_id TEXT REFERENCES cafes(id) ON DELETE SET NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      details_json TEXT,
      created_at TEXT NOT NULL
    );

    -- 14. Message Logs (Delivery & Provider Errors + Idempotency)
    CREATE TABLE IF NOT EXISTS message_logs (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
      campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
      automation_type TEXT,
      channel TEXT NOT NULL,
      adapter TEXT NOT NULL,
      recipient TEXT NOT NULL,
      subject TEXT,
      body TEXT NOT NULL,
      html_body TEXT,
      sms_credits INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      reason TEXT,
      provider_message_id TEXT,
      provider_http_status INTEGER,
      provider_error_code TEXT,
      provider_error_detail TEXT,
      idempotency_key TEXT,
      created_at TEXT NOT NULL
    );

    -- Compatibility & Operational Tables
    CREATE TABLE IF NOT EXISTS cafe_quotas (
      cafe_id TEXT PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
      month_key TEXT NOT NULL,
      email_used INTEGER NOT NULL DEFAULT 0,
      email_topup INTEGER NOT NULL DEFAULT 0,
      wa_used INTEGER NOT NULL DEFAULT 0,
      wa_topup INTEGER NOT NULL DEFAULT 0,
      sms_used INTEGER NOT NULL DEFAULT 0,
      sms_topup INTEGER NOT NULL DEFAULT 0,
      sms_subwallet_enabled INTEGER NOT NULL DEFAULT 0,
      sms_subwallet_balance INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cafe_channels (
      cafe_id TEXT PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
      wa_mode TEXT NOT NULL DEFAULT 'central',
      wa_waba_id TEXT,
      wa_phone_number_id TEXT,
      wa_display_phone TEXT,
      wa_token_enc TEXT,
      wa_token_hint TEXT,
      wa_verification_status TEXT NOT NULL DEFAULT 'not_connected',
      wa_quality_rating TEXT NOT NULL DEFAULT 'UNKNOWN',
      wa_business_id TEXT,
      wa_credit_line_attached INTEGER NOT NULL DEFAULT 0,
      wa_connected_at TEXT,
      wa_last_health_check_at TEXT,
      wa_last_error TEXT,
      updated_at TEXT NOT NULL
    );

    -- Global platform controls (24/7 WhatsApp API kill-switch & daily safety cap)
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cafe_tables (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      label TEXT NOT NULL,
      scan_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE(cafe_id, code)
    );

    CREATE TABLE IF NOT EXISTS automations (
      cafe_id TEXT PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
      welcome_enabled INTEGER NOT NULL DEFAULT 1,
      welcome_channel TEXT NOT NULL DEFAULT 'whatsapp',
      owner_consent_enabled INTEGER NOT NULL DEFAULT 0,
      bday7_enabled INTEGER NOT NULL DEFAULT 1,
      bday7_channel TEXT NOT NULL DEFAULT 'whatsapp',
      bday7_template TEXT NOT NULL DEFAULT 'Hi {{name}}! Your birthday week starts soon at {{cafe}}. Show {{code}} for a complimentary treat.',
      bday7_image_url TEXT,
      bday0_enabled INTEGER NOT NULL DEFAULT 1,
      bday0_channel TEXT NOT NULL DEFAULT 'whatsapp',
      bday0_template TEXT NOT NULL DEFAULT 'Happy Birthday {{name}}! Enjoy a warm treat from {{cafe}}. Show code {{code}} at billing.',
      bday0_image_url TEXT,
      winback_enabled INTEGER NOT NULL DEFAULT 1,
      winback_days INTEGER NOT NULL DEFAULT 30,
      winback_channel TEXT NOT NULL DEFAULT 'whatsapp',
      winback_template TEXT NOT NULL DEFAULT 'Hi {{name}}, we miss seeing you at {{cafe}}! Enjoy 15% OFF your next cup with code {{code}}.',
      winback_image_url TEXT,
      community_post_text TEXT,
      community_post_image_url TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      invoice_number TEXT NOT NULL UNIQUE,
      kind TEXT NOT NULL,
      plan_tier TEXT,
      months INTEGER NOT NULL DEFAULT 1,
      topup_pack TEXT,
      amount_inr INTEGER NOT NULL,
      setup_fee_waived INTEGER NOT NULL DEFAULT 0,
      method TEXT NOT NULL,
      status TEXT NOT NULL,
      razorpay_order_id TEXT,
      razorpay_payment_id TEXT,
      utr_number TEXT,
      screenshot_note TEXT,
      admin_note TEXT,
      created_at TEXT NOT NULL,
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_codes (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      purpose TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      attempts INTEGER NOT NULL DEFAULT 0,
      delivery_mode TEXT,
      created_at TEXT NOT NULL
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_customers_cafe ON customers(cafe_id);
    CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
    CREATE INDEX IF NOT EXISTS idx_qr_passes_cafe ON qr_passes(cafe_id, status);
    CREATE INDEX IF NOT EXISTS idx_redemptions_cafe ON redemptions(cafe_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_message_logs_cafe ON message_logs(cafe_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_credit_ledger_cafe ON credit_ledger(cafe_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_cafe ON subscriptions(cafe_id, status);
    CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_users_cafe ON users(cafe_id, role);
  `);

  // Safe idempotent column migrations for existing SQLite databases
  const safeAddColumn = (table: string, col: string, ddl: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    if (!cols.some((c) => c.name === col)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${ddl}`);
    }
  };

  safeAddColumn('cafes', 'offer_discount_type', "TEXT NOT NULL DEFAULT 'percent'");
  safeAddColumn('cafes', 'offer_discount_value', 'INTEGER NOT NULL DEFAULT 20');
  safeAddColumn('cafes', 'offer_min_bill', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('cafes', 'offer_audience', "TEXT NOT NULL DEFAULT 'all'");
  safeAddColumn('cafes', 'offer_valid_days', 'INTEGER NOT NULL DEFAULT 30');
  safeAddColumn('cafes', 'owner_email', 'TEXT');
  safeAddColumn('cafes', 'logo_url', 'TEXT');
  safeAddColumn('cafes', 'cover_image_url', 'TEXT');
  safeAddColumn('cafes', 'owner_pin_version', 'INTEGER NOT NULL DEFAULT 1');
  safeAddColumn('cafes', 'staff_pin_version', 'INTEGER NOT NULL DEFAULT 1');
  safeAddColumn('cafes', 'standee_theme', "TEXT NOT NULL DEFAULT 'cute_crew'");
  safeAddColumn('cafes', 'guest_form_config_json', 'TEXT');
  safeAddColumn('cafes', 'selected_festivals_json', 'TEXT NOT NULL DEFAULT \'["diwali","holi","new_year"]\'');
  safeAddColumn('cafes', 'owner_whatsapp', 'TEXT');
  safeAddColumn('cafes', 'wa_api_locked', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('cafes', 'wa_api_lock_reason', 'TEXT');
  safeAddColumn('cafes', 'hourly_wa_limit', 'INTEGER NOT NULL DEFAULT 60');

  safeAddColumn('cafe_channels', 'wa_verification_status', "TEXT NOT NULL DEFAULT 'not_connected'");
  safeAddColumn('cafe_channels', 'wa_quality_rating', "TEXT NOT NULL DEFAULT 'UNKNOWN'");
  safeAddColumn('cafe_channels', 'wa_business_id', 'TEXT');
  safeAddColumn('cafe_channels', 'wa_credit_line_attached', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('cafe_channels', 'wa_connected_at', 'TEXT');
  safeAddColumn('cafe_channels', 'wa_last_health_check_at', 'TEXT');
  safeAddColumn('cafe_channels', 'wa_last_error', 'TEXT');

  safeAddColumn('tenant_quotas', 'wa_marketing_topup_remaining', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('tenant_quotas', 'wa_utility_topup_remaining', 'INTEGER NOT NULL DEFAULT 0');

  safeAddColumn('plan_configs', 'hourly_burst_limit', 'INTEGER NOT NULL DEFAULT 60');

  safeAddColumn('customers', 'custom_answer', 'TEXT');
  safeAddColumn('customers', 'wa_suppressed_at', 'TEXT');
  safeAddColumn('customers', 'email_suppressed_at', 'TEXT');

  safeAddColumn('campaigns', 'image_url', 'TEXT');

  safeAddColumn('automations', 'owner_consent_enabled', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('automations', 'bday7_image_url', 'TEXT');
  safeAddColumn('automations', 'bday0_image_url', 'TEXT');
  safeAddColumn('automations', 'winback_image_url', 'TEXT');
  safeAddColumn('automations', 'community_post_text', 'TEXT');
  safeAddColumn('automations', 'community_post_image_url', 'TEXT');

  safeAddColumn('message_logs', 'provider_message_id', 'TEXT');
  safeAddColumn('message_logs', 'provider_http_status', 'INTEGER');
  safeAddColumn('message_logs', 'provider_error_code', 'TEXT');
  safeAddColumn('message_logs', 'provider_error_detail', 'TEXT');
  safeAddColumn('message_logs', 'idempotency_key', 'TEXT');
  safeAddColumn('message_logs', 'credit_refunded', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('security_codes', 'attempts', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('security_codes', 'delivery_mode', 'TEXT');

  // V4.3 multi-vertical, unbundled DPDP consent, and 14-day pilot columns
  safeAddColumn('cafes', 'vertical_type', "TEXT NOT NULL DEFAULT 'generic'");
  safeAddColumn('cafes', 'wa_link_kind', "TEXT NOT NULL DEFAULT 'channel'");
  safeAddColumn('cafes', 'pilot_started_at', 'TEXT');
  safeAddColumn('cafes', 'pilot_ends_at', 'TEXT');
  safeAddColumn('customers', 'marketing_opt_in', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('customers', 'marketing_opt_in_at', 'TEXT');

  db.exec(`
    CREATE TABLE IF NOT EXISTS uploaded_media (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      data BLOB NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS global_wa_suppressions (
      pepper_version INTEGER NOT NULL,
      phone_hmac TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (pepper_version, phone_hmac)
    );

    CREATE TABLE IF NOT EXISTS data_requests (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL,
      phone_hmac TEXT NOT NULL,
      request_type TEXT NOT NULL,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'received',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cashier_idempotency (
      key TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL,
      response_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_message_logs_provider_id ON message_logs(provider_message_id);
    CREATE INDEX IF NOT EXISTS idx_cafe_channels_phone_id ON cafe_channels(wa_phone_number_id);
    CREATE INDEX IF NOT EXISTS idx_cafe_channels_waba_id ON cafe_channels(wa_waba_id);
    CREATE INDEX IF NOT EXISTS idx_uploaded_media_cafe ON uploaded_media(cafe_id);
    CREATE INDEX IF NOT EXISTS idx_data_requests_cafe ON data_requests(cafe_id, created_at);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_message_logs_idempotency
    ON message_logs(idempotency_key)
    WHERE idempotency_key IS NOT NULL;
  `);

  // Seed default DB-backed V4.3 Option 1 plan_configs (₹0 Survival / ₹499 / ₹999 / ₹1,999 + ₹5 Test Pass)
  const now = new Date().toISOString();
  const upsertPlan = db.prepare(`
    INSERT OR IGNORE INTO plan_configs (tier, name, price_monthly_inr, wa_marketing_cap, wa_utility_cap, email_cap, sms_cap, hourly_burst_limit, updated_at)
    VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?)
  `);
  upsertPlan.run('free_survival', '₹0 Survival', 0, 0, 0, 20, now);
  upsertPlan.run('test', 'Test Pass', 5, 3, 5, 20, now);
  upsertPlan.run('starter', 'Starter', 499, 50, 0, 60, now);
  upsertPlan.run('growth', 'Growth', 999, 100, 0, 120, now);
  upsertPlan.run('pro', 'Pro', 1999, 250, 0, 250, now);

  // Idempotent migrations for pre-existing DBs that still have older 500/699/1000/1499/2000/2999 defaults
  db.prepare(`UPDATE plan_configs SET email_cap = 0, sms_cap = 0, updated_at = ? WHERE email_cap != 0 OR sms_cap != 0`).run(now);
  db.prepare(`UPDATE plan_configs SET wa_marketing_cap = 3, wa_utility_cap = 5, hourly_burst_limit = 20, updated_at = ? WHERE tier = 'test' AND ((wa_marketing_cap = 10 AND wa_utility_cap = 10) OR (wa_marketing_cap = 15 AND wa_utility_cap = 25))`).run(now);
  db.prepare(`UPDATE plan_configs SET price_monthly_inr = 499, wa_marketing_cap = 50, wa_utility_cap = 0, hourly_burst_limit = 60, updated_at = ? WHERE tier = 'starter' AND (price_monthly_inr = 699 OR (price_monthly_inr = 500 AND (wa_marketing_cap = 200 OR wa_marketing_cap = 250)))`).run(now);
  db.prepare(`UPDATE plan_configs SET price_monthly_inr = 999, wa_marketing_cap = 100, wa_utility_cap = 0, hourly_burst_limit = 120, updated_at = ? WHERE tier = 'growth' AND (price_monthly_inr = 1499 OR (price_monthly_inr = 1000 AND (wa_marketing_cap = 450 OR wa_marketing_cap = 550)))`).run(now);
  db.prepare(`UPDATE plan_configs SET price_monthly_inr = 1999, wa_marketing_cap = 250, wa_utility_cap = 0, hourly_burst_limit = 250, updated_at = ? WHERE tier = 'pro' AND (price_monthly_inr = 2999 OR (price_monthly_inr = 2000 AND (wa_marketing_cap = 1000 OR wa_marketing_cap = 1200)))`).run(now);

  // Gate 2: Stop burning paid Meta WhatsApp messages on QR pass receipts
  db.prepare(`UPDATE automations SET welcome_enabled = 0 WHERE welcome_enabled != 0`).run();

  // Migrate any legacy automation channels to WhatsApp
  db.prepare(`
    UPDATE automations
    SET welcome_channel = 'whatsapp',
        bday7_channel = 'whatsapp',
        bday0_channel = 'whatsapp',
        winback_channel = 'whatsapp'
    WHERE welcome_channel != 'whatsapp' OR bday7_channel != 'whatsapp' OR bday0_channel != 'whatsapp' OR winback_channel != 'whatsapp'
  `).run();

  // Seed default global 24/7 WhatsApp API guard settings
  const upsertSetting = db.prepare('INSERT OR IGNORE INTO system_settings (key, value, updated_at) VALUES (?, ?, ?)');
  upsertSetting.run('global_wa_paused', '0', now);
  upsertSetting.run('global_wa_daily_cap', '10000', now);
}

export async function checkDatabaseHealth(db: AppDb): Promise<{
  ok: boolean;
  engine: 'postgresql' | 'sqlite';
  latencyMs?: number;
  error?: string;
}> {
  if (hasPostgresConfig()) {
    const pgHealth = await checkPgHealth();
    return { engine: 'postgresql', ...pgHealth };
  }
  const start = Date.now();
  try {
    db.prepare('SELECT 1 AS ok').get();
    return { ok: true, engine: 'sqlite', latencyMs: Date.now() - start };
  } catch (err) {
    return { ok: false, engine: 'sqlite', error: err instanceof Error ? err.message : 'SQLite health error' };
  }
}

let sharedDb: AppDb | null = null;

export function getDb(): AppDb {
  if (!sharedDb) {
    sharedDb = createDb();
    initSchema(sharedDb);
  }
  return sharedDb;
}

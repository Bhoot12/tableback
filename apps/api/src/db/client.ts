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
      updated_at TEXT NOT NULL
    );

    -- 4. Tenant Quotas (Centralized Prepaid Balances)
    CREATE TABLE IF NOT EXISTS tenant_quotas (
      cafe_id TEXT PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
      month_key TEXT NOT NULL,
      wa_marketing_remaining INTEGER NOT NULL DEFAULT 0,
      wa_utility_remaining INTEGER NOT NULL DEFAULT 0,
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
      channel TEXT NOT NULL CHECK (channel IN ('wa_marketing', 'wa_utility', 'email', 'sms')),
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
      channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'sms')),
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
      provider TEXT NOT NULL CHECK (provider IN ('meta', 'brevo', 'razorpay')),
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
      email_mode TEXT NOT NULL DEFAULT 'central_brevo',
      email_sender TEXT,
      email_sender_name TEXT,
      email_secret_enc TEXT,
      email_secret_hint TEXT,
      sms_mode TEXT NOT NULL DEFAULT 'central_dlt',
      sms_sender_id TEXT,
      sms_entity_id TEXT,
      sms_template_id TEXT,
      sms_secret_enc TEXT,
      sms_secret_hint TEXT,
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
      bday7_enabled INTEGER NOT NULL DEFAULT 1,
      bday7_channel TEXT NOT NULL DEFAULT 'whatsapp',
      bday7_template TEXT NOT NULL DEFAULT 'Hi {{name}}! Your birthday week starts soon at {{cafe}}. Show {{code}} for a complimentary treat.',
      bday0_enabled INTEGER NOT NULL DEFAULT 1,
      bday0_channel TEXT NOT NULL DEFAULT 'whatsapp',
      bday0_template TEXT NOT NULL DEFAULT 'Happy Birthday {{name}}! Enjoy a warm treat from {{cafe}}. Show code {{code}} at billing.',
      winback_enabled INTEGER NOT NULL DEFAULT 1,
      winback_days INTEGER NOT NULL DEFAULT 30,
      winback_channel TEXT NOT NULL DEFAULT 'email',
      winback_template TEXT NOT NULL DEFAULT 'Hi {{name}}, we miss seeing you at {{cafe}}! Enjoy 15% OFF your next cup with code {{code}}.',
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

  safeAddColumn('customers', 'custom_answer', 'TEXT');
  safeAddColumn('customers', 'wa_suppressed_at', 'TEXT');
  safeAddColumn('customers', 'email_suppressed_at', 'TEXT');

  safeAddColumn('campaigns', 'image_url', 'TEXT');

  safeAddColumn('message_logs', 'provider_message_id', 'TEXT');
  safeAddColumn('message_logs', 'provider_http_status', 'INTEGER');
  safeAddColumn('message_logs', 'provider_error_code', 'TEXT');
  safeAddColumn('message_logs', 'provider_error_detail', 'TEXT');
  safeAddColumn('message_logs', 'idempotency_key', 'TEXT');
  safeAddColumn('security_codes', 'attempts', 'INTEGER NOT NULL DEFAULT 0');
  safeAddColumn('security_codes', 'delivery_mode', 'TEXT');

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_message_logs_provider_id ON message_logs(provider_message_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_message_logs_idempotency
    ON message_logs(idempotency_key)
    WHERE idempotency_key IS NOT NULL;
  `);

  // Seed default DB-backed plan_configs (editable by Super-Admin)
  const now = new Date().toISOString();
  const upsertPlan = db.prepare(`
    INSERT OR IGNORE INTO plan_configs (tier, name, price_monthly_inr, wa_marketing_cap, wa_utility_cap, email_cap, sms_cap, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  upsertPlan.run('test', 'Test Pass', 5, 10, 10, 20, 0, now);
  upsertPlan.run('starter', 'Starter', 500, 200, 300, 500, 0, now);
  upsertPlan.run('growth', 'Growth', 1000, 450, 600, 1500, 0, now);
  upsertPlan.run('pro', 'Pro', 2000, 1000, 1500, 3000, 0, now);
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

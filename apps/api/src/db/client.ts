import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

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
    CREATE TABLE IF NOT EXISTS cafes (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT 'Specialty Coffee & Kitchen',
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      accent_color TEXT NOT NULL DEFAULT '#B3612D',
      logo_initials TEXT NOT NULL,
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
      auto_fallback_email INTEGER NOT NULL DEFAULT 1,
      owner_email TEXT,
      owner_pin_hash TEXT NOT NULL,
      cashier_pin_hash TEXT NOT NULL,
      staff_pin_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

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
      wa_mode TEXT NOT NULL DEFAULT 'community',
      wa_waba_id TEXT,
      wa_phone_number_id TEXT,
      wa_display_phone TEXT,
      wa_token_enc TEXT,
      wa_token_hint TEXT,
      email_mode TEXT NOT NULL DEFAULT 'sandbox',
      email_sender TEXT,
      email_sender_name TEXT,
      email_secret_enc TEXT,
      email_secret_hint TEXT,
      sms_mode TEXT NOT NULL DEFAULT 'sim_tap',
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

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      birthday TEXT,
      table_code TEXT,
      opt_in INTEGER NOT NULL DEFAULT 1,
      opt_in_at TEXT,
      unsubscribed_at TEXT,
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

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      channel TEXT NOT NULL,
      body TEXT NOT NULL,
      recipient_count INTEGER NOT NULL DEFAULT 0,
      sent_count INTEGER NOT NULL DEFAULT 0,
      blocked_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'COMPLETED',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS automations (
      cafe_id TEXT PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
      welcome_enabled INTEGER NOT NULL DEFAULT 1,
      welcome_channel TEXT NOT NULL DEFAULT 'email',
      bday7_enabled INTEGER NOT NULL DEFAULT 1,
      bday7_channel TEXT NOT NULL DEFAULT 'whatsapp',
      bday7_template TEXT NOT NULL DEFAULT 'Hi {{name}}! Your birthday week starts soon at {{cafe}}. Show {{code}} for a complimentary dessert with your table.',
      bday0_enabled INTEGER NOT NULL DEFAULT 1,
      bday0_channel TEXT NOT NULL DEFAULT 'whatsapp',
      bday0_template TEXT NOT NULL DEFAULT 'Happy Birthday {{name}}! Wishing you a warm year ahead from all of us at {{cafe}}. Drop by with {{code}} for your birthday treat.',
      winback_enabled INTEGER NOT NULL DEFAULT 1,
      winback_days INTEGER NOT NULL DEFAULT 30,
      winback_channel TEXT NOT NULL DEFAULT 'email',
      winback_template TEXT NOT NULL DEFAULT 'Hi {{name}}, we miss seeing you at {{cafe}}! Enjoy 15% OFF your next cup with code {{code}}.',
      updated_at TEXT NOT NULL
    );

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
      created_at TEXT NOT NULL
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

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      cafe_id TEXT REFERENCES cafes(id) ON DELETE SET NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      details_json TEXT,
      created_at TEXT NOT NULL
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
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_customers_cafe ON customers(cafe_id);
    CREATE INDEX IF NOT EXISTS idx_redemptions_cafe ON redemptions(cafe_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_message_logs_cafe ON message_logs(cafe_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status, created_at);
  `);

  // Safe idempotent migrations for pre-existing local SQLite databases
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
  safeAddColumn('cafes', 'staff_pin_version', 'INTEGER NOT NULL DEFAULT 1');
  safeAddColumn('campaigns', 'image_url', 'TEXT');
}

let sharedDb: AppDb | null = null;

export function getDb(): AppDb {
  if (!sharedDb) {
    sharedDb = createDb();
    initSchema(sharedDb);
  }
  return sharedDb;
}

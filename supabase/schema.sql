-- TableBack Production Schema for PostgreSQL (Supabase / Neon / Render Postgres)
-- Matches apps/api/src/db/client.ts 1:1 with strict foreign keys & indexes.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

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
  offer_discount_value INT NOT NULL DEFAULT 20,
  offer_min_bill INT NOT NULL DEFAULT 0,
  offer_audience TEXT NOT NULL DEFAULT 'all',
  offer_valid_days INT NOT NULL DEFAULT 30,
  coupon_prefix TEXT NOT NULL DEFAULT 'TB',
  plan_tier TEXT NOT NULL DEFAULT 'starter' CHECK (plan_tier IN ('test', 'starter', 'growth', 'pro')),
  plan_status TEXT NOT NULL DEFAULT 'active' CHECK (plan_status IN ('active', 'suspended', 'expired')),
  plan_expires_at TIMESTAMPTZ NOT NULL,
  billing_cycle_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  stamp_card_enabled BOOLEAN NOT NULL DEFAULT false,
  stamp_target INT NOT NULL DEFAULT 5,
  stamp_reward TEXT NOT NULL DEFAULT 'Free cold coffee',
  wa_community_url TEXT,
  guest_form_config_json TEXT,
  selected_festivals_json TEXT NOT NULL DEFAULT '["diwali","holi","new_year"]',
  owner_whatsapp TEXT,
  wa_api_locked BOOLEAN NOT NULL DEFAULT false,
  wa_api_lock_reason TEXT,
  hourly_wa_limit INT NOT NULL DEFAULT 60,
  owner_pin_hash TEXT NOT NULL,
  cashier_pin_hash TEXT NOT NULL,
  owner_pin_version INT NOT NULL DEFAULT 1,
  staff_pin_version INT NOT NULL DEFAULT 1,
  standee_theme TEXT NOT NULL DEFAULT 'cute_crew',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Users (RBAC)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  cafe_id TEXT REFERENCES cafes(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'cafe_owner', 'cashier')),
  email TEXT,
  name TEXT NOT NULL,
  password_hash TEXT,
  pin_hash TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. DB-Backed Plan Configs (Super-Admin editable, WhatsApp-only)
CREATE TABLE IF NOT EXISTS plan_configs (
  tier TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_monthly_inr INT NOT NULL,
  wa_marketing_cap INT NOT NULL DEFAULT 0,
  wa_utility_cap INT NOT NULL DEFAULT 0,
  hourly_burst_limit INT NOT NULL DEFAULT 60,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tenant Quotas (Centralized Prepaid WhatsApp Balances)
CREATE TABLE IF NOT EXISTS tenant_quotas (
  cafe_id TEXT PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
  month_key TEXT NOT NULL,
  wa_marketing_remaining INT NOT NULL DEFAULT 0,
  wa_utility_remaining INT NOT NULL DEFAULT 0,
  wa_marketing_topup_remaining INT NOT NULL DEFAULT 0,
  wa_utility_topup_remaining INT NOT NULL DEFAULT 0,
  wa_marketing_used INT NOT NULL DEFAULT 0,
  wa_utility_used INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Credit Ledger (Immutable Debits, Refunds & Refills)
CREATE TABLE IF NOT EXISTS credit_ledger (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('wa_marketing', 'wa_utility')),
  delta INT NOT NULL,
  balance_after INT NOT NULL,
  reason TEXT NOT NULL,
  ref_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
  opt_in BOOLEAN NOT NULL DEFAULT true,
  opt_in_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  wa_suppressed_at TIMESTAMPTZ,
  email_suppressed_at TIMESTAMPTZ,
  unsubscribe_token TEXT NOT NULL UNIQUE,
  coupon_code TEXT NOT NULL,
  coupon_redeemed_at TIMESTAMPTZ,
  stamps_count INT NOT NULL DEFAULT 0,
  total_visits INT NOT NULL DEFAULT 1,
  total_spend INT NOT NULL DEFAULT 0,
  last_visit_at TIMESTAMPTZ,
  last_bday7_year INT,
  last_bday0_year INT,
  last_winback_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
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
  expires_at TIMESTAMPTZ,
  redeemed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(cafe_id, coupon_code)
);

-- 8. Redemptions
CREATE TABLE IF NOT EXISTS redemptions (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  coupon_code TEXT NOT NULL,
  bill_amount INT NOT NULL DEFAULT 0,
  stamp_added INT NOT NULL DEFAULT 0,
  redeemed_by TEXT NOT NULL DEFAULT 'cashier',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Campaigns
CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  channel TEXT NOT NULL,
  body TEXT NOT NULL,
  image_url TEXT,
  recipient_count INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  blocked_count INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'COMPLETED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL,
  amount_inr INT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('razorpay', 'upi_manual', 'admin_grant', 'trial')),
  provider_payment_id TEXT UNIQUE,
  utr_number TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'expired', 'failed')),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Webhook Events (Audit + Idempotency)
CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('meta', 'razorpay')),
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  signature_valid BOOLEAN NOT NULL DEFAULT false,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12b. Connected Meta WhatsApp Channels (Embedded Signup / Tech Provider Fleet)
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
  wa_credit_line_attached BOOLEAN NOT NULL DEFAULT false,
  wa_connected_at TIMESTAMPTZ,
  wa_last_health_check_at TIMESTAMPTZ,
  wa_last_error TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12c. Global Platform Controls (24/7 WhatsApp API Kill-Switch & Daily Cap)
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  cafe_id TEXT REFERENCES cafes(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  details_json TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
  sms_credits INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  reason TEXT,
  provider_message_id TEXT,
  provider_http_status INT,
  provider_error_code TEXT,
  provider_error_detail TEXT,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. Tracked Tables
CREATE TABLE IF NOT EXISTS cafe_tables (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  label TEXT NOT NULL,
  scan_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(cafe_id, code)
);

-- 16. Automations
CREATE TABLE IF NOT EXISTS automations (
  cafe_id TEXT PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
  welcome_enabled BOOLEAN NOT NULL DEFAULT true,
  welcome_channel TEXT NOT NULL DEFAULT 'whatsapp',
  owner_consent_enabled BOOLEAN NOT NULL DEFAULT false,
  bday7_enabled BOOLEAN NOT NULL DEFAULT true,
  bday7_channel TEXT NOT NULL DEFAULT 'whatsapp',
  bday7_template TEXT NOT NULL,
  bday7_image_url TEXT,
  bday0_enabled BOOLEAN NOT NULL DEFAULT true,
  bday0_channel TEXT NOT NULL DEFAULT 'whatsapp',
  bday0_template TEXT NOT NULL,
  bday0_image_url TEXT,
  winback_enabled BOOLEAN NOT NULL DEFAULT true,
  winback_days INT NOT NULL DEFAULT 30,
  winback_channel TEXT NOT NULL DEFAULT 'whatsapp',
  winback_template TEXT NOT NULL,
  winback_image_url TEXT,
  community_post_text TEXT,
  community_post_image_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 17. Payments (Invoice + Razorpay + Manual UPI Queue)
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  cafe_id TEXT NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  plan_tier TEXT,
  months INT NOT NULL DEFAULT 1,
  topup_pack TEXT,
  amount_inr INT NOT NULL,
  setup_fee_waived BOOLEAN NOT NULL DEFAULT false,
  method TEXT NOT NULL,
  status TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  utr_number TEXT,
  screenshot_note TEXT,
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  verified_at TIMESTAMPTZ
);

-- 18. Admins & Security Codes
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
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  attempts INT NOT NULL DEFAULT 0,
  delivery_mode TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Default Profitable WhatsApp-Only Plan Configs (Super-Admin editable)
INSERT INTO plan_configs (tier, name, price_monthly_inr, wa_marketing_cap, wa_utility_cap, hourly_burst_limit)
VALUES
  ('test', 'Test Pass', 5, 3, 5, 20),
  ('starter', 'Starter', 699, 50, 100, 40),
  ('growth', 'Growth', 1499, 150, 250, 100),
  ('pro', 'Pro', 2999, 350, 550, 250)
ON CONFLICT (tier) DO NOTHING;

-- Default Global 24/7 WhatsApp Guard Settings
INSERT INTO system_settings (key, value)
VALUES
  ('global_wa_paused', '0'),
  ('global_wa_daily_cap', '10000')
ON CONFLICT (key) DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_customers_cafe ON customers(cafe_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_qr_passes_cafe ON qr_passes(cafe_id, status);
CREATE INDEX IF NOT EXISTS idx_redemptions_cafe ON redemptions(cafe_id, created_at);
CREATE INDEX IF NOT EXISTS idx_message_logs_cafe ON message_logs(cafe_id, created_at);
CREATE INDEX IF NOT EXISTS idx_message_logs_provider_id ON message_logs(provider_message_id);
CREATE INDEX IF NOT EXISTS idx_cafe_channels_phone_id ON cafe_channels(wa_phone_number_id);
CREATE INDEX IF NOT EXISTS idx_cafe_channels_waba_id ON cafe_channels(wa_waba_id);
CREATE INDEX IF NOT EXISTS idx_credit_ledger_cafe ON credit_ledger(cafe_id, created_at);
CREATE INDEX IF NOT EXISTS idx_subscriptions_cafe ON subscriptions(cafe_id, status);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status, created_at);
CREATE INDEX IF NOT EXISTS idx_users_cafe ON users(cafe_id, role);

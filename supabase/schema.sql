-- TableBack Production Schema for Supabase (PostgreSQL + RLS + Atomic Quota RPC)
-- Run this in Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Cafes (Tenants)
CREATE TABLE IF NOT EXISTS cafes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT 'Specialty Coffee & Kitchen',
  city TEXT NOT NULL DEFAULT 'Bengaluru',
  accent_color TEXT NOT NULL DEFAULT '#B3612D',
  logo_initials TEXT NOT NULL,
  welcome_offer_title TEXT NOT NULL DEFAULT '20% OFF your next visit',
  welcome_offer_desc TEXT NOT NULL DEFAULT 'Show this code at billing within 30 days.',
  coupon_prefix TEXT NOT NULL DEFAULT 'TB',
  plan_tier TEXT NOT NULL DEFAULT 'starter' CHECK (plan_tier IN ('starter', 'growth', 'pro')),
  plan_status TEXT NOT NULL DEFAULT 'active' CHECK (plan_status IN ('active', 'suspended', 'expired')),
  plan_expires_at TIMESTAMPTZ NOT NULL,
  billing_cycle_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  stamp_card_enabled BOOLEAN NOT NULL DEFAULT false,
  stamp_target INT NOT NULL DEFAULT 5,
  stamp_reward TEXT NOT NULL DEFAULT 'Free cold coffee',
  wa_community_url TEXT,
  auto_fallback_email BOOLEAN NOT NULL DEFAULT true,
  owner_pin_hash TEXT NOT NULL,
  cashier_pin_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Monthly Quotas (Hard Caps)
CREATE TABLE IF NOT EXISTS cafe_quotas (
  cafe_id UUID PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
  month_key TEXT NOT NULL,
  email_used INT NOT NULL DEFAULT 0,
  email_topup INT NOT NULL DEFAULT 0,
  wa_used INT NOT NULL DEFAULT 0,
  wa_topup INT NOT NULL DEFAULT 0,
  sms_used INT NOT NULL DEFAULT 0,
  sms_topup INT NOT NULL DEFAULT 0,
  sms_subwallet_enabled BOOLEAN NOT NULL DEFAULT false,
  sms_subwallet_balance INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Encrypted Per-Cafe Channel Credentials (AES-256-GCM at rest)
CREATE TABLE IF NOT EXISTS cafe_channels (
  cafe_id UUID PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
  wa_mode TEXT NOT NULL DEFAULT 'community' CHECK (wa_mode IN ('community', 'sandbox', 'meta_api')),
  wa_waba_id TEXT,
  wa_phone_number_id TEXT,
  wa_display_phone TEXT,
  wa_token_enc TEXT,
  wa_token_hint TEXT,
  email_mode TEXT NOT NULL DEFAULT 'sandbox' CHECK (email_mode IN ('sandbox', 'brevo', 'gmail_smtp', 'gmail_oauth')),
  email_sender TEXT,
  email_sender_name TEXT,
  email_secret_enc TEXT,
  email_secret_hint TEXT,
  sms_mode TEXT NOT NULL DEFAULT 'sim_tap' CHECK (sms_mode IN ('sim_tap', 'sandbox', 'fast2sms', 'msg91')),
  sms_sender_id TEXT,
  sms_entity_id TEXT,
  sms_template_id TEXT,
  sms_secret_enc TEXT,
  sms_secret_hint TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tracked Tables
CREATE TABLE IF NOT EXISTS cafe_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  label TEXT NOT NULL,
  scan_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(cafe_id, code)
);

-- 5. Customers
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  birthday TEXT,
  table_code TEXT,
  opt_in BOOLEAN NOT NULL DEFAULT true,
  opt_in_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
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

-- 6. Redemptions
CREATE TABLE IF NOT EXISTS redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  coupon_code TEXT NOT NULL,
  bill_amount INT NOT NULL DEFAULT 0,
  stamp_added INT NOT NULL DEFAULT 0,
  redeemed_by TEXT NOT NULL DEFAULT 'cashier',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Campaigns
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  channel TEXT NOT NULL,
  body TEXT NOT NULL,
  recipient_count INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  blocked_count INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'COMPLETED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Automations
CREATE TABLE IF NOT EXISTS automations (
  cafe_id UUID PRIMARY KEY REFERENCES cafes(id) ON DELETE CASCADE,
  welcome_enabled BOOLEAN NOT NULL DEFAULT true,
  welcome_channel TEXT NOT NULL DEFAULT 'email',
  bday7_enabled BOOLEAN NOT NULL DEFAULT true,
  bday7_channel TEXT NOT NULL DEFAULT 'whatsapp',
  bday7_template TEXT NOT NULL,
  bday0_enabled BOOLEAN NOT NULL DEFAULT true,
  bday0_channel TEXT NOT NULL DEFAULT 'whatsapp',
  bday0_template TEXT NOT NULL,
  winback_enabled BOOLEAN NOT NULL DEFAULT true,
  winback_days INT NOT NULL DEFAULT 30,
  winback_channel TEXT NOT NULL DEFAULT 'email',
  winback_template TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Message Logs
CREATE TABLE IF NOT EXISTS message_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Payments & Invoices
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('plan', 'topup')),
  plan_tier TEXT,
  months INT NOT NULL DEFAULT 1,
  topup_pack TEXT,
  amount_inr INT NOT NULL,
  setup_fee_waived BOOLEAN NOT NULL DEFAULT false,
  method TEXT NOT NULL CHECK (method IN ('razorpay', 'upi_manual')),
  status TEXT NOT NULL CHECK (status IN ('PENDING_VERIFICATION', 'PAID', 'REJECTED')),
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  utr_number TEXT,
  screenshot_note TEXT,
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  verified_at TIMESTAMPTZ
);

-- 11. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID REFERENCES cafes(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  details_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row-Level Security (Strict Tenant Isolation)
ALTER TABLE cafes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafe_quotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafe_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafe_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_customers ON customers
  USING (cafe_id::text = (auth.jwt() ->> 'cafe_id'));

CREATE POLICY tenant_isolation_redemptions ON redemptions
  USING (cafe_id::text = (auth.jwt() ->> 'cafe_id'));

CREATE POLICY tenant_isolation_campaigns ON campaigns
  USING (cafe_id::text = (auth.jwt() ->> 'cafe_id'));

CREATE POLICY tenant_isolation_message_logs ON message_logs
  USING (cafe_id::text = (auth.jwt() ->> 'cafe_id'));

CREATE POLICY tenant_isolation_payments ON payments
  USING (cafe_id::text = (auth.jwt() ->> 'cafe_id'));

-- Atomic Hard-Limit Quota Consumption RPC
CREATE OR REPLACE FUNCTION consume_quota(
  p_cafe_id UUID,
  p_channel TEXT,
  p_count INT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_cafe cafes%ROWTYPE;
  v_quota cafe_quotas%ROWTYPE;
  v_limit INT := 0;
  v_used INT := 0;
  v_topup INT := 0;
BEGIN
  SELECT * INTO v_cafe FROM cafes WHERE id = p_cafe_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('allowed', false, 'code', 'CAFE_NOT_FOUND');
  END IF;

  IF v_cafe.plan_status <> 'active' OR v_cafe.plan_expires_at < now() THEN
    RETURN jsonb_build_object('allowed', false, 'code', 'PLAN_EXPIRED');
  END IF;

  SELECT * INTO v_quota FROM cafe_quotas WHERE cafe_id = p_cafe_id FOR UPDATE;

  IF p_channel = 'email' THEN
    v_limit := CASE v_cafe.plan_tier WHEN 'starter' THEN 500 WHEN 'growth' THEN 2000 ELSE 5000 END;
    v_used := v_quota.email_used;
    v_topup := v_quota.email_topup;
  ELSIF p_channel = 'whatsapp' THEN
    v_limit := CASE v_cafe.plan_tier WHEN 'starter' THEN 0 WHEN 'growth' THEN 150 ELSE 800 END;
    v_used := v_quota.wa_used;
    v_topup := v_quota.wa_topup;
  ELSIF p_channel = 'sms' THEN
    v_limit := CASE v_cafe.plan_tier WHEN 'pro' THEN 1000 ELSE 0 END;
    v_used := v_quota.sms_used;
    v_topup := v_quota.sms_topup;
  ELSE
    RETURN jsonb_build_object('allowed', false, 'code', 'INVALID_CHANNEL');
  END IF;

  IF (v_used + p_count) > (v_limit + v_topup) THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'code', 'CAP_EXCEEDED',
      'remaining', GREATEST(0, (v_limit + v_topup) - v_used),
      'limit', v_limit + v_topup
    );
  END IF;

  IF p_channel = 'email' THEN
    UPDATE cafe_quotas SET email_used = email_used + p_count, updated_at = now() WHERE cafe_id = p_cafe_id;
  ELSIF p_channel = 'whatsapp' THEN
    UPDATE cafe_quotas SET wa_used = wa_used + p_count, updated_at = now() WHERE cafe_id = p_cafe_id;
  ELSIF p_channel = 'sms' THEN
    UPDATE cafe_quotas SET sms_used = sms_used + p_count, updated_at = now() WHERE cafe_id = p_cafe_id;
  END IF;

  RETURN jsonb_build_object(
    'allowed', true,
    'remaining', (v_limit + v_topup) - (v_used + p_count),
    'limit', v_limit + v_topup
  );
END;
$$;

-- Daily 9:00 AM IST (03:30 UTC) automation schedule via pg_cron
-- SELECT cron.schedule(
--   'tableback-daily-automations',
--   '30 3 * * *',
--   $$SELECT net.http_post(url := 'https://your-api.example.com/api/internal/run-automations', headers := '{"Authorization": "Bearer YOUR_CRON_SECRET"}'::jsonb);$$
-- );

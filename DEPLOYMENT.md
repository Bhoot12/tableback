# TableBack — Production Launch & Deployment Guide

100% **Meta WhatsApp Cloud API** prepaid QR loyalty SaaS for Indian cafes (**₹500 / ₹1,000 / ₹2,000** monthly flat plans). All outbound Meta WhatsApp Cloud API costs are paid centrally by the founder — cafe owners verify their number via Meta Embedded Signup (or use the managed shared line), and hard atomic monthly quota locks prevent any bypass or surprise bills.

---

## 1. Prerequisites & Secrets Setup

Configure these server-side environment variables on Render (or Google Cloud Secret Manager — never commit `.env` files):

- **Core:** `NODE_ENV=production`, `PORT=8080`, `JWT_SECRET`, `ENCRYPTION_KEY` (64 hex chars), `CRON_SECRET`, `DATABASE_URL` (PostgreSQL with `DATABASE_SSL=true`), `CORS_ORIGINS`.
- **Meta WhatsApp Cloud API & Tech Provider:**
  - `META_APP_ID`
  - `META_APP_SECRET`
  - `META_CONFIG_ID` (Embedded Signup Configuration ID)
  - `META_WA_TOKEN` (Permanent System User token)
  - `META_PHONE_NUMBER_ID` (Master shared line phone number ID)
  - `META_WABA_ID` (Master WhatsApp Business Account ID)
  - `META_WEBHOOK_VERIFY_TOKEN`
  - `META_GRAPH_VERSION=v21.0`
  - `META_WA_UTILITY_TEMPLATE=qr_claim_receipt`
  - `META_WA_MARKETING_TEMPLATE=cafe_promo_offer`
  - Optional (for central billing across cafes' own WABAs as a Meta Solution Partner): `META_CREDIT_LINE_ID`, `META_SYSTEM_USER_TOKEN`.
- **Payments:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PLATFORM_UPI_ID`.

Apply `supabase/schema.sql` once against your managed PostgreSQL instance (`DATABASE_URL`).

---

## 2. Smart Prepaid Plans (WhatsApp-Only)

| Plan | Monthly Price | WA Campaigns | WA Pass Receipts | Total WA / Mo | Hourly Burst Shield |
|---|---|---|---|---|---|
| **Starter** | ₹500 | 250 | 500 | **750** | 60 / hr |
| **Growth** | ₹1,000 | 550 | 1,200 | **1,750** | 150 / hr |
| **Pro** | ₹2,000 | 1,200 | 2,500 | **3,700** | 400 / hr |

Top-up packs: `+250 WA Campaigns (₹349)`, `+600 WA Campaigns (₹749)`, `+500 WA Receipts (₹149)`. Top-up credits roll over across monthly resets and automatically unlock `QUOTA_EXHAUSTED` locks upon purchase.

---

## 3. Billing Reality: Tech Provider vs Solution Partner Credit Line

- **Managed Shared Line (`wa_mode='central'`):** Founder pays Meta centrally today using `META_WA_TOKEN` + `META_PHONE_NUMBER_ID`.
- **Meta Embedded Signup (`wa_mode='embedded_signup'`):** Cafes verify and connect their own WhatsApp Business number inside the Owner Dashboard (**Setup → WhatsApp API**). Without an approved **Meta Solution Partner Extended Credit Line** (`META_CREDIT_LINE_ID`), Meta requires each business to attach a payment method in Meta Business Suite. Once TableBack receives Solution Partner Credit Line access, `attachMetaCreditLine(wabaId)` automatically shares central billing with newly connected cafes.

---

## 4. Exact Webhook URLs to Register

| Provider | Dashboard Location | Webhook URL | Security / Header |
|---|---|---|---|
| **Meta WhatsApp** | Meta Developer Console → WhatsApp → Configuration | `https://tableback-api.onrender.com/api/webhooks/meta` | Verify token = `META_WEBHOOK_VERIFY_TOKEN`; verifies `X-Hub-Signature-256` via `META_APP_SECRET`. Subscribe to: `messages`, `phone_number_quality_update`, `account_update` |
| **Razorpay** | Razorpay → Account & Settings → Webhooks | `https://tableback-api.onrender.com/api/webhooks/razorpay` | Events: `payment.captured`, `order.paid`; verifies `X-Razorpay-Signature` via `RAZORPAY_WEBHOOK_SECRET` |

---

## 5. External Daily Cron Setup (Birthday & Festival Automation)

Trigger scheduled WhatsApp sends daily at **9:00 AM IST (`30 3 * * *` UTC)**:

- **Method:** `POST`
- **URL:** `https://tableback-api.onrender.com/api/jobs/run-scheduled`
- **Header:** `X-Cron-Secret: <CRON_SECRET>`
- **Body:** `{"dryRun": false}` (test first with `{"dryRun": true}`)

---

## 6. 24/7 Monitoring & Graceful Zero-Downtime Updates

- **Health checks:** `GET /healthz` and `GET /api/health` report DB connectivity, uptime, and active in-flight request count.
- **Graceful shutdown:** Server handles `SIGTERM` and `SIGINT`, stops accepting new connections, and drains in-flight requests for up to 15s during deploys.
- **Global Guardrails:** Founder HQ (`/admin` → **WhatsApp Fleet & Guard**) provides a 1-click **Global Kill-Switch**, platform daily WhatsApp cap, per-cafe API Lock/Unlock, and quota reset tools.
- **Verification CLI:** Run `node scripts/verify-channels.mjs` — status flips from `MISSING_CREDENTIAL` to `PASS` only when live Meta credentials verify.

---

## 7. Meta Compliance Checklist
- Set **Meta Billing Hub** country to **India** and currency to **INR**.
- Create two separate approved templates under your WABA:
  1. `qr_claim_receipt` (`UTILITY`): *"Hi {{1}}, your {{2}} pass code {{3}} is ready to show at billing."*
  2. `cafe_promo_offer` (`MARKETING`): *"Hi {{1}}, special offer from {{2}} with code {{3}}. Reply STOP to opt out."*
- Never expose Meta access tokens to cafe owners or browsers; all sends route exclusively through `sendGuardedWhatsApp`.

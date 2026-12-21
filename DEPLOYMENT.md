# TableBack Production Deployment Checklist

TableBack runs 100% in Local Sandbox mode out of the box. Complete this checklist when moving to live production.

## 1. Environment & Secrets
- Generate strong random values for:
  - `JWT_SECRET` (32+ bytes hex)
  - `ENCRYPTION_KEY` (exactly 64 hex chars / 32 bytes for AES-256-GCM)
- Set `NODE_ENV=production` and `DEMO_MODE=false` (`VITE_DEMO_MODE=false`) to hide the demo quick-switcher bar.
- Change `ADMIN_EMAIL` and `ADMIN_PASSWORD` immediately.
- Set `CORS_ORIGINS` to your exact frontend domain (e.g., `https://app.tableback.in`).

## 2. Database (Supabase Free Tier)
1. Create a new Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Enable `pg_cron` extension and schedule the daily 9:00 AM IST (`30 3 * * *` UTC) automation runner endpoint.
4. Set `DATABASE_URL` / `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`.

## 3. Frontend (Netlify Free Tier)
1. Connect repository with base directory `apps/web`, build command `npm run build`, publish directory `dist`.
2. Add `_redirects` rule: `/*  /index.html  200` (already included in `apps/web/public/_redirects`).
3. Set `VITE_API_URL` to your deployed API URL and `VITE_DEMO_MODE=false`.

## 4. WhatsApp — Meta Embedded Signup v5 (Graph API v26.0)
1. Complete **Meta Business Verification** as a Tech Provider.
2. Create a Meta App and enable **WhatsApp** product with **Embedded Signup v5** + **Coexistence** enabled.
3. Pass **App Review** for `whatsapp_business_management` and `whatsapp_business_messaging`.
4. Whitelist your frontend domain (e.g. `https://app.tableback.in`) in Meta App Settings -> **Facebook Login for Business -> Valid OAuth Redirect URIs & Allowed Domains**.
5. Set `META_APP_ID`, `META_APP_SECRET`, and `META_CONFIG_ID` on the API server.
6. Each cafe connects its own WABA via popup and adds its own billing card in Meta Business Manager.

## 5. Email (Brevo / Gmail)
- **Brevo (Recommended Default):** Each cafe creates a free Brevo account (300/day), verifies its sender email/domain (SPF/DKIM), and pastes its API key in *Owner -> Channels -> Email*.
- **Gmail SMTP App Password:** Cafe enables 2FA on Google Account and creates an App Password. Stored encrypted with AES-256-GCM.
- **Google OAuth `gmail.send`:** Requires Google sensitive-scope OAuth verification before public multi-tenant launch.

## 6. SMS (India DLT)
- Default `₹500 / ₹1,000` plans use **1-tap `sms:` SIM queue** (₹0 operator fees).
- For automated bulk DLT SMS, each cafe registers on an Indian operator DLT portal (Jio/Airtel/Vilpower, ~₹5,900/yr), gets its 6-character Header/Sender ID and approved Content Templates with `{#var#}`, and enters its own **Fast2SMS** or **MSG91** API key.

## 7. Billing (Razorpay + Manual UPI)
1. Create a Razorpay Live account and complete KYC.
2. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.
3. Configure Razorpay Webhook URL: `https://<your-api-domain>/api/webhooks/razorpay` for events `payment.captured`, `order.paid`, and `subscription.charged`.
4. Set `PLATFORM_UPI_ID` and `PLATFORM_UPI_NAME` for zero-fee manual UPI QR + UTR approval fallback.

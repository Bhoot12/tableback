# TableBack — Production Launch & Deployment Guide

Centralized prepaid QR loyalty SaaS for Indian cafes (**₹500 / ₹1,000 / ₹2,000** monthly flat plans). All outbound Meta WhatsApp Cloud API, Brevo Transactional Email, and Indian DLT SMS costs are billed centrally to the founder's master server credentials — cafe owners never enter API keys.

---

## 1. Prerequisites & Secrets Setup (Google Cloud Secret Manager)

Create production secrets in Google Cloud Secret Manager (never commit `.env` files or pass secrets inline on the CLI):

```bash
PROJECT_ID="your-gcp-project-id"
REGION="asia-south1" # Mumbai (or asia-south2 for Delhi)

# Create each secret once, then paste its value via console or stdin
printf "%s" "$(openssl rand -hex 32)" | gcloud secrets create tb-jwt-secret --data-file=- --project="$PROJECT_ID"
printf "%s" "$(openssl rand -hex 32)" | gcloud secrets create tb-encryption-key --data-file=- --project="$PROJECT_ID"
printf "%s" "$(openssl rand -hex 24)" | gcloud secrets create tb-cron-secret --data-file=- --project="$PROJECT_ID"

# External credentials (add values as you activate each provider)
for s in tb-database-url tb-meta-wa-token tb-meta-app-secret tb-brevo-api-key tb-sms-api-key tb-razorpay-secret tb-razorpay-webhook-secret; do
  gcloud secrets create "$s" --replication-policy="automatic" --project="$PROJECT_ID"
done
```

Apply `supabase/schema.sql` once against your managed PostgreSQL instance (`DATABASE_URL`).

---

## 2. Single-Command Google Cloud Run Deploy (Single-Origin: Frontend + `/api/*`)

The multi-stage `Dockerfile` serves the compiled React frontend (`apps/web/dist`) and Express API (`apps/api/dist`) together on `0.0.0.0:${PORT:-8080}`:

```bash
gcloud run deploy tableback \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --source . \
  --allow-unauthenticated \
  --port=8080 \
  --cpu=1 \
  --memory=512Mi \
  --min-instances=0 \
  --max-instances=3 \
  --set-env-vars="NODE_ENV=production,SERVE_STATIC=true,DEMO_MODE=false,DATABASE_SSL=true,META_GRAPH_VERSION=v21.0,META_WA_UTILITY_TEMPLATE=qr_claim_receipt,META_WA_MARKETING_TEMPLATE=cafe_promo_offer,PLATFORM_UPI_ID=yourupi@okaxis,CORS_ORIGINS=https://app.tableback.in" \
  --set-secrets="JWT_SECRET=tb-jwt-secret:latest,ENCRYPTION_KEY=tb-encryption-key:latest,CRON_SECRET=tb-cron-secret:latest,DATABASE_URL=tb-database-url:latest,META_WA_TOKEN=tb-meta-wa-token:latest,META_APP_SECRET=tb-meta-app-secret:latest,BREVO_API_KEY=tb-brevo-api-key:latest,SMS_API_KEY=tb-sms-api-key:latest,RAZORPAY_KEY_SECRET=tb-razorpay-secret:latest,RAZORPAY_WEBHOOK_SECRET=tb-razorpay-webhook-secret:latest"
```

### Scale-to-Zero vs `min-instances=1` Cost Tradeoff
- **`--min-instances=0` (Recommended for first 1–20 cafes):** ~₹0 idle cost; free tier covers early traffic. Occasional 1–2.5 s cold start when first QR scan arrives after quiet hours. External HTTP cron wakes the container reliably each morning.
- **`--min-instances=1`:** Instant zero-cold-start QR scans and counter redemptions (~₹900–₹1,400/mo extra in `asia-south1`). Upgrade once 3+ paying cafes are live.

---

## 3. External Daily Cron Setup (Birthday & Festival Automation)

Because Cloud Run can scale to zero, trigger scheduled sends via **Google Cloud Scheduler** (or free **cron-job.org**) every day at **9:00 AM IST (`30 3 * * *` UTC)**:

- **Method:** `POST`
- **URL:** `https://<your-domain>/api/jobs/run-scheduled`
- **Headers:**
  - `Content-Type: application/json`
  - `X-Cron-Secret: <exact value of CRON_SECRET>`
- **Body:** `{"dryRun": false}`

Test safely first with `{"dryRun": true}` — duplicate runs on the same IST date send **0 duplicates** thanks to idempotency keys.

---

## 4. Exact Webhook URLs to Register

| Provider | Dashboard Location | Webhook URL | Security / Header |
|---|---|---|---|
| **Meta WhatsApp** | Meta Developer Console → WhatsApp → Configuration | `https://<your-domain>/api/webhooks/meta` | Verify token = `META_WEBHOOK_VERIFY_TOKEN`; verifies `X-Hub-Signature-256` via `META_APP_SECRET` |
| **Brevo Email** | Brevo → Transactional → Settings → Webhooks | `https://<your-domain>/api/webhooks/brevo` | Tracks hard bounces / unsubscribes and suppresses future sends |
| **Razorpay** | Razorpay → Account & Settings → Webhooks | `https://<your-domain>/api/webhooks/razorpay` | Events: `payment.captured`, `order.paid`; verifies `X-Razorpay-Signature` via `RAZORPAY_WEBHOOK_SECRET` |

---

## 5. India Compliance & Channel Activation Checklist

### A. Meta WhatsApp Cloud API (URGENT — Before December 31, 2026)
- [ ] **Meta Billing Hub:** Set billing country to **India** and currency to **INR** before **December 31, 2026**. Starting **January 1, 2027**, Meta stops delivering WhatsApp API messages from non-INR eligible Indian accounts.
- [ ] Create and approve **two separate templates** under your WABA:
  1. **`qr_claim_receipt` (`UTILITY`):** Transactional receipt only — NO promo words (`off`, `discount`, `coupon`, `free`). Example: *"Hi {{1}}, your {{2}} pass code {{3}} is ready to show at billing."*
  2. **`cafe_promo_offer` (`MARKETING`):** Birthday, win-back, and festival invites. Example: *"Happy Birthday {{1}}! Celebrate at {{2}} with code {{3}}. Reply STOP to opt out."*
- [ ] Set `META_WA_TOKEN`, `META_PHONE_NUMBER_ID`, `META_WABA_ID`, `META_WEBHOOK_VERIFY_TOKEN`, and `META_APP_SECRET`.

### B. Brevo Transactional Email
- [ ] Add and verify your sending domain (`yourdomain.com`) in Brevo → Senders & Domains.
- [ ] Publish the exact DNS records provided by Brevo: **SPF (`TXT`)**, **DKIM (`TXT`)**, and **DMARC (`TXT _dmarc`)**.
- [ ] Set `BREVO_API_KEY` and `BREVO_SENDER_EMAIL` (messages send as `"[Cafe Name] via TableBack"`).

### C. Indian DLT SMS (Optional Add-On)
Paste these exact approved values from your operator DLT portal (Jio / Airtel / Vilpower / PingConnect) into server env:
- `SMS_PROVIDER`: `msg91`, `fast2sms_dlt`, or `2factor`
- `SMS_API_KEY`: API key from your SMS aggregator dashboard
- `SMS_SENDER_ID`: Approved 6-character alphabetic **Header / Sender ID** (e.g. `TBLBCK`)
- `DLT_ENTITY_ID`: Principal Entity (PE) ID from DLT portal
- `DLT_TEMPLATE_ID`: Approved Content Template ID (template text MUST match character-for-character with `{#var#}` variables)

Re-run `node scripts/verify-channels.mjs` — status flips from `MISSING_CREDENTIAL` to `PASS` only when credentials verify live.

### Recommended Safe Launch Sequence
Onboard your first paying cafes immediately on **Meta WhatsApp + Brevo Email** (`SMS` remains honestly marked *0 included / Pending DLT Setup*). Enable DLT SMS once operator approval completes.

---

## 6. Backup & Rollback Checklist
- **Database backups:** Enable daily automated PostgreSQL backups / Point-in-Time Recovery (Supabase Pro or Cloud SQL automated backups).
- **Release tagging:** Tag every production deploy (`git tag -a v1.0.0 -m "Launch" && git push origin --tags`).
- **1-command Cloud Run rollback:**
  ```bash
  gcloud run revisions list --service=tableback --region="$REGION" --project="$PROJECT_ID"
  gcloud run services update-traffic tableback --to-revisions=<PREVIOUS_REVISION>=100 --region="$REGION" --project="$PROJECT_ID"
  ```
- **Post-deploy smoke check:** Verify `GET https://<your-domain>/healthz` returns `200`, open `/admin` → **Diagnostics** → **Re-check all channels**, and scan 1 real cafe QR pass end-to-end.

# TableBack — Project Handoff & Context Summary

## Live Deployed Netlify Apps (Two Separate Sites)
1. **Public Business Owner & Customer App (ZERO admin exposure):**
   - URL: `https://tableback-cafes.netlify.app`
   - Netlify Site ID: `eb277e7c-e198-49ca-9536-37c2364d1f6a`
   - Build flag: `VITE_APP_MODE=public`
   - Routes:
     - `/` — Universal business landing page (Cafes, Salons, Retail, Gyms, Clinics), `Plus Jakarta Sans` + `DM Sans` + `JetBrains Mono`, custom vector SVG logo (`BrandLogo.tsx`), bright editorial photography, 4-chapter interactive walkthrough (`ProcessVideoPlayer.tsx`), transparent pricing, FAQ, auto-opening collective `OfferPlanModal`, and Sign In modal.
     - `/c/:slug?table=T04` — 3-step Customer Pass: Mandatory Name / 10-digit Indian Mobile (blocks fake numbers like `9999999999`, `9876543210`) / Email / DOB -> 4-digit OTP phone verification -> Required WhatsApp Channel Join (scannable QR + 1-tap button) -> HTML5 canvas Scratch Card + Cashier QR + Stamp Card.
     - `/c/:slug/owner` — Simplified 6-tab Owner Dashboard (`Home`, `Offers`, `Send Offer`, `My Customers`, `QR Code`, `Settings` with *Login & Staff PIN*, *Auto Messages*, *Connect WhatsApp/Email*, *Plan & Payments*, *How to Use*).
     - `/c/:slug/cashier` — Strictly isolated Staff Counter mode (ZERO owner links/PINs) with live `jsqr` Camera QR Scanner + Upload QR Photo + Type Code, discount/net-bill calculator, min-bill enforcement, and `+1 Repeat Visit Stamp Only`.
2. **Private Standalone Admin Backend App (ONLY for Platform Owner):**
   - URL: `https://tableback-hq.netlify.app`
   - Netlify Site ID: `ea061569-4a8b-46a8-a1d3-a67596e3e708`
   - Build flags: `VITE_APP_MODE=admin`, `VITE_PUBLIC_APP_URL=https://tableback-cafes.netlify.app`
   - Login: `admin@tableback.in` / `TableBackAdmin@2026`
   - Tabs: Overview, All Businesses & KPIs (copy owner URL, inline plan change, +30d, +250 WA, suspend/activate, impersonate, delete), Campaigns, UPI Approvals, System & DB, Global Logs, How to Use.

## Demo Seeded Accounts (Sandbox)
- `brewbean` (Growth ₹1,000/mo) — Owner PIN `1234`, Staff PIN `0000`
- `chaihub` (Starter ₹500/mo) — Owner PIN `2222`, Staff PIN `0000`
- `crumbcrust` (Pro ₹2,000/mo) — Owner PIN `3333`, Staff PIN `0000`

## Architecture & Key Paths
- **Monorepo:** `c:\autmate outreach`
  - `apps/api` — Express + TypeScript + native `node:sqlite` (`DatabaseSync`, WAL mode, safe idempotent `ALTER TABLE` migrations).
    - Key routes: `auth.ts`, `public.ts` (`/send-otp`, `/signup`, `/unsubscribe`), `cashier.ts` (`/lookup`, `/redeem`, `/stamp`, `staffPinVersion` revocation), `owner.ts` (`/overview`, `/offers`, `/security/*`, `/campaigns/*`, `/automations/*`, `/tables`, `/channels`, `/billing/*`, `/win-report`, `/outbox`), `admin.ts`.
    - Tests: `apps/api/tests/tableback.test.ts` (**13/13 passing** via `npm test`).
  - `apps/web` — React 18 + Vite + Tailwind CSS + `jsqr` + `qrcode.react` + `recharts` + `lucide-react`.
    - `src/lib/staticSandbox.ts` — Full-parity `localStorage` fallback (`v2`) used automatically on Netlify when `VITE_API_URL` is unset (throws real `ApiError` codes, persists all mutations, enforces Staff PIN rotation & discount math).
    - `src/components/BrandLogo.tsx`, `OfferPlanModal.tsx`, `ProcessVideoPlayer.tsx`, `ScratchCard.tsx`, `SetupGuide.tsx`.
    - `src/pages/owner/OwnerOffersAndSecurity.tsx` — Offers & Discount Builder + Owner ID/PIN (current PIN or 6-digit OTP) & Staff PIN rotation.
    - `src/pages/owner/OwnerTabsPart1.tsx` — Simplified **Send a Message** composer (ready-made cards, photo upload, dark-mode safe live preview), QR Standee Studio, Win Report.
    - `public/images/` — `hero-cafe-bg.jpg`, `offer-banner.jpg`, `step-qr-scan.jpg`, `step-salon-retail.jpg`, `step-growth.jpg`.
  - `supabase/schema.sql` — Production PostgreSQL schema with RLS + atomic `consume_quota()` RPC.
  - `netlify.toml`, `DEPLOYMENT.md`, `start.bat`, `deploy-netlify.bat`.

## Deploy Commands
```powershell
# Public Business App
$env:VITE_APP_MODE="public"; npm --workspace apps/web run build
npx --yes netlify-cli deploy --prod --dir="apps/web/dist" --no-build --filter="@tableback/web" --site="eb277e7c-e198-49ca-9536-37c2364d1f6a"

# Private Admin Backend App
$env:VITE_APP_MODE="admin"; $env:VITE_PUBLIC_APP_URL="https://tableback-cafes.netlify.app"; npm --workspace apps/web run build
npx --yes netlify-cli deploy --prod --dir="apps/web/dist" --no-build --filter="@tableback/web" --site="ea061569-4a8b-46a8-a1d3-a67596e3e708"
```

## Remaining Optional Production Upgrades
- Host `apps/api` on Render/Railway + Supabase Postgres (`supabase/schema.sql`) and set `VITE_API_URL` in both Netlify sites so phones & laptops share one real cloud database instead of per-browser `localStorage`.
- Add live Meta Embedded Signup v5 (`META_APP_ID`, `META_APP_SECRET`, `META_CONFIG_ID`), live Razorpay keys, Brevo/SMTP, and Indian DLT SMS credentials (see `DEPLOYMENT.md`).

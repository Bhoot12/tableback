# TableBack — QR Loyalty, Digital Stamp Cards & Meta WhatsApp Cloud for Indian Cafes

**Live Website:** [https://tableback-cafes.netlify.app](https://tableback-cafes.netlify.app/)  
**Interactive 3D Reward Pass Preview:** [https://tableback-cafes.netlify.app/preview-animation](https://tableback-cafes.netlify.app/preview-animation)  
**48-Second Product Walkthrough Video:** [Watch Studio Guide (1080p MP4)](https://tableback-cafes.netlify.app/videos/tableback-guide.mp4)

TableBack turns first-time cafe, bakery, chai bar, and restaurant guests into weekly regulars — **100% powered by official Meta WhatsApp Cloud API**. Place a branded tabletop QR standee at each table or billing counter: guests claim a browser-based reward pass in 20 seconds (zero app downloads), baristas verify discounts and punch digital stamp cards in 3 seconds with Counter Mode, and automated WhatsApp birthday, Diwali, Holi, and 30-day win-back campaigns run on one flat prepaid monthly plan starting at ₹500/month.

## Why Indian Cafes Choose TableBack

- **Zero App Downloads for Guests:** Browser-based perforated QR reward passes and digital stamp cards open directly from a standard phone camera.
- **3-Second Counter Mode + Android App v3.0:** Separate Staff PIN keeps owner billing, customer lists, and campaign settings private while counter staff verify rewards rapidly alongside Petpooja, Posist, SlickPOS, DotPe, or manual registers.
- **100% Official Meta WhatsApp Cloud API:** Smart flat prepaid monthly plans via Razorpay or UPI (**Starter ₹500/mo · 750 msgs**, **Growth ₹1,000/mo · 1,750 msgs**, **Pro ₹2,000/mo · 3,700 msgs**) include burst safety shields, Meta Embedded Signup onboarding, and hard monthly quota protection with instant top-up unlocks.
- **Automated Repeat-Visit Triggers:** 7-day pre-birthday invitations, birthday-morning reminders, festival menu drops, and 30-day quiet-guest win-back nudges with instant `STOP` opt-out suppression.
- **24/7 Guarded Operations:** Global kill-switch, platform daily send cap, per-cafe API locks, atomic credit deductions (`BEGIN IMMEDIATE`), and graceful shutdown draining for zero-downtime updates.

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Or on Windows, double-click **`start.bat`**.

- **Web App:** `http://localhost:5173`
- **API Server:** `http://localhost:4000` (`GET /api/health` / `GET /healthz`)
- **Meta Webhook Endpoint:** `POST /api/webhooks/meta`

## Scripts

- `npm run dev` — Run API and Vite dev servers together
- `npm run build` — Build both `apps/api` and `apps/web`
- `npm test` — Run API verification test suite
- `npm run seed` — Reset or ensure demo seed data in local SQLite

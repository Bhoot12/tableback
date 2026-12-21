# TableBack

Multi-tenant QR loyalty, repeat-visit automation, and messaging SaaS built for Indian cafes.

## Quick Start (Windows / Mac / Linux)

```bash
npm install
npm run dev
```

Or on Windows, double-click **`start.bat`**.

- **Web App:** `http://localhost:5173`
- **API Server:** `http://localhost:4000` (`GET /api/health`)

## Seeded Demo Portals

| Cafe | Slug | Plan | Customer QR | Owner Panel (PIN) | Cashier Mode (PIN) |
| --- | --- | --- | --- | --- | --- |
| Brew & Bean Roasters | `brewbean` | Growth ₹1,000/mo | `/c/brewbean?table=T04` | `/c/brewbean/owner` (`1234`) | `/c/brewbean/cashier` (`0000`) |
| Chai & Samosa Co. | `chaihub` | Starter ₹500/mo | `/c/chaihub?table=T01` | `/c/chaihub/owner` (`2222`) | `/c/chaihub/cashier` (`0000`) |
| Crumb & Crust Bakehouse | `crumbcrust` | Pro ₹2,000/mo | `/c/crumbcrust?table=T02` | `/c/crumbcrust/owner` (`3333`) | `/c/crumbcrust/cashier` (`0000`) |

- **Super-Admin Command Center:** `/admin`
  - Email: `admin@tableback.in`
  - Password: `TableBackAdmin@2026`

## Scripts

- `npm run dev` — Run API and Vite dev servers together
- `npm run build` — Build both `apps/api` and `apps/web`
- `npm test` — Run Vitest verification suite (8+ core invariants)
- `npm run seed` — Reset/ensure demo seed data in local SQLite

## Architecture Highlights

- **Zero-Compilation Local DB:** Uses Node's built-in `node:sqlite` (`DatabaseSync`) with WAL mode and atomic `BEGIN IMMEDIATE` quota transactions.
- **Production DB Ready:** See `supabase/schema.sql` for PostgreSQL schema, RLS policies, atomic `consume_quota()` RPC, and `pg_cron` schedule.
- **Strict Identity & Billing Separation:** Platform owner's number/inbox is never used for cafe messaging. Every cafe connects its own Meta WABA (Embedded Signup v5 / Graph v26.0), Brevo/Gmail SMTP/OAuth, and SIM 1-tap or DLT SMS credentials (encrypted with AES-256-GCM).

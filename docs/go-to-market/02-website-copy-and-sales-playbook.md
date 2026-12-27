# TableBack V4.3 — Publication-Ready Website Copy, Guest UI Micro-Copy & 4-Vertical Sales Playbook

> **PRE-LAUNCH STAGING BANNER — V4.3 SPEC LOCKED (KEEP VISIBLE UNTIL GATES 1–3 COMPLETE)**  
> **Pre-launch staging:** ₹0 is collected and zero real-customer pilot data is processed until:
> 1. **Gate 1 (Code Merge & QA):** V4.3 changes merge into live `CustomerPassPage.tsx`, `CashierPage.tsx`, `/p/:slug/unsubscribe`, `/p/:slug/data-request`, `public.ts`, `cashier.ts`, and DB migrations (incl. composite PK `(pepper_version, phone_hmac)` in `global_wa_suppressions` with rotation-safe tuple lookup, `SETUP_FEE_INR=0`, Selective Customer Picker + permanent 25-msg `₹33.75`/`₹39.83` pack, Days 1–7 5-msg cap + pre-GST early-unlock toggle, CI vertical-noun lint gate), passing security regression tests (incl. rolling `v1 → v2` pepper-rotation `STOP ALL` test), Playwright + axe-core QA on real `360×640` & `360×560` Android Chrome Slow-4G (`<120 KB` gzip, LCP `<2.2s`), live Sweets demo sandbox URL, and `TableBack.apk v3.0` SHA-256 checksum.
> 2. **Gate 2 (Live Meta Cost Safety):** QR-scan receipts confirmed **OFF** (`0` credits / `₹0` wallet) and automated Meta webhook failed-send reversal live (48h manual backup only).
> 3. **Gate 3 (Razorpay KYC, Rule 4 & CA GST Lock):** Written CA foreign-vendor RCM/GST certification under CGST §24(iii) / IGST §5(3) (Meta Platforms Ireland Ltd, Render, Netlify) locks **ONE** exact GST status, fixed price, SAC code (`998314` / `998315` / `998319`), and wallet top-up GST timing (advance receipt voucher vs tax invoice), and **6 non-login-gated HTTPS pages** go live with real `[LEGAL_ENTITY_NAME]`, `[CIN/LLPIN]`, `[REGISTERED_ADDRESS]`, `[SUPPORT_PHONE]`, `[SUPPORT_EMAIL]`, `[WORKING_HOURS]`, and `[GRIEVANCE_OFFICER_NAME/EMAIL/PHONE]`.

*Last synced: Round-5 V4.3 Final Spec Lock (Dec 2026 baseline). Zero dual "OR" pricing ships live — post-CA sign-off renders strictly ONE locked GST status everywhere.*

---

## 1. Hero Section (Anti-Hype, Veteran-Respecting)

### Primary Headline & Subheadline

**English**
- **Eyebrow:** `BUILT FOR REAL COUNTERS · ZERO APP DOWNLOAD · ZERO AUTOPAY`
- **Headline:** Turn walk-ins into repeat regulars — without cutting 20% off your bill.
- **Subheadline:** A fast browser stamp & check-in pass, Staff-PIN Chrome Counter Mode (zero APK required), a privacy-safe WhatsApp Channel, and verified opted-in follow-ups. Start at **₹0** with zero UPI Autopay and zero Day-15 shutdown trap.

**Hinglish (Optional Toggle / Hindi-Belt Landing)**
- **Eyebrow:** `ASLI COUNTER KE LIYE · ZERO APP · ZERO AUTOPAY`
- **Headline:** Walk-in grahak ko regular banao — bill pe 20% discount kiye bina.
- **Subheadline:** 10-second browser stamp card, Staff-PIN Chrome counter (zero APK), privacy-safe WhatsApp Channel, aur verified opted-in reminders. **₹0 se shuru karo** — zero AutoPay, zero Day-15 bandi.

### Primary & Secondary CTAs (₹0 Proof / Survival Wedges)

- **Primary CTA:** `Start 14-Day ₹0 Live Counter Pilot` *(Waitlist until Gates 1–3 clear — ₹0 charged today)*
  - **Helper line below CTA:** `Free B&W Xerox QR (~₹5–₹10) or ₹0 phone screen · Zero card · Zero UPI · Quietly drops to ₹0 Survival on Day 15 if you don't upgrade.`
- **Secondary CTA:** `Tight on cash? Keep ₹0/mo Survival Mode` *(Hinglish: "Cash tight hai? ₹0 Survival Mode hamesha rakho")*
  - **Helper line below CTA:** `250 active passes free forever while active · Zero Meta bills · Zero Day-15 cliff · Upgrade only from spare profit, never rent money.`
- **Tertiary Quiet Link:** `See live counter demo` *(Sweets & Namkeen sandbox — `[PLANNED — Gate 1]`)*

### Calm 1-Screen Summary Strip (EN | Hinglish)

- **EN:** Keep your stamp card free at ₹0/month. Upgrade only when spare profit pays for it.
- **Hinglish:** Apna stamp card ₹0/mahina hamesha chalu rakho. Spare munafa bache tabhi upgrade karna.

### 4 Trust Badges (Plain Facts — Zero Hype)

1. **`₹0 Setup Fee · Manual UPI Only`** — No card on file. No UPI Autopay mandate. Pay month-by-month manually only when your counter proves it.
2. **`No Day-15 Cliff · ₹0 Survival Mode`** — 250 active passes stay live at ₹0/mo while active. Zero forced ₹499 wall at pass #251 (inactive 0-stamp one-time passes >90 days auto-archive).
3. **`Verified-Only Paid Sends`** — Paid WhatsApp blasts fire *only* on passes verified by 1 of 4 allowed proofs: (1) Staff-PIN counter action, (2) guest-initiated inbound WhatsApp `HI` + separate marketing opt-in, (3) optional 1-time OTP, or (4) owner-attested DPDP `explicit_wa_opt_in` CSV row.
4. **`Your Data Stays Yours`** — 1-click CSV export anytime. 90-day ₹0 monsoon/renovation pause. Equal DPDP Processor protections and uncapped breach indemnity even on ₹0 accounts.

---

## 2. Value Stack & Zero-Rent / Manual-UPI Reframe

### What You Replace (And What You Refuse to Pay For)

| Old Trap | What Happens to Your Galla | TableBack V4.3 Fix |
|---|---|---|
| **Blanket 20% off bills** | Cuts ₹28 cash off a ₹140 sweets bill (wipes 50% of profit @ 40% CM; 57% @ 35% CM). | **₹4–₹8 micro-perks** unlocked on ₹100+ bill (or ₹2/visit chai/snack stamp). Same perceived treat, margins stay intact. |
| **Locked App / Heavy APK** | Customers hate installing apps; cashiers juggle slow phones at 7 PM rush. | **Pure browser pass** (`<120 KB` gzip, LCP `<2.2s` on Slow 4G) + **Chrome Web Counter Mode** (`mode='scan'`). Zero app download. |
| **AutoPay / Annual Lock-In** | Money pulls from your bank before you see a single repeat customer. | **Manual month-by-month UPI only.** Zero UPI Autopay, zero card mandate, zero annual lock-in. |
| **Spamming Unverified Numbers** | Fake entries (`9999999999`) burn WhatsApp credits and trigger Meta bans. | **4-path `wa_marketing_eligible` gate** + Staff-PIN daily anomaly alert + rotation-safe `STOP ALL` suppression. Zero burn on fakes. |
| **Day-15 Hostage Shutdown** | Day 15 hits and your QR goes dead unless you pay rent money. | **Zero Day-15 cliff.** Unpaid pilots quietly revert to **₹0/mo Survival Mode** with zero data deleted. |
| **Forced ₹3,000+/mo Enterprise Tools** | Built for D2C e-commerce teams, not a 1,000-bill neighbourhood counter. | Start at **₹0 Survival** or **₹499 Starter** (`₹588.82` if GST-Reg — *single CA-locked price live*). |

### The Manual-UPI & Zero-Rent Principle

> **Plain Rule for Every Shop Owner:**  
> Never pull software money out of rent, electricity, milk, or supplier cash. Run the **14-Day ₹0 Live Counter Pilot** (or stay on **₹0 Survival Mode**). Pay ₹499 (or the single CA-certified GST price) **only after repeat visits put spare ₹500+ profit in your drawer** — manually, month by month. If next month is slow or monsoon shuts your counter, hit **90-day ₹0 pause** or drop back to ₹0 Survival with your full CSV intact.

### What's Inside the Value Stack

- **Guest Digital Pass (EN / Hinglish / HI + optional `kn`/`mr`/`gu`/`ta`/`te`):** Instant QR pass on `/p/:slug/...` (legacy `/c/:slug/...` redirects cleanly). No OTP wall by default. No app download. One-tap `Save pass photo` (780×1180 canvas — **never prints the guest's 10-digit mobile number**).
- **Rush-Hour Staff-PIN Counter Mode (`CashierPage.tsx`):** Default camera QR scan (`≤2s` check-in/stamp), 1-tap `Stamp Only`, vertical-matched `BILL_PRESETS`, `phoneLast4` (`••••1234`) shown beside **every** redemption, 1-tap `Show Shop QR / Back to Stamp` solo-phone toggle. **Cashier PIN cannot see `todayCollectedInr`, billing, GST, or full customer lists.**
- **Privacy-Safe Post-Pass WhatsApp Channel:** Strict HTTPS allowlist (`whatsapp.com/channel/<id>` only — rejects bare `/channel/`, shorteners, and redirects). Followers cannot see each other's phone numbers *(Meta mutual-contact caveat noted)*. Group/Community announcement links trigger an amber privacy warning.
- **DPDP Act 2023 + Rules 2025 Built In:** Unbundled unticked marketing consent, separate `18+` checkbox, Gym-only `16–17` front-desk parent-approval lock (`is_minor_vpc=1`), GET-safe POST-only `/p/:slug/unsubscribe`, authenticated `/p/:slug/data-request`, and rotation-safe peppered `HMAC-SHA256` global suppression.
- **1-Click Export & Exit Portability:** Export your customer CSV anytime. Own Meta-verified WhatsApp numbers (Growth/Pro) belong 100% to the merchant and remain portable on exit.

---

## 3. Pricing Cards (V4.3 Single-Source-of-Truth)

> **Single-GST-Lock Placeholder Note (PRE-LAUNCH STAGING — ZERO DUAL "OR" LIVE)**  
> Written CA certification under **CGST §24(iii) / IGST §5(3)** for foreign vendors (**Meta Platforms Ireland Ltd, Render, Netlify**) is **PENDING**. Import of services under Reverse Charge Mechanism (RCM) can trigger mandatory GST registration with **NO ₹20L threshold exemption**, meaning **Staging A (Unreg flat)** may be legally unavailable.  
> Post-CA sign-off, Line 1, Pricing, Checkout, Invoices, and Refunds will replace Staging A/B with **EXACTLY ONE locked GST status**, **ONE fixed price**, **ONE confirmed SAC code (`998314` vs `998315` vs `998319`)**, and **confirmed wallet top-up GST timing (advance receipt voucher vs tax invoice)**.  
> *`*18% GST` is non-ITC for unregistered / 5%-scheme composition shops.*

### Two ₹0 Entry Wedges (Zero Card · Zero UPI · Zero AutoPay · Zero Setup Fee)

| Wedge | Price | Who It's For | What's Included | Hard Cap & Day-15 Rule |
|---|---|---|---|---|
| **₹0/mo Permanent Survival Mode** (`free_survival`) | **₹0.00 / mo forever** *(while active)* | Dead-broke shops, Suresh Corner Snacks, cash-strapped micro-counters | **Strictly 250 active passes**, live Chrome Counter Mode (`mode='scan'`, Owner + Staff PIN, micro-shop presets), **1-tap `Show Shop QR / Back to Stamp`** solo-phone toggle (`₹0` cash), free B&W Xerox PDF (~₹5–₹10), unlimited WhatsApp Channel join *(₹0/msg current Meta policy only)*, **₹0 inbound `PASS <slug>` magic-link recovery** *(current Meta policy)* + last-4 fallback, honest `Repeat Visits & Est. Extra GP` tracker (visit #2+ & coded redemptions only), subtle `"Powered by TableBack"` footer. | **₹0.00/mo Meta cost cap** (0 paid blasts, 0 QR receipts, 0 Auth OTPs). **Zero-cliff #251 rule:** auto-archives zero-repeat / 0-stamp one-time passes idle `>90 days` (DPDP notice + CSV preserved). If all 250 are active `<90d` regulars, manually archive low-activity passes or voluntarily upgrade to Starter. Paid wallet packs require Starter+. 1 free shop / verified mobile + Maps/storefront pin. |
| **14-Day ₹0 Live Counter Pilot** | **₹0.00 for 14 days** *(₹0 setup)* | Ramesh, Vikram, Dev (testing counter fit before paying) | Up to **200 live browser passes**, free B&W Xerox QR PDF (~₹5–₹10), unlimited Staff-PIN Counter Mode, 1-tap WhatsApp Channel button. **Hard-capped proof sends:** Cafe/Sweets = **5 Marketing** (`₹4.75`) + optional 10 OTPs if flipped ON (`₹1.40`, max `₹6.15`). Gym = **5 Marketing** + up to **15 Utility** check-ins (`₹2.10`, max `₹6.85`; Meta Utility approval required). | **No Day-15 cliff.** On Day 15 you choose manually: pay Starter/Growth/Pro via UPI, or quietly drop to **₹0 Survival Mode** (zero data deletion, zero auto-charge). *Gym pilot honesty: 14 days proves desk speed, Channel privacy, delivery & 14d absent nudges — NOT a full 30-day renewal cohort.* |

### Paid Plan Cards (`₹0` Setup Fee · Manual Month-by-Month UPI · 1-Cycle Auto-Credit Rollover)

| Plan | Staging A: Unreg (`<₹20L ARR` — *may be unavailable if RCM applies*) | Staging B: GST-Reg (`+18% GST` · `[SAC TBC by CA]*`) | Included Auto-Credits / Mo *(60-day validity)* | Sender & Billing Mode | Best Fit |
|---|---|---|---|---|---|
| **Starter** | **₹499.00 / mo** flat | **₹588.82 / mo** (`₹499 + ₹89.82`) | **50 auto-credits / mo** *(Layer 2 shield: **+25 cr**, max 75 / 60d)* | Shared sender *(₹499 / locked GST own-number override if degraded)* | Chai cafes, sweets & namkeen shops, corner shops (once profitable), salons |
| **Growth** | **₹999.00 / mo** flat | **₹1,178.82 / mo** (`₹999 + ₹179.82`) | **100 auto-credits / mo** *(Layer 2 shield: **+50 cr**, max 150 / 60d)* | **Own Meta-verified number\*\*** + **Direct Meta Billing** (`₹0` markup) + VIP segments | Gyms (IronPulse) & busy high-ticket counters |
| **Pro** | **₹1,999.00 / mo** flat | **₹2,358.82 / mo** (`₹1,999 + ₹359.82`) | **250 auto-credits / mo** *(Layer 2 shield: **+75 cr**, max 325 / 60d)* | **Own Meta-verified number\*\*** + **Direct Meta Billing** (`₹0` markup) + multi-shift Staff PIN analytics | 220+ member gyms & multi-counter operations |

*\*\*Own Meta Number Prerequisites (Growth & Pro): Requires Meta Business KYC, a clean unlinked phone number, 1–5 business day approval, and carries Meta rejection risk. **Merchant retains full ownership and exit portability of their Meta-verified number.***  
*Pro-plan & Growth-plan 90-day ₹0 pause: Freeze credits and wallet at ₹0/mo for monsoon/renovation. Day 91+ post-pause = read-only + frozen wallet (never forfeited).*

### Locked Prepaid WhatsApp Wallet (`[Gate 1]` — Requires Starter `₹499` or Higher)

> **Direct Meta Billing vs Prepaid Wallet:**  
> - **Growth / Pro merchants** can connect their own Meta Business Account for **Direct Meta Billing (₹0 TableBack markup)**.  
> - **Starter+ merchants** who prefer top-ups use the locked Prepaid Wallet below. **Wallet top-ups require upgrading to Starter+ first** (not available on `₹0` Survival Mode).  
> - **1 QR scan = 0 credits & ₹0** `[Gate 2]`. **Failed Meta sends auto-refund via webhook** `[Gate 2; 48h manual backup]`.  
> - **Prospective Meta rate hikes:** **14–30 days' advance written notice** + right to cancel or drop to ₹0 Survival before new top-up rates apply. Already-purchased credits keep their locked message counts.

#### A. Marketing Message Wallet (`₹1.35/msg base` | `₹1.593/msg incl. 18% GST` — GST never absorbed inside ₹1.35)

> **Permanent Repeat 25-Msg VIP Test Pack (Gate 1 Day-One alongside Selective Customer Picker):**  
> **₹33.75 base** | **₹39.83 incl. 18% GST** (GST `₹6.08`) — unlimited repeat buys, zero fixed per-transaction penalty, zero forced ₹101.25 / ₹119.48 minimum!

| Pack Qty | Base (Ex-GST) | +18% GST Total (GST) | Meta Cost (@₹0.95) | Unreg Closure Refund *(Actual Rzp ₹0–2.36%)* | +GST Closure w/ CN *(Actual Rzp ₹0–2.36%)* | +GST Closure w/o CN *(Max Loss)* |
|---|---|---|---|---|---|---|
| **25 msgs (VIP Pack)** | **₹33.75** | **₹39.83** (`₹6.08`) | ₹23.75 | ₹32.95 – ₹33.75 | ₹38.89 – ₹39.83 | ₹32.81 – ₹33.75 *(₹6.08–₹7.02)* |
| **75 msgs** | ₹101.25 | ₹119.48 (`₹18.23`) | ₹71.25 | ₹98.86 – ₹101.25 | ₹116.66 – ₹119.48 | ₹98.43 – ₹101.25 *(₹18.23–₹21.05)* |
| **100 msgs** | ₹135.00 | ₹159.30 (`₹24.30`) | ₹95.00 | ₹131.81 – ₹135.00 | ₹155.54 – ₹159.30 | ₹131.24 – ₹135.00 *(₹24.30–₹28.06)* |
| **150 msgs** | ₹202.50 | ₹238.95 (`₹36.45`) | ₹142.50 | ₹197.72 – ₹202.50 | ₹233.31 – ₹238.95 | ₹196.86 – ₹202.50 *(₹36.45–₹42.09)* |
| **300 msgs** | ₹405.00 | ₹477.90 (`₹72.90`) | ₹285.00 | ₹395.44 – ₹405.00 | ₹466.62 – ₹477.90 | ₹393.72 – ₹405.00 *(₹72.90–₹84.18)* |
| **500 msgs** | ₹675.00 | ₹796.50 (`₹121.50`) | ₹475.00 | ₹659.07 – ₹675.00 | ₹777.70 – ₹796.50 | ₹656.20 – ₹675.00 *(₹121.50–₹140.30)* |
| **1,000 msgs** | ₹1,350.00 | ₹1,593.00 (`₹243.00`) | ₹950.00 | ₹1,318.14 – ₹1,350.00 | ₹1,555.41 – ₹1,593.00 | ₹1,312.41 – ₹1,350.00 *(₹243.00–₹280.59)* |

*Wallet unit profit check (pre-FX stress @ ₹0.95 Meta, max 2.36% Rzp): `₹0.3680–₹0.3681/msg` pre-GST | `₹0.3624/msg` +GST | `₹0.2940/msg` stressed @ ₹1.0184 +GST. Zero-fee refund (`₹0.00` Rzp) on TableBack shutdown, permanent shared-sender ban, material platform defect, or voluntary termination without cause. CGST §170 `ROUND_HALF_UP`.*

#### B. Optional Utility / Auth-OTP Wallet Add-On — **SINGLE LOCKED RATE: `₹0.35/msg base` | `₹0.413/msg incl. 18% GST`**

*(Meta cost `~₹0.14/msg`. Utility billing applies strictly if Meta approves the template as Utility — promotional copy bills at Marketing `₹1.35/₹1.593`. OTP is **OFF by default** for Cafe, Sweets, and Corner Shop; `on_high_value_reward_claim` for Gym or perks ≥₹50 COGS. If a Gym hits `monthlyOtpBudgetCap = 0`, redemptions fall back cleanly to Staff-PIN + last-4 check without blocking walk-ins.)*

| Pack Qty | Base (Ex-GST) | +18% GST Total | Meta Cost (@₹0.14) |
|---|---|---|---|
| **50 units** | **₹17.50** | **₹20.65** | ₹7.00 |
| **100 units** | **₹35.00** | **₹41.30** | ₹14.00 |
| **250 units** | **₹87.50** | **₹103.25** | ₹35.00 |

*Gym 220-member Utility subtotal (Growth + 220 pre-expiry alerts): `₹999.00 + ₹77.00 = ₹1,076.00` Unreg | `₹1,178.82 + ₹90.86 = ₹1,269.68` +GST (Meta cost `₹30.80`; pending Meta Utility template approval).*

---

## 4. Margin-Safe Micro-Perk Playbook (₹4–₹8 Perks vs 20% Bill Cuts)

### Why Blanket 20% Discounts Destroy Your Galla

**Case Study: Vikram's Sweets & Namkeen Counter (`₹140` AOV · `35–45%` CM · `40%` mid = `₹56.00` GP/bill)**
- **20% off `₹140`:** Cuts **`₹28.00` pure cash** straight out of gross profit.
  - At `40% CM`: Leaves only **`₹28.00` GP** (50% of profit wiped).
  - At `35% CM`: Leaves only **`₹21.00` GP** (57.1% of profit wiped) → needs **24 orders** just to break even on `₹499` (and **34 orders** on a `₹100` bill!).

### The Margin-Safe ₹4–₹8 Micro-Perk Menu (Unlocked on `₹100+` Bill · `₹15–₹30` Perceived Value)

| Vertical | Offer You Show the Guest | Your Real COGS | GP Kept on Typical Bill | Break-Even vs `₹499` (Unreg) | Break-Even vs `₹588.82` (+GST non-ITC) |
|---|---|---|---|---|---|
| **Cafe / Chai (Ramesh, ₹135 mid, 60% CM = ₹81 GP)** | **Daily Stamp Card:** "Buy 6 chais, 7th free" *(separate code type — never blocks Layer 2)* | ~₹12 ÷ 6 = **₹2.00/visit** *(1.48% of bill)* | ₹79.00/visit *(₹81 full)* | **7 orders** *(full or ₹6 perk)* | **8 orders** *(full or ₹6 perk)* |
| **Cafe / Chai (Ramesh, ₹135 mid, 60% CM)** | **Small cutting chai on ₹100+ bill** *(vs 10% off = ₹13.50 cash cut / ₹67.50 GP)* | **₹6.00** | **₹75.00** | **7 orders** *(8 @ 10% off)* | **8 orders** *(9 @ 10% off)* |
| **Sweets & Namkeen (Vikram, ₹140 AOV, 40% mid)** | **Extra 2 chutneys / papdi** *(₹100+ bill)* | **₹4.00** | **₹52.00** *(₹36 on ₹100)* | **10 orders** | **12 orders** |
| **Sweets & Namkeen (Vikram, ₹140 AOV, 40% mid)** | **1 mini-samosa / kachori bite** *(₹100+ bill)* | **₹5.00** | **₹51.00** *(₹35 on ₹100)* | **10 orders** | **12 orders** |
| **Sweets & Namkeen (Vikram, ₹140 AOV, 35/40/45% CM)** | **Small cutting chai** *(₹100+ bill)* | **₹6.00** | **₹43 / ₹50 / ₹57** | **12 / 10 / 9 orders** | **14 / 12 / 11 orders** |
| **Sweets & Namkeen (Vikram, ₹140 AOV, 35/40/45% CM)** | **20g namkeen / boondi taste pack** *(₹100+ bill)* | **₹8.00** | **₹41 / ₹48 / ₹55** | **13 / 11 / 10 orders** | **15 / 13 / 11 orders** |
| **Corner Shop (Suresh, ₹60 mid, 40% CM = ₹24 GP)** | **NO ₹100+ min!** "Buy 6 snacks/chais → extra chutney / mini-chai / ₹10–₹15 off" | **₹2–₹5/visit** *(₹12 ÷ 6 = 3.33% of ₹60)* | ₹20 (w/ ₹4) / ₹18 (w/ ₹6) | **Stay on ₹0 Survival** *(paid BE: 25–28)* | **Stay on ₹0 Survival** *(paid BE: 30–33)* |

### Worst-Case ₹100 Bill-Gaming Check (Sweets & Namkeen — Zero Hidden Math)

If **every single** returning guest orders *only* the ₹100 minimum bill to unlock a perk:
- **₹6 perk (`₹100` bill, 35/40/45% CM):** GP = `₹29 / ₹34 / ₹39` → **₹499 BE: `18 / 15 / 13` orders** | **₹588.82 BE: `21 / 18 / 16` orders**
- **₹8 namkeen pack (`₹100` bill, 35/40/45% CM):** GP = `₹27 / ₹32 / ₹37` → **₹499 BE: `19 / 16 / 14` orders** | **₹588.82 BE: `22 / 19 / 16` orders**

**Rule built into the TableBack Owner Editor:** Whenever you create a `"FREE"` offer, TableBack automatically pairs **`offerMinBill > 0`** at **equal visual hierarchy** beside the title (e.g., `Free mini-samosa` + bold `on ₹100+ bill` pill + `Valid 30 days`). Zero fine-print surprises at the counter.

---

## 5. Selective Customer Picker Spotlight (`[PLANNED — Gate 1]`)

> **Status:** `[PLANNED — Gate 1]` — Ships Day-One at Gate 1 alongside the permanent Repeat **25-Msg VIP Test Pack (`₹33.75` base / `₹39.83` incl. 18% GST)**. Not live before Gate 1 merges.

### Stop Spraying Your Whole List. Ping Only the 25 People Worth Winning Back.

Most WhatsApp tools force you to blast all 400 contacts (and buy ₹1,000+ credit bundles) just to test one rainy-Tuesday offer. The **Selective Customer Picker** gives you surgical control:

- **Filter by real behaviour:** Pick only `Absent 14+ days`, `Last visited 30+ days ago`, `Birthday this week`, `Active streak 10+/20`, or `VIP regulars` — hand-select exactly **25 verified guests** and deselect anyone you spoke to yesterday.
- **Zero wasted credits on fake entries:** Every row clearly displays an **`Unverified`** vs **`Staff-Verified`** badge. Unchecked, unverified, `18+` unconfirmed, minor front-desk (`is_minor_vpc=1`), or opted-out rows are **hard-locked out of selection**.
- **Exact pre-send cost preview:** Before you hit Send, TableBack displays the exact count, message type (Marketing `₹1.35`/`₹1.593` vs Meta-approved Utility `₹0.35`/`₹0.413`), and rupee total — paired with the **25-Msg VIP Test Pack (`₹33.75` / `₹39.83`)**.
- **Mandatory SQL Safety Gate on Every Outbound Marketing Send:**  
  Every send enforces `wa_marketing_eligible = 1`, `marketing_opt_in = 1`, `age_confirmed_18_plus = 1`, `is_minor_vpc = 0`, `wa_suppressed_at IS NULL`, and the **rotation-safe composite-PK peppered HMAC suppression guard**:
  ```sql
  WHERE (g.pepper_version, g.phone_hmac) IN ((:vCurr, :hmacCurr), (:vPrev, :hmacPrev))
  ```
  *(Server-peppered `HMAC-SHA256(global_suppression_pepper[v], e164_phone)` — never unsalted SHA-256, never version-equality `g.pepper_version = customers.pepper_version`. Gate 1 requires a passing `v1 → v2` rolling-pepper-rotation regression test proving a `STOP ALL` suppression created under `v1` still blocks sends after rotating to `v2`.)*

---

## 6. Risk-Reversal Guarantee Box (Verbatim Legal Sync)

> ### The TableBack Two-Layer Guarantee + Shared-Sender & DPDP Protections
>
> **Layer 1 — 7-Day Clean Exit (Cash Refund)**
> - Cancel in writing within **7 calendar days** of Month-1 payment.
> - Initiated within **24 business hours** (1 business day, excl. weekends/holidays); **5–7 business day** bank SLA.
> - **Deduction:** Only the **actual non-refundable Razorpay fee** (max `2.36%`; **`₹0.00` on zero-MDR UPI**). **`₹0.00` fee deduction** applies on TableBack shutdown, permanent Meta shared-sender ban, material platform defect/non-delivery, or **voluntary TableBack termination without cause**.
> - **Days 1–7 Spend Cap:** Server enforces a **5-msg cap (`₹4.75`)** during Days 1–7. Optional unchecked early-unlock toggle (verbatim):
>   - **EN:** *"Unlocking waives the 5-msg cap and deducts ALL actual delivered paid Meta msgs (including the first 5) at ₹0.95/msg from the **pre-GST refund base**, with no ₹4.75 cap."*
>   - **Hinglish:** *"Unlock karne par 5-msg cap hat jayega aur sabhi delivered paid Meta msgs (pehle 5 samet) ₹0.95/msg pe pre-GST refund base se katenge — ₹4.75 limit nahi rahegi."*
> - **Exact Starter Refund Ranges (actual Rzp `₹0.00–2.36%`):**
>   - **Unreg (`₹499`):** `₹482.47 – ₹499.00` *(exit cost `₹0.00–₹16.53`)*
>   - **+GST w/ CGST §34(2) Credit Note (`₹588.82`):** `₹570.17 – ₹588.82` *(exit cost `₹0.00–₹18.65`)*
>   - **+GST w/o Credit Note:** `₹480.35 – ₹499.00` *(max real loss `₹89.82–₹108.47`)*
>   - *Credit Notes follow the statutory **CGST §34(2)** deadline (30 Nov post-FY or annual return, whichever earlier) + recipient ITC reversal. **TableBack absorbs the GST loss if a Credit Note is missed due to TableBack's own filing error or delay.***
> - *(Reference — Growth Unreg: `₹970.67–₹999.00` | +GST w/CN: `₹1,146.25–₹1,178.82` | w/o CN: `₹966.43–₹999.00` [loss `₹179.82–₹212.39`]. Pro Unreg: `₹1,947.07–₹1,999.00` | +GST w/CN: `₹2,298.40–₹2,358.82` | w/o CN: `₹1,938.58–₹1,999.00` [loss `₹359.82–₹420.24`].)*
>
> **Layer 2 — 30-Day Total-Flop Shield *(Honest Scope: NOT Full Break-Even!)***
> - Shields a **total flop (`0–1` qualifying coded returns)** over 60 days — effective cost drops to **`₹8.32/day` (unreg) | `₹9.81/day` (+GST)** on Starter.
> - **Eligibility (claim Days 31–44):** `≥20` Staff-PIN-verified QR scans, consent ON, `≥25` msgs sent **OR** 100% of eligible opted-in adult regulars messaged, and `<2` coded redemptions (`winback`/`birthday` for shops; `renewal_reminder`/`absent_winback` for gyms; **daily Stamp card excluded**).
> - **Remedy:** Month-2 **`₹0` fee** + Continuity Auto-Credits ON TOP of Month-1 rollover:
>   - **Starter:** **`+25 cr`** *(max `75 / 60d`)* — *locked universally to keep GM `>80.59%` even under simultaneous FX + GST-Rzp stress and 10 optional pilot OTPs.*
>   - **Growth:** **`+50 cr`** *(max `150 / 60d`)*
>   - **Pro:** **`+75 cr`** *(max `325 / 60d`)*
>
> **Starter Month-2+ Degraded Shared-Sender Rule**
> - If TableBack's shared sender status turns **Yellow / Red (`>10%` failure for `48+ hrs`)**, Starter merchants unlock a **`₹499/mo` (or single CA-locked GST price; `50 cr` cap) own-number override** until verified **Green (`<2%` failure for `7 consecutive days`)**.
> - **30 days' advance written notice + explicit merchant opt-in** is strictly required before returning to the shared sender or moving to `₹999` Growth.
>
> **DPDP Rules 2025, 24h Breach SLA & Uncapped Indemnity *(Applies Equally to ₹0 Survival!)***
> - **24-hour breach SLA:** TableBack notifies affected merchants within **24 hours** to support the merchant's **72-hour DPB reporting duty** under **DPDP Rules 2025 Rule 7**.
> - **Ordinary liability cap:** 12 months of SaaS fees paid (`₹0` Survival / `₹5,988` Starter / `₹11,988` Growth / `₹23,988` Pro ex-GST).
> - **UNCAPPED Carve-Out (Equal on `₹0` Survival Accounts!):** Willful misconduct/fraud, **ANY TableBack-negligence data breach or cross-tenant leak**, and failed Data Processor controls are **UNCAPPED**.
> - **Post-erasure retention:** Only server-peppered `HMAC-SHA256` encrypted opt-out tokens (DPDP Rules 2025 Rule 6, composite PK `(pepper_version, phone_hmac)`) and statutory **CGST §36** GST invoices (`72 months`).

*Internal Unit-Economics Verification (V4.3 Locked, 100% single-shop cap incl. reserve + max 2.36% Rzp): Starter `₹409.82 (82.13% GM)` Unreg | `₹407.70 (81.70%)` +GST Rzp | `₹402.13 (80.59%)` double-stressed | `₹408.42 (81.85%)` Unreg w/ 20 OTPs absorbed | `₹406.32 (81.43%)` incl. 10 free Survival shops drag (`₹3.50`). Growth `₹826.07 (82.69%)` | `₹821.83 (82.27%)` | `₹811.08 (81.19%)`. Pro `₹1,635.52 (81.82%)` | `₹1,627.03 (81.39%)` | `₹1,604.26 (80.25%)`.*  
*Transparency note on Starter `+30 cr → +25 cr`: `+30 cr` (`otpMode='off'`) hit `81.46%` Unreg / `81.03%` +GST, dipping to `79.87%` only under simultaneous `+7.2%` FX + `2.36%` GST-Rzp stress. Locking `+25 cr` universally keeps every cell strictly above `80.59%` while reserving 10 optional pilot OTPs.*

---

## 7. Honest Comparison Table (Dec 2026 Baseline)

> *Competitor pricing and features below are **illustrative Dec 2026 public baselines** — actual plans, taxes, and Meta pass-through fees vary by contract. Each option has a real job where it wins.*

| Feature / Dimension | **TableBack V4.3** | **Free WhatsApp Broadcast** | **Reelo / AiSensy / WATI / Interakt** | **Zomato / Swiggy** |
|---|---|---|---|---|
| **Monthly Starting Cost** | **₹0 Survival** *(250 active passes)* · **₹499 Starter** *(or single CA-locked GST price)* | **₹0** | Typically **~₹999–₹3,500+/mo** + GST + Meta markup / seat add-ons *(varies by vendor & plan)* | **No flat SaaS fee**, but high per-order commissions *(often 18–30%+)* + ad spend + GST |
| **UPI Autopay / Lock-In** | **Zero AutoPay** · manual monthly UPI · 90d ₹0 pause | None | Often auto-billed monthly/annual plans | Ongoing per-order commission |
| **Walk-In Counter Speed** | **≤2s Chrome QR scan**, `Stamp Only`, vertical `BILL_PRESETS`, `phoneLast4` check, zero APK | Manual phone-number saving & typing | Built mostly for CRM/inbox/D2C flows; varies by vendor for physical counter stamps | Delivery app tablets; you don't own dine-in counter |
| **Customer Data Ownership** | **100% yours** · 1-click CSV export · own Meta number portable on exit | Manual phonebook only | Exportable CSV (check contract) | **Platform owns the customer** (masked numbers) |
| **Broadcast Limit & Spam Risk** | Verified-only 4-path `wa_marketing_eligible` · `STOP ALL` tuple guard · **WhatsApp Channel** *(followers can't see numbers)* | **256-contact limit**, **requires guest to save your number**, high ban risk on bulk promos | Official Meta API (good for large teams & chatbots/flows) | Push/ad platform inside their marketplace |
| **DPDP Act 2023 + Rules 2025 Flow** | Built-in unbundled `marketingOptIn=false`, 18+ gate, Gym desk parent-approval, `/p/:slug/data-request`, GET-safe unsubscribe | **None** — manual tracking only | Varies by vendor; verify consent & erasure tooling | Platform handles app users; not for your walk-in sheet |
| **Small-Test Flexibility** | **25-msg VIP Test Pack (`₹33.75` / `₹39.83`)** + Selective Picker `[Gate 1]` | Free, manual | Often larger prepaid wallet minimums | Ad budgets typically ₹3,000+ |
| **Best Honest Fit** | **Offline repeat counters** (chai, sweets, gyms, corner shops, salons) wanting zero-bloat retention | `<20` regulars who already saved your number | Larger D2C brands, multi-agent WhatsApp support teams, heavy chatbot automation | **New-customer discovery** & delivery demand (NOT repeat loyalty on walk-ins you already own!) |

---

## 8. 4-Vertical Realistic ROI Calculator Table (Incl. Honest Partial-Traction Downside)

> *All figures are illustrative unit-economics projections based on the V4.3 baseline assumptions. Real results depend on footfall, offer clarity, staff scanning discipline, and city. **Single CA-locked GST price** applies post-Gate 3 (`₹499.00` Unreg shown alongside `₹588.82` +18% non-ITC GST).*

### A. Shop Owners: Ramesh (Cafe) · Vikram (Sweets & Namkeen) · Suresh (Dead-Broke Corner Shop)

| Owner & Baseline | Offer / Perk Assumed | Typical GP / Order | Starter Break-Even (`₹499` / `₹588.82`) | **Honest Flop / Partial-Traction Downside** | Realistic Traction Scenario | Verdict |
|---|---|---|---|---|---|---|
| **Ramesh** — Pune Chai Cafe (`₹1.5L/mo`, `₹25k` net profit, `₹110–₹160` bill, `₹135` mid ≈ `1,111` bills/mo, `60% CM`) | Full-price `₹81` GP · or **`₹6` cutting chai** (`₹75` GP) · Stamp: *"Buy 6 chais, 7th free"* (`₹2/visit`, excluded from L2) | **`₹81.00`** full / **`₹75.00`** (`₹6` perk) / `₹67.50` (`10%` off) | **`7` orders** (`₹499`: 2.00% of profit) / **`8` orders** (`₹588.82`: 2.36% of profit) — `~0.6–0.8%` lift *(8 / 9 @ 10% off)* | **3 full orders in M1:** **`−₹256.00`** (`₹499`) / **`−₹345.82`** (`₹588.82`) | **12 orders (`1.1%` lift, `₹6` perk):** **`+₹401.00`** net (`₹499`) / **`+₹311.18`** (`₹588.82`) *(full price: `+₹473.00` / `+₹383.18`)* | **14-Day ₹0 Pilot → Starter** *(presets `[30,50,80,110,140,160,200]`, optional `mr` locale)* |
| **Vikram** — Jaipur/Indore Sweets & Namkeen (`footfall −30%`, `₹1.5L/mo` baseline, `₹140` AOV ≈ `1,071` bills/mo, `35–45% CM`, `40%` mid = `₹56` GP) | **`₹4–₹8` micro-perk on `₹100+` bill** (`₹6` chai = `₹50` GP; `₹8` namkeen = `₹48` GP). *NOT 20% off (`₹28` GP!)* | **`₹50.00`** (`₹6` perk @ 40% CM; `₹43/₹50/₹57` @ 35/40/45%) | **`10` orders** @ `₹140` AOV, 40% CM (`12/10/9` on `₹499`; `14/12/11` on `₹588.82`). *Worst-case `₹100` min-bill (`₹6` perk): `18/15/13` (`₹499`) · `21/18/16` (`₹588.82`)* | **0–1 order:** Layer 2 fires (`₹0` M2 + **`+25 cr`** + rollover = `₹8.32/₹9.81`/day over 60d). **3 orders:** **`−₹349.00`** / **`−₹438.82`**. **6 orders:** **`−₹199.00`** / **`−₹288.82`**. **10 orders:** `+₹1.00` / `−₹88.82`. | **12 orders (`1.1%`):** **`+₹101.00`** / **`+₹11.18`**. **15 orders (`1.4%`):** **`+₹251.00`** / **`+₹161.18`** (`+₹21.18` *even after ₹140 print!*). **20 orders:** **`+₹501.00`** / **`+₹411.18`**. | **14-Day ₹0 Pilot → Starter** *(vs illustrative ₹3,000 local ad test; presets `[30,50,100,140,250,500]`; `phoneLast4` on ALL redemptions)* |
| **Suresh** — Corner Snacks (*nearly shutting down, `₹15,000` rent arrears*, `15–20` walk-ins/day ≈ `450–600` bills/mo, `₹40–₹80` bill, `₹60` mid, `40% CM` = `₹24` GP) | **NO `₹100+` min!** *"Buy 6 snacks/chais → extra chutney / mini-chai / ₹10–₹15 off"* (`₹2–₹5` COGS/visit) | `₹16` (`₹40` bill) / **`₹24`** (`₹60` mid) / `₹20` (`₹60` w/ `₹4` perk) / `₹18` (`₹60` w/ `₹6` perk) / `₹32` (`₹80`) | **If buying Starter today:** `₹40` = **`32` (`₹499`) / `37` (`₹588.82`)** (`5.3–8.2%` lift!) · `₹60` mid = **`21 / 25`** (`3.5–5.6%`) · `₹60` w/ `₹4` = **`25 / 30`** · `₹60` w/ `₹6` = **`28 / 33`** · `₹80` = **`16 / 19`** | **Putting rent money into ₹499 is a cash mistake today.** Zero spare buffer for partial-traction months. | **Stay on ₹0 Survival Mode:** `250` active passes, `1-tap Show Shop QR` (`₹0` cash), `₹0` inbound `PASS` link, WhatsApp Channel. Upgrade *only* after repeat visits leave **`₹500+` spare profit**. | **DO NOT BUY ₹499 TODAY → Permanent ₹0 Survival Mode** *(presets `[20,30,40,50,60,80,100]`)* |

### B. Gym Retention Engine: Dev — IronPulse Fitness, Bengaluru (`220` active members · `₹3.2L/mo` rev · `₹1,500/mo · ₹4,000/qtr · ₹12,000/yr` · `40%` qtr drop-off ≈ `24–30` renewing/mo, `~10+` at risk)

*High fixed-cost gym note: Incremental saved renewals drop through at **`~75% CM`** (after minor variable wear/cleaning). Both **gross revenue** AND **`~75% CM` net** are shown symmetrically below.*

| Plan (Subtotals Noted) | Saved Renewals Scenario | Gross Renewal Revenue | Gross ROI *(Unreg / +GST)* | **Net @ ~75% CM *(Unreg / +GST)*** | **CM ROI Multiple *(Unreg / +GST)*** |
|---|---|---|---|---|---|
| **Growth** `₹999.00` / `₹1,178.82` *(100 cr + own Meta + Direct Billing; +100 extra Mkt = `₹1,134.00`/`₹1,338.12`; **+220 Utility alerts `@₹0.35/₹0.413` = `₹1,076.00`/`₹1,269.68`***\*)* | **2 monthly** (`₹3,000` gross / `₹2,250` CM) | ₹3,000 | `3.00×` / `2.54×` | **`+₹1,251.00`** / **`+₹1,071.18`** | **`2.25×` / `1.91×`** |
| **Growth** | **3 monthly** (`₹4,500` gross / `₹3,375` CM) | ₹4,500 | `4.50×` / `3.82×` | **`+₹2,376.00`** / **`+₹2,196.18`** | **`3.38×` / `2.86×`** |
| **Growth** | **2 quarterly** (`₹8,000` gross / `₹6,000` CM) | ₹8,000 | `8.01×` / `6.79×` | **`+₹5,001.00`** / **`+₹4,821.18`** | **`6.01×` / `5.09×`** |
| **Growth** | **3 quarterly** (`₹12,000` gross / `₹9,000` CM) | ₹12,000 | `12.01×` / `10.18×` | **`+₹8,001.00`** / **`+₹7,821.18`** | **`9.01×` / `7.63×`** |
| **Pro** `₹1,999.00` / `₹2,358.82` *(full 220-member cycle, 250 cr + multi-shift PIN)* | **2 monthly** *(honest downside!)* | ₹3,000 | `1.50×` / `1.27×` | **`+₹251.00`** / **`−₹108.82` (loss!)** | **`1.13×` / `0.95×` (+GST!)** |
| **Pro** | **3 monthly** | ₹4,500 | `2.25×` / `1.91×` | **`+₹1,376.00`** / **`+₹1,016.18`** | **`1.69×` / `1.43×`** |
| **Pro** | **2 quarterly** | ₹8,000 | `4.00×` / `3.39×` | **`+₹4,001.00`** / **`+₹3,641.18`** | **`3.00×` / `2.54×`** |
| **Pro** | **3 quarterly** | ₹12,000 | `6.00×` / `5.09×` | **`+₹7,001.00`** / **`+₹6,641.18`** | **`4.50×` / `3.82×`** |

*\*Utility `₹0.35/₹0.413` (`₹30.80` Meta cost for 220 msgs) applies strictly if Meta approves the 7-day pre-expiry template as Utility; promotional wording bills at Marketing (`₹1.35/₹1.593`).*  
*Gym presets: `[500, 1000, 1500, 3000, 4000, 12000]` · 12h streak cooldown · 1-tap `+1m/+3m/+12m` expiry extend · DPDP CSV exempt from `150/day` QR cap (`1,000 rows/batch` audit cap).*

---

## 9. Exact Guest QR UI Micro-Copy (`/p/:slug/...` — Zero Hardcoded Vertical Nouns)

> **Design & Engineering Guardrails (V4.3 Target — Pre-Launch Staging)**
> - **ZERO hardcoded `"cafe"`, `"coffee"`, `"chai"`, `"mithai"`, or `"samosa"`** anywhere in shared shells, errors, consent, unsubscribe, or data-request routes (CI lint gate fails builds).
> - **Zero jargon:** No `"PNG"`, `"VPC"`, `"shared sender"`, or internal DB column names in guest-visible copy.
> - **Strict active-locale rendering:** Never mash 3 languages inside one button. Single `56px` pinned header with `40×40px` logo + untruncated `{shopName}` (`flex-1 min-w-0`) + **one** compact `min-h-[48px] px-3 text-[15px]` dropdown (`🌐 हिन्दी ▾` default for Hindi-belt shops; `🌐 EN ▾` default for English-first gyms/brands; popover rows `English | Hinglish | हिन्दी` + optional tenant pack `ಕನ್ನಡ / मराठी / ગુજરાતી / தமிழ் / తెలుగు`).
> - **Typography & Touch Floor:** `15px–16px` floor everywhere (`14px` *only* for subtle `"Powered by TableBack"` footer); `16px–20px` inputs/OTP; `30px–34px` tabular `couponCode`. **Every** interactive control — including the `"Privacy & DPDP rights"` drawer trigger, checkbox rows (`24×24px` box), birthday Month pills, Save, Copy, Close, and Retry — enforces **`min-h-[48px]`**.
> - **Contrast:** `#0D241C` (`15.6:1`) primary, `#2E3E37` (`10.2:1`) secondary on white/cream. Calm amber info (`bg-[#FEF8EC] text-[#7A4B00]`) instead of scary red errors.
> - **Layout Fit:** `No PeekingCardBuddy` (`showPeekingBuddy: false`), no Stage 1 `h-36` banner, skip Reveal Ceremony (`<150ms` settle, `0ms` reduced motion). Dynamic QR `clamp(168px, 46vw, 208px)`. Standardized Stage 3 bottom safe padding: **`pb-[calc(88px+env(safe-area-inset-bottom))]`**.

### A. Stage 1 — Claim Pass (`~468–498px` default on `360×560` Chrome; CTA in normal flow)

| UI Element | English (`EN`) | Hinglish | Hindi (`HI`) |
|---|---|---|---|
| **Header locale button** | `🌐 EN ▾` | `🌐 Hinglish ▾` | `🌐 हिन्दी ▾` |
| **Offer pills (paired beside `{offerTitle}` ≤35–60 chars)** | `{minBillText}` (`on ₹100+ bill` / `No min bill`) · `Valid {validDays} days` · max 2 chips (`Dine-in only` · `4–7 PM` · `1/visit`) | `{minBillText}` (`₹100+ bill pe` / `Min bill nahi`) · `{validDays} din valid` | `{minBillText}` · `{validDays} दिन मान्य` |
| **Tab 1 / Tab 2 (`min-h-[48px]`)** | `New guest` \| `Find my pass` | `Naye guest` \| `Mera pass dhoondho` | `नए ग्राहक` \| `मेरा पास खोजें` |
| **Mobile label** *(auto-strips `+91`, spaces, dashes on paste; `inputMode="numeric"`)* | `10-digit mobile number` | `10-digit mobile number` | `10 अंकों का मोबाइल नंबर` |
| **Mobile placeholder** | `98765 43210` | `98765 43210` | `98765 43210` |
| **Valid regex helper** *(NEVER `"Number verified!"`!)* | `Valid 10-digit format` | `10-digit number format sahi hai` | `10 अंकों का सही फ़ॉर्मेट` |
| **Invalid mobile banner** *(calm amber)* | `Please enter a valid 10-digit Indian mobile number.` | `Sahi 10-digit mobile number daalein.` | `कृपया सही 10 अंकों का मोबाइल नंबर डालें।` |
| **Collapsed optional name trigger** | `+ Add name (optional)` | `+ Naam jodein (zaroori nahi)` | `+ नाम जोड़ें (वैकल्पिक)` |
| **Optional name placeholder** | `First name (e.g. Priya)` | `Aapka naam (jaise Priya)` | `पहला नाम (जैसे प्रिया)` |
| **Optional OTP *(hidden by default; `requirePhoneOtp: false`)*** | `Send 4-digit OTP` / `Enter 4-digit OTP` / `Wait {seconds}s before requesting a new code.` | `4-digit OTP bhejo` / `4-digit OTP daalein` / `Naya code {seconds} second mein milega.` | `4 अंकों का OTP भेजें` / `4 अंकों का OTP डालें` / `नया कोड {seconds} सेकंड में मिलेगा।` |
| **Primary CTA (`min-h-[48px]`, normal flow)** | `Claim my reward pass` *(busy: `Creating pass…`)* | `Mera reward pass lo` *(busy: `Pass ban raha hai…`)* | `मेरा रिवॉर्ड पास लें` *(busy: `पास बन रहा है…`)* |
| **Duplicate-phone `POST /signup` neutral state** *(NEVER `"Pass created!"` or PII leak!)* | `If a pass already exists for this number, pick a quick way to open it:` | `Agar is number ka pass pehle se hai, toh neeche se kholo:` | `यदि इस नंबर का पास पहले से है, तो नीचे से खोलें:` |

### B. Unbundled, Unticked DPDP Consent Rows (`min-h-[48px]`, `24×24px` Checkbox)

| Consent Control | English (`EN`) | Hinglish | Hindi (`HI`) |
|---|---|---|---|
| **Row A — Required DPDP §9 `18+` *(starts UNCHECKED; NOT marketing)*** | `I am 18+ years old` | `Main 18 saal se upar hoon` | `मेरी उम्र 18+ है` |
| **Row A — Gym-only minor note *(`verticalType === 'gym'` ONLY)*** | `Ages 16–17: parent approval at front desk (do not submit via QR).` | `16–17 saal: counter pe maa-baap ki manzoori zaroori hai (QR se na bharein).` | `16–17 वर्ष: फ्रंट डेस्क पर अभिभावक की अनुमति लें (QR से सबमिट न करें)।` |
| **Row B — Optional Marketing *(STRICTLY UNCHECKED; pass MUST issue unticked)*** | `Optional: WhatsApp offers from {shopName}. STOP / STOP ALL anytime.` | `Optional: {shopName} ke WhatsApp offers. Kabhi bhi STOP / STOP ALL bhejo.` | `वैकल्पिक: {shopName} के WhatsApp ऑफ़र। कभी भी STOP / STOP ALL भेजें।` |
| **Privacy Drawer Trigger *(`min-h-[48px]`)*** | `Privacy & DPDP rights` | `Privacy aur data rights` | `गोपनीयता और DPDP अधिकार` |

**Expandable Bilingual Privacy & DPDP Rights Drawer (EN + HI Eighth Schedule Baseline; Plain Words Only):**
- **EN:** Data Fiduciary: `{shopName}`. Data Processor: TableBack (`[LEGAL_ENTITY_NAME — Gate 3]`). Data collected: optional first name, 10-digit mobile, visit/stamp history, optional birthday (no birth year). Purpose: (1) issuing & checking your pass; (2) WhatsApp promos ONLY if you tick the optional box above. Retention (Rule 3): `'90 days idle → 30-day warning (Days 91–120) → 60-day CSV grace (Days 121–180) → erasure'` applies strictly to an **inactive shop account** (0 logins/stamps), NOT an individual guest who visits quarterly or festival-to-festival. While a shop is active, guest passes stay valid (annual gym plans retained through `membershipExpiryDate + 90 days`; non-annual guests capped at `24 months` post-last-visit unless erased sooner). Post-erasure keeps only encrypted opt-out tokens (DPDP Rules 2025 Rule 6) and statutory CGST §36 tax invoices (`72 months`). Withdraw anytime: reply `STOP / BAND / रोको` for `{shopName}` only (or `STOP ALL / UNSUBSCRIBE / SAB BAND / सभी बंद` for all shops using TableBack), toggle OFF on your pass, or use `/p/{slug}/unsubscribe` — your pass & stamps stay valid with zero silent re-opt-in. Your DPDP §11–§14 rights: access, correction, erasure & nomination. Note: `'Clear pass from this phone'` removes ONLY this phone's copy and does NOT erase shop-held data — use `'Request data deletion'` (`/p/{slug}/data-request`) or contact Grievance Officer: `[NAME / EMAIL / PHONE — Gate 3]` (`48h` ack / `30d` resolution). False 18+ self-declarations are erased promptly on notice. Privacy Policy: `/privacy-policy`. You may complain to the Data Protection Board of India (DPB).
- **HI:** डेटा फ़िड्यूशरी: `{shopName}`। डेटा प्रोसेसर: TableBack (`[LEGAL_ENTITY_NAME — Gate 3]`)। एकत्र डेटा: वैकल्पिक पहला नाम, 10 अंकों का मोबाइल, विज़िट/स्टैम्प रिकॉर्ड, वैकल्पिक जन्मदिन (वर्ष नहीं)। उद्देश्य: (1) पास जारी व सत्यापित करना; (2) केवल वैकल्पिक बॉक्स टिक करने पर WhatsApp ऑफ़र भेजना। संग्रहण अवधि (नियम 3): '90 दिन निष्क्रिय → 30 दिन की सूचना (दिन 91–120) → 60 दिन एक्सपोर्ट ग्रेस (दिन 121–180) → हटाना' केवल निष्क्रिय दुकान खाते पर लागू होता है, न कि तिमाही/त्योहार पर आने वाले ग्राहक पर। सक्रिय दुकान पर पास चालू रहता है (वार्षिक जिम प्लान समाप्ति तिथि + 90 दिन तक; अन्य ग्राहक अंतिम विज़िट के 24 माह तक)। हटाने के बाद केवल एन्क्रिप्टेड ऑप्ट-आउट टोकन (DPDP नियम 2025 नियम 6) और CGST §36 टैक्स इनवॉइस (72 माह) सुरक्षित रहते हैं। कभी भी वापस लें: केवल `{shopName}` के लिए `STOP / BAND / रोको` (या TableBack की सभी दुकानों के लिए `STOP ALL / UNSUBSCRIBE / सभी बंद`), पास पर OFF करें, या `/p/{slug}/unsubscribe` खोलें — पास वैध रहेगा और बिना अनुमति दोबारा चालू नहीं होगा। DPDP §11–§14 अधिकार: डेटा देखने, सुधार, हटाने और नामांकन का अधिकार। ध्यान दें: 'फ़ोन से पास हटाएं' केवल फ़ोन की कॉपी हटाता है, दुकान का रिकॉर्ड नहीं — पूर्ण हटाने हेतु 'पूरा डेटा हटाएं' (`/p/{slug}/data-request`) या शिकायत अधिकारी: `[NAME / EMAIL / PHONE — Gate 3]` (48 घंटे पावती / 30 दिन समाधान)। गलत 18+ स्व-घोषणा की सूचना मिलते ही डेटा तुरंत हटाया जाता है। प्राइवेसी पॉलिसी: `/privacy-policy`। भारतीय डेटा संरक्षण बोर्ड (DPB) में शिकायत का अधिकार।

### C. Stage 3 — Live QR Pass, 1-Tap Save Pass Photo & Progressive Birthday

| UI Element | English (`EN`) | Hinglish | Hindi (`HI`) |
|---|---|---|---|
| **Status pills (`15px` bold)** | `Ready to use` \| `Already used` \| `Expired` | `Use ke liye ready` \| `Use ho chuka` \| `Time khatam` | `तैयार` \| `इस्तेमाल हो चुका` \| `समय समाप्त` |
| **Verified badge *(real verification only)*** | `Verified at counter` | `Counter pe verify hua` | `काउंटर पर सत्यापित` |
| **QR helper** | `Show this QR at the counter` | `Counter pe yeh QR dikhao` | `काउंटर पर यह QR दिखाएं` |
| **Copy button (`>=48×48px`)** | `Copy` → `Copied!` | `Copy` → `Copy ho gaya!` | `कॉपी` → `कॉपी हो गया!` |
| **Dynamic progress bar (`{unitLabel}`)** | `{stampCurrent} / {stampGoal} {unitLabel} · Next: {stampReward}` | `{stampCurrent} / {stampGoal} {unitLabel} · Agla: {stampReward}` | `{stampCurrent} / {stampGoal} {unitLabel} · अगला: {stampReward}` |
| **Sticky bottom button (`min-h-[48px]`)** | `Save pass photo` | `Pass photo save karo` | `पास फ़ोटो सेव करें` |
| **Honest download toast** *(silent on `AbortError`!)* | `Saved! Check Gallery or Downloads` | `Save ho gaya! Gallery ya Downloads mein dekho` | `सेव हो गया! गैलरी या डाउनलोड फ़ोल्डर देखें` |
| **WebView preview sheet *(auto-opened for wv/WA/IG/Lens)*** | Top **`Close`** (`48px`) · `Long-press image to save to Gallery` · `Open in Chrome / Safari to keep your pass saved` | Top **`Band karo`** (`48px`) · `Image ko daba kar rakhein — save ho jayega` · `Pass hamesha saved rakhne ke liye Chrome mein kholo` | Top **`बंद करें`** (`48px`) · `सेव करने के लिए इमेज को दबाकर रखें` |
| **Quiet reveal link *(below bar, never header)*** | `Play reveal` *(skip: `Open pass now`)* | `Animation dekho` *(skip: `Seedha pass kholo`)* | `एनिमेशन देखें` *(skip: `सीधा पास खोलें`)* |
| **Birthday chip *(no `<input type="date">`, NO birth year! 3×4 `48px` Month grid + 2-digit Day)*** | `Add birthday for a treat (optional)` · `Pick month & day — no birth year needed.` · `Save birthday` \| `Skip` | `Birthday jodo — treat ke liye (zaroori nahi)` · `Sirf month aur date — saal zaroori nahi.` · `Save karo` \| `Chhodo` | `जन्मदिन जोड़ें (वैकल्पिक)` · `केवल महीना और तारीख़ — वर्ष ज़रूरी नहीं।` · `सेव करें` \| `छोड़ें` |

> **780×1180 2× Saved Pass Photo Canvas Security Rule:** Renders in active locale (`"Show this at counter"` / `"Counter pe yeh photo dikhao"` / `"काउंटर पर यह फ़ोटो दिखाएं"`), showing `{shopName}`, `{offerTitle}`, `{minBillText}`, `{validDaysText}`, structured chips, `{offerFinePrint}`, optional `{guestName}`, `>=360px` QR, `{couponCode}`, and `{expiresAt}`. **NEVER prints the guest's 10-digit mobile number on the canvas.**

### D. Stage 3 Only — Optional WhatsApp Channel vs Group Privacy Notice

*(Removed from Stage 1 completely. `requireWaJoin` deprecated & forced `false` server-side. Strict HTTPS allowlist: `whatsapp.com/channel/<id>` with `pathname.length > '/channel/'.length` = `'channel'`; `chat.whatsapp.com/<id>` = `'group'`; rejects shorteners & redirects; silently hides card if invalid. Pass auto-saved BEFORE opening WhatsApp.)*

| Element | English (`EN`) | Hinglish | Hindi (`HI`) |
|---|---|---|---|
| **Auto-save helper** | `Optional · Pass is already saved here — come back to Chrome anytime.` | `Optional · Pass yahan saved hai — kabhi bhi Chrome mein wapas aao.` | `वैकल्पिक · पास यहाँ सेव है — कभी भी Chrome में वापस आएं।` |
| **Case A: Verified CHANNEL badge** *(green, Meta mutual-contact accurate!)* | `WhatsApp Channel · Number hidden from followers` | `WhatsApp Channel · Followers ko number nahi dikhta` | `WhatsApp चैनल · फ़ॉलोअर्स को नंबर नहीं दिखता` |
| **Warm reassurance + cadence** | `Offers arrive here — no spam, leave anytime. {waCadenceText} · Mute or unfollow anytime inside WhatsApp.` | `Offers yahan milenge — koi spam nahi, jab chaho chhodo. {waCadenceText} · WhatsApp mein kabhi bhi mute ya unfollow karo.` | `ऑफ़र यहाँ मिलेंगे — कोई स्पैम नहीं, जब चाहें छोड़ें।` |
| **Channel CTA + Copy fallback (`min-h-[48px]`)** | `Follow Channel` + `Copy link` *(helper: `No WhatsApp? Tap Copy link` · toast: `Link copied — paste in WhatsApp if it didn't open`)* | `Channel follow karo` + `Copy link` | `चैनल फ़ॉलो करें` + `लिंक कॉपी करें` |
| **Honest post-tap state** *(NO fake `"Joined"` sparkles!)* | `Opened in WhatsApp — tap to rejoin` | `WhatsApp khul gaya — wapas join karne ke liye tap karo` | `WhatsApp खुल गया — दोबारा जुड़ने के लिए टैप करें` |
| **Case B: GROUP / Community announcement group** *(amber warning!)* | `Optional Group · Other members or admins can see your phone number — never required for your pass.` · Button: `Open Group` | `Optional Group · Doosre log ya admins aapka number dekh sakte hain — pass ke liye zaroori nahi.` · Button: `Group kholo` | `वैकल्पिक ग्रुप · अन्य सदस्य या एडमिन आपका नंबर देख सकते हैं — पास के लिए अनिवार्य नहीं।` · Button: `ग्रुप खोलें` |

### E. Find My Pass, Offline/4G States, Clear Device, STOP/Unsubscribe & Data Request

| Flow / State | English (`EN`) | Hinglish | Hindi (`HI`) |
|---|---|---|---|
| **Lookup neutral response** *(phone-only, HTTP 200)* | `If a pass exists for this number, pick a quick way to open it:` | `Agar is number ka pass hai, toh neeche se kholo:` | `यदि इस नंबर का पास है, तो नीचे से खोलें:` |
| **Method 1 (`₹0` WA Magic Link)** | `Open pass via WhatsApp (₹0)` — *`Step 1: Tap Send in WhatsApp. Step 2: Tap the reply link (valid 15 min).`* | `WhatsApp se pass kholo (₹0)` — *`Step 1: WhatsApp mein green Send arrow dabao. Step 2: Reply link se pass kholo (15 min valid).`* | `WhatsApp से पास खोलें (₹0)` — *`चरण 1: WhatsApp में Send दबाएं। चरण 2: रिप्लाई लिंक खोलें (15 मिनट मान्य)।`* |
| **Method 2 (Counter)** | `Ask at counter (last 4 digits)` | `Counter pe last 4 digit batao` | `काउंटर पर अंतिम 4 अंक बताएं` |
| **Method 3 (OTP — if enabled)** | `Get 4-digit OTP` | `4-digit OTP mangao` | `4 अंकों का OTP मंगाएं` |
| **Mistype fallback (`min-h-[48px]`)** | `Entered a new number? Tap New guest` | `Naya number hai? Naye guest dabao` | `नया नंबर है? नए ग्राहक दबाएं` |
| **Slow 4G (`2.5s`) / Offline / Timeout (`8s`)** | `Slow network — still loading…` · `No internet — showing your saved pass.` · `Offline copy · last synced {time}` · `Couldn't reach {shopName}. Check internet and tap Retry.` | `Network slow hai — load ho raha hai…` · `Internet nahi hai — saved pass dikh raha hai.` · `Offline copy · last sync {time}` · `{shopName} connect nahi hua. Internet check karke Retry dabao.` | `नेटवर्क धीमा है — लोड हो रहा है…` · `इंटरनेट नहीं है — सेव किया पास दिख रहा है।` |
| **Paused/invalid link** *(NO `"Cafe not found"`!)* | `This {verticalLabel} link is incomplete or paused. Ask at the counter.` | `Yeh {verticalLabel} link adhoora ya band hai. Counter pe poochh lo.` | `यह {verticalLabel} लिंक अधूरा या बंद है। काउंटर पर पूछें।` |
| **Stage 3 Offers toggle (`OFF→ON` logs fresh consent!)** | `WhatsApp offers: ON / OFF` | `WhatsApp offers: CHALU / BAND` | `WhatsApp ऑफ़र: चालू / बंद` |
| **Clear phone modal** *(`POST /logout` clears `HttpOnly` cookie!)* | `Clear pass from this phone?` · `Removes only the copy on this phone — your stamps & records stay with {shopName}.` · `Clear from phone` \| `Request data deletion` \| `Keep pass` | `Is phone se pass hatayein?` · `Sirf is phone ki copy hategi — {shopName} ke paas aapke stamps safe rahenge.` · `Phone se hatao` \| `Pura data hatayein` \| `Pass rakho` | `इस फ़ोन से पास हटाएं?` · `केवल इस फ़ोन की कॉपी हटेगी — {shopName} के पास आपके स्टैम्प सुरक्षित रहेंगे।` · `फ़ोन से हटाएं` \| `पूरा डेटा हटाएं` \| `पास रखें` |
| **`/p/:slug/unsubscribe`** *(GET = ZERO mutation; POST / RFC-8058 confirm only!)* | `Stop WhatsApp offers from {shopName}?` · **`Stop {shopName} offers`** \| **`Stop ALL shops using TableBack`** · *Done: `Promotional messages stopped. Your pass & stamps stay valid — we never silently re-enable them.`* | `{shopName} ke WhatsApp offers band karein?` · **`Sirf {shopName} band karo`** \| **`TableBack ki saari dukaanon ke offers band karo`** | `{shopName} के WhatsApp ऑफ़र बंद करें?` · **`केवल {shopName} बंद करें`** \| **`TableBack की सभी दुकानों के लिए बंद करें`** |
| **`/p/:slug/data-request`** *(authenticated DPDP §11–§14)* | `Get a copy (Access)` \| `Fix my details (Correction)` \| `Delete my data (Erasure)` \| `Add a nominee (Nomination)` · `Ticket #{id} received · Ack within 48h, resolved within 30 days via Grievance Officer.` | Same 4 options (`min-h-[48px]`) · `Ticket #{id} mil gaya · 48 ghante mein ack, 30 din mein samadhan.` | `कॉपी लें` \| `विवरण सुधारें` \| `डेटा हटाएं` \| `नॉमिनी जोड़ें` |

---

## 10. 3-Second Rush-Hour Cashier Cheat Sheet (`CashierPage.tsx`)

> **Rules That Work on Every Counter:**  
> - Default screen opens straight in **`mode = 'scan'`** (instant camera QR scan; 1-tap fallback to `Code / Phone`).  
> - **Staff PIN sees action count ONLY** — `todayCollectedInr`, billing, GST, and full customer lists are **stripped server-side** (Owner-PIN only).  
> - **Every single redemption** displays **`phoneLast4` (`••••1234`)** beside Redeem (`₹0` cost, `0.2s` glance — stops screenshot farming of ₹5 samosas, ₹8 namkeen packs, and guest passes!). On last-4 collision, disambiguate with masked first name + `planTier` or `lastCheckInAt` (never full phone to Staff PIN).  
> - **Staff-PIN Stamp-Abuse Alert:** Server logs `staff_pin_id` on every stamp/redeem/handoff-QR; alerts Owner if one Staff PIN exceeds `>40 stamps/hr` or `>3× 7-day rolling daily median`.

| Step | **Cafe / Chai (Ramesh)** | **Sweets & Namkeen (Vikram)** | **Gym Check-In (Dev / IronPulse)** | **Solo Corner Shop (Suresh)** |
|---|---|---|---|---|
| **Canonical `BILL_PRESETS` (₹)** | **`[30, 50, 80, 110, 140, 160, 200]`** | **`[30, 50, 100, 140, 250, 500]`** | **`[500, 1000, 1500, 3000, 4000, 12000]`** | **`[20, 30, 40, 50, 60, 80, 100]`** |
| **Sec 1 — Scan / Open** | Scan guest QR (or 1-tap `Code / Phone`). | Scan guest QR (or numeric pad). | Instant `≤2s` scan at rotating lobby QR desk. | Tap **`Show Shop QR`** on your 1 phone (`₹0` cash) → tap **`Back to Stamp`**. |
| **Sec 2 — Check** | Busy rush? Tap big `48px+` **`+1 Visit Stamp Only (skip bill ₹)`** *(works on active passes too!)*. | Check **`₹100+` bill** + match **`phoneLast4` (`••••1234`)** before handing ₹4–₹8 perk. | **12h streak cooldown** (max `1 punch/day` → calm `"Already checked in today · 1 streak punch/day"`). Check `phoneLast4` + collision tie-breaker on `1 DAY PASS` / `FREE PT`. | Tap **`Stamp Only`** (no `₹100+` min!) or pick `₹20–₹100` preset; match `phoneLast4` on redemption. |
| **Sec 3 — Complete** | Tap preset or `Stamp Only` → Done! | Tap `Redeem` (single-use atomic SQL lock — blocks double-use). | **Renewals:** Tap **`+1 Month` (`₹1,500`) / `+3 Months` (`₹4,000`) / `+12 Months` (`₹12,000`)** → auto-extends `membershipExpiryDate` from `max(today, currentExpiry)` in 1 tap! | Done in 2 seconds. Repeat check-ins update honest `Repeat Visits & Est. Extra GP` tracker. |
| **Lost-Pass Rescue (`₹0`)** | Staff-PIN mints a **single-use 5-min Handoff QR** → guest scans once on their phone → pass restored! | Same 5-min Handoff QR (or guest sends `PASS <slug>` on WhatsApp). | Same 5-min Handoff QR. If OTP cap = `0`, high-value perk falls back to **Staff-PIN + verbal last-4 match**. | Guest sends `PASS <slug>` on WhatsApp (`₹0` under current Meta policy) or Staff-PIN last-4 lookup. |

*(Salon preset reference for multi-vertical completeness: `BILL_PRESETS = [150, 300, 500, 800, 1200]`, neutral `visit` / `client` labels, `otpMode = 'off'`.)*

---

## 11. Objection-Crushing FAQ (All 4 Owners + All 5 Customers)

### Owner Questions (Ramesh · Vikram · Dev · Suresh)

**Q1 (Ramesh — Cafe): *"Chai stall ke liye 4-digit OTP wall se line ruk jayegi. Aur daily chai stamp se Layer 2 claim bigad toh nahi jayega?"***  
Default `requirePhoneOtp = false` (`otpMode = 'off'`). Walk-in scans claim in 1 field with zero OTP wall. Daily `"Buy 6 chais, 7th free"` uses a separate `stamp` code type — daily regulars **never** block or distort your Layer 2 `winback`/`birthday` count.

**Q2 (Ramesh — Cafe): *"What if my staff just taps Stamp on fake numbers to cheat or burn credits?"***  
Every stamp, redeem, and handoff QR logs `staff_pin_id`. If one Staff PIN hits **`>40 stamps/hr` or `>3×` its 7-day rolling daily median**, you get an anomaly alert. Staff PIN also cannot view `todayCollectedInr`, billing, GST, or full customer lists.

**Q3 (Vikram — Sweets): *"20% discount se mera galla jal jayega — aur koi ₹100 ka bill bana ke ₹8 ka namkeen le jayega tab?"***  
Never run 20% off! On a `₹140` bill (40% CM), 20% off burns `₹28` cash (50% profit gone). Even under **worst-case `₹100` minimum-bill gaming** (35/40/45% CM), a `₹6` perk breaks even at **`18/15/13` orders (`₹499`)** or **`21/18/16` (`₹588.82`)** — and `₹8` namkeen breaks even at **`19/16/14` (`₹499`)** or **`22/19/16` (`₹588.82`)**. Every redeem shows `phoneLast4` (`••••1234`) so screenshots fail.

**Q4 (Vikram — Sweets): *"Why are you showing ₹499 AND ₹588.82? Which price will I actually pay?"***  
Today is **Pre-Launch Staging**, so we honestly show both until our **Gate 3 written CA RCM/GST certification** completes (foreign vendors like Meta Ireland, Render, and Netlify can trigger mandatory GST registration under CGST §24(iii) / IGST §5(3) with no ₹20L threshold exemption). **Before collecting ₹1**, live checkout and Line 1 of every invite will lock **EXACTLY ONE** fixed CA-certified price, SAC code, and wallet GST timing.

**Q5 (Vikram — Sweets): *"What if TableBack shuts down, loses my GST Credit Note, or leaks customer data?"***  
Shutdown, permanent shared-sender ban, material defect, or **voluntary termination without cause** triggers a **100% refund (`₹0.00` Razorpay fee deducted)**. If a CGST §34(2) Credit Note is missed due to *TableBack's own filing error/delay*, TableBack absorbs the GST loss. Breach/cross-tenant leak from **any TableBack negligence** or broken Processor controls is **UNCAPPED** (even on ₹0 Survival accounts).

**Q6 (Dev — IronPulse Gym): *"My 220 members exceed the 150/day QR cap, and 6 AM/7 PM members might double-scan for free guest passes!"***  
Two built-in fixes: (1) Owner-authenticated DPDP-attested **CSV imports are EXEMPT from the `150/day` public QR cap** (separate `1,000 rows/batch` audit cap; requires per-row `consent_basis = 'explicit_wa_opt_in'` vs `'contractual_utility_only'`); (2) **`minHoursBetweenStreakPunches = 12h`** (max 1 streak punch/calendar day) blocks morning/evening double-scans.

**Q7 (Dev — IronPulse Gym): *"What if my OTP budget hits 0 right when a member claims a 1-day guest pass? And what about 16–17 year old students?"***  
Zero stranded rewards: if `monthlyOtpBudgetCap = 0` or exhausted, high-value claims fail over gracefully to **Staff-PIN + verbal last-4 match**. For **ages 16–17**, the QR blocks self-submission and directs them to the front desk where you log signed parent approval (`is_minor_vpc = 1` — hard-locked out of ALL marketing/tracking SQL under DPDP §9(3)).

**Q8 (Dev — IronPulse Gym): *"Does the 14-day pilot prove 30-day renewal ROI? And is my Meta number locked to TableBack?"***  
Honest answer: **No.** The 14-day pilot (`5` Marketing + up to `15` Utility check-ins, max `₹6.85` Meta cap) proves front-desk speed, WhatsApp Channel privacy, delivery, and 14-day absent nudges — not a full 30-day renewal cohort. On Growth/Pro, **you retain full ownership and exit portability of your Meta-verified number.**

**Q9 (Suresh — Dead-Broke Corner Shop): *"Mere paas ₹15,000 kiraya baaki hai aur ek hi phone hai — kya Day 15 ya pass #251 pe mera card band kar doge?"***  
**Nahi.** Day-15 cliff nahi hai, pass-#251 cliff nahi hai. Permanent **₹0/mo Survival Mode** mein `250 active passes` milte hain; pass #251 pe sirf `>90 din` purane `0`-stamp one-time cards auto-archive hote hain (active regular kabhi block nahi!). Ek hi phone pe **`Show Shop QR / Back to Stamp`** button hai (`₹0` cash). Optional 25-msg paid wallet packs Starter ke baad hi khulte hain. Jab repeat grahak se spare `₹500+` extra munafa bache, tabhi Starter lena.

**Q10 (All Owners): *"What happens to my ₹0 Survival or Paid account if I pause for monsoon?"***  
Hit the **90-day ₹0 pause**: credits & wallet stay frozen (Day 91+ post-pause = read-only + frozen wallet, never forfeited). An **inactive shop account** (0 logins/stamps) gets `90 days idle → 30-day warning (Days 91–120) → 60-day CSV export grace (Days 121–180) → scheduled erasure`. Active shops are never deleted.

### Customer Questions (Aarav · Meera · Sunita · Kabir · Priya)

**Q11 (Aarav — Fast Commuter): *"Will scanning this force me to watch an animation, fight an OTP, or download an app?"***  
No. Zero app download, zero `PeekingCardBuddy` mascot, zero blocking unboxing ceremony (`<150ms` QR settle; `0ms` under reduced motion), zero default OTP wall. One paste-safe 10-digit field on a clean `360×560` screen — done in seconds.

**Q12 (Meera — Privacy Skeptic): *"Can someone look up my pass by typing my phone number or name? What if I tap 'Clear pass' on a borrowed phone?"***  
No. Unauthenticated `GET /:slug/pass/:phone` is removed (`401`) and `?name=` minting is deleted. Existing-phone `POST /signup` returns the **exact same neutral HTTP 200 recovery card** as `POST /pass/lookup` — zero PII, zero coupon code, zero token leak, zero consent overwrite. Tapping `"Clear pass from this phone"` runs `POST /logout` (clears the `HttpOnly` cookie + device cache) — and for real erasure, use authenticated **`Request data deletion`** (`/p/:slug/data-request`). `GET /p/:slug/unsubscribe` performs **zero** state mutation (safe against link-preview bots); `STOP ALL` writes a rotation-safe peppered `HMAC-SHA256` opt-out token.

**Q13 (Sunita — Senior Hindi-First Shopper): *"Beta mujhe English aur 'PNG' samajh nahi aata, aur birthday mein saal kyun poochhte ho?"***  
Hindi-belt shops open directly in **`🌐 हिन्दी ▾`** with big `15px–16px` readable text and `48px` buttons — no English-jargon `"PNG"` (button says **`पास फ़ोटो सेव करें`** / **`Save pass photo`**). Birthday is optional, asks **only Month (`3×4` `48px` buttons) + Day** — **no birth year ever requested**. Saved pass photo never prints your mobile number!

**Q14 (Kabir — Gen-Z): *"Is the WhatsApp link a sketchy spam group that leaks my number?"***  
It's optional and **strictly post-pass (Stage 3 only)**. Our strict HTTPS allowlist accepts only real `whatsapp.com/channel/<id>` links (`"Number hidden from followers"` — mutual-contact caveat respected; rejects bare `/channel/`, shorteners, and redirects). If a shop uses a `chat.whatsapp.com` Group or Community announcement group, you get a clear **amber warning** upfront that admins/members can see your number. No fake `"Joined"` confetti — just `"Opened in WhatsApp — tap to rejoin"`.

**Q15 (Priya — Mom on Patchy 4G): *"What if my signal dies in the grocery aisle, I only visit on festivals, or Instagram/WhatsApp opens the link in an in-app browser?"***  
- **Patchy 4G / Offline:** `<120 KB` gzip initial route, `2.5s` slow-network hint, `8s` timeout + `Retry`, and your cached pass stays safe with **`"Offline copy · last synced [HH:mm]"`** (never wiped on transient `5xx`/timeout/`404`!).  
- **In-app WebViews:** Automatically opens the inline full-screen PNG preview sheet with a `48px` **`Close`** button + `"Long-press image to save"` + `"Open in Chrome / Safari"` hint. Cancelled share sheets are silently ignored (`AbortError` — zero fake error/toast).  
- **Festival-only shopper:** The `"90 days idle"` erasure rule applies **only to inactive shop accounts**, NOT occasional guests! Active-shop passes stay valid up to **`24 months` post-last-visit** (annual Gym plans: `membershipExpiryDate + 90 days`).

---

## 12. English + Hinglish Sales Scripts for All 4 Owners (+ Honest Pre-UPI Waitlist Status)

### Gate 1–3 Pre-UPI Honest Waitlist Status Block (Include on Every Outreach Until Live!)

> **Honest Status Note (`EN`):** *"We're finishing our final V4.3 code merge, 360×560 Slow-4G QA, live Sweets sandbox, 6 KYC pages, and CA GST sign-off (Gates 1–3). We're taking **₹0** and scanning **zero real customer numbers** until all 3 gates clear. Want first dibs on the Day-1 pilot / ₹0 Survival link?"*  
> **Honest Status Note (`Hinglish`):** *"Abhi final V4.3 code merge, 360×560 Slow-4G QA, live Sweets demo, 6 KYC pages aur CA GST sign-off chal raha hai (Gates 1–3). Tab tak **₹0 le rahe hain** aur **zero real grahak data** process hoga. Live hote hi pehle aapka ₹0 pilot / Survival link bhej dein?"*

### 1. Ramesh — Pune Chai & Snacks Cafe

- **Hinglish:**  
  *"Namaste Ramesh ji — 14 din ₹0 ka live pilot (₹5–₹10 B&W Xerox sheet, zero UPI, zero AutoPay). Wahi 'Buy 6 chais, 7th free' stamp card (~₹2/visit) + Chrome Web Staff-PIN counter (zero OTP wall, ₹30–₹200 presets, zero APK) + verified WhatsApp Channel (followers ko number nahi dikhta). Paid WhatsApp sirf verified guests ko jayega (Staff-PIN action, guest 'HI' + opt-in, optional OTP, ya attested CSV). 14 din khud dekh lo — sahi lage toh ek fixed CA-verified bill manual UPI, warna ₹0 Survival Mode chalta rahega. Abhi Gates 1–3 final QA/CA lock mein hain — ₹0 le rahe hain; live hote hi link bhejun?"*
- **English:**  
  *"Hi Ramesh — once our final pre-launch checks (Gates 1–3) clear, let's run a 14-day ₹0 live counter pilot (₹5–₹10 B&W Xerox QR, zero UPI, zero AutoPay). Your exact 'Buy 6 chais, 7th free' stamp card (~₹2/visit), Chrome Web Staff-PIN counter (₹30–₹200 presets, zero OTP wall, zero APK), and a privacy-safe WhatsApp Channel where followers can't see phone numbers. Break-even is just 7–8 orders/month on Starter (one CA-locked price live). If it works, pay month-by-month via manual UPI; if not, stay on ₹0 Survival Mode."*

### 2. Vikram — Jaipur / Indore Sweets, Namkeen & Snacks

- **Hinglish:**  
  *"Namaste Vikram ji — pehle live Sweets demo link (Gate 1 pe live hoga) pe counter scan khud test kar lo. 14 din ₹0 live pilot (₹5–₹10 Xerox sheet, zero UPI, zero AutoPay). 20% discount nahi — sirf ₹4–₹8 micro-perk ₹100+ bill pe (chutney/papdi ₹4, mini-samosa ₹5, chai ₹6, 20g namkeen ₹8), Sweets presets (₹30–₹500), har redeem pe last-4 phone match, aur 6 ready Hindi/Hinglish templates. Fake numbers pe paid WhatsApp nahi jayega. Kaam kare toh manual UPI se ek fixed CA-verified GST bill, warna Day 15 pe ₹0 de kar band ya Survival Mode. Abhi ₹0 le rahe hain — live demo link bhejte hi start karein?"*
- **English:**  
  *"Hi Vikram — before touching real customers, test our live Sweets & Namkeen sandbox link once Gate 1 ships. Zero 20% bill cuts: you run ₹4–₹8 micro-perks unlocked on ₹100+ bills, canonical ₹30–₹500 counter presets, last-4 phone match on every single redemption, and Hindi default (`🌐 हिन्दी ▾`). Zero UPI, zero AutoPay for the 14-day pilot — worst-case software risk is capped, and on Day 15 you either pay manually or drop to ₹0."*

### 3. Dev — IronPulse Fitness, Bengaluru

- **English:**  
  *"Hey Dev — once Gates 1–3 clear, let's run a 14-day ₹0 front-desk pilot for IronPulse (zero UPI, zero AutoPay, zero setup fee). You get a rotating lobby QR, ≤2s Staff-PIN check-in (12h streak cooldown / 1 punch/day + last-4 fail-safe so streak perks never stall if OTP cap is 0), 1-tap `+1m/+3m/+12m` expiry buttons (`₹1,500`/`₹4,000`/`₹12,000` presets), DPDP-attested CSV import exempt from the 150/day QR cap, `🌐 EN ▾` + Kannada header, and a verified WhatsApp Channel where followers can't see phone numbers. Includes 5 Marketing + up to 15 Utility test check-ins (max ₹6.85 Meta cap; Utility rate depends on Meta template approval). Fair heads-up: 14 days proves desk speed, Channel privacy, delivery & 14-day absent nudges — it does NOT fake a full 30-day renewal cohort. Works? Move manually to Growth (₹999 / single CA-locked GST price) or Pro (₹1,999). Doesn't? Drop to ₹0 anytime."*
- **Hinglish:**  
  *"Hey Dev — Gates 1–3 live hote hi IronPulse ke liye 14-day ₹0 pilot chalate hain (zero UPI, zero AutoPay). Rotating lobby QR, ≤2s check-in (1 punch/day cooldown + last-4 fail-safe), `+1m/+3m/+12m` 1-tap renewal buttons, aur privacy-safe WhatsApp Channel (followers ko number nahi dikhta). Honest baat: 14 din desk speed, privacy aur 14-day absent nudges test karta hai — 30-day renewal cohort fake nahi karta. Sahi lage toh Growth/Pro manual UPI, warna ₹0."*

### 4. Suresh — Suresh Corner Snacks *(Dead-Broke · ₹15,000 Behind on Rent)*

- **Hinglish:**  
  *"Suresh bhai — seedhi aur izzat wali baat: abhi ₹499 bilkul mat lagana, na kiraye ka paisa na doodh ka. 14 din baad bhi aapka QR band nahi hoga. Permanent ₹0 Survival Mode rakho: zero UPI, zero card, ek hi phone mein 1-tap 'Show Shop QR' dabao (₹0 kharcha) ya ₹5–₹10 Xerox lagao. 250 active stamp cards (purane 0-stamp card auto-archive, koi ₹499 wall nahi), ₹20–₹100 presets, Hindi default, aur WhatsApp Channel (followers ko number nahi dikhta). Jab repeat grahak se haath mein spare ₹500+ extra munafa dikhe, tabhi apni marzi se Starter lena. Abhi Gate 1–3 QA chal raha hai — live hote hi ₹0 link bhej doon?"*
- **English:**  
  *"Hi Suresh — straight truth: do NOT buy a ₹499 plan right now. Keep your stamp card free on **permanent ₹0/mo Survival Mode** — zero Day-15 cliff, zero pass-#251 cliff, 250 active passes (idle 0-stamp one-time cards >90 days auto-archive), 1-tap `Show Shop QR / Back to Stamp` on your single phone (₹0 cash), ₹20–₹100 presets, ₹0 inbound `PASS` recovery (current Meta policy), and a privacy-safe WhatsApp Channel. Upgrade manually to Starter only after our `Repeat Visits & Est. Extra GP` tracker shows spare ₹500+ profit in your drawer — never rent money."*

---

### Final Pre-Launch Sign-Off Checklist (Summary of Gates 1–3)

- [ ] **Gate 1:** Merge V4.3 code (`CustomerPassPage.tsx`, `CashierPage.tsx`, `/p/:slug/unsubscribe`, `/p/:slug/data-request`, `public.ts`, `cashier.ts`, DB migrations incl. composite PK `(pepper_version, phone_hmac)` + tuple SQL guard), pass full security regression suite (incl. `v1 → v2` rolling pepper-rotation `STOP ALL` test), CI vertical-noun lint, Playwright + axe-core (`360×640` & `360×560` Slow-4G, `<120 KB` gzip, LCP `<2.2s`, WebView PNG preview w/o phone number, `AbortError`-silent share), `SETUP_FEE_INR=0`, Selective Customer Picker + permanent 25-msg pack, Days 1–7 5-msg cap + pre-GST unlock toggle, live Sweets demo sandbox URL, and `TableBack.apk v3.0` SHA-256.
- [ ] **Gate 2:** Confirm QR-scan receipts **OFF** (`0` credits / `₹0`) and automated Meta webhook failed-send reversal live (48h backup).
- [ ] **Gate 3:** Complete written CA foreign-vendor RCM/GST certification locking **ONE** fixed live price, SAC code (`998314`/`998315`/`998319`), and wallet top-up GST timing (advance receipt voucher vs tax invoice), and publish **6 live non-login-gated HTTPS Razorpay KYC pages** with real `[LEGAL_ENTITY_NAME]`, `[CIN/LLPIN]`, `[REGISTERED_ADDRESS]`, `[SUPPORT_PHONE/EMAIL]`, `[WORKING_HOURS]`, and `[GRIEVANCE_OFFICER_NAME/EMAIL/PHONE]`.

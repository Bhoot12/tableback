# TableBack V4.3 — Razorpay KYC & India Legal Compliance Pack

> **PRE-LAUNCH STAGING NOTICE (MANDATORY — KEEP ACTIVE UNTIL GATES 1–3 PASS):**  
> This Legal & Compliance Pack reflects the **TableBack V4.3 (Round 5 Final Spec Lock)** and is currently in **PRE-LAUNCH STAGING**. Until all Gate 1 (engineering merge, security regression testing, and Playwright/axe-core Slow-4G QA), Gate 2 (Meta cost-safety verification), and Gate 3 (live HTTPS Razorpay KYC publication and written Chartered Accountant foreign-vendor RCM/GST certification) items in Section 8 are completed and signed off, **₹0.00 is collected from any merchant via UPI or payment gateway, and zero real-customer personal data is processed on TableBack**. All present-tense compliance statements take operative legal effect upon production deployment following completion of Gates 1–3.

**Document Scope & Regulatory Alignment:**  
- Digital Personal Data Protection Act, 2023 ("DPDP Act") & Digital Personal Data Protection Rules, 2025 ("DPDP Rules")  
- Consumer Protection Act, 2019 ("CPA 2019") & Consumer Protection (E-Commerce) Rules, 2020 ("E-Commerce Rules")  
- Central Consumer Protection Authority ("CCPA") Guidelines for Prevention and Regulation of Dark Patterns, 2023  
- Information Technology Act, 2000 & Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 ("IT Rules")  
- Central Goods and Services Tax Act, 2017 ("CGST Act"), Integrated Goods and Services Tax Act, 2017 ("IGST Act"), and applicable GST Rules  
- Meta WhatsApp Business Messaging Policy & Platform Terms  
- Razorpay Merchant KYC, Onboarding & Website Compliance Standards  

**Entity Placeholders (Populate prior to Gate 3 Go-Live across all 6 public HTTPS pages):**  
`[LEGAL_ENTITY_NAME]` | `[CIN/LLPIN]` | `[GSTIN]` | `[REGISTERED_ADDRESS]` | `[SUPPORT_EMAIL]` | `[SUPPORT_PHONE]` | `[GRIEVANCE_OFFICER_NAME]` | `[GRIEVANCE_OFFICER_EMAIL]` | `[GRIEVANCE_OFFICER_PHONE]`

**6 Mandatory Non-Login-Gated Public HTTPS Pages (Razorpay KYC & E-Commerce Rules Rule 4):**  
1. `/contact-us` (About Us, Registered Entity Details & Grievance Officer)  
2. `/terms` (Terms & Conditions)  
3. `/privacy-policy` (Privacy Policy & DPDP Notice)  
4. `/refund-cancellation-policy` (Refund, Cancellation & Guarantee Policy)  
5. `/digital-delivery-policy` (Digital Delivery & Provisioning Policy)  
6. `/pricing` (Single CA-Locked Pricing & Prepaid Wallet Schedule)

*(Canonical guest-facing routes use the neutral multi-vertical path `/p/:slug/...`; legacy `/c/:slug/...` paths redirect/alias for previously printed QR materials.)*

---

## Section 1: Terms & Conditions (`/terms`)

**Operator:** `[LEGAL_ENTITY_NAME]`, having Corporate Identity Number / Limited Liability Partnership Identification Number `[CIN/LLPIN]`, GSTIN `[GSTIN]` (applicable upon GST registration pursuant to Gate 3 Chartered Accountant certification), and registered office at `[REGISTERED_ADDRESS]` (hereinafter **"TableBack"**, **"we"**, **"us"**, or **"our"**).  
**Support:** `[SUPPORT_EMAIL]` | `[SUPPORT_PHONE]` (Monday to Saturday, 10:00 AM to 6:30 PM IST, excluding national and notified public holidays).  
**Grievance Officer:** `[GRIEVANCE_OFFICER_NAME]` | `[GRIEVANCE_OFFICER_EMAIL]` | `[GRIEVANCE_OFFICER_PHONE]`.

### 1.1 Acceptance, Scope & Multi-Vertical Applicability
These Terms & Conditions (**"Terms"**) constitute a legally binding electronic contract under the Information Technology Act, 2000 and the Indian Contract Act, 1872 between TableBack and any business entity, sole proprietor, partnership, LLP, or individual merchant (**"Merchant"**, **"Owner"**, **"you"**, or **"your"**) accessing, registering for, or using the TableBack SaaS platform, owner dashboard, browser-based Counter Mode, customer reward pass pages (`/p/:slug/...`), printable QR assets, optional Android companion package (`TableBack.apk`), or WhatsApp messaging integrations (collectively, the **"Services"**).

TableBack is a **multi-vertical customer retention, loyalty-pass, check-in, and opted-in messaging platform** built for independent Indian businesses across diverse verticals, including but not limited to **fitness studios and gyms, bakeries, sweets and namkeen shops, quick-service restaurants, beverage and tea/coffee outlets, salons and grooming studios, neighborhood corner and convenience stores, and general retail or service establishments**. References throughout these Terms to **"Shop"**, **"Store"**, **"Business"**, **"Guest"**, **"Member"**, **"Customer"**, **"Stamp"**, **"Check-in"**, or **"Visit"** are vertical-neutral and adapt automatically to the Merchant's configured `verticalType` (`cafe`, `sweets_snacks`, `gym`, `corner_shop`, `salon`, or `generic`).

### 1.2 Eligibility, Authority & Account Security
You represent and warrant that: (a) you are at least 18 years of age and legally competent to contract under Indian law; (b) you are the authorized owner or representative of the business registered on TableBack; (c) all KYC, contact, storefront, and billing information submitted to us is accurate and current; and (d) you shall maintain strict confidentiality of your Owner PIN, Staff PINs, and login credentials.

- **Role Separation (Staff PIN vs. Owner PIN):** Counter Mode enforces role-based access separation. Staff PIN sessions are restricted to scan/lookup, stamp/check-in, single-use reward redemption, and Counter handoff QR generation. Staff PIN sessions **cannot** access revenue totals (`todayCollectedInr`), billing, GST invoices, wallet purchases, bulk customer lists, or Data Principal export/erasure controls, all of which remain strictly gated to authenticated Owner PIN sessions.
- **Anti-Abuse & Staff Audit:** TableBack logs `staff_pin_id` on every stamp, redemption, and handoff QR action and generates owner anomaly alerts whenever a single Staff PIN exceeds **40 stamps per hour** or **3× its 7-day rolling daily median**.

### 1.3 Service Tiers, ₹0 Setup Fee & Zero-AutoPay Billing
TableBack charges a **₹0.00 Setup Fee (`SETUP_FEE_INR = 0`)** across every tier. **TableBack does NOT use credit cards, debit card recurring mandates, or UPI AutoPay.** All paid subscriptions and prepaid wallet top-ups are executed strictly via **manual, merchant-initiated, month-by-month UPI / Razorpay payments**.

#### A. GST & RCM Staging Notice (Single Fixed Live Price Rule)
**Pre-Launch Staging Warning:** Written Chartered Accountant certification under **Section 24(iii) of the CGST Act, 2017** and **Section 5(3) of the IGST Act, 2017** concerning import of services under Reverse Charge Mechanism (**"RCM"**) from foreign infrastructure and messaging vendors (including Meta Platforms Ireland Ltd, Render, and Netlify) is pending Gate 3. Because RCM on imported services can mandate GST registration **without any ₹20 lakh turnover threshold exemption**, an unregistered flat-price structure may be legally unavailable at launch. **Following Gate 3 CA certification, TableBack's live checkout, Pricing page, invoices, and Refunds page will publish EXACTLY ONE legally applicable GST status, ONE fixed price per tier, ONE confirmed SAC code (selected from 998314, 998315, or 998319), and the CA-confirmed wallet GST timing (advance receipt voucher versus tax invoice).** Staging figures below are shown strictly for pre-launch transparency and shall be replaced by the single CA-locked schedule before any ₹1.00 is accepted.

| Tier (`planTier`) | Staging Schedule A: Unregistered (<₹20L ARR, if permitted post-CA RCM) | Staging Schedule B: GST-Registered (+18% GST; non-ITC for unregistered / 5% scheme shops) | Included Auto-Credits / Month (1-Cycle Rollover) | Messaging Architecture |
|---|---|---|---|---|
| **Free Survival** (`free_survival`) | ₹0.00/mo | ₹0.00/mo | 0 paid credits | Browser pass + ₹0 inbound `PASS <slug>` magic link + WhatsApp Channel |
| **Starter** (`starter`) | ₹499.00/mo flat | ₹588.82/mo (₹499.00 + ₹89.82 GST) | 50 credits (60-day validity) | Shared sender (with Month-2+ degraded override protection) + optional Wallet |
| **Growth** (`growth`) | ₹999.00/mo flat | ₹1,178.82/mo (₹999.00 + ₹179.82 GST) | 100 credits (60-day validity) | Own Meta-verified number + Direct Meta Billing (₹0 markup) + VIP segments |
| **Pro** (`pro`) | ₹1,999.00/mo flat | ₹2,358.82/mo (₹1,999.00 + ₹359.82 GST) | 250 credits (60-day validity) | Own Meta-verified number + Direct Meta Billing + multi-counter/shift Staff PIN analytics |

*(All GST calculations use `ROUND_HALF_UP` per Section 170 of the CGST Act, 2017.)*

### 1.4 Permanent ₹0/mo Free Survival Tier (`planTier = 'free_survival'`)
TableBack permanently offers a **₹0.00/month Free Survival Tier** with no forced Day-15 shutdown, no card or UPI requirement, and no mandatory upgrade wall:

1. **Eligibility & Branding:** Limited to **one (1) Free Survival shop account per verified mobile number and Google Maps / physical storefront pin**. Customer-facing passes display a subtle `14px` **"Powered by TableBack"** footer.
2. **Included Features at ₹0.00/mo:** Live browser reward/stamp pass (up to **250 active passes** strictly); DPDP Section 9 age-confirmation gate; unique single-use redemption codes; unlimited Chrome Web Counter Mode (`mode = 'scan'`, Owner + Staff PIN, vertical bill presets, and a 1-tap **"Show Shop QR" / "Back to Stamp"** toggle enabling literal ₹0.00 cash single-phone operation); downloadable B&W A4/A5 printable QR PDF; unlimited 1-tap verified **WhatsApp Channel** join button (phone number hidden from followers, subject to Section 6's current Meta policy caveat); and **₹0-Meta-cost guest-initiated inbound WhatsApp `PASS <slug>` magic-link pass recovery** (under Meta's current 24-hour customer-service window; falls back to Counter Mode last-4 lookup if Meta modifies its policy).
3. **Zero-Cliff Pass #251 Overflow Rule:** When a Free Survival shop reaches **250 active passes**, pass #251 triggers automatic (or 1-tap owner) archiving of zero-repeat, `0`-active-stamp one-time passes that have been inactive for **more than 90 days**, with DPDP notice and CSV export preserved. Active repeat regulars are **never** blocked behind a forced ₹499 upgrade wall. *(If all 250 active passes belong to genuinely active regulars who visited within the preceding 90 days, the Merchant may manually archive lower-activity passes to free a slot, or voluntarily upgrade to Starter when spare profit supports it.)*
4. **Hard ₹0.00 Meta Cost Cap & Wallet Access:** Free Survival includes **0 paid Marketing blasts, 0 QR-scan receipts, and 0 Auth OTPs**. Optional prepaid wallet packs (starting with the 25-message VIP pack at ₹33.75 base / ₹39.83 incl. 18% GST) **require upgrading to Starter (or a higher paid tier) first**.
5. **Daily Public QR Cap:** Capped at **40 new public QR pass claims per day** (compared to **150/day** on paid tiers) to prevent abuse.
6. **"Repeat Visits & Est. Extra GP" Tracker Disclaimer:** The dashboard tracker accepts editable Merchant inputs (`avgBillInr`, `grossMarginPct`, `perkCogsInr`) and counts **only repeat visits (visit #2+) and redeemed coded offers** (never first-time walk-ins). Figures are labeled **"Estimated extra profit (approx.)"** for internal planning only and do not constitute a revenue or profit guarantee.
7. **Equal Data Protection & Liability Parity:** Free Survival accounts receive the **exact same DPDP Data Processor duties, 24-hour breach notification SLA (supporting the Merchant's 72-hour DPB reporting duty under DPDP Rules 2025 Rule 7), and uncapped indemnity carve-out** set out in Section 1.11 as paid tiers.

### 1.5 14-Day ₹0 Live Counter Pilot
Eligible new Merchants (strictly **one (1) pilot per unique verified mobile number and Google Maps / storefront pin**) may run a **14-day ₹0.00 Live Counter Pilot** with zero UPI, zero card, zero AutoPay, and zero setup fee:

- **Included Scope:** Up to **200 live browser passes** (₹0 Meta cost; QR-scan receipts remain OFF), unlimited Staff-PIN Counter Mode, 1-tap WhatsApp Channel join, and printable B&W QR PDF.
- **Hard-Capped Pilot Meta Allowance:**
  - *General Retail / Beverage / Sweets / Salon Pilots:* Up to **5 Marketing proof sends** (default ₹4.75 Meta cost; hard max **₹6.15** only if the Merchant manually enables optional Auth OTP, capped at **10 OTPs** × ₹0.14 = ₹1.40).
  - *Fitness / Gym Pilots:* Up to **5 Marketing proof sends** (₹4.75) plus up to **15 Utility pre-expiry/absent test check-ins** (₹2.10, strictly subject to Meta Utility template approval; otherwise capped at ₹4.75 Marketing equivalent) — hard max **₹6.85**.
  - *Honest Gym Pilot Limitation:* A 14-day pilot evaluates front-desk check-in speed, Channel privacy, message delivery, and 14-day absent nudges; it **does not** purport to validate a full 30-day membership renewal cohort.
- **Quiet Day-15 Transition:** On Day 15, if the Merchant does not manually initiate a paid UPI subscription, the account **automatically and quietly reverts to the permanent ₹0.00/mo Free Survival Tier** with **zero data deletion, zero account lock, and zero auto-charge**.

### 1.6 Starter Shared-Sender Month-2+ Degradation Edge Case
Merchants on **Starter** operate by default on TableBack's shared WhatsApp Business sender. To protect Starter Merchants from shared-sender degradation outside their control:

1. **Degradation Trigger:** If Meta rates the shared sender **Yellow or Red** (defined operationally as **>10% failed message deliveries over 48 or more consecutive hours**), TableBack will unlock a **Dedicated Own-Number Override** for affected Starter Merchants at the locked Starter rate (**₹499.00/mo** unregistered staging, or the single CA-locked GST price, **capped at 50 auto-credits/month**).
2. **Duration & Return-to-Sender / Upgrade Protection:** The override continues at the Starter rate until the shared sender is verified back at **Green status (<2% failed deliveries for 7 consecutive days)**. TableBack shall provide **at least 30 days' advance written notice AND obtain the Merchant's explicit written opt-in** before either (a) returning the Merchant to the shared sender, or (b) moving the Merchant to the Growth tier (₹999.00/mo or CA-locked GST price).
3. **Permanent Shared-Sender Ban:** If Meta permanently bans the shared sender and TableBack cannot restore compliant delivery, affected Merchants receive a **100% zero-fee pro-rata refund (₹0.00 Razorpay fee deducted)** of prepaid unused subscription time and unused wallet balances under Section 3.

### 1.7 Prepaid Wallet Cap, Rate Schedule & Burst Shield
Paid Merchants (**Starter, Growth, and Pro only**) may purchase optional prepaid WhatsApp message wallets. **TableBack enforces a strict prepaid hard cap — once wallet balance hits ₹0.00, paid sends pause automatically with zero post-paid overage bills.**

- **Marketing Wallet Rate:** **₹1.35/msg base** (or **₹1.593/msg incl. 18% GST**; GST is never absorbed inside ₹1.35). Available in 7 packs (`25, 75, 100, 150, 300, 500, 1,000` messages), including the **permanent repeat 25-message VIP pack** (₹33.75 base / ₹39.83 incl. 18% GST, unlimited repeat purchases, zero forced higher minimum).
- **Optional Utility / Auth-OTP Wallet Add-On (Single Locked Rate):** **₹0.35/msg base** (or **₹0.413/msg incl. 18% GST**; packs: `50u` ₹17.50 / ₹20.65; `100u` ₹35.00 / ₹41.30; `250u` ₹87.50 / ₹103.25). Meta's Utility rate applies **strictly if Meta classifies and approves the template as Utility**; promotional content bills at the Marketing rate (`₹1.35`/`₹1.593`).
- **Burst Shield & Anti-Abuse Controls:**
  - `requirePhoneOtp` defaults to `false` (`otpMode = 'off'` for Cafe, Sweets/Snacks, Corner Shop, and Salon; `'on_high_value_reward_claim'` for Gym or perks `≥₹50` COGS). If a Merchant enables OTP and exhausts `monthlyOtpBudgetCap` (or hits ₹0 wallet), the system **gracefully falls back to instant Staff-PIN + verbal last-4 phone match** without blocking walk-ins.
  - Persistent SQL rate limits (`rate_limits` table): **6 new passes / hour / IP / shop**; **2 new passes / 24 hours / CSPRNG device key / shop**; daily public QR cap **40/day** (`free_survival`) or **150/day** (paid tiers); honeypot (`website_url`); optional rotating daily/shift lobby QR token; and **`phoneLast4` (`••••1234`) display on ALL redemptions** (with collision disambiguation using masked first name + `planTier` or `lastCheckInAt`, never full phone number to Staff PIN).
  - **Vertical-Specific Gym Streak Cooldown:** `minHoursBetweenStreakPunches = 12` (maximum 1 streak punch per calendar day) to prevent double-scan farming.
  - **Owner-Attested CSV Exemption:** Authenticated owner-attested DPDP CSV imports are **explicitly exempt from the 150/day public QR cap**, governed instead by a separate **1,000 rows/batch audit cap**.
  - **QR Scans & Failed Sends:** Subject to Gate 2 verification, **1 QR scan = 0 credits and ₹0.00 wallet charge**, and failed Meta message deliveries automatically reverse back to the Merchant's wallet via Meta webhook (with a 48-hour manual reversal backup).

### 1.8 Direct Meta Billing vs. TableBack Prepaid Wallet
- **Starter (Shared Sender + TableBack Wallet):** TableBack provisions messaging over its shared WABA sender using the included monthly auto-credits (50/mo, 1-cycle rollover) and optional TableBack prepaid wallet packs priced above.
- **Growth & Pro (Own Meta Number + Direct Meta Billing):** Growth and Pro Merchants connect their **own Meta-verified WhatsApp Business Account ("WABA") and clean, unlinked phone number**, billed **directly by Meta Platforms at ₹0.00 TableBack markup**. Prerequisites include Meta Business KYC verification, a clean unlinked phone number, an estimated 1–5 business day Meta approval timeline, and inherent **Meta rejection risk**. **You retain full legal ownership, administrative control, and exit portability of your Meta-verified phone number and WABA assets at all times.** TableBack software auto-credits cover platform automation workflows; third-party Meta billing charges under Direct Meta Billing are governed by your direct contract with Meta.

### 1.9 Data Ownership, 1-Click Export & Inactive-Account Policy
- **Merchant Ownership:** As between you and TableBack, **you retain full ownership** of all Merchant-uploaded data, customer pass records, transaction/stamp histories, and custom templates you submit as Data Fiduciary (subject to Data Principals' statutory rights under the DPDP Act).
- **1-Click Export Anytime:** Owners may export their complete customer/member ledger in standard CSV format directly from the Owner-PIN dashboard at any time, including during Free Survival Mode, during a 90-day pause, or upon cancellation.
- **Inactive Shop Account Retention (Clarification):** TableBack's **`90 days idle → 30-day advance warning (Days 91–120) → 60-day CSV export grace (Days 121–180) → scheduled erasure`** policy applies **strictly to an INACTIVE SHOP/BUSINESS ACCOUNT** recording zero logins, stamps, or activity for 90 consecutive days. Active shops are never purged under this clause, and individual seasonal or festival-to-festival guests visiting an active shop are governed separately by Section 2.6.
- **Termination & Post-Erasure Survival:** Upon verified termination or account erasure, TableBack deletes operational personal data within statutory timelines, retaining **solely** (a) server-peppered `phone_hmac` global opt-out suppression tokens (`global_wa_suppressions`, DPDP Rules 2025 Rule 6) and (b) statutory GST tax invoices and books of account for **72 months** under **Section 36 of the CGST Act, 2017**.

### 1.10 Merchant Obligations & Prohibited Uses
You covenant and agree that you shall: (a) comply with the DPDP Act 2023, DPDP Rules 2025, CPA 2019, IT Act 2000, and Meta WhatsApp Business Policy; (b) **never** send unsolicited spam, upload purchased/scraped phone lists, or represent a `contractual_utility_only` customer record as `explicit_wa_opt_in`; (c) obtain and archive **Verifiable Parental Consent** at your front desk (siting guardian ID only, logging consent metadata, never permitting QR self-submission) for any 16–17 year old member enrolled in a fitness/gym vertical; (d) **never** request sensitive personal data (health/medical conditions, injuries, caste, religion, Aadhaar/PAN/government ID numbers, or bank/financial details) in optional `customQuestionLabel` fields; (e) maintain accurate, non-deceptive offer terms (`offerTitle`, `offerMinBill`, `validDays`, and `offerFinePrint` — pairing `"FREE"` offers with `offerMinBill > 0` at equal visual hierarchy); and (f) not reverse-engineer, scrape, probe, or interfere with TableBack's infrastructure, rate limits, or other tenants' data.

### 1.11 Limitation of Liability & Uncapped Indemnity Carve-Out (Equal on ₹0 Survival!)
1. **Ordinary Liability Cap:** Except as expressly excluded in Clause 1.11(2), TableBack's aggregate cumulative liability arising out of or relating to these Terms or the Services — whether in contract, tort, statutory claim, or otherwise — shall be limited to **the total SaaS subscription fees actually paid by you to TableBack in the twelve (12) months immediately preceding the event giving rise to the claim**, specifically capped (ex-GST) at:
   - **Free Survival Tier:** ₹0.00  
   - **Starter Tier:** up to ₹5,988.00 (12 × ₹499.00)  
   - **Growth Tier:** up to ₹11,988.00 (12 × ₹999.00)  
   - **Pro Tier:** up to ₹23,988.00 (12 × ₹1,999.00)  
2. **UNCAPPED LIABILITY & INDEMNITY CARVE-OUT (Applies Equally to ₹0.00 Free Survival Accounts):**  
   **Nothing in these Terms caps, limits, or excludes TableBack's liability or indemnification obligations — whether for paid tiers OR for ₹0.00/mo Free Survival Tier accounts — for:**
   - **(a)** **Willful misconduct, fraud, or intentional misrepresentation** by TableBack;  
   - **(b)** **ANY negligence** (not restricted to "gross negligence") by TableBack that causes a **personal data breach or cross-tenant data leak** on TableBack-controlled systems; or  
   - **(c)** **TableBack's failure to maintain, enforce, or operate its contracted DPDP Data Processor security, suppression, and validation controls** (including spoofed QR submissions or unauthorized disclosures resulting from missing TableBack-side validation controls inside TableBack's Processor boundary).
3. **Indirect Damages:** Subject to Clause 1.11(2), neither party shall be liable for indirect, speculative, or lost-profit damages.
4. **Merchant Indemnity:** You agree to indemnify and hold TableBack harmless from third-party claims, regulatory penalties, or Meta enforcement fines directly resulting from your breach of DPDP Data Fiduciary obligations, falsified CSV opt-in attestations, unlawful custom-question collection, prohibited messaging content, or unauthorized handling of minor data outside TableBack's validated controls.

### 1.12 Suspension, Voluntary Termination & Amendments
- **Voluntary Termination by TableBack Without Cause:** If TableBack shuts down the Services or terminates your active paid account without cause (not due to your breach or illegal conduct), TableBack shall issue a **100% pro-rata refund with ₹0.00 Razorpay fee deduction** of all unused prepaid subscription time and unused prepaid wallet balances.
- **Amendments & Notice:** TableBack may update these Terms prospectively by posting a revised version at `/terms` with a clearly stated effective date. Material fee hikes or Meta rate-change pass-throughs carry **14–30 days' advance written notice** with your unconditional right to cancel or step down to the ₹0.00 Free Survival Tier before new rates take effect.

### 1.13 Governing Law, Dispute Resolution & Jurisdiction
These Terms are governed by the laws of the **Republic of India**. Subject to mandatory consumer-forum rights under the Consumer Protection Act, 2019, the Data Protection Board of India under the DPDP Act, 2023, and statutory grievance remedies, courts located in the jurisdiction of `[REGISTERED_ADDRESS]` shall have exclusive jurisdiction over contractual disputes. Prior to formal proceedings, parties shall attempt good-faith resolution via the Grievance Officer within 30 days.

---

## Section 2: Privacy Policy (`/privacy-policy`)

**Entity:** `[LEGAL_ENTITY_NAME]` (`[CIN/LLPIN]`, GSTIN `[GSTIN]`), `[REGISTERED_ADDRESS]`.  
**Privacy Contact & Grievance Officer:** `[GRIEVANCE_OFFICER_NAME]` | `[GRIEVANCE_OFFICER_EMAIL]` | `[GRIEVANCE_OFFICER_PHONE]`.  
**General Support:** `[SUPPORT_EMAIL]` | `[SUPPORT_PHONE]`.

This Privacy Policy is published in compliance with the **Digital Personal Data Protection Act, 2023 ("DPDP Act")**, the **Digital Personal Data Protection Rules, 2025 ("DPDP Rules")**, and the **IT (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) framework** as transitioned to the DPDP regime.

### 2.1 Distinct Data Protection Roles (Merchant vs. TableBack)
1. **End-Customer / Guest / Member Pass Data:**  
   - **Data Fiduciary:** The individual **Merchant / Shop / Business** whose QR pass, loyalty card, or check-in system the Guest scans or enrolls in (`{shopName}`). The Merchant determines the purposes and means of collecting guest data, issuing offers, setting retention parameters within platform rules, and initiating marketing communications.  
   - **Data Processor:** **TableBack (`[LEGAL_ENTITY_NAME]`)**, which processes Guest personal data solely on documented instructions from the Merchant to host passes, execute counter verification, enforce security/suppression rules, and transmit authorized messages.
2. **Merchant Owner, Staff & KYC Data:**  
   - For account credentials, Staff PIN records, billing/UPI/GST invoice records, Razorpay KYC references, support tickets, and platform telemetry of the Merchant and its staff, **TableBack acts as Data Fiduciary**.

### 2.2 Categories of Personal Data Processed
- **Guest / Member Data (Processor Role):** 10-digit Indian mobile number (stored normalized in E.164 format plus server-peppered `phone_hmac` & `pepper_version`); optional single-word first name (never required unless configured by Merchant); visit, stamp, check-in, and redemption history (including `planTier`, `membershipExpiryDate`, and `lastCheckInAt` for fitness/gym verticals); optional birthday (**Month and Day only — no birth year is ever requested or stored**); optional `customQuestionLabel` response (subject to Merchant prohibition against sensitive data such as health, caste, religion, Aadhaar/PAN, or bank details); `age_confirmed_18_plus` attestation, `marketing_opt_in`, `marketing_opt_in_at`, `notice_version`, `notice_locale`, `phone_verified_method`, `has_staff_stamp`, `wa_marketing_eligible`, `is_minor_vpc`, and `wa_suppressed_at`; pseudonymous CSPRNG device key (`deviceKey`, generated via `crypto.getRandomValues`) and transient IP/rate-limit buckets; and optional encrypted nominee details (`name` and `contact` only) submitted via `/p/:slug/data-request`.
- **Guest-Facing PNG Security Rule:** The downloadable `780×1180` high-DPI pass photo canvas **NEVER prints the Guest's 10-digit mobile number**.
- **Merchant / Staff Data (Fiduciary Role):** Owner name, business name, vertical category, registered/storefront address & Maps pin, verified mobile number, email, Staff PIN identifiers (`staff_pin_id`, hashed), billing/payment references, GSTIN (where applicable), and immutable automation consent audit logs.
- **No Sensitive Draft Persistence:** Browser session drafts (`tb_draft_${slug}`) temporarily retain only `{ firstName, phoneDigits, customAnswer, locale }` and **explicitly exclude `otpCode` and honeypot values**.

### 2.3 DPDP Rule 4 Notice & Purpose Limitation
Prior to or at the time of collecting any personal data, TableBack presents a clear, plain-language, itemized **bilingual notice (English + Hindi Eighth Schedule baseline)**, supplemented by optional tenant regional language packs (`kn`, `mr`, `gu`, `ta`, `te`) and smart regional defaults (`hi`/`hinglish` for Hindi-belt shops; `en` otherwise).

Personal data is processed **strictly** for specified, lawful, and limited purposes:
1. **Core Pass & Counter Fulfillment:** Issuing, displaying, verifying, and redeeming loyalty/stamp/check-in passes, preventing screenshot or multi-account farming (`phoneLast4` check, single-use codes, streak cooldowns), and providing pass recovery (`PASS <slug>` magic link, Counter handoff QR, or optional OTP).
2. **Promotional WhatsApp Communications (Separate Unbundled Consent Required):** Transmitting promotional offers, birthday treats, win-back nudges, or broadcasts **ONLY** when a Guest actively ticks the separate, unchecked optional marketing checkbox (`marketing_opt_in = 1`) **AND** satisfies one of the four canonical verification paths in Section 2.4.
3. **Security, Abuse Prevention & Legal Compliance:** Enforcing persistent SQL rate limits, Staff-PIN anomaly audits, global opt-out suppression, DPDP breach detection, and CGST §36 tax recordkeeping.

### 2.4 Verified-Only Messaging Gate (`wa_marketing_eligible`) & Composite-PK `global_wa_suppressions` (DPDP Rules 2025 Rule 6)
No unverified browser-entered phone number may receive paid outbound WhatsApp marketing messages. Outbound paid Marketing sends (`BIRTHDAY`, `WINBACK_30D`, `ABSENT_14D`, `PROMO_CAMPAIGN`, Selective Picker) require **`wa_marketing_eligible = 1`**, attained strictly via **one (1) of four canonical verification paths**:
1. At least **1 Staff-PIN-verified counter action** (stamp or redemption in Counter Mode; ₹0 Meta cost);
2. **Guest-initiated inbound WhatsApp `HI` deep link** (`wa.me/...?text=VERIFY%20<slug>`, ₹0 Meta window) **PLUS separate `marketing_opt_in = 1`** (`HI` alone verifies phone ownership only and never auto-opts a Guest in);
3. **Optional 1-time OTP** (only when the Merchant explicitly enables `otpMode != 'off'`); or
4. **Owner-attested DPDP CSV import** carrying mandatory row-level `consent_basis` (`explicit_wa_opt_in` vs. `contractual_utility_only` — a membership contract alone **never** authorizes promotional blasts) and audit fields (`import_source`, `attested_by_owner_id`, `attested_at`, `proof_ref`).

**Server-Peppered Global Suppression Architecture & Safe Key Rotation (DPDP Rules 2025 Rule 6):**  
Because 10-digit Indian mobile numbers are trivially reversible via rainbow tables if stored as unsalted SHA-256 hashes, TableBack stores global opt-out suppressions (`STOP ALL`, `UNSUBSCRIBE`, `SAB BAND`, `सभी बंद`, or abuse blocks) **exclusively as server-peppered HMAC-SHA256 tokens** computed as `HMAC-SHA256(global_suppression_pepper[v], e164_phone)` inside a **composite-primary-key table**:

```sql
CREATE TABLE global_wa_suppressions (
  pepper_version INTEGER NOT NULL,
  phone_hmac TEXT NOT NULL,         -- HMAC-SHA256(global_suppression_pepper[v], e164_phone)
  suppressed_at TEXT NOT NULL,
  reason TEXT NOT NULL,             -- 'stop_all' | 'unsubscribe_global' | 'abuse'
  source TEXT NOT NULL,
  PRIMARY KEY (pepper_version, phone_hmac)
);
```

**Mandatory Rotation-Safe SQL Guard:** Every outbound paid Marketing send executes a **tuple lookup across all retained active and previous pepper versions** (`:vCurr` and `:vPrev`), **never** version-equality (`g.pepper_version = customers.pepper_version`) and never version-less matching:

```sql
WHERE cafe_id = ?
  AND wa_marketing_eligible = 1
  AND marketing_opt_in = 1
  AND age_confirmed_18_plus = 1
  AND is_minor_vpc = 0
  AND wa_suppressed_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM global_wa_suppressions g
    WHERE (g.pepper_version, g.phone_hmac) IN ((:vCurr, :hmacCurr), (:vPrev, :hmacPrev))
  )
```

New suppressions are always written under the active `:vCurr` pepper. Rotating from `:v1` to `:v2` never bypasses an existing `STOP ALL` suppression — verified by a mandatory automated Gate 1 rolling pepper-rotation regression test. *(Note: On guest-facing UI notices, TableBack explains this mechanism in plain language as "encrypted opt-out tokens" without exposing internal SQL schema identifiers.)*

### 2.5 Technical & Organizational Security Safeguards + Breach SLA (DPDP Rules 2025 Rule 7)
TableBack deploys reasonable security safeguards proportionate to the sensitivity and scale of data processed:
- **Zero-Leak Pass Lookup & Neutral `POST /signup`:** Unauthenticated `GET /:slug/pass/:phone` and `?name=` token-mint paths are disabled/removed. Authenticated pass reads verify signed HMAC `passToken` headers or `HttpOnly; SameSite=Lax; Secure` cookies (`tb_pass_${slug}`) using **`crypto.timingSafeEqual`**. Unauthenticated `POST /signup` for an existing mobile number and `POST /pass/lookup` return an **identical uniform neutral HTTP 200 `{ ok: true, status: 'recovery_options', recoveryMethods: [...] }`** response — revealing zero PII, zero stamp counts, zero coupon/recovery/unsubscribe tokens, and **never overwriting** existing consent or profile fields.
- **Recovery & Logout Hygiene:** WhatsApp magic-link recovery tokens (`15-min` TTL) and Staff-PIN counter handoff QR tokens (`5-min` TTL) are **single-use, SHA-256 hashed at rest, atomically consumed, and immediately scrubbed from the browser URL via `window.history.replaceState()`**. `POST /api/public/:slug/logout` clears the `HttpOnly` cookie alongside local storage (`localStorage` and `IndexedDB`). All cookie-authenticated mutations enforce `Origin` / `Sec-Fetch-Site` CSRF checks.
- **GET-Safe Unsubscribe:** `GET /p/:slug/unsubscribe` performs **zero state mutation** (safe against WhatsApp/iMessage link-preview prefetchers). Opt-out mutations execute strictly on explicit `POST` confirmation or RFC-8058 `List-Unsubscribe-Post`. Re-enabling offers (`OFF → ON`) logs a fresh `marketing_opt_in_at`, `notice_version`, and `notice_locale` — zero silent re-opt-in.
- **Encryption, Access Control & Resilience:** TLS 1.2+/HTTPS in transit; restricted production access; `Idempotency-Key` 24-hour signup deduplication; CSPRNG `deviceKey`; non-destructive offline cache (preserved across transient `5xx`, `8000ms` timeout, offline, or `404` states; cleared solely on confirmed logout or signed `410 GONE` erasure).
- **24-Hour Breach Notification SLA:** Upon becoming aware of any personal data breach affecting TableBack-controlled systems, TableBack will notify impacted Merchant Data Fiduciaries **within 24 hours** with relevant impact details and remediation steps, directly supporting the Merchant's **72-hour Data Protection Board of India (DPB) reporting obligation under DPDP Rules 2025 Rule 7**.

### 2.6 Data Retention & Post-Erasure Statutory Exceptions
1. **Inactive Shop/Business Account Rule:** Only if a **shop/business account** records zero logins, stamps, or activity for **90 consecutive days** does the inactive-account schedule begin: **Days 91–120 (30-day advance warning)** → **Days 121–180 (60-day CSV export grace)** → **scheduled erasure**. This rule **does not** apply to individual quarterly or festival-to-festival shoppers at an active shop.
2. **Active Shop Guest/Member Retention:**  
   - **Non-Annual Guests / Retail Customers:** Retained while the shop remains active, capped at **24 months following the last recorded visit**, unless erased earlier upon request.  
   - **Annual Gym / Fitness Members:** Retained through **`membershipExpiryDate + 90 days`**, unless erased earlier upon request.
3. **Post-Erasure Minimal Retention:** Following erasure of a Data Principal's record, TableBack retains **strictly**: (a) the server-peppered `phone_hmac` global opt-out suppression token (`global_wa_suppressions`, DPDP Rules 2025 Rule 6) so the individual is not mistakenly re-messaged; and (b) statutory GST tax invoices and accounting records for **72 months** as required by **Section 36 of the CGST Act, 2017**.

### 2.7 Minors & Age-Verification Policy (DPDP Act §9 & Rules 2025 Rule 10)
- **Self-Service QR Pass (18+ Only):** Every Guest must actively tick the unchecked **18+ self-attestation checkbox** (`ageConfirmed18Plus: z.literal(true)`). TableBack and the Merchant reasonably rely on this self-attestation; **any false 18+ self-declaration discovered or notified to us is promptly erased** (with equivalent Hindi notice parity).
- **No Birth-Year Collection:** Progressive birthday collection requests Month and Day only — no birth year is collected on QR passes.
- **Gym / Fitness Vertical Only (Ages 16–17 Front-Desk Parent Approval):** Where `verticalType === 'gym'`, guests aged 16–17 are instructed not to submit via QR and instead complete **front-desk parent/guardian approval** (Verifiable Parental Consent under DPDP §9(1) & Rule 10). Front-desk staff **sight** parent/guardian ID only (no unnecessary ID photocopy retention) and record `parent_name`, `parent_contact`, `vpc_verified_by`, `vpc_date`, and `proof_ref`, with instant parent withdrawal available. All such rows are flagged `is_minor_vpc = 1` and **hard-locked out of ALL promotional marketing, behavioral tracking, and targeted advertising in SQL (DPDP §9(3))**. *(This notice is hidden on cafes, sweets shops, salons, and corner stores.)*

### 2.8 Rights of Data Principals (DPDP Act §§11–14)
Subject to identity verification, every Data Principal has the statutory right to:
- **Access (§11):** Obtain a summary of personal data processed, processing purposes, and identities of processors/fiduciaries sharing the data;
- **Correction & Updating (§12):** Correct inaccurate or misleading personal data and complete incomplete entries;
- **Erasure (§12):** Request deletion of personal data no longer necessary for the consented purpose or where consent is withdrawn (subject to Section 2.6 statutory exceptions);
- **Grievance Redressal (§13):** Submit complaints directly to `[GRIEVANCE_OFFICER_NAME]` (**48-hour acknowledgement / 30-day resolution**);
- **Nomination (§14):** Nominate another individual to exercise Data Principal rights in the event of death or incapacity (stored using minimal encrypted fields: nominee name and contact only); and
- **Right to Approach the DPB:** Lodge a complaint with the **Data Protection Board of India (DPB)** after exhausting internal grievance redressal.

**How to Exercise Rights:** Authenticated requests may be submitted via **`/p/:slug/data-request`** (requires verified `x-pass-token` / `HttpOnly` cookie, a 15-minute single-use WhatsApp magic link, or in-person Staff-PIN + ID verification; rate-limited to `3 requests/hr/IP` and `3 requests/24h/phone`; issues a ticket receipt ID with 48h ack / 30d resolution). **Important Distinction:** Selecting **"Clear pass from this phone"** (`POST /api/public/:slug/logout`) removes only the local device cache and `HttpOnly` cookie; it **does not** erase shop-held records. To delete shop-held records, use the clickable **"Request data deletion"** button on `/p/:slug/data-request` or contact the Grievance Officer.

### 2.9 Sub-Processors & Cross-Border Data Transfers (DPDP Act §16)
TableBack utilizes vetted cloud hosting, messaging, and payment sub-processors — including **Meta Platforms Ireland Ltd** (WhatsApp Business API), **Render** (cloud compute/API hosting), **Netlify** (static frontend hosting), and **Razorpay** (domestic payment gateway & KYC) — some of which process data outside India. Any cross-border transfer complies with Section 16 of the DPDP Act, 2023 and applicable Government of India restricted-country notifications, protected by contractual confidentiality and technical security controls. TableBack does **not** sell or broker Guest or Merchant personal data to third-party advertisers.

### 2.10 Cookies & Local Storage
TableBack uses **strictly necessary** browser storage only — **zero third-party ad-tech or cross-site tracking cookies**:
- `tb_pass_${slug}` (`HttpOnly; SameSite=Lax; Secure` cookie) + `localStorage`/`IndexedDB` mirror (`tb_guest_pass_${slug}`) — instant offline pass display and authenticated reads;
- `tb_locale` (`localStorage`) — persists active UI language (`en`, `hinglish`, `hi`, or optional regional pack);
- `tb_draft_${slug}` (`sessionStorage`) — non-sensitive form draft (`firstName`, `phoneDigits`, `customAnswer`, `locale`; never stores `otpCode` or honeypot fields).

---

## Section 3: Refund, Cancellation, Guarantee & Digital Delivery Policy (`/refund-cancellation-policy` & `/digital-delivery-policy`)

**Entity:** `[LEGAL_ENTITY_NAME]` (`[CIN/LLPIN]`, GSTIN `[GSTIN]`), `[REGISTERED_ADDRESS]`.  
**Refunds & Billing Desk:** `[SUPPORT_EMAIL]` | `[SUPPORT_PHONE]` | **Grievance Officer:** `[GRIEVANCE_OFFICER_NAME]`, `[GRIEVANCE_OFFICER_EMAIL]`.

### 3.1 Digital Delivery Policy (`/digital-delivery-policy`)
TableBack delivers **100% digital Software-as-a-Service (SaaS) subscriptions, browser-based Counter Mode access, printable PDF QR templates, digital loyalty passes, and prepaid WhatsApp messaging credits** — zero physical hardware is shipped.

| Deliverable | Delivery Channel | Provisioning SLA | Confirmation Proof |
|---|---|---|---|
| **Free Survival Tier / 14-Day ₹0 Pilot** | Browser dashboard + `/p/:slug` + Chrome Counter Mode | **Immediate** (typically <2 minutes post-verification) | Owner dashboard active status + printable QR PDF |
| **Paid Subscription (`Starter` / `Growth` / `Pro`)** | Manual UPI / Razorpay verification | **Within 15 minutes** (max 2 business hours on gateway delay) | Digital invoice/receipt + credited auto-credit ledger |
| **Prepaid Wallet Packs (Marketing / Utility-OTP)** | Starter+ Owner-PIN Wallet Ledger | **Immediate** upon payment capture | Wallet balance update + transaction receipt ID |
| **Own Meta-Verified Number (Growth / Pro / Degraded Starter)** | Meta Business Manager / WABA onboarding | **1–5 business days** (dependent on Meta Business KYC & approval; rejection risk applies) | Meta WABA connected & verified green status |
| **Optional Android Companion (`TableBack.apk v3.0`)** | Verified HTTPS download with published SHA-256 checksum | Immediate post-Gate 1 publication | Checksum verification on download page |

**Zero-Charge QR Scans & Failed-Send Reversals (Gate 2):** One (1) QR scan deducts **0 credits and ₹0.00 wallet balance**. Failed Meta deliveries automatically reverse to the Merchant's wallet via Meta webhook (backed by a **48-hour manual reconciliation SLA** if a webhook event is delayed).

### 3.2 Cancellation Policy (Zero AutoPay, Zero Lock-In)
Because TableBack operates strictly on **manual month-by-month UPI payments with zero AutoPay mandates**, you are never trapped in a recurring billing cycle. To stop paying, simply **do not renew** for the following month — your account quietly shifts to the **permanent ₹0.00/mo Free Survival Tier** with your data exportable anytime. For mid-cycle cancellations under Layer 1 or wallet closure refunds, send a written request to `[SUPPORT_EMAIL]` from your registered email or verified Owner mobile number.

### 3.3 Razorpay Settlement SLA & Zero-Fee Refund Exceptions
- **Initiation SLA:** Eligible refunds are verified and initiated by TableBack within **24 business hours (1 business day, excluding weekends and notified public holidays)**.
- **Bank / UPI Settlement SLA:** Per Razorpay and NPCI banking rails, settled refunds reflect in the original source UPI/bank account within **5–7 business days** after initiation.
- **Deduction Rule:** Standard Merchant-initiated refunds deduct **ONLY the actual non-refundable Razorpay payment gateway fee** incurred on the original transaction (**₹0.00 on zero-MDR UPI**, up to a **maximum of 2.36%** incl. 18% GST on applicable modes).
- **100% ZERO-FEE REFUND GUARANTEE (`₹0.00` Razorpay Fee Deduction):** TableBack absorbs 100% of gateway fees and issues a **full 100% pro-rata refund of unused prepaid subscription fees and unused wallet balances** upon:
  1. TableBack platform shutdown;
  2. **Voluntary termination by TableBack without cause** (applies equally to paid accounts and any affected prepaid entitlements);
  3. Permanent Meta ban of the shared sender where TableBack cannot restore compliant delivery; or
  4. Material platform defect or verified non-delivery of the purchased Services.

### 3.4 Layer 1 — 7-Day Clean Exit Guarantee (Cash Refund Rules)
1. **Eligibility:** Submit written cancellation to `[SUPPORT_EMAIL]` within **7 calendar days** of your **Month-1 subscription payment** timestamp.
2. **Days 1–7 Server 5-Message Cap (`₹4.75`):** To protect Merchants against accidental Month-1 burn during evaluation, paid outbound Meta sends are server-capped at **5 messages** during Days 1–7 (max ₹4.75 Meta cost).
3. **Optional Early-Unlock Clause (Verbatim Toggle):** Merchants may manually unlock the 5-message cap by actively ticking an unchecked confirmation toggle stating verbatim:  
   > *"Unlocking waives the 5-msg cap and deducts ALL actual delivered paid Meta msgs (including the first 5) at ₹0.95/msg from the **pre-GST refund base**, with no ₹4.75 cap."*
4. **Exact Layer 1 Refund Table (Assuming 5-Msg Cap Used = `₹4.75`, Actual Razorpay Fee `₹0.00–2.36%`, CGST §170 `ROUND_HALF_UP`):**  
   *(Live checkout renders strictly the single CA-locked GST row following Gate 3 certification.)*

| Tier | Staging A: Unregistered Flat (`₹499` / `₹999` / `₹1,999`) | Staging B: +18% GST **with** CGST §34(2) Credit Note | Staging B: +18% GST **without** Credit Note *(Note: TableBack absorbs CN loss if caused by TableBack error/delay)* |
|---|---|---|---|
| **Starter** | **₹482.47 – ₹499.00** *(exit cost ₹0.00–₹16.53)* | **₹570.17 – ₹588.82** *(exit cost ₹0.00–₹18.65)* | **₹480.35 – ₹499.00** *(max GST/fee/msg loss ₹89.82–₹108.47)* |
| **Growth** | **₹970.67 – ₹999.00** | **₹1,146.25 – ₹1,178.82** | **₹966.43 – ₹999.00** *(max GST/fee/msg loss ₹179.82–₹212.39)* |
| **Pro** | **₹1,947.07 – ₹1,999.00** | **₹2,298.40 – ₹2,358.82** | **₹1,938.58 – ₹1,999.00** *(max GST/fee/msg loss ₹359.82–₹420.24)* |

*(Zero-fee qualifying exits under Section 3.3 refund the full fee paid without the Razorpay deduction.)*

### 3.5 Layer 2 — 30-Day Total-Flop Shield (Continuity Auto-Credits — NOT Break-Even)
> **Plain-Truth Scope Disclosure:** Layer 2 is a **Total-Flop Shield**, **NOT** a break-even or revenue guarantee. It mitigates outcomes where a properly deployed Month-1 campaign generates zero or one (0–1) qualifying coded return over 60 days.

1. **Claim Window:** Submit claim via dashboard or `[SUPPORT_EMAIL]` strictly during **Days 31–44** following Month-1 subscription payment.
2. **Mandatory Eligibility Conditions (All Four Required):**  
   - **(a)** At least **20 Staff-PIN-verified QR scans** recorded during Month 1 *(unverified browser claims never count)*;  
   - **(b)** Marketing / automation consent enabled on the Merchant dashboard;  
   - **(c)** At least **25 paid messages sent** OR **100% of eligible opted-in adult regulars** (`wa_marketing_eligible = 1`, `marketing_opt_in = 1`, `age_confirmed_18_plus = 1`, `is_minor_vpc = 0`) messaged during Month 1; AND  
   - **(d)** **Fewer than 2 (<2) qualifying coded redemptions** recorded (`winback` or `birthday` for retail/beverage/sweets/salon verticals; `renewal_reminder` or `absent_winback` for gym/fitness verticals — **daily Stamp redemptions are strictly excluded**).
3. **Remedy:** Month 2 subscription fee is waived (**₹0.00**), and **Continuity Auto-Credits** are added **on top of** Month-1 rolled-over credits (valid for 60 days total):
   - **Starter:** **`+25` Continuity Auto-Credits** *(max **75** total credits over 60 days; effective cost ₹8.32/day unreg | ₹9.81/day +GST over 60d — locked universally across Starter to preserve >80.59% gross margin and reserve optional pilot OTP headroom)*;
   - **Growth:** **`+50` Continuity Auto-Credits** *(max **150** total credits over 60 days)*;
   - **Pro:** **`+75` Continuity Auto-Credits** *(max **325** total credits over 60 days)*.

### 3.6 Prepaid Wallet Non-Expiry, 90-Day Pause Freeze & Closure Refunds
1. **Non-Expiry While Active:** Purchased prepaid wallet credits **never expire** while your account remains active. Purchased message counts remain **locked at the rate paid**, even if Meta subsequently increases rates prospectively.
2. **90-Day Monsoon / Renovation Pause Freeze:** Merchants may invoke a **₹0.00/mo pause for up to 90 consecutive days**. Throughout the pause — and even from **Day 91+ onward** if the Merchant remains read-only — unused prepaid wallet balances remain **frozen and are never forfeited**.
3. **Unused-Balance Closure Refunds:** Upon account closure, TableBack refunds the full unused monetary balance of unopened/unconsumed credits within **24 business hours initiation / 5–7 business day Razorpay bank SLA**, deducting **only the actual non-refundable Razorpay fee (`₹0.00–2.36%`)** (or `₹0.00` fee under Section 3.3 zero-fee exits). Partial pack refunds are computed pro-rata per remaining whole credit at the original base unit rate (`₹1.35` Marketing; `₹0.35` Utility/OTP).

#### Full Locked Prepaid Marketing Wallet Pack Schedule (`₹1.35/msg` base | `₹1.593/msg` incl. 18% GST — CGST §170 `ROUND_HALF_UP`)
| Pack Qty | Base (₹) | +18% GST Total (GST Amt) | Unreg Full-Pack Closure Refund *(Actual Rzp ₹0–2.36%)* | +GST Full Closure **w/ CN** | +GST Full Closure **w/o CN** *(GST+Rzp Loss)* |
|---|---|---|---|---|---|
| **25 msgs (Permanent VIP Pack)** | ₹33.75 | ₹39.83 (₹6.08) | ₹32.95 – ₹33.75 | ₹38.89 – ₹39.83 | ₹32.81 – ₹33.75 *(loss ₹6.08–₹7.02)* |
| **75 msgs** | ₹101.25 | ₹119.48 (₹18.23) | ₹98.86 – ₹101.25 | ₹116.66 – ₹119.48 | ₹98.43 – ₹101.25 *(loss ₹18.23–₹21.05)* |
| **100 msgs** | ₹135.00 | ₹159.30 (₹24.30) | ₹131.81 – ₹135.00 | ₹155.54 – ₹159.30 | ₹131.24 – ₹135.00 *(loss ₹24.30–₹28.06)* |
| **150 msgs** | ₹202.50 | ₹238.95 (₹36.45) | ₹197.72 – ₹202.50 | ₹233.31 – ₹238.95 | ₹196.86 – ₹202.50 *(loss ₹36.45–₹42.09)* |
| **300 msgs** | ₹405.00 | ₹477.90 (₹72.90) | ₹395.44 – ₹405.00 | ₹466.62 – ₹477.90 | ₹393.72 – ₹405.00 *(loss ₹72.90–₹84.18)* |
| **500 msgs** | ₹675.00 | ₹796.50 (₹121.50) | ₹659.07 – ₹675.00 | ₹777.70 – ₹796.50 | ₹656.20 – ₹675.00 *(loss ₹121.50–₹140.30)* |
| **1,000 msgs** | ₹1,350.00 | ₹1,593.00 (₹243.00) | ₹1,318.14 – ₹1,350.00 | ₹1,555.41 – ₹1,593.00 | ₹1,312.41 – ₹1,350.00 *(loss ₹243.00–₹280.59)* |

#### Locked Optional Utility / Auth-OTP Wallet Add-On (`₹0.35/msg` base | `₹0.413/msg` incl. 18% GST — Sole Locked Rate)
| Pack Qty | Base (₹) | +18% GST Total (GST Amt) | Subject To |
|---|---|---|---|
| **50 units** | ₹17.50 | ₹20.65 (₹3.15) | Meta Utility template approval (else Marketing rate `₹1.35`/`₹1.593`) |
| **100 units** | ₹35.00 | ₹41.30 (₹6.30) | Meta Utility template approval (else Marketing rate `₹1.35`/`₹1.593`) |
| **250 units** | ₹87.50 | ₹103.25 (₹15.75) | Meta Utility template approval (else Marketing rate `₹1.35`/`₹1.593`) |

*(Example optional gym subtotal: Growth + 220 Utility 7-day pre-expiry reminders = ₹999.00 + ₹77.00 = **₹1,076.00** unreg | ₹1,178.82 + ₹90.86 = **₹1,269.68** +GST.)*

### 3.7 CGST §34 Credit Notes, CGST §170 Half-Up Rounding & Written CA RCM/GST Gate
1. **CGST Act §34(2) Credit Note Deadline & ITC Reversal:** Where GST has been charged on a refunded supply, TableBack issues a statutory Credit Note strictly no later than **30th November following the end of the financial year** in which the original supply was made, or the date of furnishing the relevant annual return, **whichever is earlier**. GST-registered Merchants **must proportionately reverse any Input Tax Credit ("ITC")** previously claimed against the cancelled/refunded invoice.
2. **TableBack Filing-Error Absorption:** If a statutory Credit Note cannot be issued or is disallowed **solely due to TableBack's own filing error or delay**, **TableBack absorbs 100% of the resulting GST loss** and refunds the Merchant as though a valid Credit Note had been issued.
3. **CGST Act §170 Rounding:** All tax computations, invoice line items, wallet pack prices, and refund amounts are rounded to the nearest paise (or rupee where applicable) using **half-up rounding (`ROUND_HALF_UP`)**.
4. **Gate 3 Written CA RCM/GST Certification:** Prior to accepting any ₹1.00 live payment, TableBack shall obtain and archive a **signed written opinion from an independent Chartered Accountant** confirming: (a) GST registration liability under **CGST §24(iii) and IGST §5(3)** for foreign-vendor RCM (Meta Platforms Ireland Ltd, Render, Netlify); (b) the **single locked live price schedule** (eliminating all dual "OR" staging copy); (c) the **single confirmed SAC code** (`998314`, `998315`, or `998319`); and (d) the **exact GST invoicing point for prepaid wallet top-ups** (advance receipt voucher versus tax invoice).

---

## Section 4: Guest QR Unbundled DPDP Opt-In Consent, WhatsApp Channel-vs-Group Privacy Notice & `STOP` / `STOP ALL` Copy (UI-Ready)

> **Implementation Standards (V4.3 Locked):** Every interactive control, checkbox row (`24×24px` box), pill, and button enforces **`min-h-[48px]`**; font floor **`15px–16px`** (`14px` only for subtle `"Powered by TableBack"` brand footer); contrast **`#0D241C` (15.6:1)** / **`#2E3E37` (10.2:1)**; **pure active-locale strings** (no mixed scripts, no raw URL text, no `"PNG"`, `"VPC"`, or `"shared sender"` jargon in guest-facing UI); smart regional default locale (`🌐 हिन्दी ▾` for Hindi-belt shops, `🌐 EN ▾` otherwise; zero truncation of `{shopName}` on `360px` screens); and **neutral `/p/:slug/...` routes**. Both `ageConfirmed18Plus` and `marketingOptIn` initialize **STRICTLY UNCHECKED (`false`)**.

### 4.1 Stage 1 — Separated, Unbundled Consent Rows (Never Bundled)

**Row A — Required DPDP §9 Age Confirmation (Starts UNCHECKED; NOT marketing consent):**
- **English (EN):** `I am 18+ years old`
- **Hinglish:** `Main 18 saal se upar hoon`
- **Hindi (HI — Eighth Schedule baseline):** `मेरी उम्र 18+ है`

*Conditional Gym-Only Sub-Line (`verticalType === 'gym'` ONLY — strictly hidden on cafes, sweets shops, salons, and corner stores):*
- **English (EN):** `Ages 16–17: parent approval at front desk (do not submit via QR).`
- **Hinglish:** `16–17 saal: counter pe maa-baap ki manzoori zaroori hai (QR se na bharein).`
- **Hindi (HI):** `16–17 वर्ष: काउंटर पर माता-पिता की मंज़ूरी आवश्यक है (QR से न भरें)।`

**Row B — Optional Promotional WhatsApp Consent (STRICTLY UNCHECKED; Pass MUST issue even if unticked!):**
- **English (EN):** `Optional: WhatsApp offers from {shopName}. STOP / STOP ALL anytime.`
- **Hinglish:** `Optional: {shopName} ke WhatsApp offers. Kabhi bhi STOP / STOP ALL bhejo.`
- **Hindi (HI):** `वैकल्पिक: {shopName} के WhatsApp ऑफ़र। कभी भी STOP / STOP ALL भेजें।`

*(Button for expandable drawer below Row B must be **`min-h-[48px]`** — trigger labels: EN `"Privacy & DPDP rights"` | Hinglish `"Privacy aur data rights"` | HI `"गोपनीयता और DPDP अधिकार"`.)*

### 4.2 Expandable Bilingual DPDP Rules 2025 Legal Notice Drawer (Plain Language — Zero Internal DB Jargon)

**English (EN):**
> Data Fiduciary: {shopName}. Data Processor: TableBack (`[LEGAL_ENTITY_NAME]`). Data collected: optional first name, 10-digit mobile number, visit/stamp history, and optional birthday (no birth year). Purpose: (1) issuing and checking your reward pass; (2) sending WhatsApp offers ONLY if you tick the optional box above. Retention: "90 days idle → 30-day warning (Days 91–120) → 60-day CSV export grace (Days 121–180) → erasure" applies strictly to an INACTIVE SHOP ACCOUNT (0 logins or stamps), NOT an individual guest who visits quarterly or festival-to-festival. While a shop is active, guest passes stay valid (annual gym plans retained through membershipExpiryDate + 90 days; non-annual guests capped at 24 months after last visit unless erased sooner). After erasure, we keep only encrypted opt-out tokens (DPDP Rules 2025 Rule 6) and statutory CGST §36 tax invoices (72 months). Withdraw anytime: reply STOP / BAND / रोको for {shopName} only (or STOP ALL / UNSUBSCRIBE / SAB BAND / सभी बंद for all shops using TableBack), switch OFF on your pass, or open `/p/{slug}/unsubscribe` — your pass and stamps stay valid with zero silent re-enable. Your DPDP §11–§14 rights: access, correction, erasure, and nomination. Note: "Clear pass from this phone" removes ONLY the copy on this device and does NOT erase shop-held data — use the "Request data deletion" button or contact Grievance Officer: `[GRIEVANCE_OFFICER_NAME]`, `[GRIEVANCE_OFFICER_EMAIL]`, `[GRIEVANCE_OFFICER_PHONE]` (48h acknowledgement / 30d resolution). False 18+ self-declarations are erased promptly on notice. Privacy Policy: `/privacy-policy`. You may complain to the Data Protection Board of India (DPB).

**Hindi (HI — Eighth Schedule Baseline):**
> डेटा फ़िड्यूशरी: {shopName}। डेटा प्रोसेसर: TableBack (`[LEGAL_ENTITY_NAME]`)। एकत्र डेटा: वैकल्पिक पहला नाम, 10 अंकों का मोबाइल नंबर, विज़िट/स्टैम्प रिकॉर्ड, और वैकल्पिक जन्मदिन (वर्ष नहीं)। उद्देश्य: (1) पास जारी व सत्यापित करना; (2) केवल वैकल्पिक बॉक्स टिक करने पर WhatsApp ऑफ़र भेजना। संग्रहण अवधि: "90 दिन निष्क्रिय → 30 दिन की सूचना (दिन 91–120) → 60 दिन एक्सपोर्ट ग्रेस (दिन 121–180) → हटाना" केवल निष्क्रिय दुकान खाते पर लागू होता है, न कि तिमाही या त्योहार पर आने वाले ग्राहक पर। सक्रिय दुकान पर पास चालू रहता है (वार्षिक जिम प्लान समाप्ति तिथि + 90 दिन तक; अन्य ग्राहक अंतिम विज़िट के 24 माह तक)। हटाने के बाद केवल एन्क्रिप्टेड ऑप्ट-आउट टोकन (DPDP नियम 2025 नियम 6) और CGST §36 टैक्स इनवॉइस (72 माह) सुरक्षित रहते हैं। कभी भी वापस लें: केवल {shopName} के लिए STOP / BAND / रोको (या TableBack की सभी दुकानों के लिए STOP ALL / UNSUBSCRIBE / सभी बंद), पास पर बंद करें, या `/p/{slug}/unsubscribe` खोलें — पास वैध रहेगा और बिना अनुमति दोबारा चालू नहीं होगा। DPDP §11–§14 अधिकार: डेटा देखने, सुधार, हटाने और नामांकन का अधिकार। ध्यान दें: "फ़ोन से पास हटाएं" केवल फ़ोन की कॉपी हटाता है, दुकान का रिकॉर्ड नहीं — पूर्ण हटाने के लिए "पूरा डेटा हटाएं" बटन या शिकायत अधिकारी से संपर्क करें: `[GRIEVANCE_OFFICER_NAME]`, `[GRIEVANCE_OFFICER_EMAIL]`, `[GRIEVANCE_OFFICER_PHONE]` (48 घंटे पावती / 30 दिन समाधान)। गलत 18+ स्व-घोषणा की सूचना मिलते ही डेटा तुरंत हटाया जाता है। प्राइवेसी पॉलिसी: `/privacy-policy`। भारतीय डेटा संरक्षण बोर्ड (DPB) में शिकायत का अधिकार।

*(Optional tenant regional language packs — `kn`, `mr`, `gu`, `ta`, `te` — may be displayed alongside this mandatory EN+HI baseline inside the single `56px` header dropdown.)*

### 4.3 Stage 3 Only — Post-Pass WhatsApp Channel vs. Group Privacy Notice
*(Removed from Stage 1 completely; `requireWaJoin` deprecated and forced `false` server-side. Pass is auto-saved locally BEFORE navigation. Strict HTTPS allowlist rejects bare `/channel/`, URL shorteners such as `bit.ly`/`tinyurl`/`t.co`/`wa.link`, and redirect query parameters; invalid URLs silently hide this card.)*

- **Pre-Navigation Helper:**  
  - **EN:** `Optional · Pass is already saved here — come back to Chrome anytime.`  
  - **Hinglish:** `Optional · Pass yahan saved hai — kabhi bhi Chrome mein wapas aao.`

**Case A — Verified WhatsApp CHANNEL (`https://whatsapp.com/channel/<id>`, `pathname.length > '/channel/'.length` — DEFAULT & RECOMMENDED):**
- **Green Privacy Badge (`15px`, ≥4.5:1 — Meta mutual-contact accurate; never claims "hidden from everyone"):**  
  - **EN:** `WhatsApp Channel · Number hidden from followers`  
  - **Hinglish:** `WhatsApp Channel · Followers ko number nahi dikhta`  
  - **HI:** `WhatsApp चैनल · फ़ॉलोअर्स को नंबर नहीं दिखता`
- **Warm Reassurance & Cadence Line:**  
  - **EN:** `Offers arrive here — no spam, leave anytime. {waCadenceText} · Mute or unfollow anytime inside WhatsApp.`  
  - **Hinglish:** `Offers yahan milenge — koi spam nahi, jab chaho chhodo. {waCadenceText} · WhatsApp mein kabhi bhi mute ya unfollow karo.`
- **Primary + Fallback Buttons (`min-h-[48px]`):**  
  - **EN:** `Follow Channel` | `Copy link` *(Helper: `No WhatsApp? Tap Copy link` → Toast: `Link copied — paste in WhatsApp if it didn't open`)*  
  - **Hinglish:** `Channel follow karo` | `Link copy karo`
- **Honest Post-Tap State (Zero fake "Joined" checkmark or confetti!):**  
  - **EN:** `Opened in WhatsApp — tap to rejoin`  
  - **Hinglish:** `WhatsApp khul gaya — wapas join karne ke liye tap karo`

**Case B — WhatsApp GROUP / Community Announcement Group (`https://chat.whatsapp.com/<id>` — AMBER WARNING):**
- **Amber Pre-Tap Warning (`15px`, ≥4.5:1):**  
  - **EN:** `Optional Group · Other members or admins can see your phone number — never required for your pass.`  
  - **Hinglish:** `Optional Group · Doosre log ya admins aapka number dekh sakte hain — pass ke liye zaroori nahi.`  
  - **HI:** `वैकल्पिक ग्रुप · अन्य सदस्य या एडमिन आपका नंबर देख सकते हैं — पास के लिए अनिवार्य नहीं।`
- **Button (`min-h-[48px]`):**  
  - **EN:** `Open Group` | **Hinglish:** `Group kholo` | **HI:** `ग्रुप खोलें`

**Mandatory Owner Setup Hard Warning Modal (Triggers on `chat.whatsapp.com/...` URLs):**
> **Title:** Use a WhatsApp Channel instead to protect member privacy  
> **Body:** WhatsApp Channels (`whatsapp.com/channel/...`) hide phone numbers from other followers (Meta notes phone numbers may still appear in existing mutual-contact contexts). WhatsApp Groups and Community announcement groups (`chat.whatsapp.com/...`) expose phone numbers to admins or other members — a critical privacy consideration for gyms, salons, and mixed retail. Current ₹0/msg posting reflects Meta's policy today and is not permanently guaranteed by TableBack or Meta.  
> **Buttons:** `Switch to Channel link` | `I understand, show warning to guests`

### 4.4 `STOP` / `STOP ALL` Opt-Out, Preferences Toggle & Data-Deletion Copy
- **Stage 3 Preferences Toggle (`min-h-[48px]` — `OFF → ON` logs fresh `marketing_opt_in_at`, `notice_version`, `notice_locale`; `ON → OFF` writes immediate `wa_suppressed_at`):**  
  - **EN:** `WhatsApp offers: ON / OFF` — *"Reply STOP anytime for {shopName} (or STOP ALL for all shops using TableBack) — stamps stay valid."*  
  - **Hinglish:** `WhatsApp offers: CHALU / BAND` — *"STOP se sirf {shopName} band (STOP ALL se saari dukaanon ke liye) — stamps valid rahenge."*  
  - **HI:** `WhatsApp ऑफ़र: चालू / बंद`
- **Clear Device vs. Full Data Deletion Buttons (`min-h-[48px]` clickable buttons — never raw URL text!):**  
  - **EN:** `Clear pass from this phone` *(calls `POST /api/public/:slug/logout`)* | `Request data deletion` *(opens `/p/:slug/data-request`)* | `Keep pass`  
  - **Hinglish:** `Phone se hatao` | `Pura data hatayein` | `Pass rakho`  
  - **HI:** `फ़ोन से हटाएं` | `पूरा डेटा हटाएं` | `पास रखें`
- **Supported Inbound Opt-Out Keywords (Case-Insensitive, Processed Immediately):**  
  - *Single Shop (`{shopName}` only):* **`STOP`**, **`BAND`**, **`रोको`**  
  - *All Shops Using TableBack (writes server-peppered `phone_hmac` to `global_wa_suppressions` under active `pepper_version`):* **`STOP ALL`**, **`UNSUBSCRIBE`**, **`SAB BAND`**, **`सभी बंद`**
- **`/p/:slug/unsubscribe` Page Copy (GET = ZERO Mutation; POST / RFC-8058 Confirm Only):**  
  - **Heading:** EN `Stop WhatsApp offers from {shopName}?` | Hinglish `{shopName} ke WhatsApp offers band karein?`  
  - **Buttons (`min-h-[48px]`):** `Stop {shopName} offers` | `Stop ALL shops using TableBack`  
  - **Confirmation:** EN `Done. Promotional messages stopped. Your pass & stamps stay valid — we never silently re-enable them.` | Hinglish `Ho gaya. Promotional messages band ho gaye. Aapka pass aur stamps valid rahenge — hum bina pooche dobara chalu nahi karenge.`
- **Duplicate-Phone `POST /signup` & Phone-Only `POST /pass/lookup` Neutral UI Copy:**  
  - **EN:** `If a pass already exists for this number, pick a quick way to open it:`  
  - **Hinglish:** `Agar is number ka pass pehle se hai, toh neeche se kholo:`  
  - **HI:** `यदि इस नंबर का पास पहले से है, तो नीचे से खोलें:`
- **2-Step WhatsApp Magic-Link Helper Copy:**  
  - **EN:** `Step 1: Tap Send in WhatsApp. Step 2: Tap the reply link (valid 15 min).`  
  - **Hinglish:** `Step 1: WhatsApp mein green Send arrow dabao. Step 2: Reply link se pass kholo (15 min valid).`

---

## Section 5: Owner Automation Consent Clause (Dashboard Toggle & Immutable Audit Log)

**Mandatory Pre-Flight Authorization:**  
Before **any** automated WhatsApp message — including **Birthday Treats (`BIRTHDAY`)**, **Absent Nudges (`ABSENT_14D`)**, **Win-Back Campaigns (`WINBACK_30D`)**, **Pre-Expiry Reminders (`renewal_reminder`, Utility if Meta-approved)**, **Manual Broadcasts (`PROMO_CAMPAIGN`)**, or **Selective Customer Picker** dispatches — is permitted to fire from a Merchant account, the authenticated Owner (`Owner PIN` session only) must affirmatively activate the **Automation Consent Toggle** and confirm the following binding Owner Authorization Clause:

> **OWNER AUTOMATION CONSENT & DPDP ATTESTATION:**  
> *"I confirm, as Data Fiduciary for my business (`{shopName}`), that: (1) every recipient selected for automated or broadcast WhatsApp dispatch has a valid, unrevoked, unbundled consent basis (`explicit_wa_opt_in = 1` for promotional Marketing sends; Utility sends strictly restricted to non-promotional transactional/service alerts); (2) no recipient is a minor enrolled under front-desk parent approval (`is_minor_vpc = 1`) or an unverified browser entry lacking one of TableBack's four canonical verification proofs; (3) I understand that inbound guest `'HI'` verifies phone ownership ONLY and never enables `marketing_opt_in = 1`; (4) I understand TableBack enforces rotation-safe `global_wa_suppressions` (`STOP ALL`) checks and will halt delivery immediately upon suppression; (5) my optional `customQuestionLabel` fields do not solicit health/medical conditions, injuries, caste, religion, Aadhaar/PAN/government ID, or banking data; and (6) I authorize TableBack to log this activation and debit my included auto-credits or prepaid wallet strictly in accordance with the published TableBack V4.3 Pricing Schedule (or Direct Meta Billing on Growth/Pro)."*

**Immutable Audit Log Fields Recorded Before Dispatch Fires:**  
Each toggle state change and each automated/broadcast dispatch batch writes an append-only audit record storing: `audit_id`, `shop_id`, `actor_owner_id`, `action_type` (`toggle_on` | `toggle_off` | `batch_dispatch`), `template_category` (`BIRTHDAY` | `WINBACK_30D` | `ABSENT_14D` | `PROMO_CAMPAIGN` | `UTILITY_RENEWAL`), `notice_version`, `eligible_recipient_count`, `suppressed_count`, `excluded_minor_count`, `verification_path_summary`, `estimated_credit_or_wallet_debit`, `ip_address`, and UTC/IST `timestamp`.

**CSV Import Attestation (`consent_basis` — Separate from Public QR Cap):**  
For every Owner CSV import (exempt from the 150/day public QR cap; capped at **1,000 rows/batch** for audit review), the Owner must assign a mandatory per-row `consent_basis` value (`explicit_wa_opt_in` OR `contractual_utility_only` — **a gym or service membership contract alone never authorizes promotional blasts**). TableBack records `import_source`, `attested_by_owner_id`, `attested_at`, and `proof_ref` per batch.

**Days 1–7 Early-Unlock Consent Toggle (Unchecked by Default — Verbatim):**  
> *"Unlocking waives the 5-msg cap and deducts ALL actual delivered paid Meta msgs (including the first 5) at ₹0.95/msg from the **pre-GST refund base**, with no ₹4.75 cap."*

---

## Section 6: Meta WhatsApp Business Policy Disclaimer

1. **Independent Third-Party Platform:** WhatsApp and the WhatsApp Business Platform are owned and operated independently by **Meta Platforms, Inc. / Meta Platforms Ireland Ltd ("Meta")**. TableBack is an independent software provider and is not affiliated with, endorsed by, or able to override Meta's pricing, moderation, KYC, or enforcement decisions.
2. **Current ₹0/msg Policy Caveat:** References to **₹0.00/msg** WhatsApp usage — specifically (a) **WhatsApp Channel** posting, and (b) **guest-initiated inbound customer-service window replies** such as `PASS <slug>` magic-link recovery and `VERIFY <slug>` ownership checks — reflect **Meta's current published policy only** and are **NOT permanently guaranteed by TableBack or by Meta**. If Meta alters its free-tier customer-service window or Channel rules, TableBack's `Free Survival` pass recovery falls back cleanly to Counter Mode last-4 phone lookup.
3. **Template Approval & Category Classification (Utility vs. Marketing):** All outbound WhatsApp Business templates are subject to Meta's automated and manual review and category reclassification. TableBack's optional **Utility / Auth-OTP rate (`₹0.35/msg base` | `₹0.413/msg incl. 18% GST`; Meta cost approx. `₹0.14/msg`) applies strictly if Meta classifies and approves the template as Utility or Authentication**. If Meta classifies or reclassifies a template containing promotional language as **Marketing** (Meta cost approx. `₹0.95/msg`), it is billed at TableBack's Marketing rate (**₹1.35/msg base** | **₹1.593/msg incl. 18% GST**), or directly by Meta on Direct Meta Billing plans.
4. **Quality Rating, Delivery & Shared-Sender Safeguards:** Meta dynamically scores every WhatsApp sender (`Green` / `Yellow` / `Red`) based on user blocks, spam reports, and engagement. Messages to invalid, blocked, or offline numbers may fail delivery (subject to Gate 2 automated webhook wallet reversal). Merchants on **Starter** shared sender remain protected by Section 1.6's Month-2+ degraded own-number override (`>10%` failure for `48+` hours → `₹499.00/mo` or locked GST override until `<2%` failure for `7` consecutive days, plus 30-day advance written notice + explicit opt-in before returning or upgrading) and Section 3.3's **100% zero-fee refund** upon a permanent shared-sender ban.
5. **Own Meta-Verified Number Prerequisites (Growth / Pro / Override):** Connecting a dedicated number requires completing **Meta Business KYC**, supplying a **clean phone number unlinked from existing WhatsApp/WhatsApp Business apps**, an estimated **1–5 business day approval window**, and acceptance of **Meta rejection risk**. Merchants retain **full ownership and exit portability** of their connected WABA and phone number.
6. **Prospective Meta Rate-Change Pass-Through:** If Meta increases its published India conversation/message tariffs or modifies foreign-exchange billing, TableBack reserves the right to pass through rate changes **prospectively only** on future wallet top-ups or billing cycles, strictly upon **14–30 days' advance written notice** to Merchants, accompanied by the Merchant's unconditional right to cancel or drop to the **₹0.00/mo Free Survival Tier** prior to the effective date. **Already-purchased prepaid wallet credits retain their locked message counts.**
7. **WhatsApp Channel vs. Group Privacy Caveat:** WhatsApp Channels hide follower phone numbers from other followers, though Meta notes that phone numbers may still surface in existing **mutual-contact** contexts. WhatsApp Groups and Community announcement groups (`chat.whatsapp.com/...`) expose participant phone numbers to admins or other members.
8. **Acceptable Use:** Merchants must strictly obey Meta's Commerce Policy and Business Messaging Policy (zero hate speech, gambling, counterfeit goods, phishing, unlicensed pharmaceuticals, adult content, or unsolicited bulk messaging). TableBack may immediately suspend any sender account generating abnormal block/spam rates to protect platform health.

---

## Section 7: Contact Us & Grievance Officer Template (`/contact-us`)

*(IT Rules 2021, Consumer Protection (E-Commerce) Rules 2020 Rule 4, DPDP Act 2023 §13 & DPDP Rules 2025, and Razorpay KYC Ready — Must be live, publicly accessible, and non-login-gated over HTTPS before Gate 3 completion.)*

### About TableBack
**TableBack** (operated by `[LEGAL_ENTITY_NAME]`) provides browser-first loyalty passes, QR check-in systems, Counter Mode web tools, and DPDP-compliant WhatsApp retention automation for independent Indian retail, food & beverage, sweets & snacks, salon, corner-store, and fitness businesses.

### Registered Corporate Details
- **Legal Entity Name:** `[LEGAL_ENTITY_NAME]`  
- **CIN / LLPIN:** `[CIN/LLPIN]`  
- **GSTIN:** `[GSTIN]` *(applicable upon GST registration pursuant to Gate 3 CA RCM/GST certification)*  
- **Registered Physical Office Address:** `[REGISTERED_ADDRESS]`  

### Customer & Merchant Support
- **Support Email:** `[SUPPORT_EMAIL]`  
- **Support Telephone:** `[SUPPORT_PHONE]`  
- **Working Hours:** Monday to Saturday, 10:00 AM to 6:30 PM IST (excluding national and notified public holidays)  
- **Typical Response Time:** Within 1 business day (billing & Layer 1 refund requests initiated within **24 business hours**; bank/UPI settlement in **5–7 business days**)

### Statutory Grievance Officer (IT Rules 2021, E-Commerce Rules 2020 & DPDP Act 2023 §13)
In accordance with the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, Consumer Protection (E-Commerce) Rules, 2020, and Section 13 of the Digital Personal Data Protection Act, 2023, the designated Grievance Officer is:

- **Name & Designation:** `[GRIEVANCE_OFFICER_NAME]`, Grievance Officer & Data Protection Contact  
- **Email:** `[GRIEVANCE_OFFICER_EMAIL]`  
- **Telephone:** `[GRIEVANCE_OFFICER_PHONE]`  
- **Postal Address:** Attn: Grievance Officer, `[LEGAL_ENTITY_NAME]`, `[REGISTERED_ADDRESS]`  

### Statutory Grievance Redressal SLA
1. **Acknowledgement:** Within **48 hours** of receiving a written grievance or authenticated `/p/:slug/data-request` ticket (issuing a unique Ticket ID).  
2. **Final Resolution:** Within **30 calendar days** from the date of receipt (and within 15 days for statutory takedown/unlawful-content complaints where required under the IT Rules, 2021).  
3. **Personal Data Breach Desk (Urgent — DPDP Rules 2025 Rule 7):** Merchants reporting suspected unauthorized access or data exposure should email `[GRIEVANCE_OFFICER_EMAIL]` with subject line **"URGENT — DATA BREACH REPORT"**. TableBack operates a **24-hour notification SLA** to support the Merchant's **72-hour DPB reporting duty**.

### Escalation Rights
If you are dissatisfied with the Grievance Officer's resolution or receive no response within 30 days:
- **Personal Data & Privacy Complaints:** You may file a complaint with the **Data Protection Board of India (DPB)** once operationalized under the DPDP Act, 2023.  
- **Consumer Protection Complaints:** You may contact the **National Consumer Helpline (NCH)** by dialing **1915** or submitting via the official NCH portal, or approach the appropriate Consumer Disputes Redressal Commission under the Consumer Protection Act, 2019.

---

## Section 8: CCPA Dark-Patterns Guidelines 2023 Compliance Checklist (All 13 Patterns) & Pre-UPI Gate 3 Launch Verification List

### 8.1 Audit of All 13 Statutory Dark Patterns (CCPA Guidelines, 2023 — Annexure 1)

| # | Dark Pattern (CCPA 2023) | V4.3 Design & Legal Control | Surface Audited | Status (Pre-Launch Staging) |
|---|---|---|---|---|
| **1** | **False Urgency** | Zero fake countdown timers, zero fake "only 2 slots left" popups, zero artificial Day-15 shutdown threats. Permanent ₹0 Survival Mode stays live indefinitely; 14-day pilot quietly drops to ₹0 on Day 15. | Owner Pricing, Pilot Card, Guest Pass Stage 1 & 3 | Spec Locked — Gate 1 QA |
| **2** | **Basket Sneaking** | Zero pre-selected wallet packs, zero auto-added OTP bundles, zero hidden setup fees (`SETUP_FEE_INR = 0`). Optional OTP (`otpMode = 'off'` default) and wallet top-ups require explicit standalone Merchant checkout action. | Checkout, Wallet, Pricing | Spec Locked — Gate 1 QA |
| **3** | **Confirm Shaming** | Neutral, dignified opt-out and skip labels: `"Skip"`, `"Chhodo"`, `"Keep pass"`, `"Drop to ₹0 anytime"`, `"Upgrade only from spare profit — never rent money"`. Zero guilt-tripping language anywhere in guest or owner flows. | Stage 1/3 Guest Pass, Survival Card, Unsubscribe | Spec Locked — Gate 1 QA |
| **4** | **Forced Action** | `marketingOptIn` initializes **STRICTLY UNCHECKED (`false`)**; pass issues cleanly even when unticked. `requireWaJoin` is **deleted and forced `false` server-side**. Optional WhatsApp Channel/Group card appears **Stage 3 only**. `requirePhoneOtp = false` default. Birthday is optional Stage 3 only. | Stage 1/3 `CustomerPassPage.tsx`, `public.ts` | Spec Locked — Gate 1 Merge |
| **5** | **Subscription Trap** | **Zero AutoPay, zero UPI mandates, zero saved cards.** Manual month-by-month UPI only — failing to renew drops cleanly to ₹0 Free Survival with 1-click CSV export intact. 1-tap `POST /logout` and `POST`-only `/p/:slug/unsubscribe` match the ease of signup. | Billing, Unsubscribe, Account Settings | Spec Locked — Gate 3 Live |
| **6** | **Interface Interference** | Single compact `56px` header (`40px` logo + untruncated `{shopName}` + `🌐 हिन्दी ▾` / `🌐 EN ▾`), `15px–16px` font floor, **`>=48px` uniform tap targets** across all controls (incl. Privacy drawer trigger & 3×4 birthday Month grid), `15.6:1`/`10.2:1` WCAG AA/AAA contrast, normal-flow Claim CTA (not sticky over checkboxes), `"FREE"` offers paired at equal hierarchy with `offerMinBill > 0`, and honest amber warning for WhatsApp Groups. | `CustomerPassPage.tsx`, `CashierPage.tsx`, Offer Editor | Spec Locked — Gate 1 Playwright/axe-core |
| **7** | **Bait and Switch** | Standee, Stage 1 offer bar, Stage 3 live pass, and `780×1180` pass photo canvas display **100% identical** `offerTitle`, `offerMinBill`, `validDays`, structured chips, and `offerFinePrint`. Deleted misleading `"Number verified!"` regex bubble (shows `"Valid 10-digit format"`). Removed fake `"Joined"` sparkles (uses honest `"Opened in WhatsApp — tap to rejoin"`). | Standee, Stage 1/3, PNG Canvas, Channel Card | Spec Locked — Gate 1 QA |
| **8** | **Drip Pricing** | Post-Gate 3 CA certification locks **one exact all-inclusive GST/unregistered price** on Line 1 of Pricing, Checkout, Invoices, and Refunds (zero dual "OR" surprises, zero hidden setup fee, zero surprise overages thanks to prepaid wallet cap). Wallet pack GST (`₹6.08` on `₹33.75` → `₹39.83`) and sole OTP/Utility rate (`₹0.35` / `₹0.413`) displayed transparently upfront. | `/pricing`, Checkout, Wallet, Pilot Scripts | Spec Locked — Gate 3 CA Lock |
| **9** | **Disguised Advertisement** | Subtle `14px` `"Powered by TableBack"` brand label clearly separates platform attribution from Merchant offers. Optional WhatsApp Channel/Group cards are explicitly labeled `"Optional"`. Zero third-party ads or disguised sponsored placements on Guest passes. | Stage 3 Pass, Channel Card | Spec Locked — Gate 1 QA |
| **10** | **Nagging** | Zero repeated modal popups or blocking interruptions. `PeekingCardBuddy` (`showPeekingBuddy = false`) and `GuestPassRevealCeremony` (`enableRevealCeremony = false`) disabled by default; quiet `"Play reveal"` link sits below the stamp card. Optional birthday stays collapsed as a single chip on Stage 3. Post-tap Channel link never re-nags. | Stage 1/2/3 `CustomerPassPage.tsx` | Spec Locked — Gate 1 QA |
| **11** | **Trick Wording** | Plain active-locale copy — zero `"PNG"`, `"VPC"`, `"shared sender"`, or internal DB column-name jargon in guest-facing UI. Explicit `"90 days idle"` distinction (inactive **shop account**, NOT seasonal guest). Explicit `"Clear pass from this phone ≠ data erasure"` copy. Verbatim pre-GST Days 1–7 unlock toggle. `STOP` / `STOP ALL` parity across EN/Hinglish/HI. | Consent Drawer, Unsubscribe, Early-Unlock Toggle | Spec Locked — Gate 1 QA |
| **12** | **SaaS Billing** | No silent auto-renewal, no hidden seat charges, no post-paid Meta overage bills. Hard prepaid wallet cap, prospective-only Meta rate hikes requiring 14–30 days' advance written notice + cancel/drop-to-₹0 right, and Starter Month-2+ degraded override requiring 30 days' written notice + explicit opt-in before moving/returning. | Billing, Wallet, Terms §1.6–1.7 | Spec Locked — Gate 3 Live |
| **13** | **Rogue Malwares** | Zero forced APK installation (100% Chrome web pass + Counter Mode). Optional `TableBack.apk v3.0` publishes verified **SHA-256 checksum**. Strict HTTPS allowlist rejects URL shorteners, bare `/channel/`, and redirect parameters. Zero unauthenticated PII/token leaks; SHA-256 single-use recovery tokens scrubbed via `history.replaceState()`; `GET /unsubscribe` causes zero mutation. | Web Pass, APK Download, Allowlist, Auth | Spec Locked — Gate 1 QA |

---

### 8.2 Pre-UPI Launch Verification List (Gates 1, 2 & 3 — Strict Go / No-Go)

> **GO / NO-GO RULE:** TableBack MUST remain in **Pre-Launch Staging** (`₹0.00` collected, zero real-customer scans) until **every single item below is checked, evidenced, and signed off**.

#### Gate 1 — Code Merge, Security Regression Suite & Slow-4G Mobile QA (Before Any Real Guest Scan)
- [ ] Merge V4.3 changes into live `CustomerPassPage.tsx`, `CashierPage.tsx`, `/p/:slug/unsubscribe`, `/p/:slug/data-request`, `public.ts`, `cashier.ts`, and `apps/api/src/lib/guestForm.ts` (replacing live `optIn = useState(true)` / `optIn: z.literal(true)`, default OTP wall, mid-form `window.open()` / `requireWaJoin`, and legacy `/c/` assumptions).
- [ ] Run DB migrations: `global_wa_suppressions` with **composite `PRIMARY KEY (pepper_version, phone_hmac)`**, persistent SQL `rate_limits`, `is_minor_vpc`, `wa_marketing_eligible`, `staff_pin_id`, `recovery_tokens` (SHA-256 hashed), and `consent_basis` CSV audit fields.
- [ ] **Passing Security & Regression Test Logs Attached:**
  - [ ] **Rolling pepper-rotation `v1 → v2` `STOP ALL` test:** Suppression inserted under `pepper_version = 1` (`:vPrev`) **still blocks** outbound send after rotating active pepper to `pepper_version = 2` (`:vCurr`) via tuple lookup `WHERE (g.pepper_version, g.phone_hmac) IN ((:vCurr, :hmacCurr), (:vPrev, :hmacPrev))`.
  - [ ] `GET /:slug/pass/:phone` returns `401` / unmounted; `?name=` mints zero tokens.
  - [ ] Duplicate-phone `POST /api/public/:slug/signup` returns uniform neutral HTTP 200 `recovery_options` (zero PII, zero tokens, zero consent/profile overwrite).
  - [ ] `is_minor_vpc = 1` hard-blocked from all outbound Marketing SQL sends.
  - [ ] `POST /api/public/:slug/logout` clears `HttpOnly` `tb_pass_${slug}` cookie; CSRF `Origin` / `Sec-Fetch-Site` check verified.
  - [ ] `recoveryToken` single-use, SHA-256 hashed at rest, and scrubbed via `window.history.replaceState()`.
  - [ ] `GET /p/:slug/unsubscribe` performs **zero state mutation**; `POST` / RFC-8058 confirm mutates properly; `OFF → ON` preferences log fresh timestamp/version/locale.
  - [ ] `todayCollectedInr` stripped for Staff-PIN (`role === 'cashier'`) in API and UI; `phoneLast4` (`••••1234`) shown on ALL redemptions + collision disambiguation; Staff-PIN anomaly alert (`>40/hr` or `>3× 7d median`).
  - [ ] Gym 12h streak cooldown (`minHoursBetweenStreakPunches = 12`), 1-tap `+1m/+3m/+12m` expiry auto-extension, CSV import `1,000/batch` exemption from 150/day QR cap, and vertical-gated UI hiding Gym/VPC controls when `verticalType !== 'gym'`.
  - [ ] `Idempotency-Key` 24h signup dedupe; CSPRNG `crypto.getRandomValues` `deviceKey`; zero `otpCode`/honeypot in `tb_draft_${slug}`; offline cache survives `5xx`/`8000ms` timeout/`404`.
  - [ ] Strict HTTPS WhatsApp allowlist rejects bare `/channel/`, shorteners (`bit.ly`, `tinyurl`, `t.co`, `wa.link`), and redirect params.
  - [ ] CI lint script passes with **zero hardcoded single-vertical nouns** (`cafe`, `coffee`, `chai`, `mithai`, `samosa`) in shared guest/cashier/consent/unsubscribe routes.
- [ ] **Playwright + axe-core QA Evidence (`360×640` & `360×560` Android Chrome Slow 4G):**
  - [ ] Initial guest pass route `<120 KB` gzip, LCP `<2.2s`, `CLS = 0`.
  - [ ] Single `56px` header (`🌐 हिन्दी ▾` / `🌐 EN ▾`), zero `{shopName}` truncation; worst-case 60-char 2-line title + 2 chips + 80-char fine print with soft numeric keyboard open.
  - [ ] Every interactive control (including Privacy drawer trigger — **bumped to `min-h-[48px]`** — and 3×4 birthday Month grid) passes `>=48px` tap target and WCAG 2.2 AA contrast.
  - [ ] `780×1180` PNG canvas verified **without 10-digit guest phone number**; in-app WebView inline preview sheet with `48px` Close button; `AbortError`-silent `navigator.share`.
- [ ] Billing/product locks verified: `SETUP_FEE_INR = 0`, Selective Customer Picker + permanent 25-msg wallet pack (`₹33.75`/`₹39.83`), Days 1–7 5-msg cap + unchecked pre-GST early-unlock toggle, sole OTP/Utility rate (`₹0.35`/`₹0.413`), Free Survival `250` active passes + zero-cliff #251 archive rule, Starter L2 `+25` cr (`max 75/60d`), canonical `BILL_PRESETS` across all 5 verticals.
- [ ] Live Sweets & Namkeen demo sandbox URL published (`[30, 50, 100, 140, 250, 500]`, `phoneLast4` on all redemptions, `🌐 हिन्दी ▾` default).
- [ ] `TableBack.apk v3.0` published with verified SHA-256 checksum.

#### Gate 2 — Live Meta Messaging Cost Safety (Before Any Wallet / Automated Send)
- [ ] Verify **QR-scan receipts are OFF** (`1 QR scan = 0 credits and ₹0.00 wallet charge`).
- [ ] Verify **automated Meta webhook failed-send reversal** is live in production (with 48-hour manual backup runbook verified).
- [ ] Confirm Meta template classification monitoring and `global_wa_suppressions` tuple guard active in production worker.

#### Gate 3 — Written CA RCM/GST Certification, Entity Placeholders & 6 Live Razorpay KYC Pages (Before Accepting ₹1.00 UPI)
- [ ] **Written CA Foreign-Vendor RCM/GST Certification Signed & Archived:** Covers **CGST §24(iii) & IGST §5(3)** RCM implications for Meta Platforms Ireland Ltd, Render, and Netlify; confirms **ONE single locked GST status & fixed live price** (purging all dual "OR" staging copy from Line 1, Pricing, Checkout, Invoices, Pilot Scripts, and Refunds); confirms **ONE SAC code** (`998314`, `998315`, or `998319`); and confirms **wallet top-up GST timing** (advance receipt voucher vs. tax invoice) + CGST §34(2) Credit Note workflow.
- [ ] **All Entity & Grievance Officer Placeholders Replaced:** Exact matching `[LEGAL_ENTITY_NAME]`, `[CIN/LLPIN]`, `[GSTIN]` (if applicable), `[REGISTERED_ADDRESS]`, `[SUPPORT_EMAIL]`, `[SUPPORT_PHONE]`, working hours, `[GRIEVANCE_OFFICER_NAME]`, `[GRIEVANCE_OFFICER_EMAIL]`, and `[GRIEVANCE_OFFICER_PHONE]` populated identically across all 6 pages and Razorpay KYC portal.
- [ ] **6 Non-Login-Gated Public HTTPS Pages Live & Crawl-Verified:** `/contact-us`, `/terms`, `/privacy-policy`, `/refund-cancellation-policy`, `/digital-delivery-policy`, and `/pricing` return HTTP `200 OK` publicly with zero login wall.
- [ ] **Remove Pre-Launch Staging Banner** strictly after all Gate 1, Gate 2, and Gate 3 checkboxes above pass sign-off, and record Go-Live timestamp in the compliance archive.
- [ ] **Razorpay Live Mode KYC Approval Received** with confirmed manual UPI checkout (zero AutoPay mandate enabled).

---
*End of TableBack V4.3 Razorpay-KYC & India Legal Compliance Pack.*
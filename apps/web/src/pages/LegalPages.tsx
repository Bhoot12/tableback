import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail, MapPin, ShieldCheck, AlertCircle } from 'lucide-react';
import { TableBackMark } from './landing/LandingSections';
import { apiFetch, ApiError } from '../lib/api';

const LegalShell: React.FC<{
  title: string;
  subtitle: string;
  updatedAt?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, updatedAt = 'December 2026', children }) => (
  <div className="min-h-screen bg-[#F7F8F6] text-[#0D241C]">
    <header className="sticky top-0 z-20 border-b border-[#D7DDD5] bg-[#F7F8F6]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-3.5">
        <Link to="/" aria-label="TableBack home">
          <TableBackMark size="sm" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D241C] transition hover:text-[#D94F2A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
      </div>
    </header>

    <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
      <div className="rounded-2xl border border-[#D7DDD5] bg-white p-6 shadow-[0_14px_36px_-26px_rgba(13,36,28,0.16)] sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#465850]">
          TableBack Legal &amp; Compliance · Effective {updatedAt}
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-extrabold leading-tight text-[#0D241C] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#465850]">{subtitle}</p>
        <hr className="my-8 border-[#D7DDD5]" />
        <div className="space-y-6 text-[15px] leading-relaxed text-[#2F4139]">{children}</div>
      </div>

      <nav
        aria-label="Legal navigation"
        className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#465850]"
      >
        <Link to="/terms" className="hover:text-[#0D241C] hover:underline">Terms &amp; Conditions</Link>
        <Link to="/privacy-policy" className="hover:text-[#0D241C] hover:underline">Privacy Policy</Link>
        <Link to="/refund-cancellation-policy" className="hover:text-[#0D241C] hover:underline">Refund &amp; Cancellation</Link>
        <Link to="/digital-delivery-policy" className="hover:text-[#0D241C] hover:underline">Digital Delivery</Link>
        <Link to="/contact-us" className="hover:text-[#0D241C] hover:underline">Contact &amp; Grievance</Link>
      </nav>
    </main>
  </div>
);

const Section: React.FC<{ heading: string; children: React.ReactNode }> = ({ heading, children }) => (
  <section className="space-y-2.5">
    <h2 className="text-lg font-bold text-[#0D241C]">{heading}</h2>
    {children}
  </section>
);

export const TermsPage: React.FC = () => (
  <LegalShell
    title="Terms & Conditions"
    subtitle="Plain-English terms governing TableBack merchant subscriptions, ₹0 Survival Tier, 14-day ₹0 Counter Pilot, Prepaid WhatsApp Wallet, and acceptable use in India."
  >
    <Section heading="1. Parties & Scope">
      <p>
        These Terms &amp; Conditions govern access to the TableBack software platform operated by{' '}
        <strong>[LEGAL_ENTITY_NAME]</strong> (CIN/LLPIN: [CIN_OR_LLPIN], Registered Office:{' '}
        [REGISTERED_ADDRESS]). TableBack serves walk-in Indian local businesses including cafes,
        sweets &amp; snacks shops, gyms, fitness studios, salons, spas, boutiques, restaurants, and
        corner stores.
      </p>
    </Section>
    <Section heading="2. Pricing, ₹0 Setup Fee & Manual Prepaid Billing">
      <ul className="list-disc space-y-1.5 pl-5">
        <li><strong>₹0 Survival Tier:</strong> ₹0/month for up to 250 active digital passes &amp; stamp cards, Chrome Web Counter Mode, and WhatsApp Channel/Community join links. No card or AutoPay required.</li>
        <li><strong>14-Day ₹0 Live Counter Pilot:</strong> Test TableBack on your live counter at ₹0 to TableBack before choosing any paid plan (strictly capped automated demo sends).</li>
        <li><strong>Starter:</strong> ₹499/month + <strong>₹0 setup fee</strong>. Includes unlimited QR scans, ₹0 browser passes, Counter Mode (web + Android APK), free WhatsApp Channel growth (₹0/msg under Meta&rsquo;s current policy), and 50 automated Birthday/Win-back credits/month.</li>
        <li><strong>Growth:</strong> ₹999/month + <strong>₹0 setup fee</strong>. Everything in Starter plus own Meta-verified number, 100 automated credits/month, Selective Customer Picker, and VIP analytics.</li>
        <li><strong>Pro:</strong> ₹1,999/month + <strong>₹0 setup fee</strong>. Everything in Growth plus multi-counter/staff analytics and 250 automated credits/month.</li>
        <li><strong>No Auto-Debit Trap:</strong> Plans are prepaid month-by-month via manual Razorpay/UPI. You are never auto-debited and may stop anytime while exporting your earned customer list (CSV).</li>
        <li><strong>GST Disclosure:</strong> Applicable GST (if registered under [GSTIN]) is displayed clearly as one single final line at checkout before payment.</li>
      </ul>
    </Section>
    <Section heading="3. Prepaid WhatsApp Wallet & Direct Meta Billing">
      <p>
        QR pass scans deliver instant ₹0 browser passes and do <strong>not</strong> deduct WhatsApp
        credits. Bulk campaigns and extra sends use either (a) your own Meta payment method via
        Embedded Signup (Direct Meta Billing), or (b) TableBack&rsquo;s Prepaid WhatsApp Wallet at{' '}
        <strong>₹1.35/marketing message</strong> (including the 25-msg VIP Test Pack at ₹33.75 base).
        Wallet credits do not expire while your account remains active and pause strictly at zero
        balance with zero surprise overage invoices.
      </p>
    </Section>
    <Section heading="4. Meta WhatsApp Rules & Shared-Sender Safeguards">
      <p>
        Merchants must only message opted-in guests using Meta-approved templates. TableBack enforces
        hard monthly caps, hourly burst limits, and instant <code>STOP</code> / <code>STOP ALL</code>{' '}
        suppression. If a Starter tenant&rsquo;s shared sender remains degraded into Month 2 due to
        platform issues outside the merchant&rsquo;s control, TableBack extends affected unused
        automated credits or credits the next billing cycle proportionally.
      </p>
    </Section>
    <Section heading="5. Data Ownership, DPDP Indemnity & Liability">
      <p>
        You own your merchant customer list and may export it anytime in CSV format. Under the DPDP
        Act, 2023, the Merchant acts as the Data Fiduciary and TableBack acts as the Data Processor.
        TableBack provides uncapped indemnity for third-party claims or statutory penalties directly
        caused by TableBack&rsquo;s own willful misconduct or breach of its Data Processor obligations
        (including on the ₹0 Survival Tier).
      </p>
    </Section>
    <Section heading="6. Governing Law">
      <p>
        These Terms are governed by the laws of India, subject to the jurisdiction of the courts in{' '}
        [CITY_STATE_JURISDICTION].
      </p>
    </Section>
  </LegalShell>
);

export const PrivacyPolicyPage: React.FC = () => (
  <LegalShell
    title="Privacy Policy (DPDP Act, 2023)"
    subtitle="How TableBack collects, protects, processes, and deletes merchant and guest personal data in compliance with India's Digital Personal Data Protection Act, 2023."
  >
    <Section heading="1. Data Fiduciary vs. Data Processor">
      <p>
        When a guest scans a QR standee at a participating shop, cafe, gym, salon, or studio, that
        merchant is the <strong>Data Fiduciary</strong> deciding why the data is collected, and
        TableBack (<strong>[LEGAL_ENTITY_NAME]</strong>) acts strictly as the{' '}
        <strong>Data Processor</strong> operating on the merchant&rsquo;s instructions.
      </p>
    </Section>
    <Section heading="2. Minimal Data Collected & Purpose Limitation">
      <ul className="list-disc space-y-1.5 pl-5">
        <li><strong>Pass Issuance (Transactional):</strong> Mobile number (and optional first name) strictly to generate and look up your digital reward pass and stamp card.</li>
        <li><strong>Promotional WhatsApp (Optional &amp; Unbundled):</strong> Promotional offers, birthday wishes, and win-back invites are sent <em>only</em> if you actively tick the separate, unticked-by-default marketing consent box.</li>
        <li><strong>Optional Birthday:</strong> Added voluntarily on the post-pass screen solely for birthday perks.</li>
        <li><strong>Zero Sale of Data:</strong> TableBack never sells, rents, or shares customer mobile numbers across competing merchants.</li>
      </ul>
    </Section>
    <Section heading="3. WhatsApp Channel vs. Group Privacy">
      <p>
        TableBack recommends merchants use a <strong>WhatsApp Channel</strong>, where follower phone
        numbers remain hidden from other members. If a merchant links a WhatsApp Group, TableBack
        clearly warns guests before opening WhatsApp because group members may view participant
        phone numbers. Joining any link is optional and happens only after your pass is unlocked.
      </p>
    </Section>
    <Section heading="4. Global STOP ALL Suppression & Security">
      <p>
        Global opt-out records (<code>STOP ALL</code>) are stored solely as versioned HMAC-SHA256
        cryptographic digests keyed by <code>(pepper_version, phone_hmac)</code> so rolling secret
        rotations never drop an opt-out while avoiding raw plaintext storage. Data in transit is
        encrypted over TLS/HTTPS.
      </p>
    </Section>
    <Section heading="5. Your Rights (Access, Correction, Erasure & Withdrawal)">
      <p>
        Guests may withdraw marketing consent anytime via 1-tap Unsubscribe on their pass, replying{' '}
        <code>STOP</code> or <code>STOP ALL</code> on WhatsApp, or submitting a request via the
        merchant&rsquo;s <code>/p/:slug/data-request</code> page or our Grievance Officer at{' '}
        <strong>[GRIEVANCE_EMAIL]</strong>.
      </p>
    </Section>
  </LegalShell>
);

export const RefundPolicyPage: React.FC = () => (
  <LegalShell
    title="Refund, Cancellation & Guarantee Policy"
    subtitle="Transparent, Razorpay-compliant rules for plan cancellations, 7-Day Clean Exit, 30-Day Total-Flop Shield, 90-day pause freeze, and Prepaid WhatsApp Wallet balances."
  >
    <Section heading="1. Zero-Lock-In Cancellation">
      <p>
        All paid plans are manual prepaid monthly cycles with zero AutoPay mandates. You may stop
        renewing at any time without cancellation fees and retain CSV export access to your customer
        list.
      </p>
    </Section>
    <Section heading="2. Layer 1 — 7-Day Clean Exit Refund">
      <p>
        If you subscribe to a paid plan and decide within 7 calendar days that TableBack is not a
        fit, request a refund via <strong>[SUPPORT_EMAIL]</strong>. We refund your plan fee minus
        only actual consumed Meta WhatsApp message costs (capped at ₹4.75 on Starter) and
        non-refundable Razorpay payment-gateway charges (if any). Refund initiation occurs within{' '}
        <strong>24 hours</strong>, with Razorpay bank settlement in <strong>5–7 business days</strong>.
        GST-registered invoices receive a compliant CGST §34 Credit Note.
      </p>
    </Section>
    <Section heading="3. Layer 2 — 30-Day Total-Flop Shield">
      <p>
        If you activate a QR standee and record fewer than 2 coded win-back or birthday redemptions
        in Month 1 (daily regular stamp punches excluded), TableBack grants a free Month 2 of SaaS
        access including Continuity Auto-Credits so you can keep testing with zero extra SaaS rent.
      </p>
    </Section>
    <Section heading="4. Failed WhatsApp Delivery Reversals">
      <p>
        When Meta returns a <code>FAILED</code> delivery webhook for a dispatched WhatsApp message,
        TableBack automatically reverses the deducted credit back to your balance (idempotently —
        never double-charged).
      </p>
    </Section>
    <Section heading="5. Prepaid WhatsApp Wallet & 90-Day Pause">
      <p>
        Unused Prepaid WhatsApp Wallet credits do not expire while your account is active. You may
        pause your shop for up to <strong>90 days</strong> (monsoon, renovation, or seasonal closure)
        at ₹0 fee while freezing 100% of your unused wallet balance. On permanent account closure,
        verified unused wallet principal (net of actual consumed sends and non-refundable gateway
        fees) is refunded within 5–7 business days.
      </p>
    </Section>
  </LegalShell>
);

export const DigitalDeliveryPolicyPage: React.FC = () => (
  <LegalShell
    title="Digital Delivery Policy"
    subtitle="How TableBack software access, QR standee assets, and Prepaid WhatsApp Wallet credits are delivered immediately after checkout."
  >
    <Section heading="1. Zero Physical Shipping">
      <p>
        TableBack is a 100% cloud software service (SaaS). No physical goods are shipped.
      </p>
    </Section>
    <Section heading="2. Instant Activation Timelines">
      <ul className="list-disc space-y-1.5 pl-5">
        <li><strong>Merchant Account &amp; QR Standee PDF:</strong> Delivered immediately inside your dashboard upon signup (under 60 seconds).</li>
        <li><strong>Paid Plan Activation:</strong> Instant upon successful Razorpay/UPI payment confirmation (manual UTR submissions verified within 4 working hours).</li>
        <li><strong>Prepaid WhatsApp Wallet Credits:</strong> Credited atomically upon payment verification with full credit-ledger audit trail.</li>
        <li><strong>Android Counter APK:</strong> Available for instant direct download from the website. Chrome Web Counter Mode works immediately without any install.</li>
      </ul>
    </Section>
    <Section heading="3. Delivery Support">
      <p>
        If credits or plan activation do not reflect within 15 minutes of a successful Razorpay/UPI
        payment, email <strong>[SUPPORT_EMAIL]</strong> with your Invoice ID or UTR number.
      </p>
    </Section>
  </LegalShell>
);

export const ContactUsPage: React.FC = () => (
  <LegalShell
    title="Contact Us & Grievance Officer"
    subtitle="Official merchant support, Razorpay KYC contact details, and DPDP Act / IT Rules Grievance Redressal Desk."
  >
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="rounded-xl border border-[#D7DDD5] bg-[#F7F8F6] p-5">
        <p className="flex items-center gap-2 text-sm font-bold text-[#0D241C]">
          <Mail className="h-4 w-4 text-[#D94F2A]" />
          Merchant Support
        </p>
        <p className="mt-2 text-sm text-[#465850]">Email: [SUPPORT_EMAIL]</p>
        <p className="mt-1 text-sm text-[#465850]">WhatsApp / Phone: [SUPPORT_PHONE]</p>
        <p className="mt-1 text-sm text-[#465850]">Hours: Mon–Sat, 10:00 AM – 7:00 PM IST</p>
      </div>
      <div className="rounded-xl border border-[#D7DDD5] bg-[#F7F8F6] p-5">
        <p className="flex items-center gap-2 text-sm font-bold text-[#0D241C]">
          <ShieldCheck className="h-4 w-4 text-[#146C43]" />
          Grievance Officer (DPDP / IT Rules)
        </p>
        <p className="mt-2 text-sm text-[#465850]">Name: [GRIEVANCE_OFFICER_NAME]</p>
        <p className="mt-1 text-sm text-[#465850]">Email: [GRIEVANCE_EMAIL]</p>
        <p className="mt-1 text-sm text-[#465850]">SLA: 48-hour acknowledgement · 30-day resolution</p>
      </div>
    </div>
    <Section heading="Registered Business Address">
      <p className="flex items-start gap-2 text-sm text-[#465850]">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D94F2A]" />
        <span>
          <strong>[LEGAL_ENTITY_NAME]</strong> · CIN/LLPIN: [CIN_OR_LLPIN] · GSTIN: [GSTIN_OR_UNREGISTERED]
          <br />
          [REGISTERED_ADDRESS], India
        </span>
      </p>
    </Section>
  </LegalShell>
);

export const DataRequestPage: React.FC = () => {
  const { slug = '' } = useParams();
  const [phone, setPhone] = useState('');
  const [requestType, setRequestType] = useState<'erasure' | 'correction' | 'access' | 'withdraw_consent'>('erasure');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setDoneMsg('');
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setErrMsg('Enter your valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string; requestId: string }>(
        `/api/public/${encodeURIComponent(slug)}/data-request`,
        {
          method: 'POST',
          body: JSON.stringify({ phone: digits, requestType, note: note.trim() }),
        }
      );
      setDoneMsg(`${res.message} (Ref: ${res.requestId})`);
      setPhone('');
      setNote('');
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Could not submit your request right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <LegalShell
      title="Your Data & Privacy Request"
      subtitle="Exercise your rights under India's Digital Personal Data Protection (DPDP) Act, 2023 — pause offers, access, correct, or request deletion of your pass record."
    >
      {doneMsg ? (
        <div className="flex items-start gap-3 rounded-xl border border-[#146C43]/30 bg-[#E8F6EE] p-4 text-sm text-[#146C43]">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{doneMsg}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-[#C62828]/25 bg-[#FEECEC] p-3 text-sm text-[#C62828]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errMsg}</span>
            </div>
          )}
          <div>
            <label htmlFor="dr-phone" className="mb-1.5 block text-sm font-medium text-[#0D241C]">
              Registered 10-digit mobile number
            </label>
            <input
              id="dr-phone"
              type="tel"
              inputMode="numeric"
              className="tb-input min-h-[48px] text-[15px]"
              placeholder="e.g. 9820123456"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              required
            />
          </div>
          <div>
            <label htmlFor="dr-type" className="mb-1.5 block text-sm font-medium text-[#0D241C]">
              Request type
            </label>
            <select
              id="dr-type"
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as typeof requestType)}
              className="tb-input min-h-[48px] text-[15px]"
            >
              <option value="erasure">Delete my data &amp; stop all messages</option>
              <option value="withdraw_consent">Withdraw WhatsApp offer consent only</option>
              <option value="correction">Correct my name or birthday</option>
              <option value="access">Request copy of my stored pass data</option>
            </select>
          </div>
          <div>
            <label htmlFor="dr-note" className="mb-1.5 block text-sm font-medium text-[#0D241C]">
              Note <span className="font-normal text-[#465850]">(optional)</span>
            </label>
            <textarea
              id="dr-note"
              rows={3}
              maxLength={400}
              className="tb-input text-[15px]"
              placeholder="Any details to help us process your request..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="home-btn-spruce min-h-[48px] w-full px-5 py-3 text-[15px] font-semibold"
          >
            {busy ? 'Submitting request…' : 'Submit privacy request'}
          </button>
        </form>
      )}
    </LegalShell>
  );
};

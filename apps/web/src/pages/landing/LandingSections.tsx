import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Play } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { CuteCrewPullAnimation } from '../../components/CuteCrewPullAnimation';

interface SignupProps {
  onSignup: () => void;
}

interface CtaProps {
  onSignup: () => void;
  onLogin: () => void;
}

interface FooterProps {
  onLoginOwner: () => void;
  onLoginCashier: () => void;
}

export const HeroSection: React.FC<SignupProps> = ({ onSignup }) => (
  <section
    id="product"
    aria-labelledby="hero-heading"
    className="relative scroll-mt-20 overflow-hidden bg-[#171412] text-[#FAF7F2]"
  >
    {/* Full-bleed custom sunlit Indian specialty cafe photograph */}
    <img
      src="/images/hero-cafe-bg.jpg"
      alt="Sunlit modern Indian specialty cafe interior with terrazzo espresso bar, arched windows, and guests at warm teak tables"
      fetchPriority="high"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
    />
    {/* Architectural dark scrim (explicit RGBA for guaranteed AAA legibility on desktop & mobile) */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 lg:hidden"
      style={{
        background:
          'linear-gradient(180deg, rgba(16,13,11,0.82) 0%, rgba(16,13,11,0.72) 55%, rgba(16,13,11,0.86) 100%)',
      }}
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden lg:block"
      style={{
        background:
          'linear-gradient(95deg, rgba(16,13,11,0.90) 0%, rgba(16,13,11,0.76) 46%, rgba(16,13,11,0.28) 100%)',
      }}
    />

    <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-14 sm:px-8 lg:pb-24 lg:pt-20">
      <div className="grid grid-cols-1 items-end gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Left Editorial Headline Block */}
        <div className="lg:col-span-7">
          <p className="text-sm font-medium text-[#E5C687]">
            QR loyalty and WhatsApp retention for Indian cafes
          </p>

          <h1
            id="hero-heading"
            className="font-display mt-4 text-4xl font-medium leading-[1.04] tracking-tight text-[#FAF7F2] sm:text-5xl lg:text-[62px]"
          >
            Guests pay on UPI and walk out. Bring them back.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#E2D9CE] sm:text-[17px]">
            Put a branded QR standee on your tables or billing counter. Guests unlock a browser reward pass in 20 seconds, baristas redeem it in 3 seconds, and TableBack handles stamp cards, birthdays, and slow-week WhatsApp nudges from ₹500 a month.
          </p>

          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onSignup}
              className="tb-btn-primary inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 text-sm sm:text-[15px]"
            >
              Set up your cafe
              <ArrowRight className="h-4 w-4" strokeWidth={1.85} />
            </button>
            <a
              href="#walkthrough"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#FAF7F2]/30 bg-[#14110F]/45 px-5 py-3.5 text-sm font-medium text-[#FAF7F2] backdrop-blur-sm transition hover:border-[#E5C687] hover:bg-[#14110F]/70"
            >
              <Play className="h-3.5 w-3.5 fill-current text-[#E5C687]" strokeWidth={1.75} />
              Watch 48-second film
            </a>
          </div>

          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2 border-t border-[#FAF7F2]/15 pt-5 text-xs text-[#D5CBC0]">
            <span>No app download for guests</span>
            <span>Works with Petpooja, Posist, or any register</span>
            <span>WhatsApp &amp; email credits bundled</span>
          </div>
        </div>

        {/* Right Grounded Live Pass Preview Card */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-[#FAF7F2]/15 bg-[#FAF7F2] p-4 text-[#1F1A17] shadow-[0_32px_80px_-24px_rgba(0,0,0,0.65)] sm:p-5">
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#E6DFD3] pb-2.5">
              <div>
                <p className="text-xs font-semibold text-[#1F1A17]">
                  Live guest reward pass
                </p>
                <p className="text-[11px] text-[#6B6056]">
                  Opens in the phone browser after scanning a table QR
                </p>
              </div>
              <Link
                to="/preview-animation"
                className="shrink-0 text-[11px] font-semibold text-[#966F2F] underline underline-offset-2 hover:text-[#1F1A17]"
              >
                Full preview
              </Link>
            </div>
            <CuteCrewPullAnimation
              cafeName="Your Cafe"
              offerLabel="20% OFF"
              stampStatus="READY"
              codePreview="TBK-204"
              compact
              autoLoop
            />
          </div>
        </div>
      </div>
    </div>
  </section>
);

export const LANDING_FAQS = [
  {
    q: 'Do my guests have to download an app to use the stamp card?',
    a: 'No. They point their regular phone camera at your table or counter QR code and get their reward pass inside Chrome or Safari in roughly 20 seconds.',
  },
  {
    q: 'Do I need to apply for a Meta WhatsApp Business API or Brevo account?',
    a: 'No. TableBack bundles official WhatsApp and Brevo email credits directly inside your flat monthly plan. You never touch API keys or receive separate per-message invoices.',
  },
  {
    q: 'Will this work if I already use Petpooja, Posist, SlickPOS, or a simple bill book?',
    a: 'Yes. TableBack runs independently alongside any POS or manual billing counter. Staff scan the guest pass in Counter Mode in 3 seconds and apply the discount on your billing screen.',
  },
  {
    q: 'How do you keep counter staff away from my revenue data and customer numbers?',
    a: 'During signup you create two separate PINs. Your Owner PIN unlocks analytics, guest exports, campaigns, and billing. Your Staff PIN opens only Counter Mode for verifying passes and adding stamps.',
  },
  {
    q: 'What kind of welcome rewards and stamp cards can I run?',
    a: 'You can offer a percentage off the bill, a flat ₹ discount, or a free menu item on the first scan, plus an optional digital punch card such as buy 5 coffees and get the 6th free.',
  },
  {
    q: 'How do birthday and quiet-guest reminders work?',
    a: 'Guests pick their birthday day and month when claiming their first pass. TableBack sends a birthday invite 7 days before and on the morning itself, and lets you nudge guests who have not returned in 30 days.',
  },
  {
    q: 'How is TableBack priced and how do I pay?',
    a: 'Plans are flat monthly prepaid via Razorpay or UPI: Starter is ₹500/month, Growth is ₹1,000/month, and Pro is ₹2,000/month. There is no annual lock-in.',
  },
  {
    q: 'Can I see which tables bring in the most scans?',
    a: 'Yes. You can generate individual QR codes for each table, counter tent, or takeaway bag insert and see your highest-scanning spots inside the owner overview.',
  },
  {
    q: 'What if a guest wants to stop getting WhatsApp or email offers?',
    a: 'Guests can reply STOP on WhatsApp or tap unsubscribe on any pass or email. TableBack immediately suppresses them from future broadcasts.',
  },
  {
    q: 'Is there an Android app for the billing desk, and what about Indian DLT SMS?',
    a: 'Yes. You can download the TableBack Android counter APK right from this page. Starter, Growth, and Pro plans focus on WhatsApp and email by default, with Indian DLT SMS available as an optional add-on.',
  },
];

export const FaqSection: React.FC<SignupProps> = ({ onSignup }) => (
  <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20 bg-[#FAF7F2]">
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <h2
              id="faq-heading"
              className="font-display text-3xl font-medium tracking-tight text-[#1F1A17] sm:text-4xl"
            >
              Common questions.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5E544B]">
              Plain answers on setup, POS compatibility, WhatsApp credits, and billing.
            </p>
            <button
              type="button"
              onClick={onSignup}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F1A17] underline decoration-[#B58A42] decoration-2 underline-offset-4 transition hover:text-[#966F2F]"
            >
              Create your cafe account
              <ArrowRight className="h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="divide-y divide-[#1F1A17]/12 border-y border-[#1F1A17]/12">
            {LANDING_FAQS.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 text-left text-[15px] font-semibold text-[#1F1A17] transition hover:text-[#966F2F]">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#8A7B6D] transition-transform duration-200 group-open:rotate-180"
                    strokeWidth={2}
                  />
                </summary>
                <div className="pb-5 pr-8 text-[15px] leading-relaxed text-[#5E544B]">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </div>
  </section>
);

export const FinalCtaSection: React.FC<CtaProps> = ({ onSignup, onLogin }) => (
  <section aria-labelledby="cta-heading" className="relative overflow-hidden bg-[#171412] text-[#FAF7F2]">
    <img
      src="/images/scene-cafe-evening.jpg"
      alt="Lively modern Indian cafe in the evening with warm brass pendant lights and regulars sharing coffee and pastries"
      loading="lazy"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'linear-gradient(95deg, rgba(16,13,11,0.92) 0%, rgba(16,13,11,0.78) 52%, rgba(16,13,11,0.42) 100%)',
      }}
    />

    <div className="relative mx-auto max-w-6xl px-6 py-24 sm:px-8 lg:py-32">
      <div className="max-w-2xl">
        <h2
          id="cta-heading"
          className="font-display text-3xl font-medium leading-[1.08] tracking-tight text-[#FAF7F2] sm:text-5xl"
        >
          Put standees on your tables before tomorrow&rsquo;s rush.
        </h2>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-[#E2D9CE]">
          Create your cafe account in a few minutes, download print-ready table QR cards, and keep first-time guests coming back from ₹500 a month.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onSignup}
            className="tb-btn-primary inline-flex items-center justify-center gap-2 rounded-lg px-7 py-3.5 text-sm sm:text-[15px]"
          >
            Set up your cafe
            <ArrowRight className="h-4 w-4" strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="inline-flex items-center justify-center rounded-lg border border-[#FAF7F2]/30 bg-[#14110F]/50 px-7 py-3.5 text-sm font-medium text-[#FAF7F2] backdrop-blur-sm transition hover:border-[#E5C687] hover:bg-[#14110F]/75 sm:text-[15px]"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  </section>
);

export const LandingFooter: React.FC<FooterProps> = ({ onLoginOwner, onLoginCashier }) => (
  <footer className="border-t border-[#1F1A17]/10 bg-[#FAF7F2]">
    <div className="mx-auto max-w-6xl px-6 py-12 sm:px-8">
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
        <div className="sm:col-span-2 md:col-span-1">
          <BrandLogo size="sm" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#6B6056]">
            QR loyalty passes, digital stamp cards, and WhatsApp retention for independent cafes, bakeries, and restaurants in India.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#1F1A17]">Product</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#6B6056]">
            <li>
              <a href="#walkthrough" className="transition hover:text-[#1F1A17]">
                48-second film
              </a>
            </li>
            <li>
              <a href="#how-it-works" className="transition hover:text-[#1F1A17]">
                How it works
              </a>
            </li>
            <li>
              <a href="#product-screens" className="transition hover:text-[#1F1A17]">
                Screens &amp; APK
              </a>
            </li>
            <li>
              <a href="#compare" className="transition hover:text-[#1F1A17]">
                Compare
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#1F1A17]">Portals</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#6B6056]">
            <li>
              <button type="button" onClick={onLoginOwner} className="transition hover:text-[#1F1A17]">
                Owner sign in
              </button>
            </li>
            <li>
              <button type="button" onClick={onLoginCashier} className="transition hover:text-[#1F1A17]">
                Counter staff sign in
              </button>
            </li>
            <li>
              <Link to="/preview-animation" className="transition hover:text-[#1F1A17]">
                Live pass preview
              </Link>
            </li>
            <li>
              <a href="/TableBack.apk" download className="transition hover:text-[#1F1A17]">
                Android counter APK
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#1F1A17]">Pricing &amp; FAQ</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#6B6056]">
            <li>
              <a href="#plans" className="transition hover:text-[#1F1A17]">
                Monthly plans
              </a>
            </li>
            <li>
              <a href="#faq" className="transition hover:text-[#1F1A17]">
                Questions
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#1F1A17]/10 pt-6 text-xs text-[#6B6056] sm:flex-row sm:items-center">
        <span>&copy; {new Date().getFullYear()} TableBack &middot; Built for Indian cafes</span>
        <span>Prepaid monthly via Razorpay &amp; UPI</span>
      </div>
    </div>
  </footer>
);

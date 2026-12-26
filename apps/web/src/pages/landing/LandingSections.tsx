import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Play } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { CuteCrewPullAnimation } from '../../components/CuteCrewPullAnimation';
import { PeekingCardBuddy } from '../../components/PeekingCardBuddy';
import { HandwrittenSideNote, ScrollReveal } from './CreativeWidgets';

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
    className="relative scroll-mt-20 overflow-hidden bg-[#14110E] text-[#FBF9F5]"
  >
    {/* Full-bleed custom sunlit Indian specialty cafe photograph */}
    <img
      src="/images/hero-cafe-bg.jpg"
      alt="Sunlit modern Indian specialty cafe interior with terrazzo espresso bar, arched windows, and guests at warm teak tables"
      fetchPriority="high"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
    />
    {/* Explicit RGBA directional scrims for guaranteed AAA legibility on desktop & mobile */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 lg:hidden"
      style={{
        background:
          'linear-gradient(180deg, rgba(16,13,11,0.85) 0%, rgba(16,13,11,0.74) 55%, rgba(16,13,11,0.88) 100%)',
      }}
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden lg:block"
      style={{
        background:
          'linear-gradient(96deg, rgba(16,13,11,0.92) 0%, rgba(16,13,11,0.78) 46%, rgba(16,13,11,0.28) 100%)',
      }}
    />

    <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-12 sm:px-8 lg:pb-24 lg:pt-20">
      <div className="grid grid-cols-1 items-end gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Left Headline Block */}
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#F2B872]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#46C28A]" />
            QR loyalty &amp; WhatsApp retention for Indian cafes
          </p>

          <h1
            id="hero-heading"
            className="font-display mt-4 text-4xl font-bold leading-[1.03] tracking-tight text-white sm:text-5xl lg:text-[62px]"
          >
            Guests pay on UPI and walk out. Bring them back.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#E5DDD2] sm:text-[17px]">
            Put a branded QR standee on your tables or billing counter. Guests unlock a browser reward pass in 20 seconds, baristas redeem it in 3 seconds, and TableBack handles stamp cards, birthdays, and slow-week WhatsApp nudges from ₹500 a month.
          </p>

          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onSignup}
              className="tb-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm shadow-lg sm:text-[15px]"
            >
              Set up your cafe
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>
            <a
              href="#walkthrough"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-[#14110E]/50 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-[#F2B872] hover:bg-[#14110E]/75"
            >
              <Play className="h-3.5 w-3.5 fill-current text-[#F2B872]" strokeWidth={1.75} />
              Watch 48-second film
            </a>
          </div>

          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-2 border-t border-white/15 pt-5 text-xs font-medium text-[#DDD4C8]">
            <span>Zero app download for guests</span>
            <span>Works beside Petpooja, Posist, or any register</span>
            <span>Official Meta WhatsApp Cloud included</span>
          </div>
        </div>

        {/* Right Sculpted Gallery-Padded Live Pass Preview + Handwritten Side Note */}
        <div className="lg:col-span-5">
          <div className="mb-2 flex justify-end pr-2">
            <HandwrittenSideNote text="Tap any friend, they react!" direction="down-left" tone="light" />
          </div>
          <div className="rounded-2xl border border-white/20 bg-[#FBF9F5] p-3 text-[#14110E] shadow-[0_36px_90px_-24px_rgba(0,0,0,0.7)] sm:p-4">
            <div className="rounded-xl border border-[#E5DDD0] bg-white p-3.5 sm:p-4">
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#EFE8DC] pb-2.5">
                <div>
                  <p className="text-xs font-bold text-[#14110E]">
                    Live guest reward pass
                  </p>
                  <p className="text-[11px] text-[#5C534A]">
                    Opens in Chrome or Safari after scanning a table QR
                  </p>
                </div>
                <Link
                  to="/preview-animation"
                  className="shrink-0 rounded-full bg-[#FDF4E8] px-2.5 py-1 text-[11px] font-bold text-[#A5611E] transition hover:bg-[#C87A2B] hover:text-white"
                >
                  Studio preview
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
              <div className="mt-1 flex items-center justify-between gap-3 border-t border-dashed border-[#DFD5C7] pt-3">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={`h-2.5 w-6 rounded-full ${
                        n <= 3 ? 'bg-[#C87A2B]' : 'bg-[#EFE8DC]'
                      }`}
                    />
                  ))}
                  <span className="tabular-nums ml-1 text-[11px] font-semibold text-[#5C534A]">
                    3/5 stamps
                  </span>
                </div>
                <span className="font-mono text-[11px] font-bold text-[#1B5E43]">
                  TBK-204 &middot; ACTIVE
                </span>
              </div>
            </div>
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
    reaction: 'No app needed!',
  },
  {
    q: 'Do I need to pay Meta separately or manage API keys?',
    a: 'No. TableBack runs on official Meta WhatsApp Cloud API with strict monthly credit caps bundled directly inside your flat prepaid plan. Verify your cafe number via Meta Embedded Signup or run on our managed line with zero surprise per-message bills.',
    reaction: 'Zero Meta bills!',
  },
  {
    q: 'Will this work if I already use Petpooja, Posist, SlickPOS, or a simple bill book?',
    a: 'Yes. TableBack runs independently alongside any POS or manual billing counter. Staff scan the guest pass in Counter Mode in 3 seconds and apply the discount on your billing screen.',
    reaction: 'Works with any POS!',
  },
  {
    q: 'How do you keep counter staff away from my revenue data and customer numbers?',
    a: 'During signup you create two separate PINs. Your Owner PIN unlocks analytics, guest exports, campaigns, and billing. Your Staff PIN opens only Counter Mode for verifying passes and adding stamps.',
    reaction: 'Separate PINs!',
  },
  {
    q: 'What kind of welcome rewards and stamp cards can I run?',
    a: 'You can offer a percentage off the bill, a flat ₹ discount, or a free menu item on the first scan, plus an optional digital punch card such as buy 5 coffees and get the 6th free.',
    reaction: '5th coffee free!',
  },
  {
    q: 'How do birthday and quiet-guest reminders work?',
    a: 'Guests pick their birthday day and month when claiming their first pass. TableBack sends a birthday invite 7 days before and on the morning itself, and lets you nudge guests who have not returned in 30 days.',
    reaction: 'Cake invites!',
  },
  {
    q: 'How is TableBack priced and how do I pay?',
    a: 'Plans are flat monthly prepaid via Razorpay or UPI: Starter is ₹500/month (750 WhatsApp msgs), Growth is ₹1,000/month (1,750 WhatsApp msgs), and Pro is ₹2,000/month (3,700 WhatsApp msgs). There is no annual lock-in.',
    reaction: 'Flat ₹500 to ₹2k!',
  },
  {
    q: 'Can I see which tables bring in the most scans?',
    a: 'Yes. You can generate individual QR codes for each table, counter tent, or takeaway bag insert and see your highest-scanning spots inside the owner overview.',
    reaction: 'Per-table QR!',
  },
  {
    q: 'What if a guest wants to stop getting WhatsApp offers?',
    a: 'Guests can reply STOP on WhatsApp or tap unsubscribe on any pass. TableBack immediately suppresses them from future broadcasts.',
    reaction: 'One-tap opt-out!',
  },
  {
    q: 'What happens if I hit my monthly WhatsApp limit, and is there an Android app?',
    a: 'Sending pauses strictly at your monthly quota so your cafe never faces surprise charges — add an instant WhatsApp top-up pack anytime to unlock. Yes, download the TableBack Android counter APK right from this page.',
    reaction: 'Android APK ready!',
  },
];

export const FaqSection: React.FC<SignupProps> = ({ onSignup }) => {
  const [catBurst, setCatBurst] = useState(0);
  const [catMsg, setCatMsg] = useState('Ask me anything!');

  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20 bg-[#FBF9F5]">
      <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#A5611E]">
                FAQ
              </p>
              <h2
                id="faq-heading"
                className="font-display mt-2 text-3xl font-bold tracking-tight text-[#14110E] sm:text-4xl"
              >
                Common questions.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#5C534A]">
                Plain answers on setup, POS compatibility, WhatsApp credits, and billing.
              </p>
              <button
                type="button"
                onClick={onSignup}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#14110E] underline decoration-[#C87A2B] decoration-2 underline-offset-4 transition hover:text-[#A5611E]"
              >
                Create your cafe account
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>

              {/* Cute Side Character perched on a clean mini card — jumps whenever you open a question! */}
              <div className="mt-8 hidden lg:block">
                <div className="w-64">
                  <PeekingCardBuddy
                    character="cat"
                    mood={catBurst > 0 ? 'happy' : 'idle'}
                    bubbleText={catMsg}
                    burstKey={catBurst}
                    className="h-[104px]"
                  />
                  <div className="rounded-2xl border border-[#14110E]/10 bg-white px-4 py-3 text-xs text-[#5C534A] shadow-sm">
                    <strong className="text-[#14110E]">Quick tip:</strong> Open any question on the right, or tap Tabby Kitten.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <ScrollReveal className="lg:col-span-8">
            <div className="divide-y divide-[#14110E]/10 rounded-2xl border border-[#14110E]/10 bg-white px-6 shadow-[0_18px_45px_-30px_rgba(20,17,14,0.16)] sm:px-7">
              {LANDING_FAQS.map((item) => (
                <details
                  key={item.q}
                  className="group"
                  onToggle={(e) => {
                    if ((e.currentTarget as HTMLDetailsElement).open) {
                      setCatMsg(item.reaction);
                      setCatBurst((n) => n + 1);
                    }
                  }}
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 text-left text-[15px] font-semibold text-[#14110E] transition hover:text-[#A5611E]">
                    <span>{item.q}</span>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-[#8A7B6D] transition-transform duration-200 group-open:rotate-180 group-open:text-[#C87A2B]"
                      strokeWidth={2.2}
                    />
                  </summary>
                  <div className="pb-5 pr-8 text-[15px] leading-relaxed text-[#5C534A]">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};

export const FinalCtaSection: React.FC<CtaProps> = ({ onSignup, onLogin }) => (
  <section aria-labelledby="cta-heading" className="relative overflow-hidden bg-[#14110E] text-[#FBF9F5]">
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
          'linear-gradient(95deg, rgba(16,13,11,0.93) 0%, rgba(16,13,11,0.78) 52%, rgba(16,13,11,0.42) 100%)',
      }}
    />

    <div className="relative mx-auto max-w-6xl px-6 py-24 sm:px-8 lg:py-32">
      <ScrollReveal className="max-w-2xl">
        <HandwrittenSideNote text="Takes 10 minutes to print & start" direction="down-right" tone="light" className="mb-3" />
        <h2
          id="cta-heading"
          className="font-display text-3xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl"
        >
          Put standees on your tables before tomorrow&rsquo;s rush.
        </h2>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-[#E5DDD2]">
          Create your cafe account in a few minutes, download print-ready table QR cards, and keep first-time guests coming back from ₹500 a month.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onSignup}
            className="tb-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm shadow-lg sm:text-[15px]"
          >
            Set up your cafe
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-[#14110E]/50 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-[#F2B872] hover:bg-[#14110E]/75 sm:text-[15px]"
          >
            Sign in
          </button>
        </div>
      </ScrollReveal>
    </div>
  </section>
);

export const LandingFooter: React.FC<FooterProps> = ({ onLoginOwner, onLoginCashier }) => (
  <footer className="border-t border-[#14110E]/10 bg-[#FBF9F5]">
    <div className="mx-auto max-w-6xl px-6 py-12 sm:px-8">
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
        <div className="sm:col-span-2 md:col-span-1">
          <BrandLogo size="sm" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#5C534A]">
            QR loyalty passes, digital stamp cards, and WhatsApp retention for independent cafes, bakeries, and restaurants in India.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold text-[#14110E]">Product</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#5C534A]">
            <li>
              <a href="#walkthrough" className="transition hover:text-[#14110E]">
                48-second film
              </a>
            </li>
            <li>
              <a href="#how-it-works" className="transition hover:text-[#14110E]">
                How it works
              </a>
            </li>
            <li>
              <a href="#product-screens" className="transition hover:text-[#14110E]">
                Screens &amp; APK
              </a>
            </li>
            <li>
              <a href="#compare" className="transition hover:text-[#14110E]">
                Compare
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold text-[#14110E]">Portals</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#5C534A]">
            <li>
              <button type="button" onClick={onLoginOwner} className="transition hover:text-[#14110E]">
                Owner sign in
              </button>
            </li>
            <li>
              <button type="button" onClick={onLoginCashier} className="transition hover:text-[#14110E]">
                Counter staff sign in
              </button>
            </li>
            <li>
              <Link to="/preview-animation" className="transition hover:text-[#14110E]">
                Live animation studio
              </Link>
            </li>
            <li>
              <a href="/TableBack.apk" download className="transition hover:text-[#14110E]">
                Android counter APK
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold text-[#14110E]">Pricing &amp; FAQ</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#5C534A]">
            <li>
              <a href="#plans" className="transition hover:text-[#14110E]">
                Monthly plans
              </a>
            </li>
            <li>
              <a href="#faq" className="transition hover:text-[#14110E]">
                Questions
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#14110E]/10 pt-6 text-xs text-[#5C534A] sm:flex-row sm:items-center">
        <span>&copy; {new Date().getFullYear()} TableBack &middot; Built for Indian cafes</span>
        <span>Prepaid monthly via Razorpay &amp; UPI</span>
      </div>
    </div>
  </footer>
);

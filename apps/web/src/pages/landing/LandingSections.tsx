import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Coffee,
  type LucideIcon,
  MessageCircle,
  Play,
  Scissors,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  UtensilsCrossed,
} from 'lucide-react';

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

export const TableBackMark: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const iconSize = size === 'sm' ? 28 : 34;
  return (
    <span className="inline-flex select-none items-center gap-2.5">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="10" fill="#0D241C" />
        <rect
          x="3"
          y="3"
          width="30"
          height="30"
          rx="7.5"
          stroke="#F7F8F6"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        <path
          d="M10.5 12.5H25.5M18 12.5V24"
          stroke="#F7F8F6"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M22.2 18.4C24.2 18.4 25.6 19.9 25.6 21.7C25.6 23.5 24.2 24.9 22.2 24.9H19.4"
          stroke="#DCE5DF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="11.8" cy="23.4" r="2.1" fill="#D94F2A" />
      </svg>
      <span
        className={`font-semibold tracking-tight text-[#0D241C] ${
          size === 'sm' ? 'text-[17px]' : 'text-[19px]'
        }`}
      >
        TableBack
      </span>
    </span>
  );
};

interface VerticalPassPreset {
  id: 'salon' | 'cafe' | 'spa' | 'boutique' | 'restaurant' | 'clinic';
  label: string;
  businessName: string;
  neighborhood: string;
  offer: string;
  stampRule: string;
  stampsDone: number;
  stampsTotal: number;
  code: string;
  whatsappStatus: string;
  Icon: LucideIcon;
}

const VERTICAL_PASS_PRESETS: VerticalPassPreset[] = [
  {
    id: 'salon',
    label: 'Salon',
    businessName: 'Studio Kora Salon',
    neighborhood: 'Indiranagar, Bengaluru',
    offer: '₹300 off haircut and wash',
    stampRule: 'Every 6th styling session free',
    stampsDone: 4,
    stampsTotal: 6,
    code: 'KRA-418',
    whatsappStatus: 'Birthday styling invite armed',
    Icon: Scissors,
  },
  {
    id: 'cafe',
    label: 'Cafe',
    businessName: 'Roast & Grain',
    neighborhood: 'Bandra West, Mumbai',
    offer: '20% off your next order',
    stampRule: 'Buy 5 coffees, 6th is free',
    stampsDone: 3,
    stampsTotal: 5,
    code: 'RNG-204',
    whatsappStatus: 'Pass receipt sent on WhatsApp',
    Icon: Coffee,
  },
  {
    id: 'spa',
    label: 'Spa',
    businessName: 'Aranya Wellness Spa',
    neighborhood: 'Jubilee Hills, Hyderabad',
    offer: 'Free 15-min scalp add-on',
    stampRule: '4th therapy unlocks ₹750 credit',
    stampsDone: 2,
    stampsTotal: 4,
    code: 'ARN-712',
    whatsappStatus: '30-day quiet reminder armed',
    Icon: Sparkles,
  },
  {
    id: 'boutique',
    label: 'Boutique',
    businessName: 'Katha Loom Studio',
    neighborhood: 'Mehrauli, New Delhi',
    offer: '₹500 off new season edit',
    stampRule: '3rd visit unlocks early previews',
    stampsDone: 2,
    stampsTotal: 3,
    code: 'KTH-509',
    whatsappStatus: 'Diwali preview list active',
    Icon: ShoppingBag,
  },
  {
    id: 'restaurant',
    label: 'Restaurant',
    businessName: 'Tamarind Table Bistro',
    neighborhood: 'Koregaon Park, Pune',
    offer: 'Free dessert on next table',
    stampRule: '5 dine-in bills unlock ₹400 off',
    stampsDone: 4,
    stampsTotal: 5,
    code: 'TMR-316',
    whatsappStatus: 'Table 4 QR scan logged',
    Icon: UtensilsCrossed,
  },
  {
    id: 'clinic',
    label: 'Clinic',
    businessName: 'Alaya Skin & Dental',
    neighborhood: 'Alwarpet, Chennai',
    offer: '₹400 off follow-up consult',
    stampRule: '4th check-in unlocks free polish',
    stampsDone: 3,
    stampsTotal: 4,
    code: 'ALY-629',
    whatsappStatus: '6-month recall note scheduled',
    Icon: Stethoscope,
  },
];

const MiniPassQr: React.FC<{ seed: number }> = ({ seed }) => {
  const cells = [
    1, 1, 1, 0, 1, 1, 1,
    1, 0, 1, 1, 1, 0, 1,
    1, 1, 1, 0, 1, 1, 1,
    0, 1, 0, 1, 0, 1, 0,
    1, 1, 1, 1, 0, 1, 1,
    1, 0, 1, 0, 1, 0, 1,
    1, 1, 1, 0, 1, 1, 0,
  ];
  return (
    <div
      aria-hidden="true"
      className="grid h-12 w-12 shrink-0 grid-cols-7 gap-[2px] rounded-lg border border-[#D7DDD5] bg-white p-1.5"
    >
      {cells.map((base, idx) => {
        const isCorner =
          (idx < 21 && (idx % 7 < 3 || idx % 7 > 3)) ||
          (idx >= 28 && idx % 7 < 3);
        const filled = isCorner ? base === 1 : ((base + seed + idx) % 2) === 0;
        return (
          <span
            key={idx}
            className={`rounded-[1px] ${filled ? 'bg-[#0D241C]' : 'bg-transparent'}`}
          />
        );
      })}
    </div>
  );
};

export const HeroSection: React.FC<SignupProps> = ({ onSignup }) => {
  const [activeId, setActiveId] = useState<VerticalPassPreset['id']>('salon');
  const activeIndex = VERTICAL_PASS_PRESETS.findIndex((p) => p.id === activeId);
  const active = VERTICAL_PASS_PRESETS[activeIndex] || VERTICAL_PASS_PRESETS[0];
  const ActiveIcon = active.Icon;

  return (
    <section
      id="product"
      aria-labelledby="hero-heading"
      className="relative scroll-mt-20 overflow-hidden bg-[#0D241C] text-[#F7F8F6]"
    >
      <img
        src="/images/v4-bg-hero-editorial.jpg"
        alt="Sunlit modern Indian boutique and hospitality counter displaying a clean tabletop QR loyalty standee"
        fetchPriority="high"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      {/* Directional botanical spruce scrims for crisp legibility on mobile and desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(13,36,28,0.92) 0%, rgba(13,36,28,0.82) 52%, rgba(13,36,28,0.94) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{
          background:
            'linear-gradient(96deg, rgba(13,36,28,0.95) 0%, rgba(13,36,28,0.84) 48%, rgba(13,36,28,0.40) 100%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-12 sm:px-8 lg:pb-24 lg:pt-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Headline Column */}
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 text-[13px] font-medium text-[#D6E4DC]">
              <span className="h-2 w-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
              QR loyalty and Meta WhatsApp retention for India
            </p>

            <h1
              id="hero-heading"
              className="font-editorial mt-4 text-[38px] font-extrabold leading-[1.06] text-white sm:text-[52px] lg:text-[60px]"
            >
              Turn walk-in UPI customers into regulars who come back.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#DCE5DF] sm:text-[17px]">
              Place a QR standee at checkout for your cafe, sweets shop, gym, salon, spa, or boutique. Guests get an instant ₹0 browser reward pass and optional WhatsApp Channel invite (phone hidden, zero spam). ₹0 setup fee, manual UPI from ₹499/mo — or start on our ₹0 Survival Tier.
            </p>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onSignup}
                className="home-btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm shadow-lg sm:text-[15px]"
              >
                Create your account
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
              <a
                href="#walkthrough"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-[#0D241C]/60 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-white/60 hover:bg-[#0D241C]/80"
              >
                <Play className="h-3.5 w-3.5 fill-current text-[#F4A088]" strokeWidth={1.75} />
                Watch 48-second walkthrough
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2.5 border-t border-white/15 pt-5 text-[13px] font-medium text-[#D6E4DC]">
              <span>Zero app download</span>
              <span>Unlimited WhatsApp Community growth (₹0/msg)</span>
              <span>Works beside any POS or bill book</span>
            </div>
          </div>

          {/* Right Interactive Multi-Vertical Pass Studio */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/20 bg-[#F4F6F3] p-4 text-[#0D241C] shadow-[0_32px_84px_-24px_rgba(6,18,14,0.72)] sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-[#0D241C]">
                  Preview a live reward pass
                </p>
                <span className="text-[12px] font-medium text-[#465850]">
                  Zero app install
                </span>
              </div>

              {/* 6 Vertical Selector Pills */}
              <div
                role="tablist"
                aria-label="Choose business type"
                className="mb-4 grid grid-cols-3 gap-1.5"
              >
                {VERTICAL_PASS_PRESETS.map((preset) => {
                  const selected = preset.id === active.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveId(preset.id)}
                      className={`rounded-lg px-2.5 py-2 text-[12px] font-semibold transition ${
                        selected
                          ? 'bg-[#0D241C] text-white shadow-sm'
                          : 'bg-white text-[#465850] border border-[#D7DDD5] hover:border-[#0D241C]/40 hover:text-[#0D241C]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Tactile Perforated Pass Card */}
              <div
                key={active.id}
                role="tabpanel"
                aria-label={`${active.label} reward pass preview`}
                className="home-pass-swap rounded-2xl border border-[#D7DDD5] bg-white p-4 shadow-[0_14px_34px_-20px_rgba(13,36,28,0.25)] sm:p-5"
              >
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF1EC] text-[#0D241C]">
                      <ActiveIcon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold leading-snug text-[#0D241C] sm:truncate">
                        {active.businessName}
                      </p>
                      <p className="text-[12px] text-[#465850] sm:truncate">
                        {active.neighborhood}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 self-start items-center gap-1 rounded-full bg-[#E8F6EE] px-2.5 py-1 text-[11px] font-semibold text-[#146C43] sm:self-auto">
                    <MessageCircle className="h-3 w-3" strokeWidth={2} />
                    WhatsApp
                  </span>
                </div>

                <div className="mt-4">
                  <p className="text-[12px] font-medium text-[#465850]">Welcome reward</p>
                  <p className="font-editorial mt-0.5 text-[24px] font-bold leading-[1.15] text-[#0D241C] sm:text-[26px]">
                    {active.offer}
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#465850]">
                    {active.stampRule}
                  </p>
                </div>

                {/* Perforated Divider */}
                <div className="home-ticket-perforation my-4" />

                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-medium text-[#465850]">Visit stamps</span>
                      <span className="tabular-nums font-bold text-[#0D241C]">
                        {active.stampsDone} / {active.stampsTotal}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      {Array.from({ length: active.stampsTotal }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-2.5 flex-1 rounded-full ${
                            i < active.stampsDone ? 'bg-[#D94F2A]' : 'bg-[#EEF1EC]'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="tabular-nums rounded-md bg-[#EEF1EC] px-2 py-0.5 text-[11px] font-bold text-[#0D241C]">
                        {active.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#146C43]">
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                        Ready to redeem
                      </span>
                    </div>
                  </div>
                  <MiniPassQr seed={activeIndex + 1} />
                </div>

                <div className="mt-4 flex flex-col items-start gap-1.5 border-t border-[#EEF1EC] pt-3 text-[12px] sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                  <span className="text-[#465850] sm:truncate">{active.whatsappStatus}</span>
                  <Link
                    to="/preview-animation"
                    className="shrink-0 font-semibold text-[#D94F2A] underline decoration-[#D94F2A]/40 underline-offset-2 transition hover:text-[#BC3F1E]"
                  >
                    3D mascot reveal
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const LANDING_FAQS = [
  {
    q: 'Do my customers have to download an app to use the loyalty pass?',
    a: 'No. They point their regular phone camera at your counter or tabletop QR standee and receive their reward pass inside Chrome or Safari in about 20 seconds.',
  },
  {
    q: 'Which types of local businesses can use TableBack?',
    a: 'TableBack works for any walk-in business in India: salons, barbershops, specialty cafes, bakeries, spas, wellness studios, boutiques, retail stores, restaurants, skin and dental clinics, pet care centers, and fitness studios.',
  },
  {
    q: 'Do I need to pay Meta separately or manage WhatsApp API keys?',
    a: 'No. TableBack runs on official Meta WhatsApp Cloud API with strict monthly credit caps bundled directly inside your flat prepaid plan. Verify your business number via Meta Embedded Signup or run on the managed line without surprise invoices.',
  },
  {
    q: 'Will this work alongside my existing POS, salon software, or bill book?',
    a: 'Yes. TableBack runs independently beside any billing system or manual register. Staff scan the customer pass in Counter Mode in 3 seconds and apply the reward on your regular invoice.',
  },
  {
    q: 'How do you keep front-desk staff away from revenue data and customer lists?',
    a: 'During signup you set two separate PINs. Your Owner PIN unlocks analytics, customer exports, WhatsApp campaigns, and billing. Your Staff PIN opens Counter Mode only for verifying passes and adding visit stamps.',
  },
  {
    q: 'What welcome rewards and digital stamp cards can I offer?',
    a: 'Set a percentage off the bill, a flat rupee discount, or a complimentary service or menu item on the first scan, plus an optional stamp card such as every 5th coffee or 6th haircut free.',
  },
  {
    q: 'How do birthday invites, festival broadcasts, and 30-day win-backs work?',
    a: 'Customers pick their birthday day and month when claiming their first pass. TableBack schedules WhatsApp invites 7 days before and on the day itself, supports seasonal festival broadcasts, and helps reach visitors who have been quiet for 30 days.',
  },
  {
    q: 'How does unlimited free WhatsApp Community and Channel growth work?',
    a: 'Every customer who claims a pass sees your one-tap WhatsApp Community or Channel invite. Growing that audience and posting announcements costs ₹0 per message forever, while your bundled Meta Cloud credits power automated 1-to-1 birthdays, receipts, and win-backs.',
  },
  {
    q: 'How is TableBack priced and how do I pay?',
    a: '₹0 setup fee everywhere. Start on our ₹0 Survival Tier (up to 250 active browser passes) or 14-day ₹0 Live Counter Pilot. Paid plans are manual prepaid UPI (no AutoPay): Starter is ₹499/mo (50 auto birthday/win-back credits), Growth is ₹999/mo (100 credits + own Meta number + Selective Customer Picker), and Pro is ₹1,999/mo (250 credits + multi-counter analytics). Bulk broadcasts use your own Meta billing or our non-expiring ₹1.35/msg Prepaid Wallet.',
  },
  {
    q: 'Can I track which desk, chair, room, or takeaway bag brings the most scans?',
    a: 'Yes. Print tagged QR standees for reception desks, salon chairs, dining tables, clinic rooms, or shopping bag inserts and compare scans inside your owner dashboard.',
  },
  {
    q: 'What happens if I hit my monthly quota, and is there an Android app?',
    a: 'Sending pauses strictly at your monthly cap so you never face overage charges. Add a prepaid top-up pack anytime inside Billing to resume. You can also download the TableBack Android counter APK right from this page.',
  },
];

export const FaqSection: React.FC<SignupProps> = ({ onSignup }) => (
  <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20 border-t border-[#D7DDD5] bg-[#F7F8F6]">
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p className="text-[13px] font-medium text-[#465850]">
              Frequently asked questions
            </p>
            <h2
              id="faq-heading"
              className="font-editorial mt-2 text-3xl font-extrabold leading-[1.1] text-[#0D241C] sm:text-[40px]"
            >
              Straight answers before you switch.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#465850]">
              Plain details on setup, POS compatibility, staff privacy, official WhatsApp credits, and prepaid UPI billing.
            </p>
            <button
              type="button"
              onClick={onSignup}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D241C] underline decoration-[#D94F2A] decoration-2 underline-offset-4 transition hover:text-[#BC3F1E]"
            >
              Create your account
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>

            <div className="mt-8 rounded-2xl border border-[#D7DDD5] bg-white p-5">
              <p className="text-[13px] font-semibold text-[#0D241C]">
                Opt-out and privacy handled
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#465850]">
                Customers can reply STOP on WhatsApp or tap unsubscribe on any pass and TableBack suppresses future broadcasts immediately.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="divide-y divide-[#D7DDD5] rounded-2xl border border-[#D7DDD5] bg-white px-6 sm:px-8">
            {LANDING_FAQS.map((item, idx) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 text-left text-[15px] font-semibold text-[#0D241C] transition hover:text-[#BC3F1E]">
                  <span className="flex items-baseline gap-3.5">
                    <span className="tabular-nums text-[12px] font-medium text-[#465850]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{item.q}</span>
                  </span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#465850] transition-transform duration-200 group-open:rotate-180 group-open:text-[#D94F2A]"
                    strokeWidth={2}
                  />
                </summary>
                <div className="pb-5 pl-8 pr-6 text-[15px] leading-relaxed text-[#465850]">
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
  <section aria-labelledby="cta-heading" className="relative overflow-hidden bg-[#0D241C] text-[#F7F8F6]">
    <img
      src="/images/v4-bg-spruce-atelier.jpg"
      alt="Architectural botanical spruce surface with subtle warm sunlight across a clean counter backdrop"
      loading="lazy"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'linear-gradient(96deg, rgba(13,36,28,0.94) 0%, rgba(13,36,28,0.82) 55%, rgba(13,36,28,0.55) 100%)',
      }}
    />

    <div className="relative mx-auto max-w-6xl px-6 py-24 sm:px-8 lg:py-28">
      <div className="max-w-2xl">
        <p className="text-[13px] font-medium text-[#CFE0D6]">
          Ready in about 10 minutes
        </p>
        <h2
          id="cta-heading"
          className="font-editorial mt-3 text-[34px] font-extrabold leading-[1.08] text-white sm:text-[48px]"
        >
          Put standees on your counter before tomorrow opens.
        </h2>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-[#DCE5DF]">
          Create your account for a cafe, sweets &amp; snacks shop, gym, salon, spa, boutique, restaurant, or clinic. Start with ₹0 setup fee, manual UPI from ₹499/mo, or our ₹0 Survival Tier.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onSignup}
            className="home-btn-primary inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm shadow-lg sm:text-[15px]"
          >
            Create your account
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-[#0D241C]/60 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-white/60 hover:bg-[#0D241C]/80 sm:text-[15px]"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  </section>
);

export const LandingFooter: React.FC<FooterProps> = ({ onLoginOwner, onLoginCashier }) => (
  <footer className="border-t border-[#D7DDD5] bg-[#F7F8F6]">
    <div className="mx-auto max-w-6xl px-6 py-12 sm:px-8">
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
        <div className="sm:col-span-2 md:col-span-1">
          <TableBackMark size="sm" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#465850]">
            QR loyalty passes, digital stamp cards, and official Meta WhatsApp retention for walk-in local businesses across India.
          </p>
        </div>

        <div>
          <h3 className="text-[13px] font-semibold text-[#0D241C]">Product</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#465850]">
            <li>
              <a href="#verticals" className="transition hover:text-[#0D241C]">
                Businesses
              </a>
            </li>
            <li>
              <a href="#walkthrough" className="transition hover:text-[#0D241C]">
                48-second walkthrough
              </a>
            </li>
            <li>
              <a href="#how-it-works" className="transition hover:text-[#0D241C]">
                How it works
              </a>
            </li>
            <li>
              <a href="#product-screens" className="transition hover:text-[#0D241C]">
                Screens
              </a>
            </li>
            <li>
              <a href="#compare" className="transition hover:text-[#0D241C]">
                Honest comparison
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[13px] font-semibold text-[#0D241C]">Portals</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#465850]">
            <li>
              <button type="button" onClick={onLoginOwner} className="transition hover:text-[#0D241C]">
                Owner sign in
              </button>
            </li>
            <li>
              <button type="button" onClick={onLoginCashier} className="transition hover:text-[#0D241C]">
                Staff counter sign in
              </button>
            </li>
            <li>
              <Link to="/preview-animation" className="transition hover:text-[#0D241C]">
                3D mascot reveal
              </Link>
            </li>
            <li>
              <a href="/TableBack.apk" download className="transition hover:text-[#0D241C]">
                Android counter APK
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[13px] font-semibold text-[#0D241C]">Legal &amp; support</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#465850]">
            <li>
              <Link to="/terms" className="transition hover:text-[#0D241C]">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="transition hover:text-[#0D241C]">
                Privacy Policy (DPDP)
              </Link>
            </li>
            <li>
              <Link to="/refund-cancellation-policy" className="transition hover:text-[#0D241C]">
                Refund &amp; Cancellation
              </Link>
            </li>
            <li>
              <Link to="/digital-delivery-policy" className="transition hover:text-[#0D241C]">
                Digital Delivery
              </Link>
            </li>
            <li>
              <Link to="/contact-us" className="transition hover:text-[#0D241C]">
                Contact &amp; Grievance
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <p className="mt-8 border-t border-[#D7DDD5] pt-6 text-[13px] leading-relaxed text-[#465850]">
        Built for salons, cafes, bakeries, spas, boutiques, restaurants, clinics, pet care centers, and fitness studios across Bengaluru, Mumbai, New Delhi, Hyderabad, Pune, Chennai, Kolkata, Ahmedabad, Jaipur, Kochi, Goa, and Chandigarh.
      </p>

      <div className="mt-4 flex flex-col items-start justify-between gap-2 text-xs text-[#465850] sm:flex-row sm:items-center">
        <span>&copy; {new Date().getFullYear()} TableBack. Made for Indian local businesses.</span>
        <span>Official Meta WhatsApp Cloud API with prepaid monthly caps.</span>
      </div>
    </div>
  </footer>
);

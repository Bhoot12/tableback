import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarHeart,
  Check,
  ChevronDown,
  Coffee,
  Croissant,
  Download,
  Gift,
  IceCreamCone,
  MessageCircle,
  Palette,
  QrCode,
  RefreshCcw,
  ScanLine,
  Scissors,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Ticket,
  TrendingUp,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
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
    className="scroll-mt-24 mx-auto max-w-6xl px-6 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14"
  >
    <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B58A42]/30 bg-[#F7F1E3] px-3.5 py-1.5 text-xs font-semibold text-[#966F2F]">
          <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          QR loyalty &amp; repeat-visit engine for Indian cafes
        </span>

        <h1
          id="hero-heading"
          className="font-display mt-5 text-4xl font-semibold leading-[1.06] tracking-tight text-[#1F1A17] sm:text-5xl lg:text-[60px]"
        >
          Turn first-time guests into{' '}
          <span className="italic text-[#966F2F]">regulars</span> — automatically.
        </h1>

        <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[#6B6056] sm:text-[17px]">
          Place a branded QR standee on your tables or billing counter. Guests unlock a welcome reward pass in about 20 seconds, and TableBack handles stamp cards, birthday invites, and win-back messages on one flat monthly plan.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={onSignup}
            className="tb-btn-primary inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 text-sm sm:w-auto sm:text-[15px]"
          >
            Create your cafe account
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <a
            href="#how-it-works"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-5 py-3.5 text-sm font-medium text-[#1F1A17] transition hover:border-[#B58A42] sm:w-auto"
          >
            See how it works
          </a>
        </div>

        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 border-t border-[#E6DFD3] pt-5 text-xs font-medium text-[#6B6056]">
          {['No app for guests', 'Live in 10 minutes', 'No hidden API bills'].map((item) => (
            <li key={item} className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" strokeWidth={2.25} />
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* Live Reward Pass Demo Card */}
      <div className="relative lg:col-span-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 -z-10 rounded-[36px] bg-[radial-gradient(circle_at_60%_45%,rgba(181,138,66,0.28),transparent_68%)] blur-2xl"
        />
        <div className="tb-card overflow-hidden p-5 shadow-[0_20px_60px_-25px_rgba(31,26,23,0.35)] sm:p-6">
          <div className="mb-2 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#1F1A17]">
                What your guest sees after scanning
              </p>
              <p className="mt-0.5 text-xs text-[#6B6056]">
                A live reward pass delivered straight to their phone browser.
              </p>
            </div>
            <Link
              to="/preview-animation"
              className="shrink-0 rounded-full border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1 text-[11px] font-semibold text-[#966F2F] transition hover:border-[#B58A42]"
            >
              Customize &rarr;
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
  </section>
);

const BUILT_FOR_ITEMS = [
  { label: 'Cafes', icon: Coffee },
  { label: 'Bakeries', icon: Croissant },
  { label: 'Restaurants', icon: UtensilsCrossed },
  { label: 'Dessert & ice-cream parlours', icon: IceCreamCone },
  { label: 'Cloud kitchens & QSRs', icon: Store },
  { label: 'Salons & retail counters', icon: Scissors },
];

export const BuiltForStrip: React.FC = () => (
  <section aria-label="Built for local businesses" className="border-y border-[#E6DFD3] bg-white/70">
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 sm:px-8 lg:flex-row lg:items-center lg:gap-8">
      <p className="shrink-0 text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
        Built for
      </p>
      <ul className="flex flex-wrap items-center gap-2.5">
        {BUILT_FOR_ITEMS.map(({ label, icon: Icon }) => (
          <li
            key={label}
            className="inline-flex items-center gap-2 rounded-full border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#1F1A17]"
          >
            <Icon className="h-3.5 w-3.5 shrink-0 text-[#B58A42]" strokeWidth={1.75} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const WITHOUT_POINTS = [
  'First-time guests pay and leave without sharing a phone number or birthday.',
  'Paper stamp cards get lost in wallets, forgotten in pockets, or damaged.',
  'Birthdays, anniversaries, and quiet weeks pass by with zero follow-up.',
  'Setting up WhatsApp Business APIs and email tools is expensive and technical.',
];

const WITH_POINTS = [
  'Every table scan saves a guest profile and issues a welcome reward pass in seconds.',
  'Digital stamp cards live in the guest’s browser and track visits automatically.',
  'Birthday invites, festival offers, and win-back messages go out on autopilot.',
  'WhatsApp and email credits are bundled into one prepaid monthly plan.',
];

export const ProblemSolutionSection: React.FC = () => (
  <section
    id="why"
    aria-labelledby="why-heading"
    className="scroll-mt-24 mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24"
  >
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
        Why TableBack
      </p>
      <h2
        id="why-heading"
        className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
      >
        Your food brings them in once. TableBack brings them back.
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
        Most neighborhood spots spend heavily to win a first visit, then have no simple way to stay in touch. TableBack replaces messy spreadsheets and lost cards with one calm counter flow.
      </p>
    </div>

    <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-[#E6DFD3] bg-[#F3EEE5]/55 p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#B24334]/20 bg-[#FAECEA] px-3 py-1 text-xs font-semibold text-[#B24334]">
          <X className="h-3.5 w-3.5" strokeWidth={2.25} />
          Without TableBack
        </div>
        <ul className="mt-6 space-y-4">
          {WITHOUT_POINTS.map((point) => (
            <li key={point} className="flex items-start gap-3 text-[15px] leading-relaxed text-[#6B6056]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FAECEA] text-[#B24334]">
                <X className="h-3 w-3" strokeWidth={2.5} />
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-[#B58A42] bg-white p-6 ring-1 ring-[#B58A42]/25 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#2D6A4F]/20 bg-[#EAF3EE] px-3 py-1 text-xs font-semibold text-[#2D6A4F]">
          <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
          With TableBack
        </div>
        <ul className="mt-6 space-y-4">
          {WITH_POINTS.map((point) => (
            <li key={point} className="flex items-start gap-3 text-[15px] leading-relaxed text-[#1F1A17]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EAF3EE] text-[#2D6A4F]">
                <Check className="h-3 w-3" strokeWidth={2.5} />
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

const STEPS = [
  {
    step: '01',
    img: '/images/step-qr-scan.jpg',
    alt: 'Guest scanning a branded cafe QR standee at a table',
    icon: QrCode,
    title: 'Print your branded QR standee',
    desc: 'Add your logo and cover photo, generate table-wise QR codes, and place them at your tables or counter. Guests scan with no app download or password.',
  },
  {
    step: '02',
    img: '/images/hero-cafe-bg.jpg',
    alt: 'Warm cafe counter prepared for fast reward pass redemption',
    icon: ShieldCheck,
    title: 'Staff redeem in 3 seconds',
    desc: 'Counter staff sign in with a dedicated Staff PIN in Counter Mode. Scan a guest’s pass to redeem % off, flat ₹ off, free items, or visit stamps.',
  },
  {
    step: '03',
    img: '/images/step-salon-retail.jpg',
    alt: 'Welcoming retail counter serving returning guests',
    icon: CalendarHeart,
    title: 'Automations run in the background',
    desc: 'Birthday invites go out 7 days before and on the day itself, alongside festival offers like Diwali or Holi and win-back notes for quiet guests.',
  },
  {
    step: '04',
    img: '/images/step-growth.jpg',
    alt: 'Cafe owner reviewing repeat visits and table scan trends',
    icon: TrendingUp,
    title: 'Watch guests return',
    desc: 'Track top-performing tables, weekly QR scans, pass redemptions, and guest segments from one calm owner dashboard.',
  },
];

export const HowItWorksSection: React.FC = () => (
  <section
    id="how-it-works"
    aria-labelledby="how-heading"
    className="scroll-mt-24 border-y border-[#E6DFD3] bg-[#F3EEE5]/60"
  >
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
          How it works
        </p>
        <h2
          id="how-heading"
          className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
        >
          Designed for real counters, not spreadsheets
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
          From printing your first QR standee to welcoming regulars back on their birthdays, every step fits naturally into a busy service.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.step} className="tb-card tb-card-hover flex flex-col overflow-hidden">
              <div className="relative h-44 w-full overflow-hidden">
                <img
                  src={card.img}
                  alt={card.alt}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <span className="tabular-nums absolute left-3.5 top-3.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#1F1A17] shadow-sm">
                  {card.step}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F7F1E3] text-[#966F2F]">
                  <Icon className="h-4 w-4" strokeWidth={1.85} />
                </div>
                <h3 className="font-display mt-3.5 text-lg font-semibold leading-snug text-[#1F1A17]">
                  {card.title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#6B6056]">{card.desc}</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  </section>
);

const FEATURES = [
  {
    icon: Gift,
    title: 'Welcome pass & offers',
    desc: 'Reward new guests with a percentage off the bill, a flat ₹ discount, or a free item right after their first table scan.',
  },
  {
    icon: Ticket,
    title: 'Digital stamp card',
    desc: 'Run a paperless punch card — for example, collect 5 visits to unlock a free iced coffee — synced directly to the guest pass.',
  },
  {
    icon: ScanLine,
    title: 'Counter Mode redeem',
    desc: 'Give billing staff a focused scanner view that verifies and redeems guest passes in about 3 seconds during rush hour.',
  },
  {
    icon: CalendarHeart,
    title: 'Birthday automations',
    desc: 'Send warm birthday invitations 7 days ahead and again on the day itself so tables fill up with celebratory groups.',
  },
  {
    icon: RefreshCcw,
    title: 'Win-back for quiet guests',
    desc: 'Automatically nudge guests who have not visited for your chosen number of days with a timely reason to stop by.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp & email campaigns',
    desc: 'Send festival specials for Diwali, Holi, or weekend menus across WhatsApp and email — with DLT SMS available as an add-on.',
  },
  {
    icon: Users,
    title: 'Guest list & smart segments',
    desc: 'Filter guests by birthday month, unused pass, redeemed, 30d+ inactive, or opted out so every message goes to the right crowd.',
  },
  {
    icon: BarChart3,
    title: 'Table-wise QR & scan analytics',
    desc: 'Generate unique QR codes for every table, print branded standees, and see weekly scan totals and your top-scanning tables.',
  },
  {
    icon: ShieldCheck,
    title: 'Your branding & PIN security',
    desc: 'Customize your logo and cover photos while keeping separate Owner and Staff PINs so billing and settings stay private.',
  },
];

export const FeaturesSection: React.FC = () => (
  <section
    id="features"
    aria-labelledby="features-heading"
    className="scroll-mt-24 mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24"
  >
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
        Features
      </p>
      <h2
        id="features-heading"
        className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
      >
        Everything you need to run loyalty at the counter
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
        One connected toolkit covering Overview, Redeem Desk, Guests, Offers &amp; Campaigns, Tables &amp; QR, and Branding &amp; Billing.
      </p>
    </div>

    <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURES.map(({ icon: Icon, title, desc }) => (
        <div key={title} className="tb-card tb-card-hover p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F1E3] text-[#966F2F]">
            <Icon className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h3 className="font-display mt-4 text-xl font-semibold text-[#1F1A17]">{title}</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[#6B6056]">{desc}</p>
        </div>
      ))}
    </div>
  </section>
);

const AUDIENCES = [
  {
    eyebrow: 'For your guests',
    title: 'A reward pass they actually keep',
    icon: Sparkles,
    bullets: [
      'Scan the table QR and get a pass in about 20 seconds',
      'Zero app downloads, sign-ups, or passwords required',
      'Track welcome offers and digital stamps in one link',
      'One-tap unsubscribe anytime from marketing messages',
    ],
  },
  {
    eyebrow: 'For your counter staff',
    title: 'Fast billing without clutter',
    icon: Smartphone,
    bullets: [
      'Separate Staff PIN keeps Counter Mode simple and safe',
      'Scan and redeem guest passes in about 3 seconds',
      'Dedicated Android counter app (.apk) ready to install',
      'No access to owner billing, exports, or plan settings',
    ],
  },
  {
    eyebrow: 'For you, the owner',
    title: 'Full visibility, minimal upkeep',
    icon: Palette,
    bullets: [
      'Overview dashboard for scans, redemptions, and top tables',
      'Ready-made segments for birthdays, unused passes, and 30d+ idle',
      'Run WhatsApp and email campaigns without external API bills',
      'Manage branding, offers, and Razorpay/UPI billing in one place',
    ],
  },
];

export const AudiencesSection: React.FC = () => (
  <section
    id="experience"
    aria-labelledby="experience-heading"
    className="scroll-mt-24 border-y border-[#E6DFD3] bg-[#F3EEE5]/50"
  >
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
            Built for everyone at the table
          </p>
          <h2
            id="experience-heading"
            className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
          >
            Simple for guests, effortless for staff, clear for owners
          </h2>
        </div>
        <a
          href="/TableBack.apk"
          download
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-sm font-semibold text-[#1F1A17] transition hover:border-[#B58A42]"
        >
          <Download className="h-4 w-4 text-[#966F2F]" strokeWidth={1.85} />
          Download Android counter app
        </a>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {AUDIENCES.map(({ eyebrow, title, icon: Icon, bullets }) => (
          <div key={eyebrow} className="tb-card tb-card-hover flex flex-col p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F1E3] text-[#966F2F]">
              <Icon className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
              {eyebrow}
            </p>
            <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#1F1A17]">{title}</h3>
            <ul className="mt-5 space-y-3 border-t border-[#E6DFD3] pt-5 text-[14px] leading-relaxed text-[#6B6056]">
              {bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#2D6A4F]" strokeWidth={2.25} />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const FAQS = [
  {
    q: 'Do my guests need to download an app?',
    a: 'No. Guests scan your QR code with their normal phone camera and receive their reward pass right in the browser in about 20 seconds — no app download or password needed.',
  },
  {
    q: 'Do I need my own WhatsApp Business API or Meta account?',
    a: 'No. WhatsApp campaign credits, WhatsApp pass receipts, and email delivery credits are already included inside your monthly TableBack plan. You do not pay separate Meta or Brevo API bills.',
  },
  {
    q: 'How do staff redeem rewards?',
    a: 'Counter staff open Counter Mode using their Staff PIN, scan the guest’s reward pass, and confirm the redemption in about 3 seconds. Discounts and visit stamps update automatically.',
  },
  {
    q: 'Can my staff see billing or campaign settings?',
    a: 'No. Your cafe uses two separate PINs: an Owner PIN for the dashboard, guest list, campaigns, and billing, and a Staff PIN restricted strictly to Counter Mode.',
  },
  {
    q: 'What kind of offers can I give?',
    a: 'You can offer a percentage off the bill, a flat ₹ discount, or a free item as your welcome pass. You can also turn on an optional digital stamp card — for example, 5 visits to earn a free iced coffee.',
  },
  {
    q: 'How do I pay?',
    a: 'Plans are prepaid monthly and paid via Razorpay or UPI right from the Branding & Billing tab inside your owner dashboard.',
  },
  {
    q: 'Can guests stop receiving messages?',
    a: 'Yes. Every guest can opt out or unsubscribe at any time, and TableBack automatically groups them under the opted-out segment so future campaigns skip them.',
  },
  {
    q: 'Is there an Android app?',
    a: 'Yes. You can download the TableBack Android APK directly from this page for fast counter use alongside the web dashboard.',
  },
];

export const FaqSection: React.FC = () => (
  <section
    id="faq"
    aria-labelledby="faq-heading"
    className="scroll-mt-24 border-t border-[#E6DFD3] bg-[#F3EEE5]/45"
  >
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
            FAQ
          </p>
          <h2
            id="faq-heading"
            className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
          >
            Common questions from cafe owners
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
            Clear answers on setup, staff access, messaging credits, and billing.
          </p>
        </div>

        <div className="tb-card mt-10 divide-y divide-[#E6DFD3] overflow-hidden">
          {FAQS.map((item) => (
            <details key={item.q} className="group">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left text-[15px] font-semibold text-[#1F1A17] transition hover:bg-[#FAF7F2]/80">
                <span>{item.q}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[#966F2F] transition-transform duration-200 group-open:rotate-180"
                  strokeWidth={2}
                />
              </summary>
              <div className="px-6 pb-5 pt-0 text-[15px] leading-relaxed text-[#6B6056]">
                {item.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export const FinalCtaSection: React.FC<CtaProps> = ({ onSignup, onLogin }) => (
  <section aria-labelledby="cta-heading" className="mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
    <div className="relative overflow-hidden rounded-3xl bg-[#1F1A17] px-6 py-14 text-center text-[#FAF7F2] sm:px-12 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(181,138,66,0.32),transparent_62%)]"
      />
      <div className="relative mx-auto max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D7B26D]">
          Get started today
        </p>
        <h2
          id="cta-heading"
          className="font-display mt-3 text-3xl font-semibold tracking-tight text-[#FAF7F2] sm:text-4xl lg:text-[44px]"
        >
          Ready to bring your guests back?
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-[#D8CEBF]">
          Create your cafe account in minutes, print your branded QR standee, and start turning table scans into repeat visits.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onSignup}
            className="tb-btn-primary inline-flex w-full items-center justify-center gap-2 px-7 py-3.5 text-sm sm:w-auto sm:text-[15px]"
          >
            Create your cafe account
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="inline-flex w-full items-center justify-center rounded-xl border border-[#FAF7F2]/25 bg-transparent px-7 py-3.5 text-sm font-semibold text-[#FAF7F2] transition hover:border-[#B58A42] hover:bg-[#FAF7F2]/10 sm:w-auto sm:text-[15px]"
          >
            Log in
          </button>
        </div>
      </div>
    </div>
  </section>
);

export const LandingFooter: React.FC<FooterProps> = ({ onLoginOwner, onLoginCashier }) => (
  <footer className="border-t border-[#E6DFD3] bg-[#FAF7F2]">
    <div className="mx-auto max-w-6xl px-6 py-14 sm:px-8">
      <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-4">
        <div className="sm:col-span-2 md:col-span-1">
          <BrandLogo size="sm" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#6B6056]">
            QR loyalty passes, stamp cards, and automated repeat-visit campaigns built for Indian cafes and restaurants.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
            Product
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#6B6056]">
            <li>
              <a href="#how-it-works" className="transition hover:text-[#1F1A17]">
                How it works
              </a>
            </li>
            <li>
              <a href="#features" className="transition hover:text-[#1F1A17]">
                Features
              </a>
            </li>
            <li>
              <a href="#plans" className="transition hover:text-[#1F1A17]">
                Pricing
              </a>
            </li>
            <li>
              <Link to="/preview-animation" className="transition hover:text-[#1F1A17]">
                3D pass preview
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
            For cafes
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#6B6056]">
            <li>
              <button type="button" onClick={onLoginOwner} className="transition hover:text-[#1F1A17]">
                Cafe login
              </button>
            </li>
            <li>
              <button type="button" onClick={onLoginCashier} className="transition hover:text-[#1F1A17]">
                Counter staff login
              </button>
            </li>
            <li>
              <a href="/TableBack.apk" download className="transition hover:text-[#1F1A17]">
                Download Android app
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-[#966F2F]">
            Support
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#6B6056]">
            <li>
              <a href="#faq" className="transition hover:text-[#1F1A17]">
                FAQ
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-[#E6DFD3] pt-6 text-xs text-[#6B6056] sm:flex-row sm:items-center">
        <span>&copy; {new Date().getFullYear()} TableBack &middot; Made in India for Indian caf&eacute;s</span>
        <span>Prepaid monthly plans &middot; Razorpay &amp; UPI</span>
      </div>
    </div>
  </footer>
);

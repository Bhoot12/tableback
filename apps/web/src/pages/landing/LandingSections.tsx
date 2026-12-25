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
  Play,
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
    className="relative scroll-mt-24 overflow-hidden border-b border-[#E6DFD3]"
  >
    {/* Atmospheric sunlit specialty cafe background photo */}
    <img
      src="/images/hero-cafe-bg.jpg"
      alt=""
      aria-hidden="true"
      fetchPriority="high"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-30"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAF7F2] via-[#FAF7F2]/92 to-[#FAF7F2]/65"
    />

    <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#B58A42]/35 bg-[#F7F1E3]/95 px-3.5 py-1.5 text-xs font-semibold text-[#966F2F] shadow-sm">
            <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
            QR loyalty &amp; WhatsApp retention for Indian cafes
          </span>

          <h1
            id="hero-heading"
            className="font-display mt-5 text-4xl font-semibold leading-[1.06] tracking-tight text-[#1F1A17] sm:text-5xl lg:text-[56px]"
          >
            Turn first-time cafe guests into weekly regulars.
          </h1>

          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#4E453D] sm:text-[17px]">
            Place a branded QR standee on every table or billing counter. Guests unlock a browser reward pass in 20 seconds without installing an app, while TableBack runs digital stamp cards, birthday invites, and WhatsApp win-back campaigns on one flat monthly plan starting at ₹500.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={onSignup}
              className="tb-btn-primary inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 text-sm shadow-sm sm:w-auto sm:text-[15px]"
            >
              Create your cafe account
              <ArrowRight className="h-4 w-4" strokeWidth={1.85} />
            </button>
            <a
              href="#walkthrough"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8CEBF] bg-white/95 px-5 py-3.5 text-sm font-semibold text-[#1F1A17] shadow-sm transition hover:border-[#B58A42] sm:w-auto"
            >
              <Play className="h-4 w-4 fill-[#966F2F] text-[#966F2F]" strokeWidth={1.75} />
              Watch 48-sec guide
            </a>
          </div>

          <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-2.5 border-t border-[#E6DFD3] pt-5 text-xs font-medium text-[#4E453D] sm:flex sm:flex-wrap sm:gap-x-6">
            {[
              'No app download for guests',
              'Live in 10 minutes',
              'WhatsApp & email credits included',
              'Works with any POS',
            ].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" strokeWidth={2.25} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Live Interactive Reward Pass Demo Card */}
        <div className="relative lg:col-span-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 -z-10 rounded-[36px] bg-[radial-gradient(circle_at_60%_45%,rgba(181,138,66,0.3),transparent_68%)] blur-2xl"
          />
          <div className="tb-card overflow-hidden bg-white/95 p-5 shadow-[0_24px_65px_-26px_rgba(31,26,23,0.42)] backdrop-blur-sm sm:p-6">
            <div className="mb-2 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#1F1A17]">
                  Live guest pass preview
                </p>
                <p className="mt-0.5 text-xs text-[#6B6056]">
                  What opens on your customer&rsquo;s phone 20 seconds after scanning Table 4.
                </p>
              </div>
              <Link
                to="/preview-animation"
                className="shrink-0 rounded-full border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1 text-[11px] font-semibold text-[#966F2F] transition hover:border-[#B58A42]"
              >
                Try 3D preview
              </Link>
            </div>
            <CuteCrewPullAnimation
              cafeName="Roast & Grain"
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

const BUILT_FOR_ITEMS = [
  { label: 'Specialty cafes', icon: Coffee },
  { label: 'Artisan bakeries', icon: Croissant },
  { label: 'Dine-in restaurants', icon: UtensilsCrossed },
  { label: 'Dessert & ice-cream bars', icon: IceCreamCone },
  { label: 'Chai bars & cloud kitchens', icon: Store },
  { label: 'Salons & retail counters', icon: Scissors },
];

export const BuiltForStrip: React.FC = () => (
  <section aria-label="Hospitality formats supported by TableBack" className="border-b border-[#E6DFD3] bg-white/85">
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 sm:px-8 lg:flex-row lg:items-center lg:gap-8">
      <p className="shrink-0 text-xs font-semibold text-[#966F2F]">
        Built for Indian counters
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
  'First-time diners pay via UPI and walk out without leaving a phone number or birthday.',
  'Printed paper punch cards disappear in wallets, get washed in pockets, or get stamped twice.',
  'Customer birthdays, Diwali evenings, and slow weekday afternoons pass with zero follow-up.',
  'Running your own Meta WhatsApp Business API and email software adds complex approvals and surprise per-message bills.',
];

const WITH_POINTS = [
  'Every table scan builds your owned guest directory and hands out a branded welcome pass in 20 seconds.',
  'Browser-based digital stamp cards stay on the guest’s phone and verify cleanly at the counter.',
  'Birthday invites fire 7 days early and on the day itself, alongside festival drops and 30-day win-backs.',
  'WhatsApp campaign credits, WhatsApp receipts, and Brevo emails sit inside one predictable prepaid monthly fee.',
];

export const ProblemSolutionSection: React.FC = () => (
  <section
    id="why"
    aria-labelledby="why-heading"
    className="scroll-mt-24 mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24"
  >
    <div className="max-w-2xl">
      <p className="text-sm font-semibold text-[#966F2F]">
        Why cafes switch to TableBack
      </p>
      <h2
        id="why-heading"
        className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
      >
        Great coffee wins the first visit. TableBack wins visits two through ten.
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
        Independent cafes spend thousands on rent, Instagram reels, and aggregator discounts to attract new faces, yet lose touch the moment the bill clears. TableBack replaces forgotten paper cards and expensive enterprise CRMs with a fast table-to-counter loop.
      </p>
    </div>

    <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-[#E6DFD3] bg-[#F3EEE5]/60 p-6 sm:p-8">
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
    img: '/images/step-qr-standee.jpg',
    alt: 'Brushed-brass cafe QR standee beside a perforated stamp card and rosetta latte art on linen',
    icon: QrCode,
    title: 'Print your branded table QR standee',
    desc: 'Upload your cafe logo, generate unique QR codes for every table, and download print-ready A5 standees. Guests scan with their camera and claim a welcome pass in 20 seconds.',
  },
  {
    step: '02',
    img: '/images/step-counter-redeem.jpg',
    alt: 'Baristas serving returning regulars across a warm illuminated coffee shop counter',
    icon: ShieldCheck,
    title: 'Baristas redeem passes in 3 seconds',
    desc: 'Counter staff sign into Counter Mode with their own Staff PIN on any browser or the Android counter app. One quick scan verifies % off, flat ₹ discounts, free items, and digital stamps.',
  },
  {
    step: '03',
    img: '/images/step-friends-return.jpg',
    alt: 'Group of friends clinking iced coffees and cappuccinos around a wooden cafe table',
    icon: CalendarHeart,
    title: 'Birthday & festival invites run on schedule',
    desc: 'TableBack reaches out 7 days before each guest’s birthday and again on the morning itself, while letting you launch Diwali, Holi, and weekend specials in two clicks.',
  },
  {
    step: '04',
    img: '/images/step-craft-growth.jpg',
    alt: 'Specialty barista pouring pour-over coffee in warm amber light while growing regular footfall',
    icon: TrendingUp,
    title: 'Measure repeat visits by table & segment',
    desc: 'See which tables generate the most scans, how many welcome passes convert into second visits, and how many prepaid WhatsApp and email credits remain this cycle.',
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
        <p className="text-sm font-semibold text-[#966F2F]">
          How TableBack works
        </p>
        <h2
          id="how-heading"
          className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
        >
          Four simple steps from table scan to loyal regular
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
          Built around real rush-hour Indian cafe counters, requiring zero hardware purchases or POS migrations.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.step} className="tb-card tb-card-hover flex flex-col overflow-hidden">
              <div className="relative h-48 w-full overflow-hidden">
                <img
                  src={card.img}
                  alt={card.alt}
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                  loading="lazy"
                />
                <span className="tabular-nums absolute left-3.5 top-3.5 rounded-full bg-[#1F1A17]/90 px-2.5 py-0.5 text-[11px] font-bold text-[#FAF7F2] shadow-sm">
                  Step {card.step}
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
    title: 'Welcome pass & instant offers',
    desc: 'Set up percentage-off rewards, flat ₹ discounts, or complimentary menu items triggered right after a guest scans your table QR code.',
  },
  {
    icon: Ticket,
    title: 'Paperless digital stamp card',
    desc: 'Reward repeat coffee habits (such as buy 5 drinks, get the 6th free) inside the guest’s existing browser link without paper cards.',
  },
  {
    icon: ScanLine,
    title: '3-second Counter Mode scanner',
    desc: 'Give billing staff a clean mobile or tablet scanner that verifies reward passes and increments stamps fast during weekend rushes.',
  },
  {
    icon: CalendarHeart,
    title: '7-day birthday invitations',
    desc: 'Capture each diner’s day and month at sign-up so TableBack invites them back a week ahead of their birthday with a group offer.',
  },
  {
    icon: RefreshCcw,
    title: 'Automated win-back nudges',
    desc: 'Spot guests who have gone quiet for 30 days and send a warm WhatsApp or email incentive to pull them back through the door.',
  },
  {
    icon: MessageCircle,
    title: 'Bundled WhatsApp & email credits',
    desc: 'Launch Diwali, Holi, Monsoon menu, or live-music announcements using prepaid credits included right inside your monthly plan.',
  },
  {
    icon: Users,
    title: 'Smart guest CRM & segments',
    desc: 'Filter your owned customer list by birthday month, unused welcome pass, redeemed regulars, 30d+ inactive, or opted-out status.',
  },
  {
    icon: BarChart3,
    title: 'Table-wise QR standee studio',
    desc: 'Generate printable branded QR cards tagged per table (T01, T02, Patio) so you know exactly which seating zones drive sign-ups.',
  },
  {
    icon: ShieldCheck,
    title: 'Owner & Staff PIN isolation',
    desc: 'Keep billing, customer CSV exports, and campaign controls locked behind your Owner PIN while counter staff access only redemption.',
  },
];

export const FeaturesSection: React.FC = () => (
  <section
    id="features"
    aria-labelledby="features-heading"
    className="scroll-mt-24 mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24"
  >
    <div className="max-w-2xl">
      <p className="text-sm font-semibold text-[#966F2F]">
        Complete cafe loyalty stack
      </p>
      <h2
        id="features-heading"
        className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
      >
        Everything required to run QR loyalty, stamps, and WhatsApp retention
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
        One lightweight workspace covering Overview Analytics, Counter Redeem Desk, Guest Segments, Offers &amp; Campaigns, Table QR Studio, and Prepaid Billing.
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
    title: 'A reward pass they keep without installing an app',
    icon: Sparkles,
    bullets: [
      'Scan the table QR and claim a pass in roughly 20 seconds',
      'Runs straight in Chrome or Safari with zero app downloads or OTP friction',
      'Tracks welcome discounts and digital visit stamps inside one bookmarkable ticket',
      'Includes instant one-tap unsubscribe from promotional messages',
    ],
  },
  {
    eyebrow: 'For your counter staff',
    title: 'Three-second redemption without billing clutter',
    icon: Smartphone,
    bullets: [
      'Dedicated Staff PIN opens Counter Mode cleanly on any counter phone',
      'Scan the guest QR pass to verify rewards and punch stamps in 3 seconds',
      'Installable Android counter app (.apk) ready for dedicated cashier devices',
      'Zero visibility into owner billing, guest exports, or campaign settings',
    ],
  },
  {
    eyebrow: 'For cafe owners',
    title: 'Clear repeat-visit numbers and predictable costs',
    icon: Palette,
    bullets: [
      'Track table-wise scans, verified redemptions, and live prepaid credit bars',
      'Target birthdays, unused passes, and 30-day quiet guests in two clicks',
      'Send official WhatsApp and Brevo emails without managing Meta API accounts',
      'Pay flat monthly plans via Razorpay or UPI with no annual lock-in',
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
          <p className="text-sm font-semibold text-[#966F2F]">
            Built for every role at the counter
          </p>
          <h2
            id="experience-heading"
            className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
          >
            Fast for diners, effortless for cashiers, transparent for owners
          </h2>
        </div>
        <a
          href="/TableBack.apk"
          download
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#D8CEBF] bg-white px-4 py-2.5 text-sm font-semibold text-[#1F1A17] shadow-sm transition hover:border-[#B58A42]"
        >
          <Download className="h-4 w-4 text-[#966F2F]" strokeWidth={1.85} />
          Download Android counter app (.apk)
        </a>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {AUDIENCES.map(({ eyebrow, title, icon: Icon, bullets }) => (
          <div key={eyebrow} className="tb-card tb-card-hover flex flex-col p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F1E3] text-[#966F2F]">
              <Icon className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="mt-4 text-xs font-semibold text-[#966F2F]">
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

export const LANDING_FAQS = [
  {
    q: 'Do my cafe guests need to download an app to collect loyalty stamps?',
    a: 'No. Guests scan your tabletop or counter QR standee with their standard smartphone camera and receive a branded reward pass directly in their browser in about 20 seconds. Zero Play Store or App Store downloads are required.',
  },
  {
    q: 'Do I need my own WhatsApp Business API, Meta approval, or Brevo account?',
    a: 'No. TableBack bundles official WhatsApp campaign credits, WhatsApp pass receipts, and Brevo email credits directly inside your flat monthly plan. Cafe owners never enter API keys or receive surprise Meta invoices.',
  },
  {
    q: 'Does TableBack work alongside Petpooja, Posist, or a manual billing desk?',
    a: 'Yes. TableBack runs independently alongside Petpooja, Posist, SlickPOS, DotPe, or a simple cash register. Staff verify rewards in Counter Mode on any phone or Android tablet in 3 seconds and apply the discount during billing with zero POS lock-in.',
  },
  {
    q: 'How much does TableBack cost compared to other Indian restaurant loyalty software?',
    a: 'TableBack uses flat prepaid monthly tiers: Starter at ₹500/month, Growth at ₹1,000/month, and Pro at ₹2,000/month via Razorpay or UPI. Unlike enterprise suites charging ₹20,000 to ₹39,000 per year upfront, you can start small and scale month to month.',
  },
  {
    q: 'How do counter staff redeem a customer reward pass or add a visit stamp?',
    a: 'Cashiers sign in with their dedicated Staff PIN in Counter Mode, scan the guest’s QR pass (or type the short pass code), and confirm redemption in about 3 seconds. Both welcome discounts and digital stamp progress update right away.',
  },
  {
    q: 'Can my counter staff see my revenue analytics, customer phone list, or billing settings?',
    a: 'No. Every cafe sets two separate PINs during signup: an Owner PIN for analytics, guest segments, campaigns, and billing, and a Staff PIN restricted strictly to Counter Mode pass redemption.',
  },
  {
    q: 'What types of cafe offers and digital stamp cards can I configure?',
    a: 'You can launch a percentage discount (such as 20% off your next visit), a flat ₹ discount (such as ₹100 off bills over ₹500), or a free signature item. You can also turn on a digital punch card like collect 5 visits for a free iced coffee.',
  },
  {
    q: 'How do automated birthday and quiet-guest win-back campaigns work?',
    a: 'When guests claim their first pass, they pick their birthday day and month. TableBack sends a birthday invite 7 days early and on the day itself, and lets you nudge guests who have been inactive for 30 days or more.',
  },
  {
    q: 'Can I track which tables in my cafe generate the most QR scans?',
    a: 'Yes. Inside the Table QR Studio, you can create individual QR codes for each table, counter, or takeaway bag insert and print matching standees. Your owner overview ranks your top-scanning tables automatically.',
  },
  {
    q: 'How do guests opt out or unsubscribe from WhatsApp and email messages?',
    a: 'Every guest can reply STOP on WhatsApp or tap the unsubscribe link on their pass or email. TableBack immediately moves them into the opted-out suppression list so future promotional broadcasts skip them.',
  },
  {
    q: 'Is Indian DLT SMS supported if I want SMS in addition to WhatsApp and email?',
    a: 'Yes. Starter, Growth, and Pro plans focus on high-open-rate WhatsApp and email by default, while Indian DLT-compliant SMS credits are available as an optional add-on when your outlet needs SMS reach.',
  },
  {
    q: 'Is there a dedicated Android app for my billing counter?',
    a: 'Yes. You can download the TableBack Android counter APK directly from this website and install it on your billing desk phone or tablet for one-tap Counter Mode access.',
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
          <p className="text-sm font-semibold text-[#966F2F]">
            Frequently asked questions
          </p>
          <h2
            id="faq-heading"
            className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
          >
            Straight answers for Indian cafe and restaurant owners
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
            Details on QR setup, POS compatibility, WhatsApp credits, staff access, and prepaid monthly billing.
          </p>
        </div>

        <div className="tb-card mt-10 divide-y divide-[#E6DFD3] overflow-hidden">
          {LANDING_FAQS.map((item) => (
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
    <div className="relative overflow-hidden rounded-3xl bg-[#1F1A17] px-6 py-14 text-center text-[#FAF7F2] shadow-[0_28px_70px_-28px_rgba(31,26,23,0.65)] sm:px-12 sm:py-20">
      <img
        src="/images/bg-espresso-roast.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(181,138,66,0.3),rgba(31,26,23,0.88)_68%)]"
      />
      <div className="relative mx-auto max-w-2xl">
        <p className="text-sm font-semibold text-[#E5C687]">
          Go live before tomorrow&rsquo;s morning rush
        </p>
        <h2
          id="cta-heading"
          className="font-display mt-3 text-3xl font-semibold tracking-tight text-[#FAF7F2] sm:text-4xl lg:text-[44px]"
        >
          Ready to turn table scans into regulars?
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-[#D8CEBF]">
          Create your cafe account in minutes, print your branded QR standees, and start capturing repeat visits on a flat prepaid plan starting at ₹500 a month.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onSignup}
            className="tb-btn-primary inline-flex w-full items-center justify-center gap-2 px-7 py-3.5 text-sm sm:w-auto sm:text-[15px]"
          >
            Create your cafe account
            <ArrowRight className="h-4 w-4" strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="inline-flex w-full items-center justify-center rounded-xl border border-[#FAF7F2]/30 bg-[#1F1A17]/40 px-7 py-3.5 text-sm font-semibold text-[#FAF7F2] backdrop-blur-sm transition hover:border-[#B58A42] hover:bg-[#FAF7F2]/10 sm:w-auto sm:text-[15px]"
          >
            Log in to dashboard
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
            QR loyalty passes, digital stamp cards, 3-second Counter Mode redemption, and automated WhatsApp and email retention built for independent Indian cafes, bakeries, and restaurants.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#966F2F]">
            Explore TableBack
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#6B6056]">
            <li>
              <a href="#walkthrough" className="transition hover:text-[#1F1A17]">
                48-second product guide
              </a>
            </li>
            <li>
              <a href="#calculator" className="transition hover:text-[#1F1A17]">
                Repeat-visit ROI calculator
              </a>
            </li>
            <li>
              <a href="#how-it-works" className="transition hover:text-[#1F1A17]">
                How QR loyalty works
              </a>
            </li>
            <li>
              <a href="#features" className="transition hover:text-[#1F1A17]">
                Platform features
              </a>
            </li>
            <li>
              <a href="#compare" className="transition hover:text-[#1F1A17]">
                TableBack vs POS suites
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#966F2F]">
            For cafe teams
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#6B6056]">
            <li>
              <button type="button" onClick={onLoginOwner} className="transition hover:text-[#1F1A17]">
                Cafe owner login
              </button>
            </li>
            <li>
              <button type="button" onClick={onLoginCashier} className="transition hover:text-[#1F1A17]">
                Counter staff login
              </button>
            </li>
            <li>
              <Link to="/preview-animation" className="transition hover:text-[#1F1A17]">
                Interactive 3D pass preview
              </Link>
            </li>
            <li>
              <a href="/TableBack.apk" download className="transition hover:text-[#1F1A17]">
                Download Android counter app
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#966F2F]">
            Pricing &amp; help
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#6B6056]">
            <li>
              <a href="#plans" className="transition hover:text-[#1F1A17]">
                Monthly prepaid plans
              </a>
            </li>
            <li>
              <a href="#playbooks" className="transition hover:text-[#1F1A17]">
                Cafe &amp; bakery playbooks
              </a>
            </li>
            <li>
              <a href="#faq" className="transition hover:text-[#1F1A17]">
                Owner FAQ
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 border-t border-[#E6DFD3] pt-6 text-xs leading-relaxed text-[#6B6056]">
        <p>
          Designed for neighborhood coffee roasters, specialty cafes, artisan bakeries, chai bars, dessert parlours, and dine-in restaurants across Bengaluru, Mumbai, Delhi NCR, Pune, Hyderabad, Chennai, Jaipur, Kolkata, Ahmedabad, and Goa.
        </p>
        <div className="mt-4 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
          <span>&copy; {new Date().getFullYear()} TableBack &middot; Built in India for independent cafes</span>
          <span>Prepaid monthly plans &middot; Razorpay &amp; UPI</span>
        </div>
      </div>
    </div>
  </footer>
);

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Download, Minus } from 'lucide-react';
import {
  HandwrittenSideNote,
  LiveCounterScanWidget,
  LiveWhatsAppPreviewWidget,
  ScrollReveal,
} from './CreativeWidgets';

export const EditorialSpreadsSection: React.FC = () => (
  <section
    id="how-it-works"
    aria-label="How TableBack fits into your cafe"
    className="relative scroll-mt-20 overflow-hidden bg-[#FBF9F5]"
  >
    <div className="mx-auto max-w-6xl divide-y divide-[#14110E]/10 px-6 sm:px-8">
      {/* SPREAD 01 — At the table (Padded Gallery Frame + Floating Kaapi Flatlay Inset) */}
      <article className="grid grid-cols-1 items-center gap-12 py-20 lg:grid-cols-12 lg:gap-14 lg:py-28">
        <ScrollReveal className="lg:col-span-6">
          <div className="relative pb-8 pr-4 sm:pb-10 sm:pr-8">
            <div className="tb-gallery-frame">
              <div className="overflow-hidden rounded-xl bg-[#EFE9DF]">
                <img
                  src="/images/scene-table-scan.jpg"
                  alt="Cafe guest at a sunlit wooden table scanning a brushed-brass QR standee beside a latte and croissant"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
            {/* Secondary overlapping gallery print (bespoke filter kaapi & terrazzo flatlay!) */}
            <div className="tb-float-slow absolute bottom-0 right-0 hidden w-44 rounded-2xl border border-[#14110E]/10 bg-white p-2 shadow-[0_20px_45px_-16px_rgba(20,17,14,0.3)] sm:block">
              <div className="overflow-hidden rounded-xl">
                <img
                  src="/images/studio-table-loyalty.jpg"
                  alt="South Indian brass filter kaapi, iced latte, croissants, and brass tabletop QR standee on terrazzo"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <p className="mt-1.5 px-1 text-[10px] font-semibold text-[#5C534A]">
                Table T04 &middot; 20-sec scan
              </p>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={90} className="lg:col-span-6">
          <span className="inline-flex items-center rounded-full bg-[#FDF4E8] px-3 py-1 text-xs font-bold text-[#A5611E]">
            01 &middot; At the table
          </span>
          <h2 className="font-display mt-3.5 text-3xl font-bold leading-[1.08] tracking-tight text-[#14110E] sm:text-[40px]">
            No app downloads. Just a standee beside the coffee.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#5C534A] sm:text-base">
            Nobody wants to download a loyalty app while waiting for a cappuccino. Guests point their regular phone camera at your TableBack QR standee, enter their name, mobile number, and birthday, and watch a wax-sealed envelope unseal their browser reward pass in 20 seconds.
          </p>
          <ul className="mt-6 space-y-3 border-t border-[#14110E]/10 pt-6 text-sm font-medium text-[#14110E]">
            {[
              'Print A5 standees tagged per table (T01, T02, Patio) from your dashboard',
              'Offer % off, flat ₹ discount, free item, or a 5-visit digital stamp card',
              'Opens straight in Chrome or Safari and delivers a copy to WhatsApp',
            ].map((pt) => (
              <li key={pt} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E6F4EC] text-[#1B5E43]">
                  <Check className="h-3 w-3" strokeWidth={2.6} />
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </ScrollReveal>
      </article>

      {/* SPREAD 02 — At the counter (Padded Gallery Frame + Interactive Live 3-Sec Scanner Widget!) */}
      <article className="grid grid-cols-1 items-center gap-12 py-20 lg:grid-cols-12 lg:gap-14 lg:py-28">
        <ScrollReveal className="lg:order-2 lg:col-span-6">
          <div className="tb-gallery-frame">
            <div className="overflow-hidden rounded-xl bg-[#EFE9DF]">
              <img
                src="/images/scene-counter-redeem.jpg"
                alt="Indian barista at a terrazzo coffee bar scanning a regular guest smartphone while serving an iced latte"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={90} className="lg:order-1 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-[#E6F4EC] px-3 py-1 text-xs font-bold text-[#1B5E43]">
              02 &middot; At the billing desk
            </span>
            <HandwrittenSideNote text="Try tapping scan below!" direction="down-left" />
          </div>
          <h2 className="font-display mt-3.5 text-3xl font-bold leading-[1.08] tracking-tight text-[#14110E] sm:text-[40px]">
            Three-second redemption that stays out of your POS.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#5C534A] sm:text-base">
            Keep Petpooja, Posist, SlickPOS, or your simple cash register untouched. Cashiers open Counter Mode with a separate Staff PIN (or our Android counter app), scan the guest pass, and punch the digital stamp before the next bill prints.
          </p>

          {/* Interactive Live Motion-Graphic Counter Mode Demo! */}
          <div className="mt-6">
            <LiveCounterScanWidget />
          </div>
        </ScrollReveal>
      </article>

      {/* SPREAD 03 — Between visits (Padded Gallery Frame + Interactive WhatsApp Preview Widget!) */}
      <article className="grid grid-cols-1 items-center gap-12 py-20 lg:grid-cols-12 lg:gap-14 lg:py-28">
        <ScrollReveal className="lg:col-span-6">
          <div className="tb-gallery-frame">
            <div className="overflow-hidden rounded-xl bg-[#EFE9DF]">
              <img
                src="/images/scene-birthday-table.jpg"
                alt="Four young Indian friends laughing around a sunlit cafe table with a birthday chocolate cake and iced coffees"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={90} className="lg:col-span-6">
          <span className="inline-flex items-center rounded-full bg-[#FDF4E8] px-3 py-1 text-xs font-bold text-[#A5611E]">
            03 &middot; Between visits
          </span>
          <h2 className="font-display mt-3.5 text-3xl font-bold leading-[1.08] tracking-tight text-[#14110E] sm:text-[40px]">
            Birthdays and quiet weeks handled without Meta API bills.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#5C534A] sm:text-base">
            Setting up your own WhatsApp Business API takes weeks and leaves you chasing surprise per-message bills. TableBack connects your Meta-verified number through official Cloud API and bundles strict monthly WhatsApp credits right into your flat plan.
          </p>

          {/* Interactive Live WhatsApp Message Switcher! */}
          <div className="mt-6">
            <LiveWhatsAppPreviewWidget />
          </div>
        </ScrollReveal>
      </article>

      {/* SPREAD 04 — Bakery Counters, Filter Kaapi & Takeaway Bags (Paired Studio Gallery Diptych!) */}
      <article className="grid grid-cols-1 items-center gap-12 py-20 lg:grid-cols-12 lg:gap-14 lg:py-28">
        <ScrollReveal className="lg:order-2 lg:col-span-6">
          <div className="grid grid-cols-12 items-end gap-3.5">
            <div className="tb-gallery-frame col-span-7">
              <div className="overflow-hidden rounded-xl bg-[#EFE9DF]">
                <img
                  src="/images/scene-bakery-counter.jpg"
                  alt="Sunlit artisan Indian bakery counter with sourdough, croissants, cold brew bottles, kraft bags, and a brass QR standee"
                  loading="lazy"
                  className="aspect-[4/4.6] w-full object-cover"
                />
              </div>
            </div>
            <div className="col-span-5 space-y-3.5">
              <div className="tb-gallery-frame">
                <div className="overflow-hidden rounded-xl bg-[#EFE9DF]">
                  <img
                    src="/images/studio-table-loyalty.jpg"
                    alt="Filter kaapi in brass tumbler, iced coffee, croissants, and brass QR standee on speckled terrazzo"
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                </div>
              </div>
              <div className="rounded-2xl border border-[#14110E]/10 bg-[#14110E] p-4 text-[#FBF9F5]">
                <p className="font-display text-lg font-bold text-[#F2B872]">Takeaway bags too</p>
                <p className="mt-1 text-xs leading-relaxed text-[#D5CBC0]">
                  Slip a QR card inside delivery bags so aggregator buyers walk in direct next time.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={90} className="lg:order-1 lg:col-span-6">
          <span className="inline-flex items-center rounded-full bg-[#E6F4EC] px-3 py-1 text-xs font-bold text-[#1B5E43]">
            04 &middot; Dine-in &amp; takeaway
          </span>
          <h2 className="font-display mt-3.5 text-3xl font-bold leading-[1.08] tracking-tight text-[#14110E] sm:text-[40px]">
            Built for coffee bars, bakeries, chai spots, and cloud kitchens.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#5C534A] sm:text-base">
            Specialty roasters place brass standees on every table. Bakeries keep one next to the UPI scanner. Cloud kitchens print the QR right on takeaway stickers to build their own guest list instead of paying 25% delivery commissions forever.
          </p>
          <ul className="mt-6 space-y-3 border-t border-[#14110E]/10 pt-6 text-sm font-medium text-[#14110E]">
            {[
              'Track which table or counter tent drives the highest scan-to-redemption rate',
              'Segment guests by birthday month, unused welcome pass, or 30d+ inactive',
              'Export your own guest directory anytime with full ownership',
            ].map((pt) => (
              <li key={pt} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E6F4EC] text-[#1B5E43]">
                  <Check className="h-3 w-3" strokeWidth={2.6} />
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </ScrollReveal>
      </article>
    </div>
  </section>
);

const PRODUCT_SCREENS = [
  {
    id: 'guest',
    tab: 'Guest Pass',
    route: '/q/your-cafe',
    headline: 'A living perforated ticket guests keep in their browser.',
    summary:
      'Opens directly from the phone camera in under two seconds. Includes our wax-sealed envelope reveal, peeking mascot buddy, unique pass code, and animated coffee stamp bar.',
    items: [
      { label: 'Sign-up fields', value: 'Name, +91 WhatsApp mobile, and birthday day & month' },
      { label: 'Reward formats', value: 'Percentage off, flat ₹ off, free item, or multi-visit stamp card' },
      { label: 'Delivery confirmation', value: 'Instant Meta WhatsApp pass receipt or browser bookmark' },
      { label: 'Privacy & consent', value: 'Built-in opt-in toggle plus instant STOP opt-out' },
    ],
    img: '/images/step-qr-standee.jpg',
    imgAlt: 'Brushed brass QR standee beside a perforated loyalty stamp ticket and latte art on cream linen',
  },
  {
    id: 'counter',
    tab: 'Counter Mode',
    route: '/c/your-cafe/cashier',
    headline: 'A stripped-down scanner built for weekend rush hour.',
    summary:
      'Staff sign in with their own 4 to 8 digit Staff PIN. No revenue numbers, no CSV exports, and no billing controls. Just fast pass verification and stamping.',
    items: [
      { label: 'Verification speed', value: 'Scan guest QR or enter short code in ~3 seconds' },
      { label: 'Counter hardware', value: 'Runs in any phone browser or the installable Android APK' },
      { label: 'POS compatibility', value: 'Works alongside Petpooja, Posist, SlickPOS, DotPe, or cash registers' },
      { label: 'Access isolation', value: 'Restricted strictly to redemption and stamp punching' },
    ],
    img: '/images/scene-counter-redeem.jpg',
    imgAlt: 'Barista redeeming a guest pass across the cafe billing counter',
  },
  {
    id: 'owner',
    tab: 'Owner Dashboard',
    route: '/dashboard',
    headline: 'Five calm tabs. Zero spreadsheet maintenance.',
    summary:
      'Check scan totals, top-performing tables, guest segments, scheduled automations, and live prepaid message credit bars from your phone or laptop.',
    items: [
      { label: 'Guest segments', value: 'Birthday month, unused pass, redeemed, 30d+ quiet, opted out' },
      { label: 'QR Standee Studio', value: 'Print-ready branded standees with individual table tracking' },
      { label: 'Prepaid credit bars', value: 'Live visibility into WhatsApp campaign & receipt limits plus burst shield' },
      { label: 'Billing', value: 'Flat monthly prepaid plans paid via Razorpay or UPI' },
    ],
    img: '/images/studio-video-poster.jpg',
    imgAlt: 'Sunlit specialty cafe table with brushed-brass QR standee, latte art, and croissant',
  },
];

export const ProductScreensSection: React.FC = () => {
  const [activeId, setActiveId] = useState<string>('guest');
  const current = PRODUCT_SCREENS.find((s) => s.id === activeId) || PRODUCT_SCREENS[0];

  return (
    <section
      id="product-screens"
      aria-labelledby="screens-heading"
      className="relative scroll-mt-20 overflow-hidden bg-[#14110E] text-[#FBF9F5]"
    >
      {/* Bespoke generated luxury obsidian-espresso velvet architectural backdrop */}
      <img
        src="/images/bg-espresso-velvet.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(100deg, rgba(20,17,14,0.88) 0%, rgba(20,17,14,0.72) 55%, rgba(20,17,14,0.45) 100%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-8 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F2B872]">
                Inside the product
              </p>
              <h2
                id="screens-heading"
                className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-[42px]"
              >
                One system. Three focused screens.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#D5CBC0]">
                Every person at your cafe sees only what they need. Nothing extra to learn.
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="TableBack product surfaces">
              {PRODUCT_SCREENS.map((screen) => {
                const selected = screen.id === activeId;
                return (
                  <button
                    key={screen.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveId(screen.id)}
                    className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      selected
                        ? 'bg-[#C87A2B] text-white shadow-lg'
                        : 'border border-white/20 bg-white/5 text-[#DDD4C8] hover:border-[#F2B872] hover:text-white'
                    }`}
                  >
                    {screen.tab}
                  </button>
                );
              })}
            </div>
          </div>
        </ScrollReveal>

        <div key={current.id} className="tb-pass-enter mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <span className="inline-block rounded-md bg-white/10 px-2.5 py-1 font-mono text-xs text-[#F2B872]">
              {current.route}
            </span>
            <h3 className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl">
              {current.headline}
            </h3>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#D5CBC0]">
              {current.summary}
            </p>

            <dl className="mt-7 divide-y divide-white/15 border-y border-white/15 text-sm">
              {current.items.map((row) => (
                <div key={row.label} className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-medium text-[#B3A89D] sm:col-span-4">{row.label}</dt>
                  <dd className="text-[#FBF9F5] sm:col-span-8">{row.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-7 flex flex-wrap items-center gap-5 text-sm">
              <Link
                to="/preview-animation"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 font-semibold text-[#F6D6A4] transition hover:bg-white/20 hover:text-white"
              >
                Open live animation studio
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
              </Link>
              <a
                href="/TableBack.apk"
                download
                className="inline-flex items-center gap-1.5 font-medium text-[#DDD4C8] transition hover:text-white"
              >
                <Download className="h-4 w-4 text-[#F2B872]" strokeWidth={1.85} />
                Download Android counter APK
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            {/* Dark padded gallery mat frame */}
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3 shadow-2xl backdrop-blur-sm">
              <div className="overflow-hidden rounded-xl bg-[#211C19]">
                <img
                  src={current.img}
                  alt={current.imgAlt}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const COMPARE_ROWS = [
  {
    criterion: 'Cost for one outlet',
    tb: '₹500 to ₹2,000 / month prepaid',
    paper: 'Reprinting costs every month',
    suites: '₹20,000 to ₹39,000 / year + GST',
    apps: '25% to 30% commission per order',
  },
  {
    criterion: 'POS requirement',
    tb: 'Works with any POS or none',
    paper: 'None',
    suites: 'Locked to supported POS terminals',
    apps: 'Requires aggregator tablet',
  },
  {
    criterion: 'Meta WhatsApp Cloud included',
    tb: true,
    paper: false,
    suites: 'Separate Meta API & credit top-ups',
    apps: false,
  },
  {
    criterion: 'Birthday & 30-day reminders',
    tb: true,
    paper: false,
    suites: true,
    apps: false,
  },
  {
    criterion: 'You own the guest phone list',
    tb: true,
    paper: false,
    suites: true,
    apps: false,
  },
];

function cellValue(v: boolean | string, strong = false) {
  if (v === true) {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B5E43]">
        <Check className="h-4 w-4" strokeWidth={2.5} />
        Yes
      </span>
    );
  }
  if (v === false) {
    return (
      <span className="inline-flex items-center gap-1 text-[#8E8276]">
        <Minus className="h-4 w-4" strokeWidth={2} />
        No
      </span>
    );
  }
  return <span className={strong ? 'font-semibold text-[#14110E]' : 'text-[#5C534A]'}>{v}</span>;
}

export const HonestComparisonSection: React.FC = () => (
  <section id="compare" aria-labelledby="compare-heading" className="scroll-mt-20 border-b border-[#14110E]/10 bg-[#FBF9F5]">
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-24">
      <ScrollReveal>
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#A5611E]">
            Honest comparison
          </p>
          <h2
            id="compare-heading"
            className="font-display mt-2 text-3xl font-bold tracking-tight text-[#14110E] sm:text-[40px]"
          >
            Built for independent cafes, not 50-outlet chains.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#5C534A]">
            Annual restaurant CRM bundles like Reelo or Petpooja marketing suites cost ₹20,000 to ₹39,000 upfront every year. TableBack gives single-outlet cafes and small groups the loyalty pass, digital stamps, and WhatsApp follow-ups month by month.
          </p>
        </div>

        <div className="mt-10 overflow-x-auto rounded-2xl border border-[#14110E]/10 bg-white p-2 shadow-[0_18px_45px_-28px_rgba(20,17,14,0.16)] sm:p-4">
          <table className="w-full min-w-[660px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#14110E]/15">
                <th scope="col" className="px-4 py-3.5 font-semibold text-[#14110E]">
                  What you care about
                </th>
                <th scope="col" className="rounded-t-xl bg-[#FDF4E8] px-4 py-3.5 font-bold text-[#A5611E]">
                  TableBack
                </th>
                <th scope="col" className="px-4 py-3.5 font-medium text-[#5C534A]">
                  Paper punch cards
                </th>
                <th scope="col" className="px-4 py-3.5 font-medium text-[#5C534A]">
                  Annual POS suites
                </th>
                <th scope="col" className="px-4 py-3.5 font-medium text-[#5C534A]">
                  Delivery apps
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#14110E]/10">
              {COMPARE_ROWS.map((row) => (
                <tr key={row.criterion}>
                  <th scope="row" className="px-4 py-4 font-semibold text-[#14110E]">
                    {row.criterion}
                  </th>
                  <td className="bg-[#FDF4E8]/60 px-4 py-4">{cellValue(row.tb, true)}</td>
                  <td className="px-4 py-4">{cellValue(row.paper)}</td>
                  <td className="px-4 py-4">{cellValue(row.suites)}</td>
                  <td className="px-4 py-4">{cellValue(row.apps)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScrollReveal>
    </div>
  </section>
);

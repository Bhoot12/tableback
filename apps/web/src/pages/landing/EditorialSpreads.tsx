import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Download, Minus } from 'lucide-react';

interface Spread {
  id: string;
  label: string;
  title: string;
  body: string;
  points: string[];
  img: string;
  alt: string;
  reverse?: boolean;
}

const SPREADS: Spread[] = [
  {
    id: 'at-the-table',
    label: '01 · At the table',
    title: 'No app downloads. Just a brass or printed standee by the coffee.',
    body: 'Nobody wants to download a cafe loyalty app while waiting for a cappuccino. Guests scan your TableBack QR code with their normal phone camera, type their name, WhatsApp number, and birthday, and receive a perforated browser reward pass in 20 seconds.',
    points: [
      'Print A5 standees tagged per table (T01, T02, Patio) from your dashboard',
      'Offer a percentage off, flat ₹ discount, free item, or 5-visit digital stamp card',
      'Pass opens right inside Chrome or Safari and saves to WhatsApp',
    ],
    img: '/images/scene-table-scan.jpg',
    alt: 'Cafe guest at a sunlit wooden table scanning a brushed-brass QR standee beside a latte and croissant',
  },
  {
    id: 'at-the-counter',
    label: '02 · At the billing counter',
    title: 'Three-second redemption that stays out of your POS.',
    body: 'You do not need to replace Petpooja, Posist, SlickPOS, or your cash register. Give cashiers a separate Staff PIN for Counter Mode on any phone or our Android counter app. They scan the guest pass, verify the reward, punch the digital stamp, and move on to the next bill.',
    points: [
      'Separate Owner PIN and Staff PIN keep billing and customer lists private',
      'Stops double redemptions and forged paper stamp cards',
      'Installable Android counter APK included on every plan',
    ],
    img: '/images/scene-counter-redeem.jpg',
    alt: 'Indian barista at a terrazzo coffee bar scanning a regular guest smartphone while serving an iced latte',
    reverse: true,
  },
  {
    id: 'between-visits',
    label: '03 · Between visits',
    title: 'Birthdays, Diwali drops, and quiet weeks run on bundled credits.',
    body: 'Setting up your own Meta WhatsApp Business API and email provider takes weeks of approvals and leaves you chasing surprise per-message bills. TableBack includes official WhatsApp and Brevo email credits inside your flat monthly plan.',
    points: [
      'Birthday invites go out 7 days ahead and again on the birthday morning',
      'Win-back reminders reach guests who have not visited in 30 days',
      'Every message supports instant STOP reply and one-tap opt-out',
    ],
    img: '/images/scene-birthday-table.jpg',
    alt: 'Four young Indian friends laughing around a sunlit cafe table with a birthday chocolate cake and iced coffees',
  },
  {
    id: 'beyond-tables',
    label: '04 · Dine-in, bakery counters, and takeaway bags',
    title: 'Use the same QR on counter tents and delivery packaging.',
    body: 'Coffee roasters put standees on every table. Bakeries keep one right beside the UPI QR at checkout. Cloud kitchens and QSRs stick the QR on takeaway boxes so people who first found you on Zomato or Swiggy walk in direct next time.',
    points: [
      'Works for cafes, bakeries, chai bars, dessert parlours, and dine-in restaurants',
      'See which table or counter QR brings in the highest scan-to-redemption rate',
      'Export or segment your guest list anytime by birthday month or visit status',
    ],
    img: '/images/scene-bakery-counter.jpg',
    alt: 'Sunlit artisan Indian bakery counter with sourdough, croissants, cold brew bottles, kraft bags, and a brass QR standee',
    reverse: true,
  },
];

export const EditorialSpreadsSection: React.FC = () => (
  <section id="how-it-works" aria-label="How TableBack fits into your cafe" className="scroll-mt-20 bg-[#FAF7F2]">
    <div className="mx-auto max-w-6xl divide-y divide-[#1F1A17]/10 px-6 sm:px-8">
      {SPREADS.map((spread) => (
        <article
          key={spread.id}
          className="grid grid-cols-1 items-center gap-10 py-16 lg:grid-cols-12 lg:gap-14 lg:py-24"
        >
          <div className={`lg:col-span-6 ${spread.reverse ? 'lg:order-2' : ''}`}>
            <div className="overflow-hidden rounded-xl bg-[#EFE9DF] ring-1 ring-[#1F1A17]/10">
              <img
                src={spread.img}
                alt={spread.alt}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>

          <div className={`lg:col-span-6 ${spread.reverse ? 'lg:order-1' : ''}`}>
            <p className="tabular-nums text-xs font-semibold text-[#966F2F]">
              {spread.label}
            </p>
            <h2 className="font-display mt-3 text-3xl font-medium leading-[1.12] tracking-tight text-[#1F1A17] sm:text-[36px]">
              {spread.title}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#5E544B] sm:text-base">
              {spread.body}
            </p>
            <ul className="mt-6 space-y-3 border-t border-[#1F1A17]/10 pt-6 text-sm text-[#1F1A17]">
              {spread.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4F]" strokeWidth={2.2} />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </div>
  </section>
);

const PRODUCT_SCREENS = [
  {
    id: 'guest',
    tab: 'Guest Pass',
    route: '/q/your-cafe',
    headline: 'A perforated mobile ticket guests keep in their browser.',
    summary:
      'Opens directly from the phone camera in under two seconds. Displays your cafe logo, welcome reward, unique pass code, and digital stamp progress.',
    items: [
      { label: 'Sign-up fields', value: 'Name, +91 mobile, birthday day & month, optional email' },
      { label: 'Reward formats', value: 'Percentage off, flat ₹ off, free item, or multi-visit stamp card' },
      { label: 'Delivery confirmation', value: 'Instant WhatsApp pass receipt or browser bookmark' },
      { label: 'Privacy & consent', value: 'Built-in opt-in toggle plus one-tap unsubscribe link' },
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
    headline: 'Five clear tabs. Zero spreadsheet maintenance.',
    summary:
      'Check scan totals, top-performing tables, guest segments, scheduled automations, and live prepaid message credit bars from your phone or laptop.',
    items: [
      { label: 'Guest segments', value: 'Birthday month, unused pass, redeemed, 30d+ quiet, opted out' },
      { label: 'QR Standee Studio', value: 'Print-ready branded standees with individual table tracking' },
      { label: 'Prepaid credit bars', value: 'Live visibility into WhatsApp marketing, utility, and email quotas' },
      { label: 'Billing', value: 'Flat monthly prepaid plans paid via Razorpay or UPI' },
    ],
    img: '/images/hero-cafe-bg.jpg',
    imgAlt: 'Sunlit specialty cafe interior with terrazzo espresso bar and warm wood tables',
  },
];

export const ProductScreensSection: React.FC = () => {
  const [activeId, setActiveId] = useState<string>('guest');
  const current = PRODUCT_SCREENS.find((s) => s.id === activeId) || PRODUCT_SCREENS[0];

  return (
    <section
      id="product-screens"
      aria-labelledby="screens-heading"
      className="scroll-mt-20 bg-[#171412] text-[#FAF7F2]"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
        <div className="flex flex-col justify-between gap-6 border-b border-[#FAF7F2]/12 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <h2
              id="screens-heading"
              className="font-display text-3xl font-medium tracking-tight text-[#FAF7F2] sm:text-4xl"
            >
              One system. Three focused screens.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#C9BFB4]">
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
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    selected
                      ? 'bg-[#FAF7F2] text-[#171412]'
                      : 'border border-[#FAF7F2]/18 text-[#D8CEBF] hover:border-[#B58A42] hover:text-[#FAF7F2]'
                  }`}
                >
                  {screen.tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs text-[#E5C687]">{current.route}</p>
            <h3 className="font-display mt-2 text-2xl font-medium text-[#FAF7F2] sm:text-3xl">
              {current.headline}
            </h3>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#C9BFB4]">
              {current.summary}
            </p>

            <dl className="mt-8 divide-y divide-[#FAF7F2]/12 border-y border-[#FAF7F2]/12 text-sm">
              {current.items.map((row) => (
                <div key={row.label} className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-medium text-[#A89E93] sm:col-span-4">{row.label}</dt>
                  <dd className="text-[#FAF7F2] sm:col-span-8">{row.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-7 flex flex-wrap items-center gap-5 text-sm">
              <Link
                to="/preview-animation"
                className="inline-flex items-center gap-1.5 font-medium text-[#E5C687] transition hover:text-[#FAF7F2]"
              >
                Open live 3D pass preview
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.85} />
              </Link>
              <a
                href="/TableBack.apk"
                download
                className="inline-flex items-center gap-1.5 font-medium text-[#D8CEBF] transition hover:text-[#FAF7F2]"
              >
                <Download className="h-4 w-4 text-[#E5C687]" strokeWidth={1.85} />
                Download Android counter APK
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-[#FAF7F2]/12 bg-[#211C19]">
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
    criterion: 'WhatsApp & email included',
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
      <span className="inline-flex items-center gap-1.5 font-medium text-[#2D6A4F]">
        <Check className="h-4 w-4" strokeWidth={2.3} />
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
  return <span className={strong ? 'font-semibold text-[#1F1A17]' : 'text-[#5E544B]'}>{v}</span>;
}

export const HonestComparisonSection: React.FC = () => (
  <section id="compare" aria-labelledby="compare-heading" className="scroll-mt-20 border-b border-[#1F1A17]/10 bg-[#FAF7F2]">
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-24">
      <div className="max-w-2xl">
        <h2
          id="compare-heading"
          className="font-display text-3xl font-medium tracking-tight text-[#1F1A17] sm:text-4xl"
        >
          Built for independent cafes, not 50-outlet chains.
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-[#5E544B]">
          Annual restaurant CRM bundles like Reelo or Petpooja marketing suites cost ₹20,000 to ₹39,000 upfront every year. TableBack gives single-outlet cafes and small groups the loyalty pass, digital stamps, and WhatsApp follow-ups month by month.
        </p>
      </div>

      <div className="mt-10 overflow-x-auto">
        <table className="w-full min-w-[660px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-[#1F1A17]/20">
              <th scope="col" className="py-3.5 pr-4 font-semibold text-[#1F1A17]">
                What you care about
              </th>
              <th scope="col" className="bg-[#F3EEE5] px-4 py-3.5 font-semibold text-[#1F1A17]">
                TableBack
              </th>
              <th scope="col" className="px-4 py-3.5 font-medium text-[#6B6056]">
                Paper punch cards
              </th>
              <th scope="col" className="px-4 py-3.5 font-medium text-[#6B6056]">
                Annual POS suites
              </th>
              <th scope="col" className="pl-4 py-3.5 font-medium text-[#6B6056]">
                Delivery apps
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F1A17]/10">
            {COMPARE_ROWS.map((row) => (
              <tr key={row.criterion}>
                <th scope="row" className="py-4 pr-4 font-medium text-[#1F1A17]">
                  {row.criterion}
                </th>
                <td className="bg-[#F3EEE5]/65 px-4 py-4">{cellValue(row.tb, true)}</td>
                <td className="px-4 py-4">{cellValue(row.paper)}</td>
                <td className="px-4 py-4">{cellValue(row.suites)}</td>
                <td className="pl-4 py-4">{cellValue(row.apps)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </section>
);

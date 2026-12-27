import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, CheckCheck, Download, Lock, Minus, ScanLine } from 'lucide-react';
import { LiveCounterScanWidget, LiveWhatsAppPreviewWidget } from './CreativeWidgets';

interface VerticalPlaybook {
  id: string;
  tag: string;
  accent: string;
  pillBg: string;
  pillInk: string;
  name: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  qrPlacement: string;
  welcomeOffer: string;
  stampCadence: string;
  whatsAppFollowUp: string;
}

const FEATURED_PLAYBOOKS: VerticalPlaybook[] = [
  {
    id: 'salon',
    tag: 'Salons and grooming',
    accent: '#C62828',
    pillBg: '#FEF2F2',
    pillInk: '#A31F1F',
    name: 'Salons and Grooming',
    subtitle: 'Hair salons, barbershops, and nail studios',
    image: '/images/v4-vertical-salon.jpg',
    imageAlt: 'Upscale Indian hair salon reception counter with brushed brass standee and client scanning with smartphone',
    qrPlacement: 'Reception desk and styling mirror trays',
    welcomeOffer: '₹200 off next haircut or blow-dry',
    stampCadence: '4 visits unlock a complimentary hair spa',
    whatsAppFollowUp: '35-day trim nudge and birthday week upgrade',
  },
  {
    id: 'cafe',
    tag: 'Cafes and bakeries',
    accent: '#0F6A6B',
    pillBg: '#EBF7F7',
    pillInk: '#0D595A',
    name: 'Specialty Cafes and Bakeries',
    subtitle: 'Coffee roasters, chai bars, and patisseries',
    image: '/images/v4-vertical-cafe.jpg',
    imageAlt: 'Sunlit specialty Indian coffee bar counter with pastries, pour-over coffee, and brass tabletop standee',
    qrPlacement: 'Tables, pastry counter, and takeaway bags',
    welcomeOffer: '20% off next beverage or croissant order',
    stampCadence: '5 coffees unlock the 6th drink free',
    whatsAppFollowUp: 'Birthday cake slice invite and weekend roast drop',
  },
  {
    id: 'spa',
    tag: 'Spas and ayurveda',
    accent: '#146C43',
    pillBg: '#E8F6EE',
    pillInk: '#115B38',
    name: 'Spas and Wellness Studios',
    subtitle: 'Skincare lounges, massage studios, and salons',
    image: '/images/v4-vertical-spa.jpg',
    imageAlt: 'Serene Indian wellness spa reception with rolled linen towels, eucalyptus stems, and brass tabletop standee',
    qrPlacement: 'Intake lounge and checkout console',
    welcomeOffer: 'Complimentary 15-minute add-on next visit',
    stampCadence: '4 sessions unlock 25% off the fifth',
    whatsAppFollowUp: '30-day quiet-client return and weekday calm slot',
  },
  {
    id: 'boutique',
    tag: 'Clothing boutiques',
    accent: '#3730A3',
    pillBg: '#EEF2FF',
    pillInk: '#312E81',
    name: 'Boutiques and Handloom Retail',
    subtitle: 'Apparel labels, footwear, and lifestyle stores',
    image: '/images/v4-vertical-boutique.jpg',
    imageAlt: 'Contemporary Indian clothing boutique checkout desk with folded handloom textiles and brass standee',
    qrPlacement: 'Billing counter and kraft bag inserts',
    welcomeOffer: '₹300 off next purchase above ₹2,000',
    stampCadence: '3 purchases unlock early festive access',
    whatsAppFollowUp: 'Diwali preview alert and seasonal clearance note',
  },
  {
    id: 'sweets',
    tag: 'Sweets & snacks',
    accent: '#B45309',
    pillBg: '#FFFBEB',
    pillInk: '#92400E',
    name: 'Mithai, Namkeen & Snacks',
    subtitle: 'Traditional sweet shops, chaat corners, and snack counters',
    image: '/images/v4-vertical-sweets.jpg',
    imageAlt: 'Warm sunlit Indian mithai and namkeen counter with brass trays and brushed brass tabletop QR standee',
    qrPlacement: 'Billing counter and festival gift boxes',
    welcomeOffer: 'Free mini samosa or sweet bite (₹5 cost)',
    stampCadence: '6 visits unlock a free snack box',
    whatsAppFollowUp: 'Diwali hamper drops & VIP customer picks',
  },
  {
    id: 'gym',
    tag: 'Gyms & fitness',
    accent: '#1D4ED8',
    pillBg: '#EFF6FF',
    pillInk: '#1E40AF',
    name: 'Gyms and Fitness Studios',
    subtitle: 'Neighborhood gyms, yoga rooms, and CrossFit boxes',
    image: '/images/v4-vertical-gym.jpg',
    imageAlt: 'Sunlit modern Indian gym reception desk with rolled spruce green towels and brushed brass QR standee',
    qrPlacement: 'Check-in desk and reception wall',
    welcomeOffer: '1 free guest workout pass for a friend',
    stampCadence: '10 check-ins unlock a free PT intro / shake',
    whatsAppFollowUp: '14-day absent-member nudge & renewal reminder',
  },
  {
    id: 'restaurant',
    tag: 'Restaurants and bistros',
    accent: '#C2410C',
    pillBg: '#FFF4ED',
    pillInk: '#9A3412',
    name: 'Neighborhood Restaurants and Bistros',
    subtitle: 'All-day diners, bistro rooms, and cloud kitchens',
    image: '/images/v4-vertical-restaurant.jpg',
    imageAlt: 'Modern Indian neighborhood bistro table in afternoon light with small plates and brushed brass standee',
    qrPlacement: 'Dining tables, bill folders, and delivery boxes',
    welcomeOffer: 'Free starter or dessert on next dine-in',
    stampCadence: '4 dine-in visits unlock flat ₹250 off',
    whatsAppFollowUp: 'Birthday table invite and Sunday tasting menu',
  },
];

const MORE_VERTICALS = [
  {
    name: 'Skin and Dental Clinics',
    accent: '#1D4ED8',
    placement: 'Reception desk and appointment cards',
    offer: '15% off follow-up consultation or scaling',
    followUp: '6-month hygiene reminder and birthday note',
  },
  {
    name: 'Fitness and Yoga Studios',
    accent: '#7E22CE',
    placement: 'Front check-in counter and locker room',
    offer: 'Free guest pass for a friend on renewal',
    followUp: '14-day attendance nudge and workshop alert',
  },
  {
    name: 'Pet Grooming',
    accent: '#B45309',
    placement: 'Check-out table and grooming pouches',
    offer: 'Free paw balm or nail trim next visit',
    followUp: '4-week bath cycle reminder on WhatsApp',
  },
];

const PlaybookSpecs: React.FC<{ item: VerticalPlaybook; onSignup: () => void }> = ({
  item,
  onSignup,
}) => (
  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
    <div>
      <span
        className="inline-flex items-center rounded-md px-2.5 py-1 text-[12px] font-semibold"
        style={{ backgroundColor: item.pillBg, color: item.pillInk }}
      >
        {item.tag}
      </span>
      <h3 className="font-editorial mt-3 text-2xl font-bold text-[#0D241C] sm:text-[26px]">
        {item.name}
      </h3>
      <p className="mt-1 text-[13px] text-[#465850]">{item.subtitle}</p>

      <dl className="mt-5 divide-y divide-[#D7DDD5] border-y border-[#D7DDD5] text-[13px]">
        <div className="grid grid-cols-12 gap-2 py-2.5">
          <dt className="col-span-5 text-[#465850]">QR placement</dt>
          <dd className="col-span-7 font-medium text-[#0D241C]">{item.qrPlacement}</dd>
        </div>
        <div className="grid grid-cols-12 gap-2 py-2.5">
          <dt className="col-span-5 text-[#465850]">Welcome offer</dt>
          <dd className="col-span-7 font-medium text-[#0D241C]">{item.welcomeOffer}</dd>
        </div>
        <div className="grid grid-cols-12 gap-2 py-2.5">
          <dt className="col-span-5 text-[#465850]">Stamp card</dt>
          <dd className="col-span-7 font-medium text-[#0D241C]">{item.stampCadence}</dd>
        </div>
        <div className="grid grid-cols-12 gap-2 py-2.5">
          <dt className="col-span-5 text-[#465850]">WhatsApp nudge</dt>
          <dd className="col-span-7 font-medium text-[#0D241C]">{item.whatsAppFollowUp}</dd>
        </div>
      </dl>
    </div>

    <div className="mt-5">
      <button
        type="button"
        onClick={onSignup}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0D241C] underline decoration-[#D94F2A] decoration-2 underline-offset-4 transition hover:text-[#BC3F1E]"
      >
        Start with this setup
        <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  </div>
);

export const VerticalPlaybooksSection: React.FC<{ onSignup: () => void }> = ({ onSignup }) => {
  const [salon, cafe, ...restPlaybooks] = FEATURED_PLAYBOOKS;

  return (
    <section
      id="verticals"
      aria-labelledby="verticals-heading"
      className="scroll-mt-20 border-b border-[#D7DDD5] bg-[#F7F8F6]"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-4 border-b border-[#D7DDD5] pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-[13px] font-medium text-[#465850]">
              Built for walk-in businesses across India
            </p>
            <h2
              id="verticals-heading"
              className="font-editorial mt-2 text-3xl font-bold tracking-tight text-[#0D241C] sm:text-5xl"
            >
              One retention playbook for every front desk.
            </h2>
          </div>
          <p className="max-w-sm text-[14px] leading-relaxed text-[#465850]">
            Each business sets its own QR placement, welcome offer, stamp cadence, and WhatsApp reminder schedule in minutes.
          </p>
        </div>

        {/* Asymmetric Top Editorial Row */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <article className="flex flex-col overflow-hidden rounded-xl border border-[#D7DDD5] bg-white lg:col-span-7">
            <div className="h-1 w-full shrink-0" style={{ backgroundColor: salon.accent }} aria-hidden="true" />
            <div className="overflow-hidden bg-[#EEF1EC]">
              <img
                src={salon.image}
                alt={salon.imageAlt}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
            <PlaybookSpecs item={salon} onSignup={onSignup} />
          </article>

          <article className="flex flex-col overflow-hidden rounded-xl border border-[#D7DDD5] bg-white lg:col-span-5">
            <div className="h-1 w-full shrink-0" style={{ backgroundColor: cafe.accent }} aria-hidden="true" />
            <div className="overflow-hidden bg-[#EEF1EC]">
              <img
                src={cafe.image}
                alt={cafe.imageAlt}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <PlaybookSpecs item={cafe} onSignup={onSignup} />
          </article>
        </div>

        {/* Second Editorial Row */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {restPlaybooks.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[#D7DDD5] bg-white"
            >
              <div className="h-1 w-full shrink-0" style={{ backgroundColor: item.accent }} aria-hidden="true" />
              <div className="overflow-hidden bg-[#EEF1EC]">
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <PlaybookSpecs item={item} onSignup={onSignup} />
            </article>
          ))}
        </div>

        {/* Compact Ledger Strip for Clinics, Fitness, and Pet Grooming */}
        <div className="mt-8 rounded-xl border border-[#D7DDD5] bg-[#EEF1EC] p-6">
          <p className="text-[13px] font-medium text-[#465850]">
            Also ready out of the box
          </p>
          <div className="mt-4 grid grid-cols-1 divide-y divide-[#D7DDD5] md:grid-cols-3 md:divide-x md:divide-y-0">
            {MORE_VERTICALS.map((row, idx) => (
              <div
                key={row.name}
                className={`${idx === 0 ? 'pb-4 md:pb-0 md:pr-6' : idx === 1 ? 'py-4 md:px-6 md:py-0' : 'pt-4 md:pl-6 md:pt-0'}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: row.accent }}
                    aria-hidden="true"
                  />
                  <h3 className="text-[15px] font-semibold text-[#0D241C]">{row.name}</h3>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#465850]">
                  <span className="font-medium text-[#0D241C]">QR:</span> {row.placement}.
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[#465850]">
                  <span className="font-medium text-[#0D241C]">Offer:</span> {row.offer}.
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[#465850]">
                  <span className="font-medium text-[#0D241C]">Follow-up:</span> {row.followUp}.
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export const EditorialSpreadsSection: React.FC = () => (
  <section
    id="how-it-works"
    aria-labelledby="how-it-works-heading"
    className="scroll-mt-20 border-b border-[#D7DDD5] bg-white"
  >
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-24">
      <div className="border-b border-[#D7DDD5] pb-8">
        <p className="text-[13px] font-medium text-[#465850]">How it works</p>
        <h2
          id="how-it-works-heading"
          className="font-editorial mt-2 text-3xl font-bold tracking-tight text-[#0D241C] sm:text-5xl"
        >
          Four steps from first scan to repeat visit.
        </h2>
      </div>

      <div className="divide-y divide-[#D7DDD5]">
        {/* Step 1 */}
        <article className="grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-12 lg:gap-14 lg:py-20">
          <div className="lg:col-span-6">
            <div className="grid grid-cols-12 items-end gap-3">
              <div className="col-span-7 overflow-hidden rounded-xl border border-[#D7DDD5] bg-[#EEF1EC]">
                <img
                  src="/images/v4-vertical-salon.jpg"
                  alt="Salon reception desk with brushed brass QR standee ready for client scans"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="col-span-5 overflow-hidden rounded-xl border border-[#D7DDD5] bg-[#EEF1EC]">
                <img
                  src="/images/v4-vertical-cafe.jpg"
                  alt="Cafe counter with brass tabletop standee beside espresso and croissants"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-center gap-3">
              <span className="tabular-nums flex h-7 w-7 items-center justify-center rounded-full bg-[#0D241C] text-[13px] font-semibold text-white">
                1
              </span>
              <span className="text-[13px] font-medium text-[#465850]">Reception, tables, or checkout</span>
            </div>
            <h3 className="font-editorial mt-3 text-2xl font-bold leading-tight text-[#0D241C] sm:text-4xl">
              Place QR standees at reception, tables, or checkout.
            </h3>
            <p className="mt-4 text-[15px] leading-relaxed text-[#465850]">
              Customers scan with their regular camera, enter their name, mobile number, and birthday, and receive a live browser reward pass in 20 seconds. No app download, no paper punch cards lost in wallets.
            </p>
            <ul className="mt-6 space-y-2.5 border-t border-[#D7DDD5] pt-5 text-[14px] text-[#0D241C]">
              {[
                'Tag standees separately by table, chair, bay, or billing desk',
                'Offer percentage off, flat ₹ discount, free add-on, or digital stamps',
                'Opens in Chrome or Safari and sends a copy on WhatsApp',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#146C43]" strokeWidth={2.4} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>

        {/* Step 2 */}
        <article className="grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-12 lg:gap-14 lg:py-20">
          <div className="lg:order-2 lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-[#D7DDD5] bg-[#EEF1EC]">
              <img
                src="/images/v4-step-counter-redeem.jpg"
                alt="Staff member at checkout scanning a customer smartphone reward pass"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:order-1 lg:col-span-6">
            <div className="flex items-center gap-3">
              <span className="tabular-nums flex h-7 w-7 items-center justify-center rounded-full bg-[#0D241C] text-[13px] font-semibold text-white">
                2
              </span>
              <span className="text-[13px] font-medium text-[#465850]">Billing desk</span>
            </div>
            <h3 className="font-editorial mt-3 text-2xl font-bold leading-tight text-[#0D241C] sm:text-4xl">
              Staff redeem passes in 3 seconds.
            </h3>
            <p className="mt-4 text-[15px] leading-relaxed text-[#465850]">
              Keep your existing POS, salon software, or cash register untouched. Cashiers sign into Counter Mode with a separate Staff PIN on any phone or the Android counter APK, verify the pass, and punch the next stamp.
            </p>
            <div className="mt-6">
              <LiveCounterScanWidget />
            </div>
          </div>
        </article>

        {/* Step 3 */}
        <article className="grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-12 lg:gap-14 lg:py-20">
          <div className="lg:col-span-6">
            <LiveWhatsAppPreviewWidget />
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-center gap-3">
              <span className="tabular-nums flex h-7 w-7 items-center justify-center rounded-full bg-[#0D241C] text-[13px] font-semibold text-white">
                3
              </span>
              <span className="text-[13px] font-medium text-[#465850]">Automated outreach</span>
            </div>
            <h3 className="font-editorial mt-3 text-2xl font-bold leading-tight text-[#0D241C] sm:text-4xl">
              Birthdays, festivals, and 30-day win-backs run on WhatsApp.
            </h3>
            <p className="mt-4 text-[15px] leading-relaxed text-[#465850]">
              No Meta Business API paperwork and no surprise per-message invoices. TableBack runs on official Meta WhatsApp Cloud credits bundled directly inside your flat monthly plan.
            </p>
            <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#D7DDD5] pt-5 sm:grid-cols-3">
              <div>
                <dt className="text-[12px] text-[#465850]">Birthday invites</dt>
                <dd className="mt-1 text-[14px] font-semibold text-[#0D241C]">7 days early and day-of</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#465850]">Quiet customers</dt>
                <dd className="mt-1 text-[14px] font-semibold text-[#0D241C]">30-day auto win-back</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#465850]">Consent control</dt>
                <dd className="mt-1 text-[14px] font-semibold text-[#0D241C]">Instant STOP opt-out</dd>
              </div>
            </dl>
          </div>
        </article>

        {/* Step 4 */}
        <article className="grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-12 lg:gap-14 lg:py-20">
          <div className="lg:order-1 lg:col-span-6">
            <div className="flex items-center gap-3">
              <span className="tabular-nums flex h-7 w-7 items-center justify-center rounded-full bg-[#0D241C] text-[13px] font-semibold text-white">
                4
              </span>
              <span className="text-[13px] font-medium text-[#465850]">Ownership and insight</span>
            </div>
            <h3 className="font-editorial mt-3 text-2xl font-bold leading-tight text-[#0D241C] sm:text-4xl">
              Track top counters and own your customer list.
            </h3>
            <p className="mt-4 text-[15px] leading-relaxed text-[#465850]">
              See which reception desk, dining table, takeaway bag, or printed invoice insert drives repeat visits. Export your full customer list anytime without lock-in or aggregator commissions.
            </p>
            <ul className="mt-6 space-y-2.5 border-t border-[#D7DDD5] pt-5 text-[14px] text-[#0D241C]">
              {[
                'Compare scan-to-redemption rates across counters and zones',
                'Filter segments by birthday month, unused pass, or 30d+ quiet',
                'Download your verified phone directory whenever you need it',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#146C43]" strokeWidth={2.4} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:order-2 lg:col-span-6">
            <div className="rounded-xl border border-[#D7DDD5] bg-[#EEF1EC] p-6">
              <p className="text-[13px] font-medium text-[#465850]">
                Every QR touchpoint rolls into one dashboard
              </p>
              <dl className="mt-5 divide-y divide-[#D7DDD5] border-y border-[#D7DDD5] text-[14px]">
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-[#465850]">Front reception standee</dt>
                  <dd className="tabular-nums font-semibold text-[#0D241C]">Track by branch or desk</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-[#465850]">Takeaway bag inserts</dt>
                  <dd className="tabular-nums font-semibold text-[#0D241C]">Convert delivery buyers direct</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-[#465850]">Printed invoice QR</dt>
                  <dd className="tabular-nums font-semibold text-[#0D241C]">Tag every billing counter</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-[#465850]">Customer data export</dt>
                  <dd className="font-semibold text-[#146C43]">100% yours, CSV anytime</dd>
                </div>
              </dl>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg border border-[#D7DDD5] bg-white px-3 py-3">
                  <p className="tabular-nums text-xl font-semibold text-[#0D241C]">20s</p>
                  <p className="mt-0.5 text-[12px] text-[#465850]">Scan to pass</p>
                </div>
                <div className="rounded-lg border border-[#D7DDD5] bg-white px-3 py-3">
                  <p className="tabular-nums text-xl font-semibold text-[#0D241C]">3s</p>
                  <p className="mt-0.5 text-[12px] text-[#465850]">Counter redeem</p>
                </div>
                <div className="rounded-lg border border-[#D7DDD5] bg-white px-3 py-3">
                  <p className="tabular-nums text-xl font-semibold text-[#0D241C]">0</p>
                  <p className="mt-0.5 text-[12px] text-[#465850]">Apps to install</p>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
);

const PRODUCT_SCREENS = [
  {
    id: 'pass' as const,
    tab: 'Customer Pass',
    route: '/q/your-business',
    headline: 'A browser reward pass customers keep in seconds.',
    summary:
      'Opens straight from the phone camera with zero download. Shows your brand name, live welcome offer, unique pass code, and digital stamp progress.',
    items: [
      { label: 'Sign-up fields', value: 'Name, +91 WhatsApp mobile, and birthday day and month' },
      { label: 'Reward types', value: 'Percentage off, flat ₹ off, free item, or multi-visit stamps' },
      { label: 'Delivery receipt', value: 'Instant Meta WhatsApp pass copy or browser bookmark' },
      { label: 'Privacy consent', value: 'Explicit opt-in toggle and instant STOP opt-out' },
    ],
  },
  {
    id: 'counter' as const,
    tab: 'Counter Mode',
    route: '/c/your-business/cashier',
    headline: 'A focused scanner built for busy checkouts.',
    summary:
      'Staff sign in with a separate 4 to 8 digit Staff PIN. Revenue numbers, exports, and billing controls stay hidden behind the owner PIN.',
    items: [
      { label: 'Redeem speed', value: 'Scan pass QR or type short code in about 3 seconds' },
      { label: 'Device support', value: 'Any smartphone browser or installable Android counter APK' },
      { label: 'Software setup', value: 'Runs beside any POS, salon software, or manual ledger' },
      { label: 'Role separation', value: 'Limited strictly to pass verification and stamp punching' },
    ],
  },
  {
    id: 'owner' as const,
    tab: 'Owner Dashboard',
    route: '/dashboard',
    headline: 'Clear segments and live credit meters in one screen.',
    summary:
      'Review scan volume, top-performing QR counters, scheduled WhatsApp automations, and prepaid message balances from phone or laptop.',
    items: [
      { label: 'Smart segments', value: 'Birthday month, unused pass, redeemed, 30d+ quiet, opted out' },
      { label: 'Standee Studio', value: 'Print-ready branded QR cards with per-counter tracking' },
      { label: 'Message limits', value: 'Live campaign and receipt bars plus hourly burst shield' },
      { label: 'Monthly billing', value: 'Flat prepaid plans via Razorpay or UPI, pause anytime' },
    ],
  },
];

const ProductScreenPreview: React.FC<{ screenId: 'pass' | 'counter' | 'owner' }> = ({
  screenId,
}) => {
  if (screenId === 'pass') {
    return (
      <div className="rounded-xl border border-white/15 bg-white/10 p-2.5 backdrop-blur-sm">
        <div className="overflow-hidden rounded-lg border border-[#D7DDD5] bg-[#F7F8F6] text-[#0D241C]">
          {/* Browser chrome bar */}
          <div className="flex items-center justify-between gap-3 border-b border-[#D7DDD5] bg-[#EEF1EC] px-3.5 py-2">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D7DDD5]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#D7DDD5]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#D7DDD5]" />
            </div>
            <span className="truncate rounded bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#465850]">
              tableback.in/q/studio-kora
            </span>
            <span className="w-6" aria-hidden="true" />
          </div>

          {/* Perforated reward pass card */}
          <div className="p-4 sm:p-5">
            <div className="overflow-hidden rounded-xl border border-[#D7DDD5] bg-white">
              <div className="bg-[#0D241C] px-4 py-3.5 text-white">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[12px] text-[#B8C7C0]">Reward pass</p>
                    <p className="font-editorial mt-0.5 text-[22px] font-bold leading-tight text-white">
                      Studio Kora Salon
                    </p>
                  </div>
                  <span className="rounded-md bg-[#146C43] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#E8F6EE] tabular-nums">
                    KRA-418
                  </span>
                </div>
              </div>

              <div className="p-4">
                <p className="text-[15px] font-semibold text-[#0D241C]">
                  ₹300 off haircut and wash
                </p>
                <p className="mt-0.5 text-[12px] text-[#465850]">
                  Show at reception or billing checkout
                </p>

                {/* Stamp progress 4/6 */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#465850]">Visit stamps</span>
                    <span className="tabular-nums font-semibold text-[#0D241C]">4 / 6</span>
                  </div>
                  <div className="mt-2 grid grid-cols-6 gap-2" aria-label="4 of 6 visit stamps collected">
                    {[1, 2, 3, 4, 5, 6].map((dot) => (
                      <div
                        key={dot}
                        className={`flex h-7 items-center justify-center rounded-md border text-[11px] font-semibold ${
                          dot <= 4
                            ? 'border-[#D94F2A] bg-[#D94F2A] text-white'
                            : 'border-[#D7DDD5] bg-[#EEF1EC] text-[#6A7B73]'
                        }`}
                      >
                        {dot <= 4 ? <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> : dot}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Perforation divider */}
              <div className="relative border-t border-dashed border-[#D7DDD5]">
                <span
                  aria-hidden="true"
                  className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full border border-[#D7DDD5] bg-[#F7F8F6]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full border border-[#D7DDD5] bg-[#F7F8F6]"
                />
              </div>

              <div className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#E8F6EE] px-2 py-1 text-[11px] font-semibold text-[#146C43]">
                    <CheckCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                    Sent on WhatsApp
                  </span>
                  <p className="mt-2 text-[11px] leading-snug text-[#465850]">
                    Reply STOP anytime to opt out.
                  </p>
                </div>

                <div className="shrink-0 rounded-lg border border-[#D7DDD5] bg-white p-1.5">
                  <svg
                    width="58"
                    height="58"
                    viewBox="0 0 21 21"
                    fill="#0D241C"
                    aria-hidden="true"
                  >
                    <path d="M0 0h7v7H0V0zm1 1v5h5V1H1zm1 1h3v3H2V2zm12-2h7v7h-7V0zm1 1v5h5V1h-5zm1 1h3v3h-3V2zM0 14h7v7H0v-7zm1 1v5h5v-5H1zm1 1h3v3H2v-3zm7-14h2v2H9V2zm3 0h1v3h-1V2zM9 6h4v2H9V6zm-1 3h2v2H8V9zm3 0h3v1h-3V9zm4 0h2v3h-2V9zm3 0h3v2h-3V9zM9 12h2v3H9v-3zm3 1h3v2h-3v-2zm4 0h2v2h-2v-2zm3 1h2v3h-2v-3zM9 17h4v2H9v-2zm5 1h3v3h-3v-3zm4 1h3v2h-3v-2z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (screenId === 'counter') {
    return (
      <div className="rounded-xl border border-white/15 bg-white/10 p-2.5 backdrop-blur-sm">
        <div className="mx-auto max-w-sm overflow-hidden rounded-xl border border-[#234539] bg-[#0D241C] text-[#F7F8F6]">
          {/* Staff PIN locked header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/15 bg-[#123026] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10">
                <ScanLine className="h-4 w-4 text-white" strokeWidth={1.9} />
              </span>
              <span className="text-[13px] font-semibold text-white">Counter Mode</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#D4DDD8]">
              <Lock className="h-3 w-3" strokeWidth={2} />
              Staff PIN locked
            </span>
          </div>

          <div className="p-4">
            {/* Camera scan viewport */}
            <div className="relative flex flex-col items-center justify-center rounded-lg border border-white/20 bg-[#081A14] px-4 py-5">
              <span
                aria-hidden="true"
                className="absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-[#D94F2A]"
              />
              <span
                aria-hidden="true"
                className="absolute right-3 top-3 h-4 w-4 border-r-2 border-t-2 border-[#D94F2A]"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-[#D94F2A]"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-[#D94F2A]"
              />

              <svg
                width="60"
                height="60"
                viewBox="0 0 21 21"
                fill="#F7F8F6"
                aria-hidden="true"
                className="opacity-90"
              >
                <path d="M0 0h7v7H0V0zm1 1v5h5V1H1zm1 1h3v3H2V2zm12-2h7v7h-7V0zm1 1v5h5V1h-5zm1 1h3v3h-3V2zM0 14h7v7H0v-7zm1 1v5h5v-5H1zm1 1h3v3H2v-3zm7-14h2v2H9V2zm3 0h1v3h-1V2zM9 6h4v2H9V6zm-1 3h2v2H8V9zm3 0h3v1h-3V9zm4 0h2v3h-2V9zm3 0h3v2h-3V9zM9 12h2v3H9v-3zm3 1h3v2h-3v-2zm4 0h2v2h-2v-2zm3 1h2v3h-2v-3zM9 17h4v2H9v-2zm5 1h3v3h-3v-3zm4 1h3v2h-3v-2z" />
              </svg>

              <div className="mt-3 flex items-center gap-2">
                <span className="font-mono text-[13px] font-semibold tracking-tight text-white tabular-nums">
                  TBK-204
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#146C43] px-2 py-0.5 text-[11px] font-semibold text-[#E8F6EE]">
                  <Check className="h-3 w-3" strokeWidth={2.6} />
                  Verified
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#B8C7C0]">Pass active at checkout</p>
            </div>

            {/* Quick redeem buttons */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between rounded-lg bg-[#D94F2A] px-3.5 py-2.5 text-[13px] font-semibold text-white">
                <span>Apply ₹100 off</span>
                <Check className="h-4 w-4" strokeWidth={2.4} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 text-[13px] font-medium text-[#F7F8F6]">
                <span>Add 1 visit stamp</span>
                <span className="tabular-nums text-[12px] text-[#C6D3CC]">3 / 5</span>
              </div>
            </div>

            <p className="mt-3.5 border-t border-white/15 pt-3 text-center text-[11px] text-[#B8C7C0]">
              Redeem only. Billing and customer exports stay hidden.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const scanSpots = [
    { label: 'Reception desk', share: 44 },
    { label: 'Table T04', share: 28 },
    { label: 'Takeaway bag', share: 19 },
  ];

  return (
    <div className="rounded-xl border border-white/15 bg-white/10 p-2.5 backdrop-blur-sm">
      <div className="overflow-hidden rounded-lg border border-[#D7DDD5] bg-white text-[#0D241C]">
        <div className="flex items-center justify-between gap-2 border-b border-[#D7DDD5] bg-[#EEF1EC] px-4 py-2.5">
          <span className="text-[12px] font-semibold text-[#0D241C]">Owner Dashboard</span>
          <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-[#465850]">
            /dashboard
          </span>
        </div>

        <div className="p-4 sm:p-5">
          {/* 3 KPI metrics */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-[#D7DDD5] bg-[#F7F8F6] p-3">
              <p className="tabular-nums text-[20px] font-semibold leading-tight text-[#0D241C]">
                312
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#465850]">Active regulars</p>
            </div>
            <div className="rounded-lg border border-[#D7DDD5] bg-[#F7F8F6] p-3">
              <p className="tabular-nums text-[20px] font-semibold leading-tight text-[#0D241C]">
                48
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#465850]">Birthdays this month</p>
            </div>
            <div className="rounded-lg border border-[#D7DDD5] bg-[#FDF0EB] p-3">
              <p className="tabular-nums text-[14px] font-semibold leading-tight text-[#BC3F1E] sm:text-[15px]">
                ₹699 to ₹2,999
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#465850]">Flat plan</p>
            </div>
          </div>

          {/* 2 WhatsApp credit progress bars */}
          <div className="mt-4 rounded-lg border border-[#D7DDD5] p-3.5">
            <p className="text-[12px] font-semibold text-[#0D241C]">Monthly WhatsApp credits</p>
            <div className="mt-3 space-y-3">
              <div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#465850]">Campaigns</span>
                  <span className="tabular-nums font-semibold text-[#0D241C]">96 / 150</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EEF1EC]">
                  <div className="h-full rounded-full bg-[#D94F2A]" style={{ width: '64%' }} />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#465850]">Pass receipts</span>
                  <span className="tabular-nums font-semibold text-[#0D241C]">142 / 250</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EEF1EC]">
                  <div className="h-full rounded-full bg-[#146C43]" style={{ width: '57%' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Top scan spots */}
          <div className="mt-4">
            <p className="text-[12px] font-semibold text-[#0D241C]">Top scan spots</p>
            <div className="mt-2 divide-y divide-[#D7DDD5] border-y border-[#D7DDD5]">
              {scanSpots.map((spot) => (
                <div key={spot.label} className="flex items-center gap-3 py-2 text-[12px]">
                  <span className="w-28 shrink-0 text-[#465850]">{spot.label}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1EC]">
                    <div
                      className="h-full rounded-full bg-[#0D241C]"
                      style={{ width: `${spot.share}%` }}
                    />
                  </div>
                  <span className="tabular-nums w-8 text-right font-semibold text-[#0D241C]">
                    {spot.share}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProductScreensSection: React.FC = () => {
  const [activeId, setActiveId] = useState<'pass' | 'counter' | 'owner'>('pass');
  const current = PRODUCT_SCREENS.find((screen) => screen.id === activeId) || PRODUCT_SCREENS[0];

  return (
    <section
      id="product-screens"
      aria-labelledby="screens-heading"
      className="relative scroll-mt-20 overflow-hidden bg-[#0D241C] text-[#F7F8F6]"
    >
      <img
        src="/images/v4-bg-spruce-atelier.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(96deg, rgba(13,36,28,0.92) 0%, rgba(13,36,28,0.82) 55%, rgba(13,36,28,0.62) 100%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <p className="text-[13px] font-medium text-[#B8C7C0]">
              Inside the product
            </p>
            <h2
              id="screens-heading"
              className="font-editorial mt-2 text-3xl font-bold tracking-tight text-white sm:text-5xl"
            >
              One system. Three focused screens.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#D4DDD8]">
              Customers, counter staff, and owners each see only what their job needs.
            </p>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="TableBack product screens"
          >
            {PRODUCT_SCREENS.map((screen) => {
              const selected = screen.id === activeId;
              return (
                <button
                  key={screen.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(screen.id)}
                  className={`rounded-lg px-4 py-2 text-[13px] font-semibold transition active:scale-[0.97] ${
                    selected
                      ? 'bg-[#D94F2A] text-white'
                      : 'border border-white/20 bg-white/5 text-[#D4DDD8] hover:border-white/50 hover:text-white'
                  }`}
                >
                  {screen.tab}
                </button>
              );
            })}
          </div>
        </div>

        <div
          key={current.id}
          className="tb-pass-enter mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12 motion-reduce:animate-none"
        >
          <div className="lg:col-span-7">
            <span className="inline-block rounded-md border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[12px] text-[#E6ECE9]">
              {current.route}
            </span>
            <h3 className="font-editorial mt-3.5 text-2xl font-bold text-white sm:text-4xl">
              {current.headline}
            </h3>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#D4DDD8]">
              {current.summary}
            </p>

            <dl className="mt-7 divide-y divide-white/15 border-y border-white/15 text-[14px]">
              {current.items.map((row) => (
                <div key={row.label} className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="text-[#B8C7C0] sm:col-span-4">{row.label}</dt>
                  <dd className="text-[#F7F8F6] sm:col-span-8">{row.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-7 flex flex-wrap items-center gap-5 text-[14px]">
              <Link
                to="/preview-animation"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 font-semibold text-white transition hover:bg-white/20 active:scale-[0.98]"
              >
                Open 3D animation studio
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
              </Link>
              <a
                href="/TableBack.apk"
                download
                className="inline-flex items-center gap-1.5 font-medium text-[#D4DDD8] transition hover:text-white"
              >
                <Download className="h-4 w-4 text-[#F3B3A1]" strokeWidth={1.9} />
                Download Android counter APK
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <ProductScreenPreview screenId={current.id} />
          </div>
        </div>
      </div>
    </section>
  );
};

const COMPARE_ROWS = [
  {
    criterion: 'Monthly or annual cost',
    tb: '₹699 to ₹2,999/month prepaid',
    paper: 'Ongoing card reprinting costs',
    suites: '₹20,000 to ₹39,000/yr + GST',
    apps: '25% to 30% commission per order',
  },
  {
    criterion: 'Free WhatsApp Community / Channel audience (₹0/msg)',
    tb: 'Yes, unlimited',
    paper: false,
    suites: false,
    apps: false,
  },
  {
    criterion: 'Software lock-in',
    tb: 'Works beside any POS or ledger',
    paper: 'None',
    suites: 'Tied to supported POS terminals',
    apps: 'Requires aggregator app and tablet',
  },
  {
    criterion: 'Meta WhatsApp Cloud credits',
    tb: true,
    paper: false,
    suites: 'Separate Meta API and top-up bills',
    apps: false,
  },
  {
    criterion: 'Birthday and 30-day win-backs',
    tb: true,
    paper: false,
    suites: true,
    apps: false,
  },
  {
    criterion: 'You own the customer list',
    tb: true,
    paper: false,
    suites: true,
    apps: false,
  },
];

function renderCompareCell(value: boolean | string, emphasize = false) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-[#146C43]">
        <Check className="h-4 w-4" strokeWidth={2.5} />
        Yes
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center gap-1 text-[#6A7B73]">
        <Minus className="h-4 w-4" strokeWidth={2} />
        No
      </span>
    );
  }
  return (
    <span className={emphasize ? 'font-semibold text-[#0D241C]' : 'text-[#465850]'}>
      {value}
    </span>
  );
}

export const HonestComparisonSection: React.FC = () => (
  <section
    id="compare"
    aria-labelledby="compare-heading"
    className="scroll-mt-20 border-b border-[#D7DDD5] bg-[#F7F8F6]"
  >
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-24">
      <div className="max-w-2xl">
        <p className="text-[13px] font-medium text-[#465850]">
          Honest comparison
        </p>
        <h2
          id="compare-heading"
          className="font-editorial mt-2 text-3xl font-bold tracking-tight text-[#0D241C] sm:text-5xl"
        >
          Sized for independent businesses, not enterprise contracts.
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-[#465850]">
          Annual POS or salon CRM suites charge ₹20,000 to ₹39,000 upfront plus GST, while aggregators keep 25% to 30% of every booking or order. TableBack gives you passes, stamps, and WhatsApp follow-ups month by month.
        </p>
      </div>

      <p className="mt-8 text-[12px] font-medium text-[#465850] sm:hidden">
        Swipe sideways to compare all options
      </p>

      <div className="mt-2 overflow-x-auto rounded-xl border border-[#D7DDD5] bg-white sm:mt-10">
        <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-[#D7DDD5] bg-[#EEF1EC]/60">
              <th scope="col" className="px-5 py-4 font-semibold text-[#0D241C]">
                What matters
              </th>
              <th scope="col" className="bg-[#FDF0EB] px-5 py-4 font-semibold text-[#BC3F1E]">
                TableBack
              </th>
              <th scope="col" className="px-5 py-4 font-medium text-[#465850]">
                Paper stamp cards
              </th>
              <th scope="col" className="px-5 py-4 font-medium text-[#465850]">
                Annual POS or salon suites
              </th>
              <th scope="col" className="px-5 py-4 font-medium text-[#465850]">
                Aggregators and booking apps
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D7DDD5]">
            {COMPARE_ROWS.map((row) => (
              <tr key={row.criterion}>
                <th scope="row" className="px-5 py-4 font-semibold text-[#0D241C]">
                  {row.criterion}
                </th>
                <td className="bg-[#FDF0EB]/60 px-5 py-4">
                  {renderCompareCell(row.tb, true)}
                </td>
                <td className="px-5 py-4">{renderCompareCell(row.paper)}</td>
                <td className="px-5 py-4">{renderCompareCell(row.suites)}</td>
                <td className="px-5 py-4">{renderCompareCell(row.apps)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </section>
);

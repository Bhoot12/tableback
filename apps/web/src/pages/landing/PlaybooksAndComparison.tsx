import React from 'react';
import {
  CalendarHeart,
  Check,
  MessageCircle,
  RefreshCcw,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';

const CAMPAIGN_SPECIMENS = [
  {
    badge: 'Birthday automation',
    timing: '7 days before + birthday morning',
    icon: CalendarHeart,
    accent: 'border-l-[#2D6A4F]',
    channel: 'WhatsApp + Email',
    sender: 'Roast & Grain via TableBack',
    preview:
      'Happy early birthday, Meera! Bring your friends to Roast & Grain this week and show code BDAY-412 for a complimentary Belgian Chocolate Tart with your coffees.',
    outcome: 'Turns one guest birthday into a 3 to 5 person group table booking.',
  },
  {
    badge: 'Digital stamp card',
    timing: 'Updated live in Counter Mode',
    icon: Ticket,
    accent: 'border-l-[#B58A42]',
    channel: 'Browser Reward Pass',
    sender: '4 of 5 stamps collected',
    preview:
      'Thanks for visiting today, Kabir! Your iced pour-over just unlocked Stamp #4. Drop by once more this month to claim your free signature beverage.',
    outcome: 'Replaces lost paper punch cards and prevents duplicate counter claims.',
  },
  {
    badge: '30-day quiet guest win-back',
    timing: 'Triggered automatically after 30 idle days',
    icon: RefreshCcw,
    accent: 'border-l-[#1F1A17]',
    channel: 'WhatsApp Campaign',
    sender: 'Crumb & Crust Bakehouse',
    preview:
      'We saved your favourite window corner, Rohan. Stop by before Sunday and show pass TBK-819 for ₹100 off any coffee and sourdough combo.',
    outcome: 'Brings lapsed neighborhood regulars back during slower weekday hours.',
  },
];

export const CampaignSpecimensSection: React.FC = () => (
  <section
    id="campaigns"
    aria-labelledby="campaigns-heading"
    className="scroll-mt-24 mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24"
  >
    <div className="max-w-2xl">
      <p className="text-sm font-semibold text-[#966F2F]">
        Real guest messages
      </p>
      <h2
        id="campaigns-heading"
        className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
      >
        What your guests actually receive on WhatsApp and email
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
        TableBack sends concise, warm notes under your cafe name instead of robotic promo blasts. Every guest can opt out with a single reply or tap.
      </p>
    </div>

    <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
      {CAMPAIGN_SPECIMENS.map((item) => {
        const Icon = item.icon;
        return (
          <article
            key={item.badge}
            className={`tb-card flex flex-col justify-between border-l-4 p-6 ${item.accent}`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F1A17]">
                  <Icon className="h-4 w-4 text-[#966F2F]" strokeWidth={1.85} />
                  {item.badge}
                </span>
                <span className="rounded-full bg-[#F3EEE5] px-2.5 py-0.5 text-[11px] font-medium text-[#6B6056]">
                  {item.channel}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#6B6056]">{item.timing}</p>

              {/* Message bubble */}
              <div className="mt-5 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#2D6A4F]">
                  <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />
                  {item.sender}
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-[#1F1A17]">
                  &ldquo;{item.preview}&rdquo;
                </p>
              </div>
            </div>

            <p className="mt-5 border-t border-[#E6DFD3] pt-4 text-xs leading-relaxed text-[#6B6056]">
              <strong className="font-semibold text-[#1F1A17]">Why it works:</strong> {item.outcome}
            </p>
          </article>
        );
      })}
    </div>
  </section>
);

const FORMAT_PLAYBOOKS = [
  {
    format: 'Specialty cafes & coffee roasters',
    img: '/images/format-cafe-patio.jpg',
    alt: 'Guests seated at a sunlit specialty coffee shop patio table',
    bestOffer: '5-visit digital stamp card (6th pour-over or latte free)',
    campaignIdea: 'Tuesday to Thursday afternoon quiet-hour WhatsApp drop for regulars.',
    whyItFits:
      'Turns daily work-from-cafe visitors in neighbourhoods like Indiranagar, Bandra, and Hauz Khas into predictable weekly habits.',
  },
  {
    format: 'Artisan bakeries & patisseries',
    img: '/images/format-bakery-pastry.jpg',
    alt: 'Fresh artisan pastry served alongside a cappuccino at a bakery cafe',
    bestOffer: '15% off next pastry box + birthday cake pre-order credit',
    campaignIdea: '7-day pre-birthday WhatsApp invite that locks in whole-cake celebrations.',
    whyItFits:
      'Captures walk-in weekend pastry buyers and brings them back for birthdays, anniversaries, and Diwali gift hampers.',
  },
  {
    format: 'Casual restaurants & neighbourhood bistros',
    img: '/images/step-friends-return.jpg',
    alt: 'Friends clinking iced coffees and lattes around a warm cafe table',
    bestOffer: 'Flat ₹150 off next dine-in table bill over ₹800',
    campaignIdea: 'Festival menu previews for Holi, Diwali, and long weekends.',
    whyItFits:
      'Table-wise QR standees show which floor zones convert diners best while keeping staff redemption isolated from billing.',
  },
  {
    format: 'Chai bars, dessert parlours & cloud kitchens',
    img: '/images/format-espresso-pull.jpg',
    alt: 'Fresh espresso pouring at a high-speed cafe beverage bar',
    bestOffer: 'Instant ₹50 return pass or free add-on on visit #3',
    campaignIdea: 'Print your QR code on takeaway cups and delivery bag inserts.',
    whyItFits:
      'Converts aggregator delivery orders into direct counter visits with zero 25% platform commission on repeat orders.',
  },
];

export const FormatPlaybooksSection: React.FC = () => (
  <section
    id="playbooks"
    aria-labelledby="playbooks-heading"
    className="scroll-mt-24 border-y border-[#E6DFD3] bg-[#F3EEE5]/55"
  >
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-[#966F2F]">
          Loyalty playbooks by format
        </p>
        <h2
          id="playbooks-heading"
          className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
        >
          Tailored for how Indian food and beverage counters run
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
          Whether you pull single-origin espresso, bake sourdough every morning, or pack 150 takeaway orders a day, TableBack adapts to your average bill and visit cycle.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        {FORMAT_PLAYBOOKS.map((item) => (
          <article key={item.format} className="tb-card tb-card-hover overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-12">
              <div className="relative h-52 sm:col-span-5 sm:h-auto">
                <img
                  src={item.img}
                  alt={item.alt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-between p-6 sm:col-span-7">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#1F1A17]">
                    {item.format}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#6B6056]">
                    {item.whyItFits}
                  </p>
                </div>
                <dl className="mt-4 space-y-2 border-t border-[#E6DFD3] pt-4 text-xs">
                  <div>
                    <dt className="font-semibold text-[#966F2F]">Winning welcome setup</dt>
                    <dd className="mt-0.5 text-[#1F1A17]">{item.bestOffer}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#2D6A4F]">Best automation trigger</dt>
                    <dd className="mt-0.5 text-[#1F1A17]">{item.campaignIdea}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

const COMPARISON_ROWS = [
  {
    feature: 'Monthly cost for 1 outlet',
    tableback: '₹500 to ₹2,000 flat prepaid',
    paper: '₹1,500+ recurring print costs',
    enterprise: '₹20,000 to ₹39,000/yr + GST',
    aggregators: '25% to 30% per order',
  },
  {
    feature: 'Setup time to go live',
    tableback: '10 minutes (print QR & start)',
    paper: '3 to 5 days for design & print',
    enterprise: '1 to 2 weeks POS onboarding',
    aggregators: '1 week listing approval',
  },
  {
    feature: 'Works without POS lock-in',
    tableback: true,
    paper: true,
    enterprise: false,
    aggregators: false,
  },
  {
    feature: 'WhatsApp & email credits included',
    tableback: true,
    paper: false,
    enterprise: 'Extra Meta API & credit top-ups',
    aggregators: false,
  },
  {
    feature: 'Automated birthday & 30-day win-back',
    tableback: true,
    paper: false,
    enterprise: true,
    aggregators: false,
  },
  {
    feature: 'You own 100% of guest phone & visit data',
    tableback: true,
    paper: false,
    enterprise: true,
    aggregators: false,
  },
  {
    feature: 'Separate Staff PIN & Counter Mode app',
    tableback: true,
    paper: false,
    enterprise: 'Often tied to billing terminal',
    aggregators: false,
  },
];

function renderCell(val: boolean | string, highlight = false) {
  if (val === true) {
    return (
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
          highlight ? 'bg-[#2D6A4F] text-white' : 'bg-[#EAF3EE] text-[#2D6A4F]'
        }`}
        aria-label="Included"
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
      </span>
    );
  }
  if (val === false) {
    return (
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FAECEA] text-[#B24334]"
        aria-label="Not included"
      >
        <X className="h-3.5 w-3.5" strokeWidth={2.5} />
      </span>
    );
  }
  return (
    <span className={highlight ? 'font-semibold text-[#1F1A17]' : 'text-[#6B6056]'}>
      {val}
    </span>
  );
}

export const ComparisonSection: React.FC = () => (
  <section
    id="compare"
    aria-labelledby="compare-heading"
    className="scroll-mt-24 mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24"
  >
    <div className="max-w-2xl">
      <p className="text-sm font-semibold text-[#966F2F]">
        Honest comparison
      </p>
      <h2
        id="compare-heading"
        className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
      >
        How TableBack compares to paper cards, delivery apps, and annual POS suites
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-[#6B6056]">
        Enterprise restaurant CRMs like Reelo and Petpooja marketing bundles are built for multi-outlet chains on ₹20,000 to ₹39,000 annual contracts. TableBack gives independent Indian cafes the retention engine they need starting at ₹500 a month.
      </p>
    </div>

    <div className="tb-card mt-10 overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#E6DFD3] bg-[#FAF7F2]">
            <th scope="col" className="px-5 py-4 font-semibold text-[#1F1A17]">
              What matters at your counter
            </th>
            <th scope="col" className="bg-[#F7F1E3] px-5 py-4 font-semibold text-[#1F1A17]">
              <span className="inline-flex items-center gap-1.5 text-[#966F2F]">
                <ShieldCheck className="h-4 w-4" strokeWidth={2} />
                TableBack
              </span>
            </th>
            <th scope="col" className="px-5 py-4 font-semibold text-[#6B6056]">
              Paper stamp cards
            </th>
            <th scope="col" className="px-5 py-4 font-semibold text-[#6B6056]">
              Annual POS CRM suites
            </th>
            <th scope="col" className="px-5 py-4 font-semibold text-[#6B6056]">
              Delivery aggregators
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E6DFD3]">
          {COMPARISON_ROWS.map((row) => (
            <tr key={row.feature} className="hover:bg-[#FAF7F2]/60">
              <th scope="row" className="px-5 py-4 font-medium text-[#1F1A17]">
                {row.feature}
              </th>
              <td className="bg-[#F7F1E3]/45 px-5 py-4">{renderCell(row.tableback, true)}</td>
              <td className="px-5 py-4">{renderCell(row.paper)}</td>
              <td className="px-5 py-4">{renderCell(row.enterprise)}</td>
              <td className="px-5 py-4">{renderCell(row.aggregators)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

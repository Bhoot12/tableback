import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Coffee,
  Dumbbell,
  Leaf,
  type LucideIcon,
  MessageCircle,
  PawPrint,
  ScanLine,
  Scissors,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
} from 'lucide-react';

/**
 * Ultra-thin spruce-to-vermilion reading progress bar docked beneath the sticky header.
 * Uses GPU-composited scaleX only.
 */
export const ScrollReadingBar: React.FC = () => {
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        setRatio(Math.min(1, Math.max(0, window.scrollY / max)));
      });
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div aria-hidden="true" className="h-[2px] w-full bg-[#D7DDD5]/50">
      <div
        className="h-full origin-left bg-gradient-to-r from-[#0D241C] via-[#146C43] to-[#D94F2A] transition-transform duration-150 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${ratio})` }}
      />
    </div>
  );
};

interface DirectoryItem {
  name: string;
  subtitle: string;
  accent: string;
  tint: string;
  Icon: LucideIcon;
}

const DIRECTORY_ITEMS: DirectoryItem[] = [
  { name: 'Salons and Grooming', subtitle: 'Haircuts and styling', accent: '#C62828', tint: '#FEF2F2', Icon: Scissors },
  { name: 'Cafes and Bakeries', subtitle: 'Coffee, chai and bakes', accent: '#0F6A6B', tint: '#EBF7F7', Icon: Coffee },
  { name: 'Spas and Ayurveda', subtitle: 'Facials and rituals', accent: '#146C43', tint: '#E8F6EE', Icon: Leaf },
  { name: 'Clothing Boutiques', subtitle: 'Ethnic and handloom', accent: '#3730A3', tint: '#EEF2FF', Icon: ShoppingBag },
  { name: 'Restaurants and Bistros', subtitle: 'Tables and takeaways', accent: '#C2410C', tint: '#FFF4ED', Icon: UtensilsCrossed },
  { name: 'Skin and Dental Clinics', subtitle: 'Care follow-ups', accent: '#1D4ED8', tint: '#EFF6FF', Icon: Stethoscope },
  { name: 'Fitness and Yoga', subtitle: 'Class packs', accent: '#7E22CE', tint: '#F5F3FF', Icon: Dumbbell },
  { name: 'Pet Grooming', subtitle: 'Bath and trim visits', accent: '#B45309', tint: '#FFFBEB', Icon: PawPrint },
];

/**
 * Static, colorful architectural Business Directory Band (replaces scrolling marquee).
 */
export const VerticalTickerStrip: React.FC = () => (
  <section
    aria-label="Walk-in local businesses supported by TableBack"
    className="border-y border-[#D7DDD5] bg-white"
  >
    <div className="mx-auto max-w-6xl px-6 py-7 sm:px-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {DIRECTORY_ITEMS.map(({ name, subtitle, accent, tint, Icon }) => (
          <a
            key={name}
            href="#verticals"
            className="group flex items-start gap-3 overflow-hidden rounded-lg border border-[#D7DDD5] bg-white p-3.5 transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#0D241C]/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#F6F8F7]"
            style={{ borderTop: `3px solid ${accent}` }}
          >
            <span
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
              style={{ backgroundColor: tint, color: accent }}
            >
              <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-snug text-[#0D241C]">
                {name}
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-[#465850]">
                {subtitle}
              </p>
            </div>
          </a>
        ))}
      </div>
    </div>
  </section>
);

interface CounterDemoPreset {
  id: 'salon' | 'cafe' | 'boutique';
  label: string;
  code: string;
  offer: string;
  verifiedOffer: string;
  context: string;
}

const COUNTER_PRESETS: CounterDemoPreset[] = [
  {
    id: 'salon',
    label: 'Salon',
    code: 'SK-412',
    offer: '15% off next haircut',
    verifiedOffer: '15% off applied and stamp 4 added',
    context: 'Studio Kora reception desk',
  },
  {
    id: 'cafe',
    label: 'Cafe',
    code: 'TBK-204',
    offer: '20% off next order',
    verifiedOffer: '20% off applied and stamp 4 added',
    context: 'Roast and Grain counter',
  },
  {
    id: 'boutique',
    label: 'Boutique',
    code: 'KA-889',
    offer: '₹300 off next purchase',
    verifiedOffer: '₹300 off applied and stamp 4 added',
    context: 'Kalamkari Atelier checkout',
  },
];

/**
 * Interactive 3-second Counter Mode scan demo with business toggle.
 */
export const LiveCounterScanWidget: React.FC = () => {
  const [presetId, setPresetId] = useState<CounterDemoPreset['id']>('salon');
  const [state, setState] = useState<'idle' | 'scanning' | 'verified'>('idle');
  const [stamps, setStamps] = useState(3);
  const timerRef = useRef<number | null>(null);

  const preset = COUNTER_PRESETS.find((item) => item.id === presetId) || COUNTER_PRESETS[0];

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const selectPreset = (nextId: CounterDemoPreset['id']) => {
    clearTimer();
    setPresetId(nextId);
    setState('idle');
    setStamps(3);
  };

  const runScan = () => {
    if (state === 'scanning') return;
    if (state === 'verified') {
      clearTimer();
      setState('idle');
      setStamps(3);
      return;
    }
    setState('scanning');
    timerRef.current = window.setTimeout(() => {
      setState('verified');
      setStamps(4);
      timerRef.current = null;
    }, 900);
  };

  return (
    <div className="rounded-xl border border-[#1E3B31] bg-[#0D241C] p-5 text-[#F7F8F6]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#F7F8F6]">
            <ScanLine className="h-4 w-4" strokeWidth={1.9} />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-white">Counter Mode</p>
            <p className="text-[12px] text-[#B8C7C0]">{preset.context}</p>
          </div>
        </div>

        <div
          className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 p-1"
          role="tablist"
          aria-label="Choose business type for scan demo"
        >
          {COUNTER_PRESETS.map((item) => {
            const active = item.id === presetId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectPreset(item.id)}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition active:scale-[0.97] ${
                  active
                    ? 'bg-[#F7F8F6] text-[#0D241C]'
                    : 'text-[#C6D3CC] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
        <div className="relative flex h-[92px] items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-[#153329] sm:col-span-4">
          <svg
            width="54"
            height="54"
            viewBox="0 0 21 21"
            fill="#F7F8F6"
            aria-hidden="true"
            className="opacity-90"
          >
            <path d="M0 0h7v7H0V0zm1 1v5h5V1H1zm1 1h3v3H2V2zm12-2h7v7h-7V0zm1 1v5h5V1h-5zm1 1h3v3h-3V2zM0 14h7v7H0v-7zm1 1v5h5v-5H1zm1 1h3v3H2v-3zm7-14h2v2H9V2zm3 0h1v3h-1V2zM9 6h4v2H9V6zm-1 3h2v2H8V9zm3 0h3v1h-3V9zm4 0h2v3h-2V9zm3 0h3v2h-3V9zM9 12h2v3H9v-3zm3 1h3v2h-3v-2zm4 0h2v2h-2v-2zm3 1h2v3h-2v-3zM9 17h4v2H9v-2zm5 1h3v3h-3v-3zm4 1h3v2h-3v-2z" />
          </svg>
          {state === 'scanning' && (
            <div className="tb-laser-sweep absolute inset-x-2 top-2.5 h-[2px] rounded-full bg-[#D94F2A] motion-reduce:animate-none" />
          )}
          {state === 'verified' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#146C43]/90">
              <Check className="h-7 w-7 text-white" strokeWidth={2.5} />
            </div>
          )}
        </div>

        <div className="sm:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[13px] font-semibold tracking-tight text-white tabular-nums">
              {preset.code}
            </span>
            <span
              className={`rounded-md px-2.5 py-0.5 text-[12px] font-medium transition ${
                state === 'verified'
                  ? 'bg-[#146C43] text-[#E8F6EE]'
                  : state === 'scanning'
                    ? 'bg-[#D94F2A]/25 text-[#FDE5DD]'
                    : 'bg-white/10 text-[#C6D3CC]'
              }`}
            >
              {state === 'verified'
                ? 'Verified in 2.4s'
                : state === 'scanning'
                  ? 'Checking pass'
                  : 'Ready to scan'}
            </span>
          </div>

          <p className="mt-2 text-[14px] font-medium text-white">
            {state === 'verified' ? preset.verifiedOffer : preset.offer}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <div className="flex flex-1 items-center gap-1.5" aria-label={`${stamps} of 5 stamps`}>
              {[1, 2, 3, 4, 5].map((slot) => (
                <span
                  key={slot}
                  className={`h-2 flex-1 rounded-sm transition-colors duration-300 ${
                    slot <= stamps
                      ? state === 'verified' && slot === 4
                        ? 'bg-[#36B37E]'
                        : 'bg-[#D94F2A]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
            <span className="tabular-nums text-[12px] font-medium text-[#C6D3CC]">
              {stamps}/5
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
        <span className="text-[12px] text-[#B8C7C0]">
          Separate Staff PIN, no POS changes
        </span>
        <button
          type="button"
          onClick={runScan}
          className="rounded-lg bg-[#D94F2A] px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-[#BC3F1E] active:scale-[0.97]"
        >
          {state === 'scanning' ? 'Scanning' : state === 'verified' ? 'Reset demo' : 'Run 3-sec scan'}
        </button>
      </div>
    </div>
  );
};

interface WhatsAppTemplate {
  id: string;
  tab: string;
  sender: string;
  timing: string;
  trigger: string;
  text: string;
}

const WA_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: 'salon-trim',
    tab: 'Salon trim nudge',
    sender: 'Studio Kora Salon',
    timing: '35 days after last visit',
    trigger: 'Quiet-client reminder',
    text: 'Hi Ananya, it has been five weeks since your last haircut at Studio Kora. Show pass SK-412 this Tuesday to Thursday for ₹200 off a wash, cut, and blow-dry.',
  },
  {
    id: 'cafe-bday',
    tab: 'Cafe birthday',
    sender: 'Roast and Grain',
    timing: '7 days before birthday',
    trigger: 'Birthday trigger',
    text: 'Happy early birthday, Rohan. Bring your friends this week and show pass TBK-204 at the counter for a complimentary slice of Belgian chocolate cake with your coffees.',
  },
  {
    id: 'boutique-drop',
    tab: 'Boutique drop',
    sender: 'Kalamkari Atelier',
    timing: 'Scheduled campaign',
    trigger: 'Festival broadcast',
    text: 'Our handwoven festive edit is now on the racks in Indiranagar. Flash your regular pass KA-889 before Sunday for ₹300 off any purchase above ₹2,000.',
  },
  {
    id: 'spa-return',
    tab: 'Spa 30-day return',
    sender: 'Calm Leaf Studio',
    timing: '30 days after last session',
    trigger: 'Win-back automation',
    text: 'Time for a quiet hour. Your 3/5 wellness stamp card is still active. Book a weekday facial or deep-tissue session this week and receive a complimentary head massage.',
  },
];

/**
 * Interactive official Meta WhatsApp Cloud message preview with 4 vertical tabs.
 */
export const LiveWhatsAppPreviewWidget: React.FC = () => {
  const [activeId, setActiveId] = useState(WA_TEMPLATES[0].id);
  const current = WA_TEMPLATES.find((tpl) => tpl.id === activeId) || WA_TEMPLATES[0];

  return (
    <div className="rounded-xl border border-[#D7DDD5] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7DDD5] pb-3.5">
        <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#146C43]">
          <MessageCircle className="h-4 w-4" strokeWidth={2} />
          <span>Meta WhatsApp Cloud preview</span>
        </div>
        <span className="text-[12px] text-[#465850]">
          Verified sender template
        </span>
      </div>

      <div
        className="mt-3.5 flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Sample WhatsApp automation messages"
      >
        {WA_TEMPLATES.map((tpl) => {
          const active = tpl.id === activeId;
          return (
            <button
              key={tpl.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveId(tpl.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition active:scale-[0.97] ${
                active
                  ? 'border-[#0D241C] bg-[#0D241C] text-white'
                  : 'border-[#D7DDD5] bg-[#EEF1EC] text-[#465850] hover:border-[#0D241C]/40 hover:text-[#0D241C]'
              }`}
            >
              {tpl.tab}
            </button>
          );
        })}
      </div>

      <div
        key={current.id}
        className="tb-pass-enter mt-4 rounded-lg rounded-tl-sm border border-[#146C43]/20 bg-[#E8F6EE] p-4 motion-reduce:animate-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <span className="font-semibold text-[#0D241C]">{current.sender}</span>
          <span className="text-[#465850]">{current.trigger}</span>
        </div>

        <p className="mt-2.5 text-[14px] leading-relaxed text-[#0D241C]">
          {current.text}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#146C43]/15 pt-2.5 text-[12px] text-[#465850]">
          <span>Reply STOP anytime to opt out</span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#146C43]">
            <span>{current.timing}</span>
            <CheckCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span className="sr-only">Delivered</span>
          </span>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, MessageCircle, ScanLine, Sparkles } from 'lucide-react';

/**
 * Scroll-triggered spatial reveal wrapper (GPU transform/opacity only, fires once).
 */
export const ScrollReveal: React.FC<{
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}> = ({ children, delayMs = 0, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.02, rootMargin: '0px 0px -10px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`tb-reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

/**
 * Ultra-thin copper-to-emerald live reading progress line docked beneath the sticky header.
 */
export const ScrollReadingBar: React.FC = () => {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        setPct(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="h-[2.5px] w-full bg-transparent">
      <div
        className="h-full origin-left bg-gradient-to-r from-[#C87A2B] via-[#E1A85F] to-[#1B5E43] transition-transform duration-150 ease-out"
        style={{ transform: `scaleX(${pct / 100})` }}
      />
    </div>
  );
};

/**
 * Tactile handwritten margin note with a curved pen-drawn SVG arrow pointing at a live UI feature.
 */
export const HandwrittenSideNote: React.FC<{
  text: string;
  direction?: 'down-right' | 'down-left' | 'up-right' | 'left';
  tone?: 'light' | 'dark';
  className?: string;
}> = ({ text, direction = 'down-right', tone = 'dark', className = '' }) => {
  const ink = tone === 'light' ? 'text-[#F6D6A4]' : 'text-[#A5611E]';
  const stroke = tone === 'light' ? '#F6D6A4' : '#C87A2B';

  const arrowSvg = (() => {
    if (direction === 'down-left') {
      return (
        <svg width="34" height="24" viewBox="0 0 34 24" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M31 4C21 4 12 9 7 20" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 14L6.8 20.5L13 18.2" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (direction === 'up-right') {
      return (
        <svg width="34" height="24" viewBox="0 0 34 24" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M3 20C13 20 22 15 27 4" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M21 5.8L27.2 3.5L29.5 10" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (direction === 'left') {
      return (
        <svg width="32" height="18" viewBox="0 0 32 18" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M30 10C21 6 12 6 3 10" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8 5L2.5 10.2L9 13.8" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    return (
      <svg width="34" height="24" viewBox="0 0 34 24" fill="none" aria-hidden="true" className="shrink-0">
        <path d="M3 4C13 4 22 9 27 20" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M21 18.2L27.2 20.5L30 14" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  })();

  return (
    <div className={`inline-flex items-center gap-1.5 select-none ${ink} ${className}`}>
      {direction === 'left' && arrowSvg}
      <span className="font-hand text-[21px] font-semibold leading-none tracking-normal">
        {text}
      </span>
      {direction !== 'left' && arrowSvg}
    </div>
  );
};

const MARQUEE_TAGS = [
  'Specialty Coffee Roasters',
  'Artisan Bakeries',
  'Filter Kaapi Counters',
  'Neighbourhood Bistros',
  'Chai Bars & Patisseries',
  'Dessert & Gelato Parlours',
  'Cloud Kitchens & Takeaway',
  'Works Beside Petpooja & Posist',
];

/**
 * Ambient smooth ticker ribbon (pauses gently on hover).
 */
export const HospitalityMarquee: React.FC = () => (
  <div
    aria-label="Hospitality formats supported"
    className="tb-marquee-wrap overflow-hidden border-y border-[#14110E]/10 bg-[#14110E] py-3.5 text-[#F3EDE3]"
  >
    <div className="tb-marquee-track items-center gap-8 text-xs font-medium tracking-wide">
      {[...MARQUEE_TAGS, ...MARQUEE_TAGS].map((label, i) => (
        <span key={`${label}-${i}`} className="inline-flex shrink-0 items-center gap-8">
          <span>{label}</span>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#C87A2B]" />
        </span>
      ))}
    </div>
  </div>
);

/**
 * Interactive 3-Second Counter Mode Motion-Graphic Widget.
 * Visitors tap "Test counter scan" to see the live laser verify pass TBK-204 and bump stamp 3 -> 4!
 */
export const LiveCounterScanWidget: React.FC = () => {
  const [state, setState] = useState<'idle' | 'scanning' | 'verified'>('idle');
  const [stamps, setStamps] = useState(3);

  const runScan = () => {
    if (state === 'scanning') return;
    if (state === 'verified') {
      setState('idle');
      setStamps(3);
      return;
    }
    setState('scanning');
    window.setTimeout(() => {
      setState('verified');
      setStamps(4);
    }, 950);
  };

  return (
    <div className="rounded-2xl border border-[#14110E]/10 bg-[#14110E] p-4 text-[#FBF9F5] shadow-[0_24px_50px_-24px_rgba(20,17,14,0.45)] sm:p-5">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C87A2B]/20 text-[#F2B872]">
            <ScanLine className="h-4 w-4" strokeWidth={2} />
          </span>
          <div>
            <p className="text-xs font-semibold text-white">Counter Mode</p>
            <p className="text-[10px] text-[#B8AFA6]">Staff PIN active &middot; Interactive demo</p>
          </div>
        </div>
        <button
          type="button"
          onClick={runScan}
          className="rounded-lg bg-[#C87A2B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#A5611E] active:scale-[0.97]"
        >
          {state === 'scanning' ? 'Scanning…' : state === 'verified' ? 'Reset demo' : 'Test 3-sec scan'}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-12 items-center gap-4">
        {/* Mini QR scanner window with live laser */}
        <div className="relative col-span-4 flex h-[86px] items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-[#221D19]">
          <svg width="56" height="56" viewBox="0 0 21 21" fill="#FBF9F5" className="opacity-90">
            <path d="M0 0h7v7H0V0zm1 1v5h5V1H1zm1 1h3v3H2V2zm12-2h7v7h-7V0zm1 1v5h5V1h-5zm1 1h3v3h-3V2zM0 14h7v7H0v-7zm1 1v5h5v-5H1zm1 1h3v3H2v-3zm7-14h2v2H9V2zm3 0h1v3h-1V2zM9 6h4v2H9V6zm-1 3h2v2H8V9zm3 0h3v1h-3V9zm4 0h2v3h-2V9zm3 0h3v2h-3V9zM9 12h2v3H9v-3zm3 1h3v2h-3v-2zm4 0h2v2h-2v-2zm3 1h2v3h-2v-3zM9 17h4v2H9v-2zm5 1h3v3h-3v-3zm4 1h3v2h-3v-2z" />
          </svg>
          {state === 'scanning' && (
            <div className="tb-laser-sweep absolute inset-x-2 top-2.5 h-[2.5px] rounded-full bg-[#F2B872] shadow-[0_0_12px_#F2B872]" />
          )}
          {state === 'verified' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#1B5E43]/90">
              <Check className="h-7 w-7 text-white" strokeWidth={2.75} />
            </div>
          )}
        </div>

        {/* Live Pass Verification Readout */}
        <div className="col-span-8">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-[#F2B872]">TBK-204</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                state === 'verified'
                  ? 'bg-[#1B5E43] text-[#D7F5E5]'
                  : state === 'scanning'
                    ? 'bg-[#C87A2B]/25 text-[#F2B872]'
                    : 'bg-white/10 text-[#C9BFB4]'
              }`}
            >
              {state === 'verified' ? 'Verified in 2.4s' : state === 'scanning' ? 'Checking pass…' : 'Ready to scan'}
            </span>
          </div>
          <p className="mt-1.5 text-sm font-semibold text-white">
            {state === 'verified' ? '20% OFF Applied · Stamp #4 added' : '20% off next visit'}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <span
                key={n}
                className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                  n <= stamps ? 'bg-[#C87A2B]' : 'bg-white/15'
                } ${state === 'verified' && n === 4 ? 'scale-y-125 bg-[#46C28A]' : ''}`}
              />
            ))}
            <span className="tabular-nums ml-1 text-[11px] font-medium text-[#C9BFB4]">
              {stamps}/5
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const WA_TEMPLATES = [
  {
    id: 'bday',
    tab: 'Birthday',
    timing: 'Sent 7 days before · 10:00 AM',
    text: 'Happy early birthday! Bring your friends this week and show your TableBack pass for a complimentary slice of Belgian chocolate cake with your coffees.',
    tag: 'Birthday trigger',
  },
  {
    id: 'fest',
    tab: 'Diwali drop',
    timing: 'Scheduled campaign · Regulars',
    text: 'Our festive tasting tray is out before 6 PM all week. Flash your regular pass at the counter for two iced coffees + croissants at ₹499.',
    tag: 'Festival broadcast',
  },
  {
    id: 'winback',
    tab: '30-day nudge',
    timing: 'Auto-sent after 30 quiet days',
    text: 'Missed you at the counter! Your 4/5 stamp card is still waiting. Drop by this weekend for ₹100 off your next bill.',
    tag: 'Quiet guest segment',
  },
];

/**
 * Interactive Live WhatsApp Automation Preview Widget.
 */
export const LiveWhatsAppPreviewWidget: React.FC = () => {
  const [active, setActive] = useState(WA_TEMPLATES[0].id);
  const current = WA_TEMPLATES.find((t) => t.id === active) || WA_TEMPLATES[0];

  return (
    <div className="rounded-2xl border border-[#14110E]/10 bg-white p-4 shadow-[0_20px_50px_-24px_rgba(20,17,14,0.16)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DDD0] pb-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E43]">
          <MessageCircle className="h-4 w-4" strokeWidth={2} />
          WhatsApp preview
        </div>
        <div className="flex gap-1.5" role="tablist" aria-label="Sample WhatsApp messages">
          {WA_TEMPLATES.map((tpl) => {
            const on = tpl.id === active;
            return (
              <button
                key={tpl.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setActive(tpl.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  on
                    ? 'bg-[#14110E] text-white'
                    : 'bg-[#F3EDE3] text-[#5C534A] hover:bg-[#E7DEC9] hover:text-[#14110E]'
                }`}
              >
                {tpl.tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated message bubble on tab switch */}
      <div
        key={current.id}
        className="tb-pass-enter mt-4 rounded-xl rounded-tl-sm border border-[#1B5E43]/20 bg-[#EEF7F2] p-4"
      >
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-[#1B5E43]">
            <Sparkles className="h-3 w-3" />
            {current.tag}
          </span>
          <span className="text-[#5C534A]">{current.timing}</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#14110E]">{current.text}</p>
        <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#5C534A]">
          <span>Reply STOP anytime to opt out</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#1B5E43]">
            Delivered
            <CheckCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
          </span>
        </div>
      </div>
    </div>
  );
};

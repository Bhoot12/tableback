import React, { useEffect, useState, useCallback } from 'react';
import { Sparkles, ChevronLeft, ChevronRight, X, MapPin } from 'lucide-react';

export interface SpotlightStep {
  id: string;
  target: string; // matches data-tour="<target>"
  title: string;
  whatItDoes: string;
  whereItHappens: string;
  tab?: string;
}

interface SpotlightTourProps {
  steps: SpotlightStep[];
  open: boolean;
  onClose: () => void;
  onSelectTab?: (tab: string) => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const SpotlightTour: React.FC<SpotlightTourProps> = ({
  steps,
  open,
  onClose,
  onSelectTab,
}) => {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  });

  const step = steps[index];

  const measure = useCallback(() => {
    if (!open || !step) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [open, step]);

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  useEffect(() => {
    if (!open || !step) return;
    if (step.tab && onSelectTab) {
      onSelectTab(step.tab);
    }
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-tour="${step.target}"]`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
      window.setTimeout(measure, 220);
    }, 140);

    const onResize = () => measure();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
  }, [open, step, onSelectTab, measure]);

  if (!open || !step) return null;

  const pad = 8;
  const hasRect = rect && rect.width > 0 && rect.height > 0;
  const boxTop = hasRect ? Math.max(8, rect.top - pad) : viewport.h / 2 - 40;
  const boxLeft = hasRect ? Math.max(8, rect.left - pad) : 24;
  const boxWidth = hasRect
    ? Math.min(viewport.w - boxLeft - 8, rect.width + pad * 2)
    : viewport.w - 48;
  const boxHeight = hasRect ? rect.height + pad * 2 : 80;

  // Position tooltip card below target if room, else above, clamped to viewport
  const cardWidth = Math.min(340, viewport.w - 24);
  const spaceBelow = viewport.h - (boxTop + boxHeight);
  const placeBelow = !hasRect || spaceBelow > 240 || boxTop < 220;
  const cardTop = hasRect
    ? placeBelow
      ? Math.min(viewport.h - 230, boxTop + boxHeight + 14)
      : Math.max(12, boxTop - 220)
    : Math.max(80, viewport.h / 2 - 110);
  const cardLeft = Math.max(
    12,
    Math.min(viewport.w - cardWidth - 12, boxLeft + boxWidth / 2 - cardWidth / 2)
  );

  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-[1000] pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Guide: ${step.title}`}
    >
      {/* Dimmed backdrop */}
      {!hasRect ? (
        <div className="absolute inset-0 bg-slate-950/75 transition-opacity" onClick={onClose} />
      ) : (
        <div
          className="absolute rounded-2xl pointer-events-none transition-all duration-300 ease-out"
          style={{
            top: boxTop,
            left: boxLeft,
            width: boxWidth,
            height: boxHeight,
            boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.72), 0 0 0 3px #10b981, 0 0 28px 6px rgba(16, 185, 129, 0.55)',
          }}
        >
          {/* Pulsing spark badge on top-right corner of highlighted area */}
          <div className="absolute -top-3.5 -right-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-lg ring-4 ring-amber-400/35 animate-pulse">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="absolute inset-0 rounded-2xl border-2 border-emerald-300/90 animate-pulse" />
        </div>
      )}

      {/* Allow tapping outside to dismiss */}
      <button
        type="button"
        aria-label="Close guide"
        onClick={onClose}
        className="fixed top-4 right-4 z-[1002] flex items-center gap-1 rounded-full bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-white border border-white/15 shadow-lg"
      >
        <X className="h-3.5 w-3.5" />
        Close Guide
      </button>

      {/* Floating Explanation Card */}
      <div
        className="fixed z-[1001] rounded-2xl bg-white p-4 shadow-2xl border border-emerald-200 transition-all duration-300 ease-out text-left"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
            <Sparkles className="h-3 w-3 text-amber-500" />
            Step {index + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
          >
            Skip
          </button>
        </div>

        <h3 className="text-base font-bold text-slate-900 leading-snug">{step.title}</h3>

        <div className="mt-2.5 space-y-2 text-[13px] leading-relaxed">
          <p className="text-slate-700">
            <span className="font-bold text-slate-900">What this does: </span>
            {step.whatItDoes}
          </p>
          <p className="flex items-start gap-1.5 rounded-xl bg-amber-50/90 border border-amber-100 px-2.5 py-2 text-amber-950">
            <MapPin className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              <span className="font-bold">Where it happens: </span>
              {step.whereItHappens}
            </span>
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onClose();
              } else {
                setIndex((i) => Math.min(steps.length - 1, i + 1));
              }
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98]"
          >
            {isLast ? 'Got It!' : 'Next'}
            {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};

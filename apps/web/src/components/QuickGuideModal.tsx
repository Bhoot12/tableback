import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
} from 'lucide-react';
import type { DashTab } from '../pages/owner/types';

export interface TourStep {
  id: string;
  /** CSS selector of the live DOM element to spotlight (e.g. '[data-tour="qr-print-btn"]') */
  selector: string;
  /** Optional fallback selector if primary isn't mounted (e.g. mobile vs desktop) */
  fallbackSelector?: string;
  /** Short badge indicating which screen/section we're on */
  badge: string;
  /** Crisp action-oriented title */
  title: string;
  /** Short 1-2 sentence explanation (no text blobs!) */
  body: string;
  /** Optional preferred placement relative to target */
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
  /** Padding around the spotlighted element */
  padding?: number;
  /** Optional navigation hook run before spotlighting this step */
  beforeEnter?: () => void;
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface PopoverPos {
  top: number;
  left: number;
  placement: 'top' | 'bottom' | 'left' | 'right' | 'center';
  arrowLeft?: number;
  arrowTop?: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function findVisibleTarget(selector: string, fallbackSelector?: string): HTMLElement | null {
  const tryFind = (sel?: string): HTMLElement | null => {
    if (!sel) return null;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(sel));
    for (const el of nodes) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
    return null;
  };
  return tryFind(selector) || tryFind(fallbackSelector);
}

export const SpotlightTour: React.FC<{
  open: boolean;
  steps: TourStep[];
  onClose: () => void;
}> = ({ open, steps, onClose }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<RectBox | null>(null);
  const [popoverSize, setPopoverSize] = useState({ width: 328, height: 196 });
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const scrolledForStepRef = useRef<number>(-1);

  const step = steps[stepIdx] || steps[0];

  // Reset to step 0 whenever reopened
  useEffect(() => {
    if (open) {
      setStepIdx(0);
      scrolledForStepRef.current = -1;
    }
  }, [open]);

  // Run beforeEnter navigation hook when step changes
  useEffect(() => {
    if (!open || !step) return;
    scrolledForStepRef.current = -1;
    step.beforeEnter?.();
  }, [open, stepIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  // Measure target element continuously (handles tab switch mount delay, scrolling & resizes)
  useEffect(() => {
    if (!open || !step) {
      setRect(null);
      return;
    }

    let alive = true;
    let rafId = 0;
    const pad = step.padding ?? 8;

    const measure = () => {
      if (!alive) return;
      const el = findVisibleTarget(step.selector, step.fallbackSelector);
      if (el) {
        if (scrolledForStepRef.current !== stepIdx) {
          scrolledForStepRef.current = stepIdx;
          const r = el.getBoundingClientRect();
          const inView = r.top >= 72 && r.bottom <= window.innerHeight - 96;
          if (!inView) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          }
        }
        const r = el.getBoundingClientRect();
        // Clamp very tall sections so the spotlight highlights the visible interactive area nicely
        const cappedHeight = Math.min(r.height, window.innerHeight * 0.62);
        setRect((prev) => {
          const next: RectBox = {
            top: Math.max(8, r.top - pad),
            left: Math.max(8, r.left - pad),
            width: Math.min(window.innerWidth - 16, r.width + pad * 2),
            height: Math.min(window.innerHeight - 16, cappedHeight + pad * 2),
          };
          if (
            prev &&
            Math.abs(prev.top - next.top) < 0.75 &&
            Math.abs(prev.left - next.left) < 0.75 &&
            Math.abs(prev.width - next.width) < 0.75 &&
            Math.abs(prev.height - next.height) < 0.75
          ) {
            return prev;
          }
          return next;
        });
      } else {
        setRect(null);
      }
      rafId = requestAnimationFrame(measure);
    };

    rafId = requestAnimationFrame(measure);
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
    };
  }, [open, step?.id, step?.selector, step?.fallbackSelector, step?.padding, stepIdx]);

  // Measure actual tooltip dimensions for collision-free placement
  useLayoutEffect(() => {
    if (!open || !popoverRef.current) return;
    const r = popoverRef.current.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setPopoverSize({ width: r.width, height: r.height });
    }
  }, [open, stepIdx, rect]);

  const goNext = useCallback(() => {
    if (stepIdx < steps.length - 1) {
      setStepIdx((i) => i + 1);
    } else {
      onClose();
    }
  }, [stepIdx, steps.length, onClose]);

  const goPrev = useCallback(() => {
    if (stepIdx > 0) setStepIdx((i) => i - 1);
  }, [stepIdx]);

  // Keyboard navigation: Right/Enter -> Next, Left -> Back, Escape -> Close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, goNext, goPrev, onClose]);

  if (!open || !step || typeof document === 'undefined') return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 640;
  const popW = Math.min(popoverSize.width || 328, vw - 24);
  const popH = popoverSize.height || 196;
  const gap = 14;
  const margin = 12;

  const computePos = (): PopoverPos => {
    if (!rect) {
      return {
        top: Math.max(margin, (vh - popH) / 2),
        left: Math.max(margin, (vw - popW) / 2),
        placement: 'center',
      };
    }

    const spaceBottom = vh - (rect.top + rect.height) - margin;
    const spaceTop = rect.top - margin;
    const spaceRight = vw - (rect.left + rect.width) - margin;
    const spaceLeft = rect.left - margin;

    const targetCx = rect.left + rect.width / 2;
    const targetCy = rect.top + rect.height / 2;

    const tryOrder: Array<'bottom' | 'top' | 'right' | 'left'> = isMobile
      ? ['bottom', 'top']
      : step.placement && step.placement !== 'auto'
        ? [step.placement, 'bottom', 'top', 'right', 'left']
        : ['bottom', 'right', 'top', 'left'];

    for (const side of tryOrder) {
      if (side === 'bottom' && spaceBottom >= popH + gap) {
        const left = clamp(targetCx - popW / 2, margin, vw - popW - margin);
        return {
          top: rect.top + rect.height + gap,
          left,
          placement: 'bottom',
          arrowLeft: clamp(targetCx - left, 22, popW - 22),
        };
      }
      if (side === 'top' && spaceTop >= popH + gap) {
        const left = clamp(targetCx - popW / 2, margin, vw - popW - margin);
        return {
          top: rect.top - popH - gap,
          left,
          placement: 'top',
          arrowLeft: clamp(targetCx - left, 22, popW - 22),
        };
      }
      if (side === 'right' && spaceRight >= popW + gap) {
        const top = clamp(targetCy - popH / 2, margin, vh - popH - margin);
        return {
          top,
          left: rect.left + rect.width + gap,
          placement: 'right',
          arrowTop: clamp(targetCy - top, 22, popH - 22),
        };
      }
      if (side === 'left' && spaceLeft >= popW + gap) {
        const top = clamp(targetCy - popH / 2, margin, vh - popH - margin);
        return {
          top,
          left: rect.left - popW - gap,
          placement: 'left',
          arrowTop: clamp(targetCy - top, 22, popH - 22),
        };
      }
    }

    // Fallback when target fills most of viewport: dock neatly at bottom or top away from target center
    const placeAtBottom = targetCy < vh * 0.55;
    const left = clamp(targetCx - popW / 2, margin, vw - popW - margin);
    return {
      top: placeAtBottom ? vh - popH - 16 : 16,
      left,
      placement: placeAtBottom ? 'bottom' : 'top',
      arrowLeft: clamp(targetCx - left, 24, popW - 24),
    };
  };

  const pos = computePos();
  const isLast = stepIdx === steps.length - 1;

  return createPortal(
    <div
      className="fixed inset-0 z-[100]"
      role="dialog"
      aria-modal="true"
      aria-label={`Interactive guide step ${stepIdx + 1} of ${steps.length}: ${step.title}`}
    >
      {/* Dimmed Backdrop with True SVG Cutout Spotlight */}
      <svg
        className="fixed inset-0 h-full w-full"
        onClick={onClose}
        aria-hidden="true"
      >
        <defs>
          <mask id="tb-spotlight-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {rect && (
              <rect
                x={rect.left}
                y={rect.top}
                width={rect.width}
                height={rect.height}
                rx="16"
                ry="16"
                fill="black"
                style={{ transition: 'all 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(13, 36, 28, 0.62)"
          mask="url(#tb-spotlight-mask)"
        />
      </svg>

      {/* Glowing Animated Vermilion Focus Ring Around the Highlighted Feature */}
      {rect && (
        <div
          className="pointer-events-none fixed rounded-2xl border-2 border-[#D94F2A]"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 4px rgba(217, 79, 42, 0.25), 0 12px 32px rgba(13, 36, 28, 0.24)',
            transition: 'all 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Subtle pulsing corner beacon */}
          <span className="absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D94F2A] opacity-75" />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-[#D94F2A]" />
          </span>
        </div>
      )}

      {/* Floating Native Coachmark Popover */}
      <div
        ref={popoverRef}
        onClick={(e) => e.stopPropagation()}
        className="fixed z-[101] w-[min(336px,calc(100vw-24px))] rounded-2xl border border-[#D7DDD5] bg-white p-4 shadow-[0_22px_50px_-12px_rgba(13,36,28,0.34)]"
        style={{
          top: pos.top,
          left: pos.left,
          transition: 'top 300ms cubic-bezier(0.22, 1, 0.36, 1), left 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Directional Pointer Caret */}
        {rect && pos.placement === 'bottom' && pos.arrowLeft !== undefined && (
          <div
            className="pointer-events-none absolute -top-2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-l border-t border-[#D7DDD5] bg-white"
            style={{ left: pos.arrowLeft }}
          />
        )}
        {rect && pos.placement === 'top' && pos.arrowLeft !== undefined && (
          <div
            className="pointer-events-none absolute -bottom-2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b border-r border-[#D7DDD5] bg-white"
            style={{ left: pos.arrowLeft }}
          />
        )}
        {rect && pos.placement === 'right' && pos.arrowTop !== undefined && (
          <div
            className="pointer-events-none absolute -left-2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b border-l border-[#D7DDD5] bg-white"
            style={{ top: pos.arrowTop }}
          />
        )}
        {rect && pos.placement === 'left' && pos.arrowTop !== undefined && (
          <div
            className="pointer-events-none absolute -right-2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-r border-t border-[#D7DDD5] bg-white"
            style={{ top: pos.arrowTop }}
          />
        )}

        {/* Top Meta Bar */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF0EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#BC3F1E]">
            <Sparkles className="h-3 w-3" strokeWidth={2} />
            {step.badge} · {stepIdx + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#64746C] transition hover:bg-[#EEF1EC] hover:text-[#0D241C]"
            aria-label="Skip tour"
            title="Skip tour (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Concise Coachmark Copy */}
        <h3 className="font-display mt-2.5 text-xl font-normal leading-snug text-[#0D241C]">
          {step.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#465850]">
          {step.body}
        </p>

        {/* Interactive Step Dots + Controls */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EEF1EC] pt-3">
          <div className="flex items-center gap-1" role="tablist" aria-label="Tour progress">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIdx(idx)}
                aria-label={`Go to step ${idx + 1}: ${s.title}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIdx
                    ? 'w-5 bg-[#D94F2A]'
                    : idx < stepIdx
                      ? 'w-1.5 bg-[#146C43]'
                      : 'w-1.5 bg-[#D7DDD5] hover:bg-[#A8B7AE]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {stepIdx > 0 ? (
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex items-center gap-1 rounded-xl border border-[#D7DDD5] bg-[#F6F8F7] px-2.5 py-1.5 text-xs font-semibold text-[#0D241C] transition hover:border-[#0D241C]/40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#465850] hover:text-[#0D241C]"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              onClick={goNext}
              className="tb-btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 text-xs"
            >
              {isLast ? (
                <>
                  Done
                  <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const OwnerGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onJump: (tab: DashTab, sub?: string) => void;
}> = ({ open, onClose, onJump }) => {
  const steps: TourStep[] = [
    {
      id: 'kpis',
      selector: '[data-tour="owner-kpis"]',
      badge: 'Overview',
      title: 'Track live scans & repeat sales here',
      body: 'Every table scan, redeemed pass, and repeat bill updates these numbers automatically.',
      placement: 'bottom',
      beforeEnter: () => onJump('home'),
    },
    {
      id: 'guest-qr',
      selector: '[data-tour="owner-guest-link"]',
      fallbackSelector: '[data-tour="nav-qr"]',
      badge: 'Guest Experience',
      title: 'Preview your live Guest QR page',
      body: 'Click here anytime to test the exact page guests open when they scan your table standee.',
      placement: 'bottom',
      beforeEnter: () => onJump('home'),
    },
    {
      id: 'branding',
      selector: '[data-tour="branding-photos"]',
      fallbackSelector: '[data-tour="nav-settings"]',
      badge: 'Step 1 · Setup',
      title: 'Upload your cafe logo & cover photo here',
      body: 'Add your real logo and interior photo once — they show up across guest passes, standees, and Counter Mode.',
      placement: 'right',
      beforeEnter: () => onJump('settings', 'branding'),
    },
    {
      id: 'qr-print',
      selector: '[data-tour="qr-print-btn"]',
      fallbackSelector: '[data-tour="nav-qr"]',
      badge: 'Step 2 · Standee',
      title: 'Print your table & counter QR standee',
      body: 'Create spots like COUNTER or T01 below, then click here to print a ready-to-frame A5 poster.',
      placement: 'bottom',
      beforeEnter: () => onJump('qr'),
    },
    {
      id: 'offers',
      selector: '[data-tour="offer-editor"]',
      fallbackSelector: '[data-tour="nav-marketing"]',
      badge: 'Step 3 · Rewards',
      title: 'Set your welcome discount & stamp card',
      body: 'Choose % Off, Flat ₹ Off, or Free Item and set your repeat-visit stamp target right here.',
      placement: 'right',
      beforeEnter: () => onJump('marketing', 'offers'),
    },
    {
      id: 'automations',
      selector: '[data-tour="auto-rules"]',
      fallbackSelector: '[data-tour="nav-marketing"]',
      badge: 'Step 4 · Auto-Return',
      title: 'Turn on automatic birthdays & festivals',
      body: 'Enable these once and TableBack invites guests back automatically before birthdays and Indian festivals.',
      placement: 'right',
      beforeEnter: () => onJump('marketing', 'automations'),
    },
    {
      id: 'campaigns',
      selector: '[data-tour="campaign-composer"]',
      fallbackSelector: '[data-tour="nav-marketing"]',
      badge: 'Broadcasts',
      title: 'Send weekend offers & flyers from here',
      body: 'Pick a quick template, upload a cafe flyer image, and broadcast to your opted-in guest list.',
      placement: 'right',
      beforeEnter: () => onJump('marketing', 'campaigns'),
    },
    {
      id: 'redeem',
      selector: '[data-tour="redeem-box"]',
      fallbackSelector: '[data-tour="nav-redeem"]',
      badge: 'Step 5 · Billing',
      title: 'Redeem guest passes in 3 seconds',
      body: 'Scan with your camera, upload a QR screenshot, or type the guest’s short code here to apply their discount.',
      placement: 'bottom',
      beforeEnter: () => onJump('redeem'),
    },
    {
      id: 'guests',
      selector: '[data-tour="guest-actions"]',
      fallbackSelector: '[data-tour="nav-customers"]',
      badge: 'Guest CRM',
      title: 'Add walk-in guests or export your list',
      body: 'Search any guest to view their visit history, add walk-ins manually, or download your full CSV anytime.',
      placement: 'bottom',
      beforeEnter: () => onJump('customers'),
    },
    {
      id: 'staff-billing',
      selector: '[data-tour="staff-counter-card"]',
      fallbackSelector: '[data-tour="nav-settings"]',
      badge: 'Team & Billing',
      title: 'Share Staff Counter Mode & manage plans',
      body: 'Give staff this restricted counter link & PIN so billing stays private. Use "Plans & Billing" above to renew or top up.',
      placement: 'right',
      beforeEnter: () => onJump('settings', 'staff'),
    },
  ];

  return <SpotlightTour open={open} steps={steps} onClose={onClose} />;
};

export const StaffGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const steps: TourStep[] = [
    {
      id: 'mode-switch',
      selector: '[data-tour="cashier-mode-switch"]',
      badge: 'Step 1 of 3',
      title: 'Switch between Camera Scan & Type Code',
      body: 'Use Scan QR to read the guest’s phone screen with your camera, or Type Code to enter the short code aloud.',
      placement: 'bottom',
    },
    {
      id: 'scanner-area',
      selector: '[data-tour="cashier-scanner-area"]',
      badge: 'Step 2 of 3',
      title: 'Check the pass & enter bill ₹',
      body: 'Once verified, type the bill amount — TableBack calculates the exact discount, final payable, and +1 visit stamp automatically.',
      placement: 'bottom',
    },
    {
      id: 'lock-btn',
      selector: '[data-tour="cashier-lock-btn"]',
      badge: 'Step 3 of 3',
      title: 'Lock counter at shift end',
      body: 'Tap Lock anytime to sign out. Staff Mode can only verify passes and add stamps — owner settings stay protected.',
      placement: 'bottom',
    },
  ];

  return <SpotlightTour open={open} steps={steps} onClose={onClose} />;
};

import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, QrCode } from 'lucide-react';

export interface CuteCrewPullAnimationProps {
  cafeName?: string;
  offerLabel?: string;
  stampStatus?: string;
  codePreview?: string;
  compact?: boolean;
  showReplay?: boolean;
  replayToken?: number;
  onComplete?: () => void;
  lottieData?: unknown;
  renderLottie?: (data: unknown, onDone: () => void) => React.ReactNode;
}

const CONFETTI_TICKS = [
  { top: '12%', left: '14%', dx: '-24px', dy: '-26px', rot: '-115deg', color: '#B58A42' },
  { top: '8%', left: '46%', dx: '-6px', dy: '-30px', rot: '130deg', color: '#2D6A4F' },
  { top: '14%', left: '78%', dx: '22px', dy: '-24px', rot: '95deg', color: '#B58A42' },
  { top: '42%', left: '92%', dx: '28px', dy: '-6px', rot: '165deg', color: '#C76D59' },
  { top: '78%', left: '84%', dx: '20px', dy: '22px', rot: '-140deg', color: '#1F1A17' },
  { top: '82%', left: '24%', dx: '-22px', dy: '22px', rot: '-90deg', color: '#B58A42' },
  { top: '45%', left: '4%', dx: '-26px', dy: '-10px', rot: '150deg', color: '#2D6A4F' },
  { top: '22%', left: '62%', dx: '12px', dy: '-28px', rot: '-100deg', color: '#C76D59' },
];

export const CuteCrewPullAnimation: React.FC<CuteCrewPullAnimationProps> = ({
  cafeName = 'Roast & Grain',
  offerLabel = '20% OFF',
  stampStatus = 'READY',
  codePreview = 'RGT-204',
  compact = false,
  showReplay = true,
  replayToken = 0,
  onComplete,
  lottieData,
  renderLottie,
}) => {
  const [runId, setRunId] = useState(0);
  const [stamped, setStamped] = useState(false);
  const [done, setDone] = useState(false);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    setRunId((n) => n + 1);
  }, [replayToken]);

  useEffect(() => {
    if (reducedMotion) {
      setStamped(true);
      setDone(true);
      const t = window.setTimeout(() => onComplete?.(), 350);
      return () => window.clearTimeout(t);
    }

    setStamped(false);
    setDone(false);

    const stampTimer = window.setTimeout(() => setStamped(true), 1950);
    const doneTimer = window.setTimeout(() => {
      setDone(true);
      onComplete?.();
    }, 2850);

    return () => {
      window.clearTimeout(stampTimer);
      window.clearTimeout(doneTimer);
    };
  }, [runId, reducedMotion, onComplete]);

  const handleReplay = () => setRunId((n) => n + 1);

  if (lottieData && renderLottie) {
    return (
      <div className="w-full">
        <div className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
          {renderLottie(lottieData, () => {
            setStamped(true);
            setDone(true);
            onComplete?.();
          })}
        </div>
        {showReplay && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#6B6056] transition hover:border-[#B58A42] hover:text-[#1F1A17]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Replay
            </button>
          </div>
        )}
      </div>
    );
  }

  const cleanCafe = cafeName.length > 20 ? `${cafeName.slice(0, 19)}…` : cafeName;
  const cleanStamp = offerLabel.slice(0, 10).toUpperCase();

  return (
    <div className="w-full select-none">
      <div
        className={`relative overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] ${
          compact ? 'px-2 py-4 sm:px-3 sm:py-5' : 'px-3 py-5 sm:px-5 sm:py-7'
        }`}
        aria-label={`Cute 3D crew pulling your ${offerLabel} reward pass from ${cafeName}`}
      >
        {/* Subtle dashed ground track */}
        <div
          className="pointer-events-none absolute inset-x-4 bottom-[22%] border-b border-dashed border-[#DFD5C5]"
          aria-hidden="true"
        />

        {/* Single synchronized pull track: 3D crew + braided rope + ticket move together */}
        <div
          key={runId}
          className={`relative flex items-end ${
            reducedMotion ? '' : 'anim-crew-track'
          }`}
        >
          {/* 3D Soft Clay Crew Illustration (zero detachable SVG limbs) */}
          <div
            className={`relative w-[65%] shrink-0 sm:w-[66%] ${
              !stamped && !reducedMotion ? 'anim-crew-trot' : ''
            }`}
          >
            <img
              src="/images/cute-crew-pull.jpg"
              alt="Golden puppy, ginger tabby kitten, teddy bear cub, wooden gift cart, and wheeled duck pulling the reward pass"
              draggable={false}
              className="block w-full mix-blend-multiply object-contain"
              style={{
                // Crop extra sky above heads while preserving 100% of characters & feet
                aspectRatio: '16 / 6.8',
                objectPosition: '50% 80%',
              }}
            />
          </div>

          {/* Seamless Braided Twine Extension connecting puppy's rope to ticket brass eyelet */}
          <div
            className="relative -ml-1 mb-[11%] h-1.5 w-[7%] min-w-[14px] shrink-0 rounded-full"
            aria-hidden="true"
            style={{
              background:
                'repeating-linear-gradient(125deg, #A98155 0px, #A98155 4px, #DEC39A 4px, #DEC39A 8px)',
            }}
          />

          {/* Perforated QR Reward Pass Ticket */}
          <div className="relative -ml-0.5 mb-[2.5%] w-[30%] min-w-[116px] shrink-0 sm:min-w-[138px]">
            {/* Brass rope eyelet */}
            <span
              aria-hidden="true"
              className="absolute -left-2 top-[56%] z-10 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-[#2A211C] bg-[#B58A42]"
            />

            <div className="relative overflow-hidden rounded-xl border-2 border-[#2A211C] bg-white shadow-sm">
              <div className="border-b border-[#E6DFD3] bg-[#F7F1E3] px-2.5 py-1">
                <p className="truncate text-[9px] font-semibold text-[#6B6056] sm:text-[10px]">
                  {cleanCafe}
                </p>
              </div>
              <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 sm:py-2.5">
                <div className="min-w-0">
                  <p className="font-display truncate text-xs font-semibold leading-tight text-[#1F1A17] sm:text-[15px]">
                    {offerLabel}
                  </p>
                  <p className="tabular-nums mt-0.5 truncate text-[9px] font-semibold tracking-wider text-[#6B6056]">
                    {codePreview}
                  </p>
                </div>
                <QrCode className="h-6 w-6 shrink-0 text-[#1F1A17] sm:h-7 sm:w-7" strokeWidth={1.6} />
              </div>
              {/* Perforated tear dots */}
              <div className="border-t border-dashed border-[#D8CEBF] px-2.5 py-0.5 text-[8px] font-medium text-[#6B6056]">
                Show at counter
              </div>
            </div>

            {/* Brushed-Gold Rubber Stamp Thump */}
            {stamped && (
              <div
                className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center ${
                  reducedMotion ? '' : 'anim-stamp-thump'
                }`}
              >
                <div className="rounded-lg border-2 border-[#B58A42] bg-[#FAF7F2]/95 px-2.5 py-1 text-center shadow-sm">
                  <p className="text-[10px] font-bold leading-tight tracking-wider text-[#966F2F] sm:text-[11px]">
                    {cleanStamp}
                  </p>
                  <p className="text-[8px] font-bold leading-tight tracking-[0.14em] text-[#2D6A4F]">
                    {stampStatus.toUpperCase()}
                  </p>
                </div>
              </div>
            )}

            {/* Subtle Paper Confetti Ticks */}
            {stamped && !reducedMotion && (
              <div className="pointer-events-none absolute inset-0 z-30" aria-hidden="true">
                {CONFETTI_TICKS.map((c, idx) => (
                  <span
                    key={idx}
                    className="anim-confetti absolute h-1.5 w-2 rounded-[1px]"
                    style={
                      {
                        top: c.top,
                        left: c.left,
                        backgroundColor: c.color,
                        '--dx': c.dx,
                        '--dy': c.dy,
                        '--rot': c.rot,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {!compact && (
          <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#6B6056]">
            <span>{done ? 'Pass stamped and ready at the counter.' : 'Bringing your reward pass right over…'}</span>
            {showReplay && (
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                Replay
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

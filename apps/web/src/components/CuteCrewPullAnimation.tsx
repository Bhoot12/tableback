import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';

export interface CuteCrewPullAnimationProps {
  /** Short cafe name printed on the pulled reward pass */
  cafeName?: string;
  /** Short offer label for the rubber stamp, e.g. "20% OFF" */
  offerLabel?: string;
  /** Optional stamp footer, defaults to "READY" */
  stampStatus?: string;
  /** Optional code teaser displayed on the animated ticket */
  codePreview?: string;
  /** Compact height for landing-page mini preview */
  compact?: boolean;
  /** Show built-in Replay button below the stage */
  showReplay?: boolean;
  /** Increment to trigger replay externally */
  replayToken?: number;
  /** Fired once choreography finishes (~2.9s or immediately if reduced motion) */
  onComplete?: () => void;
  /** Optional Lottie JSON override hook for future asset swap */
  lottieData?: unknown;
  renderLottie?: (data: unknown, onDone: () => void) => React.ReactNode;
}

const CONFETTI_TICKS = [
  { x: 545, y: 74, dx: '-34px', dy: '-28px', rot: '-120deg', color: '#B58A42', w: 6, h: 3 },
  { x: 580, y: 68, dx: '-10px', dy: '-38px', rot: '140deg', color: '#2D6A4F', w: 5, h: 3 },
  { x: 618, y: 70, dx: '22px', dy: '-34px', rot: '95deg', color: '#B58A42', w: 6, h: 3 },
  { x: 650, y: 80, dx: '38px', dy: '-18px', rot: '175deg', color: '#C76D59', w: 5, h: 3 },
  { x: 662, y: 112, dx: '40px', dy: '14px', rot: '-150deg', color: '#E6DFD3', w: 6, h: 3 },
  { x: 642, y: 148, dx: '28px', dy: '28px', rot: '110deg', color: '#1F1A17', w: 4, h: 3 },
  { x: 552, y: 148, dx: '-28px', dy: '24px', rot: '-90deg', color: '#B58A42', w: 5, h: 3 },
  { x: 530, y: 110, dx: '-36px', dy: '-8px', rot: '160deg', color: '#2D6A4F', w: 4, h: 3 },
  { x: 600, y: 64, dx: '8px', dy: '-42px', rot: '-110deg', color: '#C76D59', w: 4, h: 4 },
  { x: 632, y: 156, dx: '12px', dy: '34px', rot: '85deg', color: '#B58A42', w: 6, h: 3 },
];

export const CuteCrewPullAnimation: React.FC<CuteCrewPullAnimationProps> = ({
  cafeName = 'Roast & Grain',
  offerLabel = '20% OFF',
  stampStatus = 'READY',
  codePreview = 'TBK-204',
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
      const t = window.setTimeout(() => onComplete?.(), 400);
      return () => window.clearTimeout(t);
    }

    setStamped(false);
    setDone(false);

    const stampTimer = window.setTimeout(() => {
      setStamped(true);
    }, 2150);

    const doneTimer = window.setTimeout(() => {
      setDone(true);
      onComplete?.();
    }, 3050);

    return () => {
      window.clearTimeout(stampTimer);
      window.clearTimeout(doneTimer);
    };
  }, [runId, reducedMotion, onComplete]);

  const handleReplay = () => {
    setRunId((n) => n + 1);
  };

  // Optional Lottie override hook for swappable future assets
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

  const cleanCafe = cafeName.length > 18 ? `${cafeName.slice(0, 17)}…` : cafeName;
  const cleanStamp = `${offerLabel.slice(0, 10).toUpperCase()}`;

  return (
    <div className="w-full select-none">
      <div
        className={`relative overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#F3EEE5] ${
          compact ? 'px-2 py-3' : 'px-3 py-5 sm:px-5 sm:py-6'
        }`}
        aria-label={`Animated crew pulling your ${offerLabel} reward pass from ${cafeName}`}
      >
        <svg
          key={runId}
          viewBox="0 0 720 220"
          className="crew-svg block h-auto w-full"
          role="img"
          aria-labelledby={`crew-title-${runId}`}
        >
          <title id={`crew-title-${runId}`}>
            Puppy, cat, teddy cub, wooden cart, and wheeled duck pulling your reward pass
          </title>

          {/* Subtle paper backdrop horizon */}
          <rect x="0" y="0" width="720" height="220" fill="#FAF7F2" rx="14" />
          <path
            d="M28 176 H692"
            stroke="#D8CEBF"
            strokeWidth="1.6"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
          {/* Small botanical sprigs grounded on horizon */}
          <g stroke="#8A9B85" strokeWidth="1.4" strokeLinecap="round" opacity="0.65">
            <path d="M52 176 Q48 168 43 165" fill="none" />
            <path d="M52 176 Q56 169 61 167" fill="none" />
            <path d="M676 176 Q672 167 668 164" fill="none" />
            <path d="M676 176 Q682 168 687 166" fill="none" />
          </g>

          {/* Animated Pull Track Group (crew + braided twine + perforated ticket) */}
          <g className={reducedMotion ? '' : 'anim-crew-track'}>
            {/* Soft cream dust puffs trailing behind duck & cart */}
            {!stamped && (
              <g className="anim-crew-dust" style={{ transformOrigin: '34px 168px' }}>
                <circle cx="34" cy="168" r="6" fill="#EFE7D9" />
                <circle cx="24" cy="163" r="4" fill="#E6DCCB" />
                <circle cx="108" cy="170" r="4.5" fill="#EFE7D9" />
              </g>
            )}

            {/* === BRAIDED TWINE ROPE (connecting entire crew to pass brass eyelet) === */}
            <g fill="none" strokeLinecap="round">
              <path
                d="M95 144 C112 148, 118 140, 126 140 M176 138 C186 140, 198 134, 212 132 M248 130 C264 134, 276 130, 290 128 M328 128 C344 131, 358 124, 376 122 M414 120 C452 126, 480 116, 514 116"
                stroke="#A67C52"
                strokeWidth="4.2"
              />
              <path
                d="M95 144 C112 148, 118 140, 126 140 M176 138 C186 140, 198 134, 212 132 M248 130 C264 134, 276 130, 290 128 M328 128 C344 131, 358 124, 376 122 M414 120 C452 126, 480 116, 514 116"
                stroke="#DFC49B"
                strokeWidth="2.2"
                strokeDasharray="4 4"
              />
            </g>

            {/* === 1. WOODEN DUCK ON WHEELS (far left) === */}
            <g className={stamped ? '' : 'anim-crew-bob-delay'} transform="translate(0, 0)">
              {/* Ground shadow */}
              <ellipse cx="76" cy="177" rx="26" ry="3.2" fill="#E6DFD3" />
              {/* Wooden wheeled base */}
              <rect
                x="50"
                y="153"
                width="52"
                height="9"
                rx="4"
                fill="#C49A6C"
                stroke="#2A211C"
                strokeWidth="2"
              />
              <line x1="56" y1="157.5" x2="96" y2="157.5" stroke="#9B7248" strokeWidth="1" />
              {/* Duck body */}
              <path
                d="M55 153 C53 137, 65 129, 77 132 C84 134, 88 128, 92 122 C96 116, 102 120, 99 128 C96 136, 98 147, 92 153 Z"
                fill="#F0CF7E"
                stroke="#2A211C"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Duck head */}
              <circle cx="87" cy="121" r="10.5" fill="#F0CF7E" stroke="#2A211C" strokeWidth="2" />
              {/* Beak */}
              <path
                d="M96 120 Q105 121 103 125 Q99 127 95 125 Z"
                fill="#B58A42"
                stroke="#2A211C"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Wing line */}
              <path
                d="M65 142 Q74 147 82 141"
                fill="none"
                stroke="#B58A42"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Eye + catchlight + cheek */}
              <circle cx="90" cy="119" r="1.9" fill="#2A211C" />
              <circle cx="90.6" cy="118.3" r="0.65" fill="#FFFFFF" />
              <ellipse cx="86" cy="124" rx="2.8" ry="1.6" fill="#E6A49B" opacity="0.65" />
              {/* Spoked wheels */}
              {[62, 90].map((cx) => (
                <g key={cx} className={stamped ? '' : 'anim-crew-wheel'}>
                  <circle cx={cx} cy="166" r="8.5" fill="#9E7246" stroke="#2A211C" strokeWidth="2" />
                  <line x1={cx - 6} y1="166" x2={cx + 6} y2="166" stroke="#E5CCA8" strokeWidth="1.4" />
                  <line x1={cx} y1="160" x2={cx} y2="172" stroke="#E5CCA8" strokeWidth="1.4" />
                  <circle cx={cx} cy="166" r="2.6" fill="#FAF7F2" stroke="#2A211C" strokeWidth="1.4" />
                </g>
              ))}
            </g>

            {/* === 2. WOODEN PULL-ALONG TOY CART (carrying gift parcel) === */}
            <g className={stamped ? '' : 'anim-crew-bob'}>
              <ellipse cx="151" cy="177" rx="34" ry="3.5" fill="#E6DFD3" />
              {/* Sage gift box inside cart */}
              <rect
                x="133"
                y="112"
                width="34"
                height="24"
                rx="4"
                fill="#5B8266"
                stroke="#2A211C"
                strokeWidth="2"
              />
              <rect x="147.5" y="112" width="5" height="24" fill="#E5C88B" stroke="#2A211C" strokeWidth="1.2" />
              <path
                d="M150 112 C145 104, 139 109, 147 112 M150 112 C155 104, 161 109, 153 112"
                fill="none"
                stroke="#B58A42"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Wooden cart bed */}
              <rect
                x="122"
                y="131"
                width="58"
                height="28"
                rx="6"
                fill="#C99D6B"
                stroke="#2A211C"
                strokeWidth="2"
              />
              {/* Wood grain lines */}
              <line x1="128" y1="140" x2="172" y2="140" stroke="#9B7248" strokeWidth="1.1" strokeLinecap="round" />
              <line x1="131" y1="149" x2="167" y2="149" stroke="#9B7248" strokeWidth="1.1" strokeLinecap="round" />
              {/* Front brass eyelet */}
              <circle cx="180" cy="138" r="3" fill="#B58A42" stroke="#2A211C" strokeWidth="1.5" />
              {/* Spoked cart wheels */}
              {[136, 166].map((cx) => (
                <g key={cx} className={stamped ? '' : 'anim-crew-wheel'}>
                  <circle cx={cx} cy="166" r="10" fill="#9E7246" stroke="#2A211C" strokeWidth="2" />
                  <circle cx={cx} cy="166" r="7" fill="#D4B083" stroke="#2A211C" strokeWidth="1.2" />
                  <line x1={cx - 6} y1="166" x2={cx + 6} y2="166" stroke="#2A211C" strokeWidth="1.2" />
                  <line x1={cx} y1="160" x2={cx} y2="172" stroke="#2A211C" strokeWidth="1.2" />
                  <circle cx={cx} cy="166" r="2.8" fill="#FAF7F2" stroke="#2A211C" strokeWidth="1.5" />
                </g>
              ))}
            </g>

            {/* === 3. MINI TEDDY BEAR CUB === */}
            <g className={stamped ? '' : 'anim-crew-bob-delay'}>
              <ellipse cx="226" cy="177" rx="22" ry="3.2" fill="#E6DFD3" />
              {/* Legs */}
              <ellipse cx="215" cy="167" rx="6.5" ry="7.5" fill="#9E7152" stroke="#2A211C" strokeWidth="2" />
              <ellipse cx="235" cy="167" rx="6.5" ry="7.5" fill="#9E7152" stroke="#2A211C" strokeWidth="2" />
              {/* Body */}
              <ellipse cx="225" cy="147" rx="17" ry="18" fill="#A97B5A" stroke="#2A211C" strokeWidth="2" />
              <ellipse cx="227" cy="149" rx="9" ry="10.5" fill="#D9BFA0" />
              {/* Brushed-gold scarf */}
              <path
                d="M212 132 Q225 138 238 132"
                fill="none"
                stroke="#B58A42"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <path
                d="M212 132 Q225 138 238 132"
                fill="none"
                stroke="#2A211C"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              {/* Stubby arm gripping rope */}
              <path
                d="M236 141 Q246 135 245 129"
                fill="none"
                stroke="#9E7152"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M236 141 Q246 135 245 129"
                fill="none"
                stroke="#2A211C"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {/* Rounded stitched ears */}
              <g className={stamped ? '' : 'anim-crew-ear'} style={{ transformOrigin: '211px 104px' }}>
                <circle cx="211" cy="100" r="8" fill="#9E7152" stroke="#2A211C" strokeWidth="2" />
                <circle cx="211" cy="100" r="4" fill="#D9BFA0" />
              </g>
              <g className={stamped ? '' : 'anim-crew-ear'} style={{ transformOrigin: '240px 104px' }}>
                <circle cx="240" cy="100" r="8" fill="#9E7152" stroke="#2A211C" strokeWidth="2" />
                <circle cx="240" cy="100" r="4" fill="#D9BFA0" />
              </g>
              {/* Oversized storybook head */}
              <ellipse cx="226" cy="115" rx="20" ry="18" fill="#A97B5A" stroke="#2A211C" strokeWidth="2" />
              {/* Snout */}
              <ellipse cx="229" cy="119" rx="8.5" ry="6.2" fill="#E6D3BC" stroke="#2A211C" strokeWidth="1.5" />
              <path d="M227 116.5 Q230 115.5 232 117 Q230 119.5 227 116.5 Z" fill="#2A211C" />
              <path d="M229.5 119 V122" stroke="#2A211C" strokeWidth="1.3" strokeLinecap="round" />
              {/* Eyes + catchlights + rosy cheeks */}
              <circle cx="220" cy="112" r="2.2" fill="#2A211C" />
              <circle cx="220.7" cy="111.2" r="0.7" fill="#FFFFFF" />
              <circle cx="235" cy="112" r="2.2" fill="#2A211C" />
              <circle cx="235.7" cy="111.2" r="0.7" fill="#FFFFFF" />
              <ellipse cx="215" cy="118" rx="3.4" ry="2" fill="#E6A49B" opacity="0.6" />
              <ellipse cx="240" cy="118" rx="3.4" ry="2" fill="#E6A49B" opacity="0.6" />
            </g>

            {/* === 4. TINY ROUNDED TABBY CAT === */}
            <g className={stamped ? '' : 'anim-crew-bob'}>
              <ellipse cx="305" cy="177" rx="22" ry="3.2" fill="#E6DFD3" />
              {/* Swishing tabby tail */}
              <g className={stamped ? '' : 'anim-crew-tail'} style={{ transformOrigin: '286px 150px' }}>
                <path
                  d="M286 150 C273 145, 271 128, 280 123"
                  fill="none"
                  stroke="#DF9F68"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
                <path
                  d="M286 150 C273 145, 271 128, 280 123"
                  fill="none"
                  stroke="#2A211C"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
              {/* Paws */}
              <ellipse cx="294" cy="169" rx="5.5" ry="5.5" fill="#F3E7D3" stroke="#2A211C" strokeWidth="1.8" />
              <ellipse cx="315" cy="169" rx="5.5" ry="5.5" fill="#F3E7D3" stroke="#2A211C" strokeWidth="1.8" />
              {/* Plump body */}
              <ellipse cx="305" cy="151" rx="16.5" ry="16" fill="#DF9F68" stroke="#2A211C" strokeWidth="2" />
              <ellipse cx="308" cy="154" rx="8.5" ry="9.5" fill="#F5E8D5" />
              {/* Ears */}
              <g className={stamped ? '' : 'anim-crew-ear'} style={{ transformOrigin: '295px 116px' }}>
                <path d="M289 119 L292 103 L303 114 Z" fill="#DF9F68" stroke="#2A211C" strokeWidth="2" strokeLinejoin="round" />
                <path d="M293 115 L294 108 L299 113 Z" fill="#E6A49B" />
              </g>
              <g className={stamped ? '' : 'anim-crew-ear'} style={{ transformOrigin: '318px 116px' }}>
                <path d="M312 114 L322 103 L325 119 Z" fill="#DF9F68" stroke="#2A211C" strokeWidth="2" strokeLinejoin="round" />
                <path d="M316 113 L320 108 L322 115 Z" fill="#E6A49B" />
              </g>
              {/* Rounded head */}
              <ellipse cx="307" cy="123" rx="19" ry="16.5" fill="#DF9F68" stroke="#2A211C" strokeWidth="2" />
              {/* Subtle tabby forehead stripes */}
              <path d="M303 108 V113 M308 107 V114 M313 108 V113" stroke="#9E6235" strokeWidth="2" strokeLinecap="round" />
              {/* Eyes + catchlights */}
              <circle cx="301" cy="122" r="2.2" fill="#2A211C" />
              <circle cx="301.7" cy="121.2" r="0.7" fill="#FFFFFF" />
              <circle cx="316" cy="122" r="2.2" fill="#2A211C" />
              <circle cx="316.7" cy="121.2" r="0.7" fill="#FFFFFF" />
              {/* Tiny nose & mouth */}
              <circle cx="309" cy="126.5" r="1.6" fill="#C76D59" />
              <path d="M306 129 Q309 131 312 129" fill="none" stroke="#2A211C" strokeWidth="1.3" strokeLinecap="round" />
              {/* Rosy cheeks + whiskers */}
              <ellipse cx="295" cy="127" rx="3.2" ry="1.8" fill="#E6A49B" opacity="0.65" />
              <ellipse cx="322" cy="127" rx="3.2" ry="1.8" fill="#E6A49B" opacity="0.65" />
              <path d="M291 124 L283 122 M291 127 L283 128 M325 124 L333 122 M325 127 L333 128" stroke="#2A211C" strokeWidth="1.1" strokeLinecap="round" />
            </g>

            {/* === 5. CHUBBY LABRADOR / SHIBA PUP (Lead tugger) === */}
            <g className={stamped ? '' : 'anim-crew-bob-delay'}>
              <ellipse cx="386" cy="177" rx="32" ry="3.8" fill="#E6DFD3" />
              {/* Happy wagging tail */}
              <g className={stamped ? '' : 'anim-crew-tail'} style={{ transformOrigin: '360px 146px' }}>
                <path
                  d="M360 146 C348 134, 344 118, 353 114"
                  fill="none"
                  stroke="#D89C5F"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M360 146 C348 134, 344 118, 353 114"
                  fill="none"
                  stroke="#2A211C"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
              {/* Legs */}
              <rect x="361" y="156" width="11" height="16" rx="5.5" fill="#C98A4E" stroke="#2A211C" strokeWidth="2" />
              <rect x="394" y="156" width="11" height="16" rx="5.5" fill="#D89C5F" stroke="#2A211C" strokeWidth="2" />
              {/* Chubby body */}
              <ellipse cx="385" cy="147" rx="26" ry="18" fill="#D89C5F" stroke="#2A211C" strokeWidth="2" />
              <ellipse cx="390" cy="151" rx="14" ry="10.5" fill="#F4E4CC" />
              {/* Terracotta collar + antique gold tag */}
              <path
                d="M380 129 Q398 138 412 128"
                fill="none"
                stroke="#C76D59"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle cx="404" cy="136" r="4" fill="#B58A42" stroke="#2A211C" strokeWidth="1.4" />
              {/* Oversized pup head */}
              <ellipse cx="401" cy="113" rx="23" ry="20" fill="#D89C5F" stroke="#2A211C" strokeWidth="2" />
              {/* Cream muzzle */}
              <ellipse cx="412" cy="118" rx="11" ry="8.5" fill="#F4E4CC" stroke="#2A211C" strokeWidth="1.4" />
              {/* Floppy ear pinned at top-center */}
              <g className={stamped ? '' : 'anim-crew-ear'} style={{ transformOrigin: '384px 104px' }}>
                <path
                  d="M387 100 C374 102, 372 125, 382 128 C390 130, 392 114, 391 102 Z"
                  fill="#B7783F"
                  stroke="#2A211C"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
              {/* Nose & happy smile */}
              <ellipse cx="419" cy="114.5" rx="3.8" ry="2.8" fill="#2A211C" />
              <path
                d="M412 121 Q417 125 422 120"
                fill="none"
                stroke="#2A211C"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Eyes + white catchlights + rosy cheeks */}
              <circle cx="400" cy="109" r="2.6" fill="#2A211C" />
              <circle cx="400.9" cy="108.1" r="0.85" fill="#FFFFFF" />
              <circle cx="414" cy="108" r="2.4" fill="#2A211C" />
              <circle cx="414.8" cy="107.1" r="0.8" fill="#FFFFFF" />
              <ellipse cx="395" cy="116" rx="4" ry="2.2" fill="#E6A49B" opacity="0.65" />
            </g>

            {/* === 6. PERFORATED QR REWARD PASS TICKET === */}
            <g>
              {/* Soft grounded shadow */}
              <rect x="518" y="68" width="174" height="106" rx="14" fill="#E6DFD3" />
              {/* Main ticket body */}
              <rect
                x="514"
                y="62"
                width="174"
                height="106"
                rx="14"
                fill="#FFFFFF"
                stroke="#2A211C"
                strokeWidth="2"
              />
              {/* Gold top band */}
              <path
                d="M515 76 Q515 63 528 63 H674 Q687 63 687 76 V88 H515 Z"
                fill="#F7F1E3"
              />
              <line x1="514" y1="88" x2="688" y2="88" stroke="#E6DFD3" strokeWidth="1.5" />
              {/* Notched ticket cutouts on left & right perforation */}
              <circle cx="514" cy="128" r="7" fill="#FAF7F2" stroke="#2A211C" strokeWidth="1.8" />
              <rect x="506" y="120" width="8" height="16" fill="#FAF7F2" />
              <circle cx="688" cy="128" r="7" fill="#FAF7F2" stroke="#2A211C" strokeWidth="1.8" />
              <rect x="688" y="120" width="8" height="16" fill="#FAF7F2" />
              <line
                x1="524"
                y1="128"
                x2="678"
                y2="128"
                stroke="#D8CEBF"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              {/* Brass rope eyelet */}
              <circle cx="514" cy="116" r="4" fill="#B58A42" stroke="#2A211C" strokeWidth="1.6" />
              {/* Ticket text */}
              <text
                x="530"
                y="80"
                fill="#6B6056"
                fontSize="10"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {cleanCafe}
              </text>
              <text
                x="530"
                y="112"
                fill="#1F1A17"
                fontSize="20"
                fontWeight="600"
                fontFamily="Fraunces, Georgia, serif"
              >
                {offerLabel}
              </text>
              {/* Minimalist QR graphic preview */}
              <g transform="translate(642, 95)" fill="#1F1A17">
                <rect x="0" y="0" width="11" height="11" rx="1.5" fill="none" stroke="#1F1A17" strokeWidth="1.8" />
                <rect x="3" y="3" width="5" height="5" rx="0.6" />
                <rect x="17" y="0" width="11" height="11" rx="1.5" fill="none" stroke="#1F1A17" strokeWidth="1.8" />
                <rect x="20" y="3" width="5" height="5" rx="0.6" />
                <rect x="0" y="17" width="11" height="11" rx="1.5" fill="none" stroke="#1F1A17" strokeWidth="1.8" />
                <rect x="3" y="20" width="5" height="5" rx="0.6" />
                <rect x="17" y="17" width="4" height="4" />
                <rect x="24" y="17" width="4" height="4" />
                <rect x="17" y="24" width="4" height="4" />
                <rect x="24" y="24" width="4" height="4" />
              </g>
              <text
                x="530"
                y="151"
                fill="#6B6056"
                fontSize="11"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
                letterSpacing="1.2"
              >
                {codePreview}
              </text>
            </g>
          </g>

          {/* === 7. BRUSHED-GOLD RUBBER STAMP THUMP === */}
          {stamped && (
            <g className="anim-stamp-thump" style={{ transformOrigin: '601px 115px' }}>
              <rect
                x="546"
                y="93"
                width="112"
                height="44"
                rx="8"
                fill="#FAF7F2"
                fillOpacity="0.92"
                stroke="#B58A42"
                strokeWidth="3"
              />
              <rect
                x="551"
                y="98"
                width="102"
                height="34"
                rx="5"
                fill="none"
                stroke="#B58A42"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <text
                x="602"
                y="114"
                textAnchor="middle"
                fill="#966F2F"
                fontSize="12"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
                letterSpacing="0.8"
              >
                {cleanStamp}
              </text>
              <text
                x="602"
                y="126"
                textAnchor="middle"
                fill="#2D6A4F"
                fontSize="9.5"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
                letterSpacing="1.5"
              >
                {stampStatus.toUpperCase()}
              </text>
            </g>
          )}

          {/* === 8. SUBTLE PAPER CONFETTI TICKS === */}
          {stamped && !reducedMotion && (
            <g>
              {CONFETTI_TICKS.map((c, idx) => (
                <rect
                  key={idx}
                  x={c.x}
                  y={c.y}
                  width={c.w}
                  height={c.h}
                  rx="1"
                  fill={c.color}
                  className="anim-confetti"
                  style={
                    {
                      '--dx': c.dx,
                      '--dy': c.dy,
                      '--rot': c.rot,
                      transformOrigin: `${c.x}px ${c.y}px`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </g>
          )}
        </svg>

        {!compact && (
          <div className="mt-2.5 flex items-center justify-between px-1 text-xs text-[#6B6056]">
            <span>{done ? 'Pass stamped and ready at the counter.' : 'Preparing your reward pass…'}</span>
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

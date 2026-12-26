import React, { useEffect, useRef, useState } from 'react';
import {
  computeBlinkAmount,
  drawHeart,
  drawLivingMascot,
  drawMusicNote,
  drawRoundedRectPath,
  drawSparkleStar,
  drawSpeechPill,
  drawSweatDrop,
  getCachedSprite,
  MASCOT_RIGS,
  preloadMascotSprites,
} from '../lib/livingMascot';

export interface CuteCrewPullAnimationProps {
  cafeName?: string;
  offerLabel?: string;
  stampStatus?: string;
  codePreview?: string;
  compact?: boolean;
  /** Auto-replays continuously (default true). Set false for one-shot reveal. */
  autoLoop?: boolean;
  showReplay?: boolean;
  replayToken?: number;
  onComplete?: () => void;
  lottieData?: unknown;
  renderLottie?: (data: unknown, onDone: () => void) => React.ReactNode;
}

interface CrewSpec {
  id: 'bear' | 'cat' | 'dog' | 'duck';
  name: string;
  pullKey: string;
  joyKey: string;
  curiousKey: string;
  homeX: number;
  pullHeight: number;
  joyHeight: number;
  stridePhase: number;
  blinkOffset: number;
  ropeOffsetX: number;
  ropeOffsetY: number;
  cheerWord: string;
  /** Subtle huddle offset toward neighbor during celebration so they feel connected */
  huddleDx: number;
}

const CREW: CrewSpec[] = [
  {
    id: 'bear',
    name: 'Teddy Cub',
    pullKey: 'bear-pull',
    joyKey: 'bear-joy',
    curiousKey: 'bear-curious',
    homeX: 382,
    pullHeight: 132,
    joyHeight: 136,
    stridePhase: 0.0,
    blinkOffset: 0.4,
    ropeOffsetX: 24,
    ropeOffsetY: -66,
    cheerWord: 'Yay!',
    huddleDx: 14, // leans warmly toward Tabby Kitten for a cozy buddy huddle
  },
  {
    id: 'cat',
    name: 'Tabby Kitten',
    pullKey: 'cat-pull',
    joyKey: 'cat-joy',
    curiousKey: 'cat-curious',
    homeX: 486,
    pullHeight: 122,
    joyHeight: 128,
    stridePhase: 0.75,
    blinkOffset: 1.5,
    ropeOffsetX: 24,
    ropeOffsetY: -61,
    cheerWord: 'Purr!',
    huddleDx: -12, // meets Teddy Cub for a paw-bump high-five!
  },
  {
    id: 'dog',
    name: 'Golden Pup',
    pullKey: 'dog-pull',
    joyKey: 'dog-joy',
    curiousKey: 'dog-joy',
    homeX: 602,
    pullHeight: 112,
    joyHeight: 128,
    stridePhase: 1.55,
    blinkOffset: 2.3,
    ropeOffsetX: 46,
    ropeOffsetY: -50,
    cheerWord: 'Woof!',
    huddleDx: -6,
  },
  {
    id: 'duck',
    name: 'Baby Duckling',
    pullKey: 'duck-pull',
    joyKey: 'duck-joy',
    curiousKey: 'duck-joy',
    homeX: 710,
    pullHeight: 102,
    joyHeight: 110,
    stridePhase: 2.25,
    blinkOffset: 3.1,
    ropeOffsetX: -12,
    ropeOffsetY: -40,
    cheerWord: 'Quack!',
    huddleDx: -10,
  },
];

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

interface EmoteParticle {
  kind: 'heart' | 'star' | 'sweat' | 'note';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  flip: number;
  vFlip: number;
  color: string;
  life: number;
  maxLife: number;
}

/**
 * Connected 3-count tug curve (0 -> 1) over the pulling phase:
 *   0.00..0.28 : Tug #1 (test pull — card budges 22%, tiny pause)
 *   0.28..0.64 : Tug #2 (big heave — card slides to 64%, deep breath)
 *   0.64..1.00 : Tug #3 (breakaway pop — zips into center with juicy elastic overshoot!)
 */
function connectedTugCurve(p: number): { progress: number; effort: number; beat: 1 | 2 | 3 } {
  const c = Math.max(0, Math.min(1, p));
  if (c < 0.28) {
    const u = c / 0.28;
    const ease = 1 - Math.pow(1 - u, 3);
    return { progress: ease * 0.22, effort: Math.sin(u * Math.PI), beat: 1 };
  }
  if (c < 0.64) {
    const u = (c - 0.28) / 0.36;
    // Brief brace (0..0.18), then strong heave (0.18..1)
    if (u < 0.18) {
      const b = u / 0.18;
      return { progress: 0.22 - Math.sin(b * Math.PI) * 0.018, effort: -0.45 * Math.sin(b * Math.PI), beat: 2 };
    }
    const h = (u - 0.18) / 0.82;
    const ease = 1 - Math.pow(1 - h, 2.6);
    return { progress: 0.22 + ease * 0.42, effort: Math.sin(h * Math.PI) * 1.15, beat: 2 };
  }
  const u = (c - 0.64) / 0.36;
  if (u < 0.16) {
    const b = u / 0.16;
    return { progress: 0.64 - Math.sin(b * Math.PI) * 0.025, effort: -0.65 * Math.sin(b * Math.PI), beat: 3 };
  }
  const h = (u - 0.16) / 0.84;
  // Elastic breakaway pop (overshoots to 1.035 then settles cleanly at 1.0)
  const overshoot = h < 0.72
    ? (1 - Math.pow(1 - h / 0.72, 2.4)) * 1.035
    : 1.035 - 0.035 * ((h - 0.72) / 0.28);
  return { progress: 0.64 + overshoot * 0.36, effort: h < 0.6 ? 1.35 : (1 - h) * 0.5, beat: 3 };
}

function drawBraidedRope(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  sagAmount: number,
  twangWave: number
) {
  if (points.length < 2) return;
  const sampled: Array<{ x: number; y: number }> = [];
  const segSamples = 14;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const midX = (a.x + b.x) * 0.5;
    const baseSag = i === 0 ? sagAmount * 1.2 : sagAmount;
    const vib = Math.sin(twangWave + i * 1.7) * (sagAmount < 5 ? 2.4 : 0.7);
    const midY = (a.y + b.y) * 0.5 + baseSag + vib;
    for (let s = 0; s <= segSamples; s++) {
      if (i > 0 && s === 0) continue;
      const u = s / segSamples;
      const inv = 1 - u;
      sampled.push({
        x: inv * inv * a.x + 2 * inv * u * midX + u * u * b.x,
        y: inv * inv * a.y + 2 * inv * u * midY + u * u * b.y,
      });
    }
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft floor shadow
  ctx.beginPath();
  sampled.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y + 3.5) : ctx.lineTo(pt.x, pt.y + 3.5)));
  ctx.strokeStyle = 'rgba(13, 36, 28, 0.14)';
  ctx.lineWidth = 7.5;
  ctx.stroke();

  // Deep spruce braided rope outline
  ctx.beginPath();
  sampled.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.strokeStyle = '#7E542B';
  ctx.lineWidth = 6.8;
  ctx.stroke();

  // Golden hemp core
  ctx.strokeStyle = '#D2A870';
  ctx.lineWidth = 4.6;
  ctx.stroke();

  // Braided twist highlights
  ctx.strokeStyle = '#F3DFBE';
  ctx.lineWidth = 2.0;
  ctx.setLineDash([5, 6]);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(102, 65, 29, 0.52)';
  ctx.lineWidth = 1.5;
  ctx.lineDashOffset = 5.5;
  ctx.setLineDash([3.5, 7.5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawRewardCard(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    cy: number;
    tilt: number;
    recoilY: number;
    scale: number;
    cafeName: string;
    offerLabel: string;
    codePreview: string;
    stampStatus: string;
    stampProgress: number;
    sheenProgress: number;
    tensionGlint: number;
  }
) {
  const {
    cx,
    cy,
    tilt,
    recoilY,
    scale,
    cafeName,
    offerLabel,
    codePreview,
    stampStatus,
    stampProgress,
    sheenProgress,
    tensionGlint,
  } = opts;
  const w = 248;
  const h = 148;

  ctx.save();
  ctx.translate(cx, cy + recoilY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Layered spruce shadow
  ctx.save();
  ctx.shadowColor = 'rgba(13, 36, 28, 0.16)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 9;
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.clip();

  // Header band
  ctx.fillStyle = '#EEF1EC';
  ctx.fillRect(-w / 2, -h / 2, w, 36);
  ctx.strokeStyle = '#D7DDD5';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2 + 36);
  ctx.lineTo(w / 2, -h / 2 + 36);
  ctx.stroke();

  drawRoundedRectPath(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 10);
  ctx.strokeStyle = 'rgba(217, 79, 42, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#465850';
  ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const cleanCafe = cafeName.length > 20 ? `${cafeName.slice(0, 19)}…` : cafeName;
  ctx.fillText(cleanCafe, -w / 2 + 14, -h / 2 + 19);

  drawRoundedRectPath(ctx, w / 2 - 74, -h / 2 + 10, 62, 17, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#D7DDD5';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#BC3F1E';
  ctx.font = '700 6.8px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REWARD PASS', w / 2 - 43, -h / 2 + 19);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0D241C';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(offerLabel.slice(0, 12), -w / 2 + 14, -h / 2 + 64);

  drawRoundedRectPath(ctx, -w / 2 + 14, -h / 2 + 84, 72, 19, 6);
  ctx.fillStyle = '#F6F8F7';
  ctx.fill();
  ctx.strokeStyle = '#D7DDD5';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#0D241C';
  ctx.font = '700 9.2px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(codePreview, -w / 2 + 21, -h / 2 + 94);

  // Perforation
  ctx.strokeStyle = '#C6D0CA';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4.5, 4]);
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 10, h / 2 - 31);
  ctx.lineTo(w / 2 - 10, h / 2 - 31);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#465850';
  ctx.font = '600 7.2px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SHOW AT BILLING COUNTER · TABLEBACK', -w / 2 + 14, h / 2 - 15);

  // Crisp QR code
  const qx = w / 2 - 66;
  const qy = -h / 2 + 45;
  const qs = 54;
  drawRoundedRectPath(ctx, qx, qy, qs, qs, 7);
  ctx.fillStyle = '#F6F8F7';
  ctx.fill();
  ctx.strokeStyle = '#D7DDD5';
  ctx.lineWidth = 1;
  ctx.stroke();

  const cell = 4.2;
  const ox = qx + 4.5;
  const oy = qy + 4.5;
  const drawFinder = (fx: number, fy: number) => {
    ctx.fillStyle = '#0D241C';
    ctx.fillRect(fx, fy, cell * 3, cell * 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(fx + cell * 0.55, fy + cell * 0.55, cell * 1.9, cell * 1.9);
    ctx.fillStyle = '#0D241C';
    ctx.fillRect(fx + cell, fy + cell, cell, cell);
  };
  drawFinder(ox, oy);
  drawFinder(ox + cell * 7.5, oy);
  drawFinder(ox, oy + cell * 7.5);
  ctx.fillStyle = '#0D241C';
  const dots = [
    [4, 1], [5, 0], [5, 2], [4, 4], [5, 5], [6, 4], [7, 5],
    [1, 5], [2, 4], [3, 6], [5, 7], [6, 7], [8, 5], [9, 6],
    [4, 8], [5, 9], [7, 8], [8, 8], [9, 9], [6, 10], [8, 10],
    [9, 4], [4, 6], [7, 7], [10, 8],
  ];
  dots.forEach(([dx, dy]) => ctx.fillRect(ox + dx * cell, oy + dy * cell, cell - 0.6, cell - 0.6));

  // Diagonal light specular sheen sweep
  if (sheenProgress > 0 && sheenProgress < 1) {
    const sx = -w * 0.8 + sheenProgress * w * 1.8;
    const grad = ctx.createLinearGradient(sx - 38, -h / 2, sx + 38, h / 2);
    grad.addColorStop(0, 'rgba(246, 248, 247, 0)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.7)');
    grad.addColorStop(1, 'rgba(246, 248, 247, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-w / 2, -h / 2, w, h);
  }

  ctx.restore();

  // Crisp ink border
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.strokeStyle = '#0D241C';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Side perforation notches
  ctx.fillStyle = '#F6F8F7';
  ctx.beginPath();
  ctx.arc(-w / 2, h / 2 - 31, 6.5, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2 - 31, 6.5, Math.PI / 2, Math.PI * 1.5);
  ctx.fill();

  // Vermilion grommet eyelet + comic tension ticks during heavy pulls
  ctx.save();
  ctx.translate(w / 2 + 1, 8);
  ctx.beginPath();
  ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
  ctx.fillStyle = '#D94F2A';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#BC3F1E';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#F6F8F7';
  ctx.fill();

  if (tensionGlint > 0.35) {
    ctx.strokeStyle = `rgba(217, 79, 42, ${tensionGlint * 0.75})`;
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    [-0.55, 0, 0.55].forEach((ang) => {
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 11, Math.sin(ang) * 11);
      ctx.lineTo(Math.cos(ang) * 17, Math.sin(ang) * 17);
      ctx.stroke();
    });
  }
  ctx.restore();

  // Rubber Stamp Badge + expanding shockwave ring
  if (stampProgress > 0) {
    const sp = Math.min(1, stampProgress);
    if (sp < 0.75) {
      const rp = sp / 0.75;
      ctx.save();
      ctx.translate(20, 22);
      ctx.strokeStyle = `rgba(217, 79, 42, ${(1 - rp) * 0.55})`;
      ctx.lineWidth = 2.4 * (1 - rp) + 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, 16 + rp * 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const stampScale =
      sp < 0.66
        ? 2.1 - (sp / 0.66) * 1.22
        : 0.88 + Math.sin(((sp - 0.66) / 0.34) * Math.PI) * 0.14 + ((sp - 0.66) / 0.34) * 0.12;

    ctx.save();
    ctx.translate(20, 22);
    ctx.rotate(-0.08);
    ctx.scale(stampScale, stampScale);
    ctx.globalAlpha = Math.min(1, sp * 2.1);

    const sw = 94;
    const sh = 34;
    drawRoundedRectPath(ctx, -sw / 2, -sh / 2, sw, sh, 7);
    ctx.fillStyle = 'rgba(246, 248, 247, 0.98)';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#146C43';
    ctx.stroke();

    drawRoundedRectPath(ctx, -sw / 2 + 4, -sh / 2 + 4, sw - 8, sh - 8, 4);
    ctx.lineWidth = 0.9;
    ctx.setLineDash([3, 2.5]);
    ctx.strokeStyle = '#D94F2A';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#146C43';
    ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(stampStatus.slice(0, 10).toUpperCase(), 0, -4.5);

    ctx.fillStyle = '#BC3F1E';
    ctx.font = '700 6.2px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('VERIFIED PASS', 0, 8.5);
    ctx.restore();
  }

  ctx.restore();
}

export const CuteCrewPullAnimation: React.FC<CuteCrewPullAnimationProps> = ({
  cafeName = 'Your Cafe',
  offerLabel = '20% OFF',
  stampStatus = 'READY',
  codePreview = 'TBK-482',
  compact = false,
  autoLoop = true,
  replayToken = 0,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const [spritesReady, setSpritesReady] = useState(false);

  // Connected chain-reaction tap bounce per character + speech word timer
  const tapPopRef = useRef<number[]>([0, 0, 0, 0]);
  const tapDelayRef = useRef<number[]>([0, 0, 0, 0]);
  const speechRef = useRef<{ idx: number; text: string; ttl: number } | null>(null);
  const pointerNormRef = useRef<{ x: number; active: boolean }>({ x: 0, active: false });

  useEffect(() => {
    let alive = true;
    const urls = Object.values(MASCOT_RIGS).map((r) => r.src);
    preloadMascotSprites(urls).then(() => {
      if (alive) setSpritesReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host || !spritesReady) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const VIRTUAL_W = 780;
    const VIRTUAL_H = 270;
    const GROUND_Y = 236;

    let cssW = host.clientWidth || 640;
    let cssH = host.clientHeight || 240;

    const syncCanvasSize = () => {
      cssW = host.clientWidth || 640;
      cssH = host.clientHeight || 240;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
    };
    syncCanvasSize();
    const ro = new ResizeObserver(syncCanvasSize);
    ro.observe(host);

    const dust: DustPuff[] = [];
    const emotes: EmoteParticle[] = [];
    const confetti: ConfettiPiece[] = [];
    const confettiPalette = ['#D94F2A', '#146C43', '#0D241C', '#E8A87C', '#2E7D6F', '#E5C687'];

    let rafId = 0;
    let startTime = performance.now();
    let lastNow = startTime;
    let firedComplete = false;
    let confettiFired = false;
    let huddleHeartFired = false;
    let lastDustAt = 0;
    let lastEmoteAt = 0;
    const celebratedFlags = [false, false, false, false];

    const resetCycle = (now: number) => {
      startTime = now;
      confettiFired = false;
      huddleHeartFired = false;
      lastDustAt = 0;
      lastEmoteAt = 0;
      celebratedFlags.fill(false);
      dust.length = 0;
      emotes.length = 0;
      confetti.length = 0;
    };

    const spawnEmoteBurst = (x: number, y: number, count: number, includeNotes = false) => {
      for (let i = 0; i < count; i++) {
        const pick = includeNotes && i % 3 === 2 ? 'note' : i % 2 === 0 ? 'heart' : 'star';
        emotes.push({
          kind: pick,
          x: x + (Math.random() - 0.5) * 32,
          y: y - 8 + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 44,
          vy: -44 - Math.random() * 44,
          size: pick === 'heart' ? 8 + Math.random() * 4 : 6.5 + Math.random() * 3.5,
          rot: (Math.random() - 0.5) * 0.45,
          vRot: (Math.random() - 0.5) * 2.1,
          color:
            pick === 'heart'
              ? Math.random() > 0.45
                ? '#D66D5E'
                : '#E78C80'
              : pick === 'note'
                ? '#146C43'
                : '#D94F2A',
          life: 0,
          maxLife: 1.05 + Math.random() * 0.55,
        });
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      // Full rich 7.4s story loop:
      // 0.00 -> 2.55s : Connected 3-count "1.. 2.. HEAVE!" tug-of-war (card already peeking on frame 0!)
      // 2.55 -> 2.95s : Breakaway elastic pop + Duckling leaps to STAMP + domino recoil across friends!
      // 2.95 -> 6.45s : Connected buddy huddle (Teddy & Kitten paw-bump with heart between them, Pup play-bows, Duck cheers!)
      // 6.45 -> 7.40s : Joyful exit wave & smooth loop reset
      const cycleLen = autoLoop ? 7.4 : 4.6;
      let t = (now - startTime) / 1000;

      if (autoLoop && t >= cycleLen) {
        resetCycle(now);
        t = 0;
      } else if (!autoLoop && t >= cycleLen) {
        t = cycleLen;
        if (!firedComplete) {
          firedComplete = true;
          onCompleteRef.current?.();
        }
      }

      // Advance delayed chain-reaction tap ripples across connected crew
      for (let i = 0; i < 4; i++) {
        if (tapDelayRef.current[i] > 0) {
          tapDelayRef.current[i] = Math.max(0, tapDelayRef.current[i] - dt);
          if (tapDelayRef.current[i] === 0) {
            tapPopRef.current[i] = 1;
            spawnEmoteBurst(CREW[i].homeX, GROUND_Y - CREW[i].joyHeight, 3, true);
          }
        }
        if (tapPopRef.current[i] > 0) {
          tapPopRef.current[i] = Math.max(0, tapPopRef.current[i] - dt * 2.2);
        }
      }
      if (speechRef.current) {
        speechRef.current.ttl -= dt;
        if (speechRef.current.ttl <= 0) speechRef.current = null;
      }

      const dpr = canvas.width / Math.max(1, cssW);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const scale = Math.min(cssW / VIRTUAL_W, cssH / VIRTUAL_H);
      const offsetX = (cssW - VIRTUAL_W * scale) * 0.5;
      const offsetY = (cssH - VIRTUAL_H * scale) * 0.5;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // Crisp mineral ground horizon line
      const floorGrad = ctx.createLinearGradient(24, GROUND_Y, VIRTUAL_W - 24, GROUND_Y);
      floorGrad.addColorStop(0, 'rgba(13, 36, 28, 0)');
      floorGrad.addColorStop(0.15, 'rgba(13, 36, 28, 0.16)');
      floorGrad.addColorStop(0.85, 'rgba(13, 36, 28, 0.16)');
      floorGrad.addColorStop(1, 'rgba(13, 36, 28, 0)');
      ctx.strokeStyle = floorGrad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(24, GROUND_Y + 2);
      ctx.lineTo(VIRTUAL_W - 24, GROUND_Y + 2);
      ctx.stroke();

      const PULL_END = 2.55;
      const EXIT_START = 6.45;
      let isPulling = false;
      let isExiting = false;
      let tugState = { progress: 1, effort: 0, beat: 3 as 1 | 2 | 3 };
      let exitOffset = 0;

      if (!reducedMotion) {
        if (t < PULL_END) {
          isPulling = true;
          tugState = connectedTugCurve(t / PULL_END);
        } else if (autoLoop && t > EXIT_START) {
          isExiting = true;
          const ep = (t - EXIT_START) / (cycleLen - EXIT_START);
          exitOffset = 840 * ep * ep;
        }
      }

      // Card starts ALREADY peeking at x=-42 (never a blank frame!), slides smoothly to x=150
      const startShift = -192;
      const slideX = reducedMotion ? 0 : isPulling ? startShift * (1 - tugState.progress) : exitOffset;
      const cardCenterX = 152 + slideX;
      const cardCenterY = 142;

      const stampStart = PULL_END + 0.06;
      const stampProgress = reducedMotion ? 1 : t >= stampStart ? Math.min(1, (t - stampStart) / 0.36) : 0;
      const stampRecoilY =
        t >= stampStart && t < stampStart + 0.26
          ? Math.sin(((t - stampStart) / 0.26) * Math.PI) * 5.2
          : 0;
      const cardScale =
        t >= stampStart && t < stampStart + 0.26
          ? 1 + Math.sin(((t - stampStart) / 0.26) * Math.PI) * 0.025
          : 1;
      const cardTilt = isPulling
        ? -0.055 * Math.max(0, tugState.effort) + (tugState.effort < 0 ? 0.02 : 0)
        : isExiting
          ? 0.03
          : Math.sin(t * 2.2) * 0.008;
      const sheenProgress = t >= PULL_END - 0.1 && t <= PULL_END + 0.78 ? (t - (PULL_END - 0.1)) / 0.88 : -1;

      // Confetti & stamp shockwave burst
      if (!reducedMotion && t >= stampStart + 0.05 && !confettiFired) {
        confettiFired = true;
        for (let i = 0; i < 36; i++) {
          const angle = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
          const speed = 135 + Math.random() * 210;
          confetti.push({
            x: 168 + (Math.random() - 0.5) * 44,
            y: 136 + (Math.random() - 0.5) * 20,
            vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 60,
            vy: Math.sin(angle) * speed - 48,
            w: 6.5 + Math.random() * 5,
            h: 3.8 + Math.random() * 2.8,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 10,
            flip: Math.random() * Math.PI * 2,
            vFlip: 5 + Math.random() * 7,
            color: confettiPalette[i % confettiPalette.length],
            life: 0,
            maxLife: 1.7 + Math.random() * 0.7,
          });
        }
      }

      // Connected buddy paw-bump heart between Teddy Cub and Tabby Kitten!
      if (!reducedMotion && t >= PULL_END + 0.62 && !huddleHeartFired) {
        huddleHeartFired = true;
        const midX = (CREW[0].homeX + CREW[1].homeX) * 0.5;
        spawnEmoteBurst(midX, GROUND_Y - 128, 5, true);
      }

      // Dust puffs & effort glints during active heaves
      if (isPulling && !reducedMotion && tugState.effort > 0.25 && t - lastDustAt > 0.12) {
        lastDustAt = t;
        CREW.forEach((m, idx) => {
          if (Math.random() > 0.42) {
            dust.push({
              x: m.homeX + slideX * (0.55 + idx * 0.04) - 22,
              y: GROUND_Y - 4 - Math.random() * 5,
              vx: -32 - Math.random() * 38,
              vy: -16 - Math.random() * 22,
              r: 4.5 + Math.random() * 5.2,
              life: 0,
              maxLife: 0.46 + Math.random() * 0.22,
            });
          }
        });
        if (Math.random() > 0.58) {
          const sweaty = tugState.beat === 2 ? CREW[0] : CREW[1];
          emotes.push({
            kind: 'sweat',
            x: sweaty.homeX + slideX * 0.58 - 26,
            y: GROUND_Y - sweaty.pullHeight + 16,
            vx: -28 - Math.random() * 14,
            vy: -26 - Math.random() * 16,
            size: 5.5,
            rot: -0.45,
            vRot: -0.5,
            color: '#9EC5E5',
            life: 0,
            maxLife: 0.5,
          });
        }
      }

      // Ambient cozy music notes & hearts while cheering together
      if (!isPulling && !isExiting && !reducedMotion && t > PULL_END + 0.9 && t - lastEmoteAt > 0.55) {
        lastEmoteAt = t;
        const m = CREW[Math.floor(Math.random() * CREW.length)];
        spawnEmoteBurst(m.homeX + m.huddleDx, GROUND_Y - m.joyHeight - 6, 1, true);
      }

      // Compute connected pose kinematics per crew member
      const pointerLean = pointerNormRef.current.active ? pointerNormRef.current.x * 7 : 0;

      const crewPoses = CREW.map((member, idx) => {
        // Domino cascade when the card pops free: Bear -> Cat -> Dog -> Duck react in sequence!
        const celebAt = PULL_END + idx * 0.11;
        const isJoy = reducedMotion || t >= celebAt;

        if (!reducedMotion && isJoy && !celebratedFlags[idx]) {
          celebratedFlags[idx] = true;
          spawnEmoteBurst(member.homeX, GROUND_Y - member.joyHeight - 4, 3, idx % 2 === 1);
        }

        // Smooth huddle shift after celebrating so Teddy & Kitten snuggle close & crew clusters naturally
        const huddleEase = reducedMotion
          ? 1
          : t >= celebAt + 0.25 && !isExiting
            ? Math.min(1, (t - (celebAt + 0.25)) / 0.45)
            : 0;
        const smoothHuddle = 1 - Math.pow(1 - huddleEase, 3);

        // During tug, crew moves right in sync with slight elastic lead so rope stays visibly taut
        const pullWalkX = isPulling ? slideX * 0.52 + Math.max(0, tugState.effort) * 6 : exitOffset;
        const cx = member.homeX + pullWalkX + member.huddleDx * smoothHuddle;

        let hopY = 0;
        let scaleX = 1;
        let scaleY = 1;
        let rot = 0;
        let spineBend = 0;
        let breathe = 0;
        let happySquint = 0;

        if (!reducedMotion) {
          if (isPulling) {
            const stride = t * 12.2 + member.stridePhase;
            if (tugState.effort < 0) {
              // Deep crouch anticipation brace before heave!
              const brace = Math.abs(tugState.effort);
              scaleX = 1 + brace * 0.11;
              scaleY = 1 - brace * 0.13;
              spineBend = -9 * brace;
              rot = -0.04 * brace;
            } else {
              // Weighty pulling heave: upper body bends strongly forward into the pull!
              const bounce = Math.abs(Math.sin(stride));
              hopY = bounce * (7 + tugState.effort * 4.5);
              const squash = Math.sin(stride * 2) * 0.04;
              scaleX = 1 + squash;
              scaleY = 1 - squash;
              spineBend = 6 + tugState.effort * 12 + Math.sin(stride) * 3.5;
              rot = 0.045 + tugState.effort * 0.055 + Math.sin(stride) * 0.025;
            }
          } else if (isExiting) {
            const stride = t * 14.5 + member.stridePhase;
            hopY = Math.abs(Math.sin(stride)) * 15;
            spineBend = 8 + Math.sin(stride) * 4;
            rot = 0.05 + Math.sin(stride) * 0.035;
          } else {
            const sinceCeleb = t - celebAt;
            if (sinceCeleb < 0 && sinceCeleb > -0.11) {
              // Domino crouch right before popping into Joy!
              const cp = (sinceCeleb + 0.11) / 0.11;
              scaleX = 1 + cp * 0.13;
              scaleY = 1 - cp * 0.15;
              spineBend = -5 * cp;
            } else if (sinceCeleb >= 0 && sinceCeleb < 0.48) {
              // Joyful celebratory leap with happy eye squint!
              const jp = sinceCeleb / 0.48;
              happySquint = Math.sin(jp * Math.PI) * 0.9;
              if (jp < 0.64) {
                const arc = Math.sin((jp / 0.64) * Math.PI);
                hopY = arc * (idx === 3 ? 34 : 28);
                scaleX = 1 - arc * 0.09;
                scaleY = 1 + arc * 0.12;
                spineBend = Math.sin(jp * Math.PI * 2) * 8;
                rot = (idx % 2 === 0 ? 1 : -1) * arc * 0.07;
              } else {
                const lp = (jp - 0.64) / 0.36;
                const land = Math.sin(lp * Math.PI) * 0.11;
                scaleX = 1 + land;
                scaleY = 1 - land;
              }
            } else {
              // Living, connected idle: rhythmic buddy sway toward each other + warm breathing!
              const jt = Math.max(0, sinceCeleb - 0.48);
              const wave = Math.sin(jt * 3.8 + member.stridePhase);
              const hop = Math.max(0, Math.sin(jt * 3.8 + member.stridePhase));
              breathe = Math.sin(jt * 2.9 + idx * 0.8) * 0.026;
              hopY = hop * (idx === 2 ? 10 : 7.5);
              scaleX = 1 - hop * 0.025 + breathe * 0.6;
              scaleY = 1 + hop * 0.032 - breathe * 0.4;
              // Teddy & Kitten sway gently toward each other like best friends!
              const buddyLean = idx === 0 ? 4.5 : idx === 1 ? -4.5 : 0;
              spineBend = buddyLean + wave * 6.5 + pointerLean;
              rot = wave * 0.035;
              // Periodic cute happy eye squint during peak bounce
              happySquint = hop > 0.88 ? (hop - 0.88) / 0.12 * 0.75 : 0;
            }
          }

          // Interactive chain-reaction giggle hop!
          const tap = tapPopRef.current[idx];
          if (tap > 0) {
            const arc = Math.sin(tap * Math.PI);
            hopY += arc * 30;
            scaleX -= arc * 0.08;
            scaleY += arc * 0.11;
            spineBend += Math.sin(tap * Math.PI * 3) * 11;
            rot += Math.sin(tap * Math.PI * 3) * 0.09;
            happySquint = Math.max(happySquint, arc);
          }
        }

        const rigKey = isJoy ? member.joyKey : member.pullKey;
        const targetH = isJoy ? member.joyHeight : member.pullHeight;
        const blink = reducedMotion ? 0 : computeBlinkAmount(t, member.blinkOffset, 3.2 + idx * 0.35);

        return {
          member,
          idx,
          cx,
          isJoy,
          hopY,
          scaleX,
          scaleY,
          rot,
          spineBend,
          breathe,
          blink,
          happySquint,
          rigKey,
          targetH,
        };
      });

      // 1. Ground contact shadows
      ctx.save();
      ctx.fillStyle = 'rgba(13, 36, 28, 0.11)';
      ctx.beginPath();
      ctx.ellipse(cardCenterX, GROUND_Y + 1, 114, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      crewPoses.forEach(({ cx, hopY, isJoy, member }) => {
        const s = Math.max(0.5, 1 - hopY / 62);
        const rx = (member.id === 'dog' && !isJoy ? 64 : member.id === 'duck' ? 32 : 44) * s;
        ctx.fillStyle = `rgba(13, 36, 28, ${0.14 * s})`;
        ctx.beginPath();
        ctx.ellipse(cx, GROUND_Y + 1, rx, 6.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // 2. Dust puffs
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          dust.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.93;
        const pr = p.life / p.maxLife;
        ctx.fillStyle = `rgba(198, 208, 202, ${(1 - pr) * 0.45})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.7 + pr * 1.15), 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Elastic braided rope points
      const slackFactor = reducedMotion ? 1 : t < PULL_END ? 0 : Math.min(1, (t - PULL_END) / 0.3);
      const cardEyeletX = cardCenterX + 125;
      const cardEyeletY = cardCenterY + 8 + stampRecoilY;
      const ropePts: Array<{ x: number; y: number }> = [{ x: cardEyeletX, y: cardEyeletY }];

      crewPoses.forEach(({ member, cx, hopY, scaleX, scaleY, rot, spineBend }) => {
        const lx = member.ropeOffsetX * scaleX + spineBend * 0.45;
        const ly = member.ropeOffsetY * scaleY;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const tautX = cx + lx * cosR - ly * sinR;
        const tautY = GROUND_Y - hopY + lx * sinR + ly * cosR;
        const slackX = cx + member.ropeOffsetX * 0.3;
        const slackY = GROUND_Y - 4;
        ropePts.push({
          x: tautX + (slackX - tautX) * slackFactor,
          y: tautY + (slackY - tautY) * slackFactor,
        });
      });

      if (slackFactor > 0.32) {
        drawBraidedRope(ctx, ropePts, 15 * slackFactor, t * 7);
      }

      // 4. Reward Pass Card
      drawRewardCard(ctx, {
        cx: cardCenterX,
        cy: cardCenterY,
        tilt: cardTilt,
        recoilY: stampRecoilY,
        scale: cardScale,
        cafeName,
        offerLabel,
        codePreview,
        stampStatus,
        stampProgress,
        sheenProgress,
        tensionGlint: isPulling ? Math.max(0, tugState.effort) : 0,
      });

      // 5. Draw all 4 living, blinking, spine-articulated characters!
      crewPoses.forEach((p) => {
        drawLivingMascot(ctx, p.rigKey, {
          x: p.cx,
          y: GROUND_Y - p.hopY,
          height: p.targetH,
          scaleX: p.scaleX,
          scaleY: p.scaleY,
          rot: p.rot,
          spineBend: p.spineBend,
          breathe: p.breathe,
          blink: p.blink,
          happySquint: p.happySquint,
        });
      });

      // Taut rope over paw-grip depth while pulling + Golden Pup snout occlusion
      if (slackFactor <= 0.32) {
        const sag = Math.max(1.2, 6.2 - Math.max(0, tugState.effort) * 4.4) + slackFactor * 14;
        drawBraidedRope(ctx, ropePts, sag, t * 24);

        const dogPose = crewPoses[2];
        const dogSprite = getCachedSprite(MASCOT_RIGS['dog-pull'].src);
        if (dogPose && !dogPose.isJoy && dogSprite) {
          const aspect = dogSprite.naturalWidth / dogSprite.naturalHeight;
          const drawH = dogPose.targetH;
          const drawW = drawH * aspect;
          ctx.save();
          ctx.translate(dogPose.cx + dogPose.spineBend * 0.42, GROUND_Y - dogPose.hopY);
          ctx.rotate(dogPose.rot);
          ctx.scale(dogPose.scaleX, dogPose.scaleY);
          ctx.drawImage(
            dogSprite,
            dogSprite.naturalWidth * 0.72,
            dogSprite.naturalHeight * 0.40,
            dogSprite.naturalWidth * 0.22,
            dogSprite.naturalHeight * 0.148,
            -drawW * 0.5 + drawW * 0.72,
            -drawH + drawH * 0.40,
            drawW * 0.22,
            drawH * 0.148
          );
          ctx.restore();
        }
      }

      // 6. Cute connected speech cues during tug ("1.. 2.. HEAVE!") and on tap!
      if (!reducedMotion && !isExiting) {
        if (isPulling) {
          const duckPose = crewPoses[3];
          const label = tugState.beat === 1 ? 'Ready…' : tugState.beat === 2 ? 'Pull!' : 'Heave-ho!';
          const cueAlpha = tugState.effort > 0.15 ? Math.min(1, tugState.effort * 1.4) : 0;
          if (cueAlpha > 0.05) {
            drawSpeechPill(ctx, duckPose.cx - 8, GROUND_Y - duckPose.targetH - 18, label, {
              bg: tugState.beat === 3 ? '#FDF0EB' : '#FFFFFF',
              color: tugState.beat === 3 ? '#BC3F1E' : '#0D241C',
              border: tugState.beat === 3 ? '#D94F2A' : '#D7DDD5',
              alpha: cueAlpha,
              scale: 0.9 + cueAlpha * 0.1,
            });
          }
        } else if (speechRef.current) {
          const sp = speechRef.current;
          const targetPose = crewPoses[sp.idx];
          const alpha = Math.min(1, sp.ttl * 2.4);
          drawSpeechPill(ctx, targetPose.cx, GROUND_Y - targetPose.targetH - 22, sp.text, {
            bg: '#FFFFFF',
            color: '#146C43',
            border: '#D94F2A',
            alpha,
            scale: 0.92 + alpha * 0.08,
          });
        } else if (t >= PULL_END + 0.55 && t <= PULL_END + 2.15) {
          const midX = (crewPoses[0].cx + crewPoses[1].cx) * 0.5;
          const fade = Math.min(1, (t - (PULL_END + 0.55)) * 4, (PULL_END + 2.15 - t) * 2.5);
          drawSpeechPill(ctx, midX, GROUND_Y - 152, 'Pass ready!', {
            bg: '#E8F6EE',
            color: '#146C43',
            border: 'rgba(20,108,67,0.35)',
            alpha: Math.max(0, fade),
            scale: 0.92 + Math.max(0, fade) * 0.08,
          });
        }
      }

      // 7. Floating hearts, sparkles, music notes & effort glints
      for (let i = emotes.length - 1; i >= 0; i--) {
        const p = emotes[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          emotes.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'sweat') {
          p.vy += 125 * dt;
        } else {
          p.vx *= 0.95;
          p.x += Math.sin(p.life * 6.5 + i) * 14 * dt;
        }
        p.rot += p.vRot * dt;
        const pr = p.life / p.maxLife;
        const pop = Math.min(1, pr * 5.2);
        const fade = pr > 0.62 ? 1 - (pr - 0.62) / 0.38 : 1;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(pop, pop);
        ctx.globalAlpha = Math.max(0, fade);
        if (p.kind === 'heart') drawHeart(ctx, p.size, p.color);
        else if (p.kind === 'star') drawSparkleStar(ctx, p.size, p.color);
        else if (p.kind === 'note') drawMusicNote(ctx, p.size, p.color);
        else drawSweatDrop(ctx, p.size, p.color);
        ctx.restore();
      }

      // 8. Tumbling warm confetti
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.life += dt;
        if (c.life >= c.maxLife || c.y > VIRTUAL_H + 16) {
          confetti.splice(i, 1);
          continue;
        }
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 420 * dt;
        c.vx *= 0.985;
        c.rot += c.vRot * dt;
        c.flip += c.vFlip * dt;
        const alpha = c.life > c.maxLife * 0.72 ? 1 - (c.life - c.maxLife * 0.72) / (c.maxLife * 0.28) : 1;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(1, Math.max(0.2, Math.abs(Math.cos(c.flip))));
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        ctx.restore();
      }

      ctx.restore();

      if (autoLoop || !firedComplete) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [spritesReady, cafeName, offerLabel, stampStatus, codePreview, autoLoop, replayToken]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = hostRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const norm = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerNormRef.current = { x: Math.max(-1, Math.min(1, norm)), active: true };
  };

  const handlePointerLeave = () => {
    pointerNormRef.current = { x: 0, active: false };
  };

  // Interactive connected giggle wave: tap any animal and the joy ripples to its neighbors!
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const scale = Math.min(rect.width / 780, rect.height / 270);
    const offsetX = (rect.width - 780 * scale) * 0.5;
    const vx = (e.clientX - rect.left - offsetX) / scale;

    let closestIdx = 0;
    let bestDist = Infinity;
    CREW.forEach((m, idx) => {
      const d = Math.abs(vx - m.homeX);
      if (d < bestDist) {
        bestDist = d;
        closestIdx = idx;
      }
    });

    tapPopRef.current[closestIdx] = 1;
    speechRef.current = { idx: closestIdx, text: CREW[closestIdx].cheerWord, ttl: 1.25 };
    // Ripple chain-reaction hop outward to connected buddies (95ms per hop!)
    CREW.forEach((_, idx) => {
      if (idx !== closestIdx) {
        tapDelayRef.current[idx] = Math.abs(idx - closestIdx) * 0.095;
      }
    });
  };

  return (
    <div
      ref={hostRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      className={`relative w-full cursor-pointer select-none overflow-hidden ${
        compact ? 'h-[200px] sm:h-[240px]' : 'h-[240px] sm:h-[305px]'
      }`}
      aria-label={`Animated teddy cub, tabby kitten, golden pup, and baby duckling working together to pull and celebrate your ${offerLabel} pass from ${cafeName}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      {!spritesReady && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-[#465850]">
          Waking up the crew…
        </div>
      )}
    </div>
  );
};

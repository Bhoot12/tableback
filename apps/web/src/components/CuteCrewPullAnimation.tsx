import React, { useEffect, useRef, useState } from 'react';

export interface CuteCrewPullAnimationProps {
  cafeName?: string;
  offerLabel?: string;
  stampStatus?: string;
  codePreview?: string;
  compact?: boolean;
  /** Auto-replays continuously (default true). Set false for one-shot reveal after QR claim. */
  autoLoop?: boolean;
  /** Kept optional for API compatibility */
  showReplay?: boolean;
  replayToken?: number;
  onComplete?: () => void;
  lottieData?: unknown;
  renderLottie?: (data: unknown, onDone: () => void) => React.ReactNode;
}

interface CrewMemberSpec {
  id: 'bear' | 'cat' | 'dog' | 'duck';
  name: string;
  x: number;
  pullSrc: string;
  joySrc: string;
  pullHeight: number;
  joyHeight: number;
  stridePhase: number;
  celebrateDelay: number;
  /** Offset from (x, groundY) where the rope passes while pulling */
  ropeOffsetX: number;
  ropeOffsetY: number;
}

const CREW: CrewMemberSpec[] = [
  {
    id: 'bear',
    name: 'Teddy Cub',
    x: 368,
    pullSrc: '/mascot/bear-pull.webp',
    joySrc: '/mascot/bear-joy.webp',
    pullHeight: 132,
    joyHeight: 134,
    stridePhase: 0.0,
    celebrateDelay: 0.24,
    ropeOffsetX: 28,
    ropeOffsetY: -66,
  },
  {
    id: 'cat',
    name: 'Tabby Kitten',
    x: 478,
    pullSrc: '/mascot/cat-pull.webp',
    joySrc: '/mascot/cat-joy.webp',
    pullHeight: 122,
    joyHeight: 126,
    stridePhase: 0.9,
    celebrateDelay: 0.16,
    ropeOffsetX: 28,
    ropeOffsetY: -62,
  },
  {
    id: 'dog',
    name: 'Golden Pup',
    x: 600,
    pullSrc: '/mascot/dog-pull.webp',
    joySrc: '/mascot/dog-joy.webp',
    pullHeight: 112,
    joyHeight: 128,
    stridePhase: 1.7,
    celebrateDelay: 0.08,
    ropeOffsetX: 46,
    ropeOffsetY: -51,
  },
  {
    id: 'duck',
    name: 'Baby Duckling',
    x: 716,
    pullSrc: '/mascot/duck-pull.webp',
    joySrc: '/mascot/duck-joy.webp',
    pullHeight: 102,
    joyHeight: 108,
    stridePhase: 2.5,
    celebrateDelay: 0.0,
    ropeOffsetX: -14,
    ropeOffsetY: -40,
  },
];

// Shared image cache so replays & route changes render instantly with zero flicker
const spriteCache = new Map<string, HTMLImageElement>();

function loadSprite(src: string): Promise<HTMLImageElement> {
  const existing = spriteCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      spriteCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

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
  kind: 'heart' | 'star' | 'sweat';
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

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const s = size * 0.55;
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.35, s * 0.05, -s * 1.15, -s * 1.05, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 1.15, -s * 1.05, s * 1.35, s * 0.05, 0, s * 0.85);
  ctx.fill();
}

function drawSparkleStar(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const outer = size;
  const inner = size * 0.32;
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? outer : inner;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSweatDrop(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.72, size * 0.15, 0, size * 0.65);
  ctx.quadraticCurveTo(-size * 0.72, size * 0.15, 0, -size);
  ctx.fill();
}

/** Organic 3-heave pulling curve: 0 -> 1 with gentle tug surges that feel weighty & alive */
function heavePullEase(p: number): number {
  const clamped = Math.max(0, Math.min(1, p));
  const smooth = 1 - Math.pow(1 - clamped, 2.55);
  // Subtle rhythmic 3-surge pull modulation that fades out cleanly at p=0 and p=1
  const envelope = Math.sin(clamped * Math.PI);
  const heaveRipple = Math.sin(clamped * Math.PI * 5.2) * 0.022 * envelope;
  return Math.max(0, Math.min(1, smooth + heaveRipple));
}

function drawBraidedRope(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  sagAmount: number,
  tensionPulse: number
) {
  if (points.length < 2) return;

  // Build smooth sampled points along rope segments
  const sampled: Array<{ x: number; y: number }> = [];
  const segSamples = 14;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const midX = (a.x + b.x) * 0.5;
    const baseSag = i === 0 ? sagAmount * 1.15 : sagAmount;
    const midY = (a.y + b.y) * 0.5 + baseSag + Math.sin(tensionPulse + i * 1.4) * (sagAmount < 8 ? 1.4 : 0.6);
    for (let s = 0; s <= segSamples; s++) {
      if (i > 0 && s === 0) continue;
      const u = s / segSamples;
      const inv = 1 - u;
      const px = inv * inv * a.x + 2 * inv * u * midX + u * u * b.x;
      const py = inv * inv * a.y + 2 * inv * u * midY + u * u * b.y;
      sampled.push({ x: px, y: py });
    }
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft rope drop shadow
  ctx.beginPath();
  sampled.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y + 3.5);
    else ctx.lineTo(pt.x, pt.y + 3.5);
  });
  ctx.strokeStyle = 'rgba(59, 47, 38, 0.14)';
  ctx.lineWidth = 7.5;
  ctx.stroke();

  // Outer warm cocoa rope core
  ctx.beginPath();
  sampled.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.strokeStyle = '#8A6034';
  ctx.lineWidth = 6.8;
  ctx.stroke();

  // Inner golden hemp body
  ctx.strokeStyle = '#CFA56E';
  ctx.lineWidth = 4.6;
  ctx.stroke();

  // Twisted diagonal hemp braid dashes
  ctx.strokeStyle = '#F0D9B5';
  ctx.lineWidth = 2.1;
  ctx.setLineDash([5, 6]);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(110, 72, 34, 0.52)';
  ctx.lineWidth = 1.6;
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
    cafeName: string;
    offerLabel: string;
    codePreview: string;
    stampStatus: string;
    stampProgress: number; // 0 = hidden, 0..1 = slamming in, 1 = settled
    sheenProgress: number; // -1..2 diagonal light sweep
  }
) {
  const { cx, cy, tilt, recoilY, cafeName, offerLabel, codePreview, stampStatus, stampProgress, sheenProgress } = opts;
  const w = 248;
  const h = 148;

  ctx.save();
  ctx.translate(cx, cy + recoilY);
  ctx.rotate(tilt);

  // Soft layered studio card shadow
  ctx.save();
  ctx.shadowColor = 'rgba(31, 26, 23, 0.16)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 9;
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Clip interior of ticket
  ctx.save();
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.clip();

  // Warm gold header band
  ctx.fillStyle = '#F7F1E3';
  ctx.fillRect(-w / 2, -h / 2, w, 36);
  ctx.strokeStyle = '#E6DFD3';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2 + 36);
  ctx.lineTo(w / 2, -h / 2 + 36);
  ctx.stroke();

  // Subtle champagne gold inner border
  drawRoundedRectPath(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 10);
  ctx.strokeStyle = 'rgba(181, 138, 66, 0.34)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Cafe Name
  ctx.fillStyle = '#6B6056';
  ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const cleanCafe = cafeName.length > 20 ? `${cafeName.slice(0, 19)}…` : cafeName;
  ctx.fillText(cleanCafe, -w / 2 + 14, -h / 2 + 19);

  // Top-right "REWARD PASS" pill
  drawRoundedRectPath(ctx, w / 2 - 74, -h / 2 + 10, 62, 17, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DDD3C2';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#966F2F';
  ctx.font = '700 6.8px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REWARD PASS', w / 2 - 43, -h / 2 + 19);

  // Offer Headline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1F1A17';
  ctx.font = '700 26px "Fraunces", Georgia, serif';
  ctx.fillText(offerLabel.slice(0, 12), -w / 2 + 14, -h / 2 + 64);

  // Code Pill
  drawRoundedRectPath(ctx, -w / 2 + 14, -h / 2 + 84, 70, 19, 6);
  ctx.fillStyle = '#FAF7F2';
  ctx.fill();
  ctx.strokeStyle = '#E6DFD3';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#1F1A17';
  ctx.font = '700 9.2px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(codePreview, -w / 2 + 21, -h / 2 + 94);

  // Perforation tear line
  ctx.strokeStyle = '#D5CBB9';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4.5, 4]);
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 10, h / 2 - 31);
  ctx.lineTo(w / 2 - 10, h / 2 - 31);
  ctx.stroke();
  ctx.setLineDash([]);

  // Footer caption
  ctx.fillStyle = '#7A6E63';
  ctx.font = '600 7.2px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SHOW AT BILLING COUNTER · TABLEBACK', -w / 2 + 14, h / 2 - 15);

  // Crisp QR box on right
  const qx = w / 2 - 66;
  const qy = -h / 2 + 45;
  const qs = 54;
  drawRoundedRectPath(ctx, qx, qy, qs, qs, 7);
  ctx.fillStyle = '#FAF7F2';
  ctx.fill();
  ctx.strokeStyle = '#E6DFD3';
  ctx.lineWidth = 1;
  ctx.stroke();

  const cell = 4.2;
  const ox = qx + 4.5;
  const oy = qy + 4.5;
  const drawFinder = (fx: number, fy: number) => {
    ctx.fillStyle = '#1F1A17';
    ctx.fillRect(fx, fy, cell * 3, cell * 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(fx + cell * 0.55, fy + cell * 0.55, cell * 1.9, cell * 1.9);
    ctx.fillStyle = '#1F1A17';
    ctx.fillRect(fx + cell, fy + cell, cell, cell);
  };
  drawFinder(ox, oy);
  drawFinder(ox + cell * 7.5, oy);
  drawFinder(ox, oy + cell * 7.5);
  ctx.fillStyle = '#1F1A17';
  const dots = [
    [4, 1], [5, 0], [5, 2], [4, 4], [5, 5], [6, 4], [7, 5],
    [1, 5], [2, 4], [3, 6], [5, 7], [6, 7], [8, 5], [9, 6],
    [4, 8], [5, 9], [7, 8], [8, 8], [9, 9], [6, 10], [8, 10],
    [9, 4], [4, 6], [7, 7], [10, 8],
  ];
  dots.forEach(([dx, dy]) => ctx.fillRect(ox + dx * cell, oy + dy * cell, cell - 0.6, cell - 0.6));

  // Diagonal warm gold specular sheen sweep on arrival
  if (sheenProgress > 0 && sheenProgress < 1) {
    const sx = -w * 0.8 + sheenProgress * w * 1.8;
    const grad = ctx.createLinearGradient(sx - 35, -h / 2, sx + 35, h / 2);
    grad.addColorStop(0, 'rgba(255, 248, 232, 0)');
    grad.addColorStop(0.5, 'rgba(255, 248, 232, 0.52)');
    grad.addColorStop(1, 'rgba(255, 248, 232, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-w / 2, -h / 2, w, h);
  }

  ctx.restore(); // end clip

  // Outer crisp dark espresso border
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.strokeStyle = '#251D18';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Ticket side notches
  ctx.fillStyle = '#FAF7F2';
  ctx.beginPath();
  ctx.arc(-w / 2, h / 2 - 31, 6.5, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2 - 31, 6.5, Math.PI / 2, Math.PI * 1.5);
  ctx.fill();

  // Antique brass grommet eyelet on right edge where the rope attaches
  ctx.save();
  ctx.translate(w / 2 + 1, 8);
  ctx.beginPath();
  ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
  ctx.fillStyle = '#B58A42';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#75531E';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#FAF7F2';
  ctx.fill();
  ctx.restore();

  // Sage & Gold Stamp Badge (lands cleanly in lower-center clear zone!)
  if (stampProgress > 0) {
    const sp = Math.min(1, stampProgress);
    // Elastic stamp overshoot scale
    const stampScale =
      sp < 0.72
        ? 2.05 - (sp / 0.72) * 1.15
        : 0.9 + Math.sin(((sp - 0.72) / 0.28) * Math.PI) * 0.12 + ((sp - 0.72) / 0.28) * 0.1;

    ctx.save();
    ctx.translate(22, 22);
    ctx.rotate(-0.08);
    ctx.scale(stampScale, stampScale);
    ctx.globalAlpha = Math.min(1, sp * 1.85);

    const sw = 94;
    const sh = 34;
    drawRoundedRectPath(ctx, -sw / 2, -sh / 2, sw, sh, 7);
    ctx.fillStyle = 'rgba(250, 247, 242, 0.97)';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#2D6A4F';
    ctx.stroke();

    drawRoundedRectPath(ctx, -sw / 2 + 4, -sh / 2 + 4, sw - 8, sh - 8, 4);
    ctx.lineWidth = 0.9;
    ctx.setLineDash([3, 2.5]);
    ctx.strokeStyle = '#B58A42';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2D6A4F';
    ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(stampStatus.slice(0, 10).toUpperCase(), 0, -4.5);

    ctx.fillStyle = '#966F2F';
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

  // Interactive tap bounce state per crew member (0..1 decaying timer)
  const tapPopRef = useRef<number[]>([0, 0, 0, 0]);
  const tapSpawnQueueRef = useRef<Array<{ x: number; y: number }>>([]);

  useEffect(() => {
    let alive = true;
    const urls = CREW.flatMap((c) => [c.pullSrc, c.joySrc]);
    Promise.all(urls.map((u) => loadSprite(u).catch(() => null))).then(() => {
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
    const VIRTUAL_H = 265;
    const GROUND_Y = 232;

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
    const confettiPalette = ['#B58A42', '#2D6A4F', '#C46752', '#1F1A17', '#E5878A', '#E8C57B'];

    let rafId = 0;
    let startTime = performance.now();
    let lastNow = startTime;
    let firedComplete = false;
    let confettiFired = false;
    let lastDustAt = 0;
    let lastEmoteAt = 0;
    const celebratedFlags = [false, false, false, false];

    const resetCycle = (now: number) => {
      startTime = now;
      confettiFired = false;
      lastDustAt = 0;
      lastEmoteAt = 0;
      celebratedFlags.fill(false);
      dust.length = 0;
      emotes.length = 0;
      confetti.length = 0;
    };

    const spawnBurstHearts = (x: number, y: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const isHeart = i % 2 === 0;
        emotes.push({
          kind: isHeart ? 'heart' : 'star',
          x: x + (Math.random() - 0.5) * 34,
          y: y - 10 + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 46,
          vy: -42 - Math.random() * 44,
          size: isHeart ? 7.5 + Math.random() * 4 : 5.5 + Math.random() * 3.5,
          rot: (Math.random() - 0.5) * 0.5,
          vRot: (Math.random() - 0.5) * 2.2,
          color: isHeart ? (Math.random() > 0.4 ? '#D66D5E' : '#E58A7E') : '#C89A4A',
          life: 0,
          maxLife: 1.05 + Math.random() * 0.55,
        });
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const cycleLen = autoLoop ? 6.6 : 4.0;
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

      // Process any user click-to-giggle bursts
      while (tapSpawnQueueRef.current.length > 0) {
        const pos = tapSpawnQueueRef.current.shift()!;
        spawnBurstHearts(pos.x, pos.y, 6);
      }

      // Decay interactive tap pops
      for (let i = 0; i < 4; i++) {
        if (tapPopRef.current[i] > 0) {
          tapPopRef.current[i] = Math.max(0, tapPopRef.current[i] - dt * 2.4);
        }
      }

      const dpr = canvas.width / Math.max(1, cssW);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      // Fit virtual 780x265 stage proportionally and centered inside host box
      const scale = Math.min(cssW / VIRTUAL_W, cssH / VIRTUAL_H);
      const offsetX = (cssW - VIRTUAL_W * scale) * 0.5;
      const offsetY = (cssH - VIRTUAL_H * scale) * 0.5;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // Subtle warm editorial ground horizon baseline
      const floorGrad = ctx.createLinearGradient(30, GROUND_Y, VIRTUAL_W - 30, GROUND_Y);
      floorGrad.addColorStop(0, 'rgba(181, 138, 66, 0)');
      floorGrad.addColorStop(0.18, 'rgba(181, 138, 66, 0.22)');
      floorGrad.addColorStop(0.82, 'rgba(181, 138, 66, 0.22)');
      floorGrad.addColorStop(1, 'rgba(181, 138, 66, 0)');
      ctx.strokeStyle = floorGrad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(28, GROUND_Y + 2);
      ctx.lineTo(VIRTUAL_W - 28, GROUND_Y + 2);
      ctx.stroke();

      // Phase timings:
      // 0.00 -> 2.38s : Determined "heave-ho" pull from left into hero frame
      // 2.38 -> 5.65s : Stamp slam, staggered celebration wave (pull -> joy!), confetti & floating hearts
      // 5.65 -> 6.60s : Smooth joyful exit right (if autoLoop)
      let paradeX = 0;
      let isPulling = false;
      let isExiting = false;
      let pullProgress = 1;

      if (reducedMotion) {
        paradeX = 0;
        isPulling = false;
        pullProgress = 1;
      } else if (t < 2.38) {
        pullProgress = t / 2.38;
        const eased = heavePullEase(pullProgress);
        paradeX = -760 + 760 * eased;
        isPulling = true;
      } else if (autoLoop && t > 5.65) {
        const ep = (t - 5.65) / 0.95;
        paradeX = 820 * (ep * ep);
        isExiting = true;
      }

      // Compute card kinematics
      const cardCenterX = 152 + paradeX;
      const cardCenterY = 140;
      const heaveSurge = isPulling ? Math.sin(pullProgress * Math.PI * 5.2) : 0;
      const cardTilt = isPulling
        ? -0.045 + heaveSurge * 0.025
        : isExiting
          ? 0.03
          : Math.sin(t * 2.1) * 0.008;

      const stampStart = 2.42;
      const stampProgress = reducedMotion ? 1 : t >= stampStart ? Math.min(1, (t - stampStart) / 0.34) : 0;
      const stampRecoilY =
        t >= stampStart && t < stampStart + 0.24
          ? Math.sin(((t - stampStart) / 0.24) * Math.PI) * 4.5
          : 0;
      const sheenProgress = t >= 2.28 && t <= 3.05 ? (t - 2.28) / 0.77 : -1;

      // Launch editorial confetti burst right when stamp slams
      if (!reducedMotion && t >= stampStart + 0.06 && !confettiFired) {
        confettiFired = true;
        for (let i = 0; i < 32; i++) {
          const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
          const speed = 135 + Math.random() * 195;
          confetti.push({
            x: 164 + (Math.random() - 0.5) * 40,
            y: 138 + (Math.random() - 0.5) * 20,
            vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 70,
            vy: Math.sin(angle) * speed - 40,
            w: 6.5 + Math.random() * 5,
            h: 3.8 + Math.random() * 2.8,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 9.5,
            flip: Math.random() * Math.PI * 2,
            vFlip: 5 + Math.random() * 7,
            color: confettiPalette[i % confettiPalette.length],
            life: 0,
            maxLife: 1.7 + Math.random() * 0.7,
          });
        }
      }

      // Spawn warm dust puffs & subtle effort glints while pulling
      if (isPulling && !reducedMotion && t - lastDustAt > 0.14) {
        lastDustAt = t;
        CREW.forEach((member) => {
          if (Math.random() > 0.45) {
            dust.push({
              x: member.x + paradeX - 24 + (Math.random() - 0.5) * 14,
              y: GROUND_Y - 4 - Math.random() * 6,
              vx: -28 - Math.random() * 35,
              vy: -14 - Math.random() * 22,
              r: 4.5 + Math.random() * 5.5,
              life: 0,
              maxLife: 0.48 + Math.random() * 0.22,
            });
          }
        });
        // Subtle determination effort sparkle near Bear / Cat during heavy tug
        if (Math.random() > 0.55 && pullProgress > 0.15 && pullProgress < 0.9) {
          const target = Math.random() > 0.5 ? CREW[0] : CREW[1];
          emotes.push({
            kind: 'sweat',
            x: target.x + paradeX - 28,
            y: GROUND_Y - target.pullHeight + 18,
            vx: -26 - Math.random() * 14,
            vy: -24 - Math.random() * 16,
            size: 5.5,
            rot: -0.45,
            vRot: -0.5,
            color: '#9EC5E5',
            life: 0,
            maxLife: 0.52,
          });
        }
      }

      // Gentle ambient celebration hearts & sparkles while cheering
      if (!isPulling && !isExiting && !reducedMotion && t > 2.75 && t - lastEmoteAt > 0.48) {
        lastEmoteAt = t;
        const m = CREW[Math.floor(Math.random() * CREW.length)];
        spawnBurstHearts(m.x + paradeX, GROUND_Y - m.joyHeight - 6, 1);
      }

      // Compute per-character animated pose state (squash/stretch, hop, lean, emotion swap)
      const crewPoses = CREW.map((member, idx) => {
        const cx = member.x + paradeX;
        const celebAt = 2.40 + member.celebrateDelay;
        const isJoyState = reducedMotion || t >= celebAt;

        // Fire one-time celebration sparkle/heart burst when this specific animal flips to Joy!
        if (!reducedMotion && isJoyState && !celebratedFlags[idx]) {
          celebratedFlags[idx] = true;
          spawnBurstHearts(cx, GROUND_Y - member.joyHeight - 4, 3);
        }

        let hopY = 0;
        let scaleX = 1;
        let scaleY = 1;
        let rot = 0;

        if (!reducedMotion) {
          if (isPulling) {
            // Weighty Disney walk-tug stride with forward lean & footstep squash/stretch
            const stride = t * 11.5 + member.stridePhase;
            const bounce = Math.abs(Math.sin(stride));
            hopY = bounce * 10.5;
            const squash = Math.sin(stride * 2) * 0.042;
            scaleX = 1 + squash;
            scaleY = 1 - squash;
            // Forward leaning effort that intensifies on each heave surge
            rot = 0.055 + heaveSurge * 0.045 + Math.sin(stride) * 0.032;
          } else if (isExiting) {
            const stride = t * 14 + member.stridePhase;
            hopY = Math.abs(Math.sin(stride)) * 14;
            rot = 0.05 + Math.sin(stride) * 0.04;
          } else {
            // Transition pop (crouch -> joy leap -> elastic settle) + alive cheerful celebration idle!
            const sinceCeleb = t - celebAt;
            if (sinceCeleb < 0 && sinceCeleb > -0.1) {
              // Brief anticipation crouch right before flipping into Joy!
              const cp = (sinceCeleb + 0.1) / 0.1;
              scaleX = 1 + cp * 0.11;
              scaleY = 1 - cp * 0.13;
              hopY = 0;
            } else if (sinceCeleb >= 0 && sinceCeleb < 0.44) {
              // Explosive joy leap & elastic landing!
              const jp = sinceCeleb / 0.44;
              if (jp < 0.65) {
                const arc = Math.sin((jp / 0.65) * Math.PI);
                hopY = arc * 26;
                scaleX = 1 - arc * 0.08;
                scaleY = 1 + arc * 0.11;
                rot = Math.sin(jp * Math.PI * 2) * 0.05;
              } else {
                const lp = (jp - 0.65) / 0.35;
                const landSquash = Math.sin(lp * Math.PI) * 0.1;
                scaleX = 1 + landSquash;
                scaleY = 1 - landSquash;
                hopY = 0;
              }
            } else {
              // Alive, heartwarming happy celebration bounce + breathing + gentle sway
              const joyT = Math.max(0, sinceCeleb - 0.44);
              const happyWave = Math.abs(Math.sin(joyT * 4.4 + member.stridePhase));
              const breathe = Math.sin(joyT * 3.1 + idx) * 0.018;
              hopY = happyWave * 8.5;
              scaleX = 1 - happyWave * 0.025 + breathe;
              scaleY = 1 + happyWave * 0.032 - breathe;
              rot = Math.sin(joyT * 4.4 + member.stridePhase) * 0.042;
            }
          }

          // Add extra joyful giggle-hop if user clicked/tapped this animal!
          const tap = tapPopRef.current[idx];
          if (tap > 0) {
            const arc = Math.sin(tap * Math.PI);
            hopY += arc * 24;
            scaleX -= arc * 0.07;
            scaleY += arc * 0.09;
            rot += Math.sin(tap * Math.PI * 3) * 0.08;
          }
        }

        const sprite = spriteCache.get(isJoyState ? member.joySrc : member.pullSrc);
        const targetH = isJoyState ? member.joyHeight : member.pullHeight;
        return { member, cx, isJoyState, hopY, scaleX, scaleY, rot, sprite, targetH };
      });

      // 1. Draw soft warm ground contact shadows (Card + all 4 animals)
      ctx.save();
      ctx.fillStyle = 'rgba(59, 47, 38, 0.12)';
      // Card ground shadow
      ctx.beginPath();
      ctx.ellipse(cardCenterX, GROUND_Y + 1, 114, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Animal ground shadows (shrink & soften naturally as they jump!)
      crewPoses.forEach(({ cx, hopY, isJoyState, member }) => {
        const shadowScale = Math.max(0.55, 1 - hopY / 58);
        const rx = (member.id === 'dog' && !isJoyState ? 64 : member.id === 'duck' ? 32 : 44) * shadowScale;
        ctx.fillStyle = `rgba(59, 47, 38, ${0.15 * shadowScale})`;
        ctx.beginPath();
        ctx.ellipse(cx, GROUND_Y + 1, rx, 6.5 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // 2. Update & draw dust puffs behind paws
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          dust.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        const progress = p.life / p.maxLife;
        const alpha = (1 - progress) * 0.42;
        ctx.fillStyle = `rgba(214, 198, 174, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.7 + progress * 1.15), 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Draw Braided Hemp Rope (taut during tug -> gracefully slackens to floor during joy celebration!)
      const slackFactor = reducedMotion ? 1 : t < 2.38 ? 0 : Math.min(1, (t - 2.38) / 0.32);
      const cardEyeletX = cardCenterX + 125;
      const cardEyeletY = cardCenterY + 8 + stampRecoilY;
      const ropePts: Array<{ x: number; y: number }> = [{ x: cardEyeletX, y: cardEyeletY }];

      // Transform each animal's exact local grip/mouth point through its live squash/rotate/hop matrix
      crewPoses.forEach(({ member, cx, hopY, scaleX, scaleY, rot }) => {
        const lx = member.ropeOffsetX * scaleX;
        const ly = member.ropeOffsetY * scaleY;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const tautX = cx + lx * cosR - ly * sinR;
        const tautY = GROUND_Y - hopY + lx * sinR + ly * cosR;
        const slackX = cx + member.ropeOffsetX * 0.35;
        const slackY = GROUND_Y - 5;
        ropePts.push({
          x: tautX + (slackX - tautX) * slackFactor,
          y: tautY + (slackY - tautY) * slackFactor,
        });
      });

      // Draw slack rope behind cheering crew so it never crosses their tummies; taut rope right at paw/mouth depth
      if (slackFactor > 0.35) {
        drawBraidedRope(ctx, ropePts, 14 * slackFactor, t * 8);
      }

      // 4. Draw Reward Pass Card
      drawRewardCard(ctx, {
        cx: cardCenterX,
        cy: cardCenterY,
        tilt: cardTilt,
        recoilY: stampRecoilY,
        cafeName,
        offerLabel,
        codePreview,
        stampStatus,
        stampProgress,
        sheenProgress,
      });

      // 5. Draw the 4 Pixar-grade characters with Disney squash-and-stretch
      crewPoses.forEach(({ cx, hopY, scaleX, scaleY, rot, sprite, targetH }) => {
        if (!sprite || !sprite.naturalWidth) return;
        const aspect = sprite.naturalWidth / sprite.naturalHeight;
        const drawH = targetH;
        const drawW = drawH * aspect;

        ctx.save();
        ctx.translate(cx, GROUND_Y - hopY);
        ctx.rotate(rot);
        ctx.scale(scaleX, scaleY);
        ctx.drawImage(sprite, -drawW * 0.5, -drawH, drawW, drawH);
        ctx.restore();
      });

      // Draw taut rope cleanly across paw-grip & puppy-mouth depth while actively pulling!
      if (slackFactor <= 0.35) {
        const sag = 3.2 + (1 - Math.abs(heaveSurge)) * 3.6 + slackFactor * 14;
        drawBraidedRope(ctx, ropePts, sag, t * 18);

        // Foreground upper-snout occlusion slice for the Golden Pup so the rope sits PHYSICALLY INSIDE his mouth!
        const dogPose = crewPoses[2];
        if (dogPose && !dogPose.isJoyState && dogPose.sprite && dogPose.sprite.naturalWidth > 0) {
          const sp = dogPose.sprite;
          const aspect = sp.naturalWidth / sp.naturalHeight;
          const drawH = dogPose.targetH;
          const drawW = drawH * aspect;
          // Crop upper snout, nose & upper lip (x: 72%..94%, y: 40%..54.8%) cleanly over the rope
          const sx = sp.naturalWidth * 0.72;
          const sy = sp.naturalHeight * 0.40;
          const sw = sp.naturalWidth * 0.22;
          const sh = sp.naturalHeight * 0.148;
          const dx = -drawW * 0.5 + drawW * 0.72;
          const dy = -drawH + drawH * 0.40;
          const dw = drawW * 0.22;
          const dh = drawH * 0.148;

          ctx.save();
          ctx.translate(dogPose.cx, GROUND_Y - dogPose.hopY);
          ctx.rotate(dogPose.rot);
          ctx.scale(dogPose.scaleX, dogPose.scaleY);
          ctx.drawImage(sp, sx, sy, sw, sh, dx, dy, dw, dh);
          ctx.restore();
        }
      }

      // 6. Update & draw emotional particles (floating hearts, golden sparkles, effort sweat drops)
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
          p.vy += 120 * dt;
        } else {
          p.vx *= 0.96;
          p.x += Math.sin(p.life * 6.5 + i) * 14 * dt;
        }
        p.rot += p.vRot * dt;
        const progress = p.life / p.maxLife;
        const popIn = Math.min(1, progress * 5);
        const fadeOut = progress > 0.6 ? 1 - (progress - 0.6) / 0.4 : 1;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(popIn, popIn);
        ctx.globalAlpha = Math.max(0, fadeOut);
        if (p.kind === 'heart') drawHeart(ctx, p.size, p.color);
        else if (p.kind === 'star') drawSparkleStar(ctx, p.size, p.color);
        else drawSweatDrop(ctx, p.size, p.color);
        ctx.restore();
      }

      // 7. Update & draw tumbling editorial confetti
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

  // Interactive delight: clicking any character triggers a happy giggle-hop + hearts!
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const scale = Math.min(rect.width / 780, rect.height / 265);
    const offsetX = (rect.width - 780 * scale) * 0.5;
    const vx = (e.clientX - rect.left - offsetX) / scale;

    // Pick closest animal within 70 virtual px
    let closestIdx = -1;
    let bestDist = 72;
    CREW.forEach((m, idx) => {
      const d = Math.abs(vx - m.x);
      if (d < bestDist) {
        bestDist = d;
        closestIdx = idx;
      }
    });
    if (closestIdx >= 0) {
      tapPopRef.current[closestIdx] = 1;
      tapSpawnQueueRef.current.push({
        x: CREW[closestIdx].x,
        y: 232 - CREW[closestIdx].joyHeight,
      });
    }
  };

  return (
    <div
      ref={hostRef}
      onPointerDown={handlePointerDown}
      className={`relative w-full cursor-pointer select-none overflow-hidden ${
        compact ? 'h-[195px] sm:h-[235px]' : 'h-[235px] sm:h-[300px]'
      }`}
      aria-label={`Animated teddy cub, tabby kitten, golden puppy, and baby duckling pulling and celebrating your ${offerLabel} pass from ${cafeName}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      {!spritesReady && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-[#6B6056]">
          Waking up the crew…
        </div>
      )}
    </div>
  );
};

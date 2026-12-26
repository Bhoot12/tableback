/**
 * Shared 60fps Canvas 2D mascot rendering helpers for TableBack's plush sprites.
 * Renders each .webp sprite cleanly as a single crisp undistorted image with
 * smooth rigid-body hop/lean/squash-and-stretch physics and soft contact shadows.
 * No fake painted eyelids, blush ovals, or horizontal slicing distortion.
 */

export type MascotId = 'bear' | 'cat' | 'dog' | 'duck';
export type MascotPose = 'curious' | 'pull' | 'joy';

export interface EyeRig {
  /** Normalized horizontal center in sprite (0..1) */
  u: number;
  /** Normalized vertical center in sprite (0..1) */
  v: number;
  /** Normalized horizontal radius */
  rx: number;
  /** Normalized vertical radius */
  ry: number;
}

export interface SpriteRig {
  src: string;
  furColor: string;
  lashColor: string;
  blushColor: string;
  eyes: [EyeRig, EyeRig];
  /** Normalized Y below which feet stay firmly grounded */
  waistV: number;
}

export const MASCOT_RIGS: Record<string, SpriteRig> = {
  'bear-curious': {
    src: '/mascot/bear-curious.webp',
    furColor: '#C58D5A',
    lashColor: '#563218',
    blushColor: 'rgba(232, 126, 110, 0.34)',
    eyes: [
      { u: 0.36, v: 0.25, rx: 0.075, ry: 0.045 },
      { u: 0.62, v: 0.28, rx: 0.075, ry: 0.045 },
    ],
    waistV: 0.72,
  },
  'bear-joy': {
    src: '/mascot/bear-joy.webp',
    furColor: '#C78F5C',
    lashColor: '#563218',
    blushColor: 'rgba(235, 122, 108, 0.38)',
    eyes: [
      { u: 0.40, v: 0.22, rx: 0.056, ry: 0.042 },
      { u: 0.59, v: 0.22, rx: 0.056, ry: 0.042 },
    ],
    waistV: 0.72,
  },
  'bear-pull': {
    src: '/mascot/bear-pull.webp',
    furColor: '#C58D5A',
    lashColor: '#563218',
    blushColor: 'rgba(232, 126, 110, 0.3)',
    eyes: [
      { u: 0.48, v: 0.24, rx: 0.048, ry: 0.038 },
      { u: 0.63, v: 0.23, rx: 0.048, ry: 0.038 },
    ],
    waistV: 0.76,
  },
  'cat-curious': {
    src: '/mascot/cat-curious.webp',
    furColor: '#E49E5A',
    lashColor: '#5C3316',
    blushColor: 'rgba(238, 128, 118, 0.32)',
    eyes: [
      { u: 0.36, v: 0.34, rx: 0.095, ry: 0.068 },
      { u: 0.64, v: 0.37, rx: 0.095, ry: 0.068 },
    ],
    waistV: 0.74,
  },
  'cat-joy': {
    src: '/mascot/cat-joy.webp',
    furColor: '#E5A15E',
    lashColor: '#5C3316',
    blushColor: 'rgba(240, 124, 116, 0.36)',
    eyes: [
      { u: 0.40, v: 0.25, rx: 0.072, ry: 0.052 },
      { u: 0.58, v: 0.26, rx: 0.072, ry: 0.052 },
    ],
    waistV: 0.72,
  },
  'cat-pull': {
    src: '/mascot/cat-pull.webp',
    furColor: '#E5A05E',
    lashColor: '#5C3316',
    blushColor: 'rgba(238, 128, 118, 0.3)',
    eyes: [
      { u: 0.58, v: 0.32, rx: 0.058, ry: 0.046 },
      { u: 0.73, v: 0.31, rx: 0.056, ry: 0.046 },
    ],
    waistV: 0.76,
  },
  'dog-joy': {
    src: '/mascot/dog-joy.webp',
    furColor: '#E8C692',
    lashColor: '#4E3118',
    blushColor: 'rgba(236, 130, 116, 0.34)',
    eyes: [
      { u: 0.33, v: 0.23, rx: 0.062, ry: 0.048 },
      { u: 0.53, v: 0.25, rx: 0.062, ry: 0.048 },
    ],
    waistV: 0.74,
  },
  'dog-pull': {
    src: '/mascot/dog-pull.webp',
    furColor: '#E6C28A',
    lashColor: '#4E3118',
    blushColor: 'rgba(236, 130, 116, 0.28)',
    eyes: [
      { u: 0.78, v: 0.38, rx: 0.040, ry: 0.048 },
      { u: 0.91, v: 0.36, rx: 0.036, ry: 0.046 },
    ],
    waistV: 0.80,
  },
  'duck-joy': {
    src: '/mascot/duck-joy.webp',
    furColor: '#F8DD87',
    lashColor: '#6E4114',
    blushColor: 'rgba(242, 132, 112, 0.36)',
    eyes: [
      { u: 0.39, v: 0.33, rx: 0.070, ry: 0.054 },
      { u: 0.61, v: 0.33, rx: 0.070, ry: 0.054 },
    ],
    waistV: 0.74,
  },
  'duck-pull': {
    src: '/mascot/duck-pull.webp',
    furColor: '#F8DD87',
    lashColor: '#6E4114',
    blushColor: 'rgba(242, 132, 112, 0.32)',
    eyes: [
      { u: 0.56, v: 0.35, rx: 0.066, ry: 0.052 },
      { u: 0.74, v: 0.34, rx: 0.058, ry: 0.050 },
    ],
    waistV: 0.76,
  },
};

const sharedSpriteCache = new Map<string, HTMLImageElement>();

export function getCachedSprite(src: string): HTMLImageElement | undefined {
  const img = sharedSpriteCache.get(src);
  return img && img.complete && img.naturalWidth > 0 ? img : undefined;
}

export function preloadMascotSprites(srcs: string[]): Promise<void> {
  return Promise.all(
    srcs.map((src) => {
      const existing = getCachedSprite(src);
      if (existing) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          sharedSpriteCache.set(src, img);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = src;
      });
    })
  ).then(() => undefined);
}

/**
 * Retained for API compatibility; sprites now render cleanly with their natural artwork eyes.
 */
export function computeBlinkAmount(_t: number, _phaseOffset: number, _period = 3.4): number {
  return 0;
}

export interface DrawLivingMascotOptions {
  /** Anchor X at center of feet */
  x: number;
  /** Anchor Y at bottom of feet (ground level minus hopY) */
  y: number;
  /** Target height in virtual canvas pixels */
  height: number;
  /** Overall scaleX / scaleY (squash & stretch) */
  scaleX?: number;
  scaleY?: number;
  /** Base rotation around feet anchor (radians) */
  rot?: number;
  /** Flip horizontally (-1 to face left!) */
  flipX?: 1 | -1;
  /** Gentle upper-body lean mapped to smooth rigid-body tilt */
  spineBend?: number;
  /** Subtle breathing squash-and-stretch pulse (0..0.04) */
  breathe?: number;
  /** Retained for caller compatibility (unused; no painted eyelids) */
  blink?: number;
  /** Retained for caller compatibility (unused; no painted eyelids) */
  happySquint?: number;
  /** Opacity */
  alpha?: number;
}

/**
 * Draws a plush mascot sprite cleanly as a single crisp undistorted image
 * with smooth rigid-body lean/tilt, subtle breathing squash-and-stretch, and
 * a soft contact shadow anchored at the feet. Zero painted eyelids or slicing.
 */
export function drawLivingMascot(
  ctx: CanvasRenderingContext2D,
  rigKey: string,
  opts: DrawLivingMascotOptions
) {
  const rig = MASCOT_RIGS[rigKey];
  if (!rig) return;
  const sprite = getCachedSprite(rig.src);
  if (!sprite || !sprite.naturalWidth) return;

  const {
    x,
    y,
    height,
    scaleX = 1,
    scaleY = 1,
    rot = 0,
    flipX = 1,
    spineBend = 0,
    breathe = 0,
    alpha = 1,
  } = opts;

  const aspect = sprite.naturalWidth / sprite.naturalHeight;
  const drawH = height;
  const drawW = drawH * aspect;

  // Map legacy spineBend smoothly into a subtle rigid-body lean angle around the feet
  const leanRad = Math.max(-0.14, Math.min(0.14, spineBend * 0.008));
  const breatheSX = 1 - breathe * 0.35;
  const breatheSY = 1 + breathe * 0.6;

  ctx.save();
  ctx.globalAlpha *= alpha;

  // Soft elliptical contact shadow grounded beneath feet
  ctx.save();
  ctx.translate(x, y + 1);
  ctx.fillStyle = 'rgba(13, 36, 28, 0.11)';
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(10, drawW * 0.28 * Math.abs(scaleX)), Math.max(3, drawH * 0.042), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Single crisp undistorted sprite draw with smooth transform around feet anchor
  ctx.translate(x, y);
  ctx.rotate(rot + leanRad * flipX);
  ctx.scale(scaleX * breatheSX * flipX, scaleY * breatheSY);
  ctx.drawImage(sprite, -drawW * 0.5, -drawH, drawW, drawH);

  ctx.restore();
}

export function drawRoundedRectPath(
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

export function drawSpeechPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  opts?: { bg?: string; color?: string; border?: string; alpha?: number; scale?: number }
) {
  const { bg = '#FFFFFF', color = '#0D241C', border = '#D7DDD5', alpha = 1, scale = 1 } = opts || {};
  if (alpha <= 0.02 || scale <= 0.05) return;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.font = '700 10.5px "Inter", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 18;
  const ph = 22;

  ctx.shadowColor = 'rgba(13, 36, 28, 0.12)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  drawRoundedRectPath(ctx, -pw * 0.5, -ph, pw, ph, 11);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Tiny speech tail triangle
  ctx.beginPath();
  ctx.moveTo(-4, -1);
  ctx.lineTo(4, -1);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 0, -ph * 0.5 + 0.5);
  ctx.restore();
}

export function drawHeart(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const s = size * 0.56;
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.35, s * 0.05, -s * 1.15, -s * 1.05, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 1.15, -s * 1.05, s * 1.35, s * 0.05, 0, s * 0.85);
  ctx.fill();
}

export function drawSparkleStar(ctx: CanvasRenderingContext2D, size: number, color: string) {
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

export function drawMusicNote(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(-size * 0.2, size * 0.35, size * 0.34, size * 0.25, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size * 0.08, size * 0.3);
  ctx.lineTo(size * 0.08, -size * 0.65);
  ctx.quadraticCurveTo(size * 0.65, -size * 0.48, size * 0.52, -size * 0.08);
  ctx.stroke();
  ctx.restore();
}

export function drawSweatDrop(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.72, size * 0.15, 0, size * 0.65);
  ctx.quadraticCurveTo(-size * 0.72, size * 0.15, 0, -size);
  ctx.fill();
}

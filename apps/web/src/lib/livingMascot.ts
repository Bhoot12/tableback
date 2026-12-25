/**
 * Shared 60fps Canvas 2D character rigging helpers for TableBack's plush mascots.
 * Adds living spine-bend articulation (multi-slice deformation so head/torso sway
 * independently of planted feet), natural blinking fur eyelids, cheek blush pulses,
 * and crisp floating speech/emote bubbles.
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
  /** Normalized Y below which feet stay firmly grounded during spine bend */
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
 * Computes a natural organic blink value (0 = open, 1 = fully closed)
 * with occasional cute double-blinks so characters look genuinely alive.
 */
export function computeBlinkAmount(t: number, phaseOffset: number, period = 3.4): number {
  const local = ((t + phaseOffset) % period + period) % period;
  // Primary quick blink (150ms)
  if (local < 0.16) {
    return Math.sin((local / 0.16) * Math.PI);
  }
  // Occasional cute double-blink every other cycle
  const cycleIdx = Math.floor((t + phaseOffset) / period);
  if (cycleIdx % 2 === 1 && local >= 0.24 && local < 0.38) {
    return Math.sin(((local - 0.24) / 0.14) * Math.PI);
  }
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
  /** Articulated upper-body spine bend in virtual px (+ bends right, - bends left) */
  spineBend?: number;
  /** Subtle chest breathing expansion (0..0.04) */
  breathe?: number;
  /** Blink closure amount (0 = open, 1 = closed happy arc) */
  blink?: number;
  /** Happy squint (curved joyful eyes during laughs/hugs, 0..1) */
  happySquint?: number;
  /** Opacity */
  alpha?: number;
}

/**
 * Draws a plush mascot sprite with 10-strip articulated spine deformation so the
 * upper torso and head sway, nod, and lean with weight while paws stay planted,
 * plus smooth fur eyelid blinks right over the character's eyes!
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
    blink = 0,
    happySquint = 0,
    alpha = 1,
  } = opts;

  const aspect = sprite.naturalWidth / sprite.naturalHeight;
  const drawH = height;
  const drawW = drawH * aspect;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scaleX * flipX, scaleY);

  // 10-slice articulated spine bend (feet anchored at y=0, head at y=-drawH bends smoothly)
  const slices = 10;
  const srcSliceH = sprite.naturalHeight / slices;
  const dstSliceH = drawH / slices;

  for (let i = 0; i < slices; i++) {
    // fracFromBottom: 0 at feet -> 1 at top of head
    const fracFromTop = i / slices;
    const fracFromBottom = 1 - (i + 0.5) / slices;
    const bendWeight = Math.pow(Math.max(0, (fracFromBottom - (1 - rig.waistV)) / rig.waistV), 1.55);
    const dx = spineBend * bendWeight;
    // Gentle chest breathing pulse strongest near middle torso (fracFromTop ~0.48)
    const chestBell = Math.exp(-Math.pow((fracFromTop - 0.5) / 0.25, 2));
    const sliceW = drawW * (1 + breathe * chestBell);
    // Slight +0.8px overlap prevents sub-pixel hairline seams between slices
    const overlap = i < slices - 1 ? 0.9 : 0;

    ctx.drawImage(
      sprite,
      0,
      i * srcSliceH,
      sprite.naturalWidth,
      srcSliceH + (i < slices - 1 ? 1.2 : 0),
      -sliceW * 0.5 + dx,
      -drawH + i * dstSliceH,
      sliceW,
      dstSliceH + overlap
    );
  }

  // Real-time articulated fur eyelids (blink OR joyful laugh squint!)
  const lidClose = Math.max(blink, happySquint * 0.92);
  if (lidClose > 0.08) {
    rig.eyes.forEach((eye) => {
      const fracFromBottom = 1 - eye.v;
      const bendWeight = Math.pow(Math.max(0, (fracFromBottom - (1 - rig.waistV)) / rig.waistV), 1.55);
      const ex = -drawW * 0.5 + eye.u * drawW + spineBend * bendWeight;
      const ey = -drawH + eye.v * drawH;
      const rx = eye.rx * drawW;
      const ry = eye.ry * drawH;

      ctx.save();
      ctx.translate(ex, ey);
      // Soft fur-colored upper eyelid lowering cleanly over the dark iris
      ctx.fillStyle = rig.furColor;
      ctx.beginPath();
      ctx.ellipse(0, -ry * (1 - lidClose) * 0.5, rx * 1.16, ry * Math.min(1.18, lidClose * 1.22), 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute curved happy lash arc when eyes close
      if (lidClose > 0.45) {
        ctx.strokeStyle = rig.lashColor;
        ctx.lineWidth = Math.max(1.4, drawH * 0.017);
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (happySquint > blink) {
          // Upward happy smile-eye arc (^ ^)
          ctx.arc(0, ry * 0.35, rx * 0.78, Math.PI * 1.15, Math.PI * 1.85);
        } else {
          // Gentle relaxed downward blink curve
          ctx.arc(0, -ry * 0.12, rx * 0.75, Math.PI * 0.16, Math.PI * 0.84);
        }
        ctx.stroke();
      }
      ctx.restore();
    });
  }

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
  const { bg = '#FFFFFF', color = '#1F1A17', border = '#E6DFD3', alpha = 1, scale = 1 } = opts || {};
  if (alpha <= 0.02 || scale <= 0.05) return;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 18;
  const ph = 22;

  ctx.shadowColor = 'rgba(31, 26, 23, 0.12)';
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

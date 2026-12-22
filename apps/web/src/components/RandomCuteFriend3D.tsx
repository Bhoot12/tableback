import React, { useEffect, useMemo, useRef, useState } from 'react';

export type CuteFriendKind = 'duck' | 'dog' | 'bear' | 'cat';

const FRIENDS: CuteFriendKind[] = ['duck', 'dog', 'bear', 'cat'];

export const FRIEND_LABEL: Record<CuteFriendKind, string> = {
  duck: 'Baby Duckling',
  dog: 'Golden Pup',
  bear: 'Teddy Cub',
  cat: 'Tabby Kitten',
};

export interface RandomCuteFriend3DProps {
  /** Force a specific character, or leave unset to pick randomly every mount */
  character?: CuteFriendKind;
  /** Fires after the ~2.75s happy celebration (optional) */
  onComplete?: () => void;
  /** Keep looping smoothly (default true) */
  loop?: boolean;
  className?: string;
}

interface FriendAssets {
  introSrc: string;
  joySrc: string;
  auraColor: string;
  introScale: number;
  joyScale: number;
}

const FRIEND_ASSETS: Record<CuteFriendKind, FriendAssets> = {
  bear: {
    introSrc: '/mascot/bear-curious.webp',
    joySrc: '/mascot/bear-joy.webp',
    auraColor: 'rgba(200, 154, 74, 0.16)',
    introScale: 0.94,
    joyScale: 0.98,
  },
  cat: {
    introSrc: '/mascot/cat-curious.webp',
    joySrc: '/mascot/cat-joy.webp',
    auraColor: 'rgba(230, 159, 97, 0.16)',
    introScale: 0.92,
    joyScale: 0.98,
  },
  dog: {
    introSrc: '/mascot/dog-pull.webp',
    joySrc: '/mascot/dog-joy.webp',
    auraColor: 'rgba(223, 163, 98, 0.16)',
    introScale: 0.86,
    joyScale: 0.98,
  },
  duck: {
    introSrc: '/mascot/duck-pull.webp',
    joySrc: '/mascot/duck-joy.webp',
    auraColor: 'rgba(244, 212, 124, 0.2)',
    introScale: 0.92,
    joyScale: 0.98,
  },
};

const friendCache = new Map<string, HTMLImageElement>();

function preloadImage(src: string): Promise<HTMLImageElement> {
  const cached = friendCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      friendCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

interface Particle {
  kind: 'confetti' | 'heart' | 'star';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  flip: number;
  vFlip: number;
  color: string;
  life: number;
  maxLife: number;
}

function drawHeart(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const s = size * 0.56;
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.35, s * 0.05, -s * 1.15, -s * 1.05, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 1.15, -s * 1.05, s * 1.35, s * 0.05, 0, s * 0.85);
  ctx.fill();
}

function drawStar(ctx: CanvasRenderingContext2D, size: number, color: string) {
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

export const RandomCuteFriend3D: React.FC<RandomCuteFriend3DProps> = ({
  character,
  onComplete,
  loop = true,
  className = 'h-[210px] sm:h-[240px]',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const tapBounceRef = useRef(0);
  const tapBurstRef = useRef(false);

  const chosen = useMemo<CuteFriendKind>(
    () => character || FRIENDS[Math.floor(Math.random() * FRIENDS.length)],
    [character]
  );

  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const spec = FRIEND_ASSETS[chosen];
    Promise.all([preloadImage(spec.introSrc), preloadImage(spec.joySrc)])
      .then(() => {
        if (alive) setReady(true);
      })
      .catch(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [chosen]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || !ready) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spec = FRIEND_ASSETS[chosen];
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let cssW = host.clientWidth || 260;
    let cssH = host.clientHeight || 220;

    const syncSize = () => {
      cssW = host.clientWidth || 260;
      cssH = host.clientHeight || 220;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    const particles: Particle[] = [];
    const palette = ['#B58A42', '#2D6A4F', '#C46752', '#1F1A17', '#E5878A', '#E8C57B'];

    const spawnCelebrationBurst = (cx: number, cy: number, intensity = 1) => {
      const confettiCount = Math.round(18 * intensity);
      for (let i = 0; i < confettiCount; i++) {
        const ang = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
        const speed = (105 + Math.random() * 145) * Math.sqrt(intensity);
        particles.push({
          kind: 'confetti',
          x: cx + (Math.random() - 0.5) * 32,
          y: cy - 16 + (Math.random() - 0.5) * 20,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 35,
          size: 5.5 + Math.random() * 3.8,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          flip: Math.random() * Math.PI * 2,
          vFlip: 5 + Math.random() * 6,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 1.45 + Math.random() * 0.6,
        });
      }

      const emoteCount = Math.round(7 * intensity);
      for (let i = 0; i < emoteCount; i++) {
        const isHeart = i % 2 === 0;
        const spread = (i / Math.max(1, emoteCount - 1) - 0.5) * 1.4;
        particles.push({
          kind: isHeart ? 'heart' : 'star',
          x: cx + spread * 62 + (Math.random() - 0.5) * 16,
          y: cy - 38 + (Math.random() - 0.5) * 20,
          vx: spread * 46 + (Math.random() - 0.5) * 18,
          vy: -44 - Math.random() * 44,
          size: isHeart ? 7.5 + Math.random() * 4 : 6 + Math.random() * 3.5,
          rot: (Math.random() - 0.5) * 0.4,
          vRot: (Math.random() - 0.5) * 2,
          flip: 0,
          vFlip: 0,
          color: isHeart ? (Math.random() > 0.4 ? '#D66D5E' : '#E58A7E') : '#C89A4A',
          life: 0,
          maxLife: 1.15 + Math.random() * 0.55,
        });
      }
    };

    const spawnAmbientSparkle = (cx: number, cy: number, radius: number) => {
      const ang = Math.random() * Math.PI * 2;
      particles.push({
        kind: Math.random() > 0.45 ? 'star' : 'heart',
        x: cx + Math.cos(ang) * radius,
        y: cy + Math.sin(ang) * radius * 0.7 - 12,
        vx: (Math.random() - 0.5) * 14,
        vy: -22 - Math.random() * 20,
        size: 5 + Math.random() * 3.2,
        rot: 0,
        vRot: (Math.random() - 0.5) * 2.4,
        flip: 0,
        vFlip: 0,
        color: Math.random() > 0.5 ? '#C89A4A' : '#E08478',
        life: 0,
        maxLife: 0.95 + Math.random() * 0.4,
      });
    };

    let rafId = 0;
    let start = performance.now();
    let lastNow = start;
    let burstFired = false;
    let completed = false;
    let lastAmbient = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const cycleLen = 4.6;
      let t = (now - start) / 1000;
      if (loop && t >= cycleLen) {
        start = now;
        t = 0;
        burstFired = false;
        lastAmbient = 0;
      }

      const dpr = canvas.width / Math.max(1, cssW);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const cx = cssW * 0.5;
      const groundY = cssH * 0.9;
      const maxSpriteH = Math.min(cssH * 0.76, cssW * 0.78);

      // Process tap reaction
      if (tapBurstRef.current) {
        tapBurstRef.current = false;
        spawnCelebrationBurst(cx, groundY - maxSpriteH * 0.55, 0.72);
      }
      if (tapBounceRef.current > 0) {
        tapBounceRef.current = Math.max(0, tapBounceRef.current - dt * 2.5);
      }

      // Emotional Choreography:
      // 0.00 -> 0.88s : Curious / Anticipation (gentle pop-in, breathing, sweet head tilt)
      // 0.88 -> 0.98s : Anticipation crouch (squash!)
      // 0.98 -> 1.32s : Explosive Joyful Leap -> swaps cleanly into JOY sprite + confetti & hearts!
      // 1.32 -> end   : Heartwarming happy celebration bounce + breathing + interactive giggles!
      const joySwapAt = 0.98;
      const isJoy = reducedMotion || t >= joySwapAt || tapBounceRef.current > 0.1;

      if (!reducedMotion && t >= joySwapAt && !burstFired) {
        burstFired = true;
        spawnCelebrationBurst(cx, groundY - maxSpriteH * 0.55, 1.0);
      }

      if (!reducedMotion && t - lastAmbient > 0.55) {
        lastAmbient = t;
        spawnAmbientSparkle(cx, groundY - maxSpriteH * 0.55, maxSpriteH * 0.45);
      }

      let hopY = 0;
      let scaleX = 1;
      let scaleY = 1;
      let rot = 0;

      if (!reducedMotion) {
        if (t < 0.24) {
          // Elastic spring pop-in
          const p = t / 0.24;
          const ease = 1 - Math.pow(1 - p, 3);
          hopY = (1 - ease) * -18;
          scaleX = 0.84 + ease * 0.16;
          scaleY = 0.84 + ease * 0.16;
        } else if (t < 0.88) {
          // Curious anticipation: gentle breathing & endearing head-tilt sway
          const ct = t - 0.24;
          const breathe = Math.sin(ct * 4.2) * 0.024;
          scaleX = 1 - breathe;
          scaleY = 1 + breathe;
          rot = Math.sin(ct * 4.8) * 0.055;
          hopY = Math.max(0, Math.sin(ct * 4.8)) * 3.5;
        } else if (t < joySwapAt) {
          // Quick Disney anticipation crouch before jumping into Joy!
          const cp = (t - 0.88) / (joySwapAt - 0.88);
          scaleX = 1 + cp * 0.13;
          scaleY = 1 - cp * 0.15;
          hopY = 0;
        } else if (t < 1.38) {
          // Explosive joyful jump & elastic landing
          const jp = (t - joySwapAt) / 0.4;
          if (jp < 0.68) {
            const arc = Math.sin((jp / 0.68) * Math.PI);
            hopY = arc * Math.min(28, cssH * 0.14);
            scaleX = 1 - arc * 0.09;
            scaleY = 1 + arc * 0.12;
            rot = Math.sin(jp * Math.PI * 2) * 0.06;
          } else {
            const lp = (jp - 0.68) / 0.32;
            const land = Math.sin(lp * Math.PI) * 0.11;
            scaleX = 1 + land;
            scaleY = 1 - land;
            hopY = 0;
          }
        } else {
          // Radiant joyful idle hops & warm sway
          const jt = t - 1.38;
          const hop = Math.abs(Math.sin(jt * 4.8));
          const breathe = Math.sin(jt * 3.2) * 0.018;
          hopY = hop * Math.min(11, cssH * 0.055);
          scaleX = 1 - hop * 0.03 + breathe;
          scaleY = 1 + hop * 0.036 - breathe;
          rot = Math.sin(jt * 4.8) * 0.048;
        }

        // Interactive tap giggle-hop
        const tap = tapBounceRef.current;
        if (tap > 0) {
          const arc = Math.sin(tap * Math.PI);
          hopY += arc * Math.min(24, cssH * 0.12);
          scaleX -= arc * 0.08;
          scaleY += arc * 0.1;
          rot += Math.sin(tap * Math.PI * 3) * 0.09;
        }
      }

      // Soft warm golden spotlight glow behind character (intensifies during Joy!)
      const auraRadius = maxSpriteH * (isJoy ? 0.66 : 0.54);
      const grad = ctx.createRadialGradient(
        cx,
        groundY - maxSpriteH * 0.52,
        6,
        cx,
        groundY - maxSpriteH * 0.52,
        auraRadius
      );
      grad.addColorStop(0, spec.auraColor);
      grad.addColorStop(1, 'rgba(250, 247, 242, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, groundY - maxSpriteH * 0.52, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      // Dynamic soft ground contact shadow
      const shadowScale = Math.max(0.54, 1 - hopY / Math.max(40, cssH * 0.25));
      ctx.fillStyle = `rgba(59, 47, 38, ${0.15 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 1, maxSpriteH * 0.34 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw Pixar-grade character sprite anchored cleanly at paws
      const sprite = friendCache.get(isJoy ? spec.joySrc : spec.introSrc);
      if (sprite && sprite.naturalWidth > 0) {
        const aspect = sprite.naturalWidth / sprite.naturalHeight;
        const scaleFactor = isJoy ? spec.joyScale : spec.introScale;
        let drawH = maxSpriteH * scaleFactor;
        let drawW = drawH * aspect;
        const maxW = cssW * 0.84;
        if (drawW > maxW) {
          drawW = maxW;
          drawH = drawW / aspect;
        }

        ctx.save();
        ctx.translate(cx, groundY - hopY);
        ctx.rotate(rot);
        ctx.scale(scaleX, scaleY);
        ctx.drawImage(sprite, -drawW * 0.5, -drawH, drawW, drawH);
        ctx.restore();
      }

      // Update & draw hearts, golden stars & confetti
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y > cssH + 20) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'confetti') {
          p.vy += 350 * dt;
          p.vx *= 0.985;
          p.flip += p.vFlip * dt;
        } else {
          p.vx *= 0.96;
          p.x += Math.sin(p.life * 6 + i) * 10 * dt;
        }
        p.rot += p.vRot * dt;

        const prog = p.life / p.maxLife;
        const pop = Math.min(1, prog * 5);
        const fade = prog > 0.62 ? 1 - (prog - 0.62) / 0.38 : 1;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(pop, p.kind === 'confetti' ? Math.max(0.2, Math.abs(Math.cos(p.flip))) : pop);
        ctx.globalAlpha = Math.max(0, fade);
        if (p.kind === 'heart') {
          drawHeart(ctx, p.size, p.color);
        } else if (p.kind === 'star') {
          drawStar(ctx, p.size, p.color);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.6, -p.size * 0.34, p.size * 1.2, p.size * 0.68);
        }
        ctx.restore();
      }

      if (!loop && t >= 2.75 && !completed) {
        completed = true;
        onCompleteRef.current?.();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [chosen, loop, ready]);

  const handleTap = () => {
    tapBounceRef.current = 1;
    tapBurstRef.current = true;
  };

  return (
    <div
      ref={hostRef}
      onPointerDown={handleTap}
      className={`relative w-full cursor-pointer select-none overflow-hidden ${className}`}
      aria-label={`Animated ${FRIEND_LABEL[chosen]} celebrating your reward pass`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-[#6B6056]">
          Your {FRIEND_LABEL[chosen]} is unlocking your pass…
        </div>
      )}
    </div>
  );
};

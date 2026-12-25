import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeBlinkAmount,
  drawHeart,
  drawLivingMascot,
  drawMusicNote,
  drawSparkleStar,
  drawSpeechPill,
  MASCOT_RIGS,
  preloadMascotSprites,
} from '../lib/livingMascot';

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
  /** Fires after the happy mini-story completes (optional) */
  onComplete?: () => void;
  /** Keep looping smoothly (default true) */
  loop?: boolean;
  className?: string;
}

interface FriendProfile {
  introKey: string;
  joyKey: string;
  auraColor: string;
  greeting: string;
  tapLine: string;
  blinkOffset: number;
}

const FRIEND_PROFILES: Record<CuteFriendKind, FriendProfile> = {
  bear: {
    introKey: 'bear-curious',
    joyKey: 'bear-joy',
    auraColor: 'rgba(200, 154, 74, 0.18)',
    greeting: 'Coffee time!',
    tapLine: 'Big hug!',
    blinkOffset: 0.4,
  },
  cat: {
    introKey: 'cat-curious',
    joyKey: 'cat-joy',
    auraColor: 'rgba(230, 159, 97, 0.18)',
    greeting: 'Purr-fect!',
    tapLine: 'Meow!',
    blinkOffset: 1.3,
  },
  dog: {
    introKey: 'dog-pull',
    joyKey: 'dog-joy',
    auraColor: 'rgba(223, 163, 98, 0.18)',
    greeting: 'Treat ready!',
    tapLine: 'Woof!',
    blinkOffset: 2.1,
  },
  duck: {
    introKey: 'duck-pull',
    joyKey: 'duck-joy',
    auraColor: 'rgba(244, 212, 124, 0.22)',
    greeting: 'Yay!',
    tapLine: 'Quack!',
    blinkOffset: 2.9,
  },
};

interface Particle {
  kind: 'confetti' | 'heart' | 'star' | 'note';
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

/**
 * Living animated plush friend with peek-a-boo rise, blinking fur eyelids,
 * 10-slice articulated spine sway, interactive pointer curiosity, and tap-to-giggle
 * leaps with warm speech bubbles & hearts.
 */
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
  const tapLabelTtlRef = useRef(0);
  const pointerXRef = useRef(0);

  const chosen = useMemo<CuteFriendKind>(
    () => character || FRIENDS[Math.floor(Math.random() * FRIENDS.length)],
    [character]
  );

  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const prof = FRIEND_PROFILES[chosen];
    preloadMascotSprites([MASCOT_RIGS[prof.introKey].src, MASCOT_RIGS[prof.joyKey].src]).then(() => {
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

    const prof = FRIEND_PROFILES[chosen];
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let cssW = host.clientWidth || 240;
    let cssH = host.clientHeight || 220;

    const syncSize = () => {
      cssW = host.clientWidth || 240;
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

    const spawnBurst = (cx: number, cy: number, intensity = 1) => {
      const confN = Math.round(14 * intensity);
      for (let i = 0; i < confN; i++) {
        const ang = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
        const speed = (100 + Math.random() * 140) * Math.sqrt(intensity);
        particles.push({
          kind: 'confetti',
          x: cx + (Math.random() - 0.5) * 28,
          y: cy - 12,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 30,
          size: 5 + Math.random() * 3.4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          flip: Math.random() * Math.PI * 2,
          vFlip: 5 + Math.random() * 6,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 1.35 + Math.random() * 0.5,
        });
      }
      const emoteN = Math.round(6 * intensity);
      for (let i = 0; i < emoteN; i++) {
        const pick = i % 3 === 0 ? 'heart' : i % 3 === 1 ? 'star' : 'note';
        const spread = (i / Math.max(1, emoteN - 1) - 0.5) * 1.4;
        particles.push({
          kind: pick,
          x: cx + spread * 54,
          y: cy - 30,
          vx: spread * 42,
          vy: -42 - Math.random() * 40,
          size: pick === 'heart' ? 7.5 + Math.random() * 3.5 : 6 + Math.random() * 3,
          rot: (Math.random() - 0.5) * 0.4,
          vRot: (Math.random() - 0.5) * 2,
          flip: 0,
          vFlip: 0,
          color: pick === 'heart' ? '#D66D5E' : pick === 'note' ? '#2D6A4F' : '#C89A4A',
          life: 0,
          maxLife: 1.1 + Math.random() * 0.45,
        });
      }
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

      const cycleLen = 5.0;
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
      const groundY = cssH * 0.91;
      const maxSpriteH = Math.min(cssH * 0.72, cssW * 0.76);

      if (tapBurstRef.current) {
        tapBurstRef.current = false;
        spawnBurst(cx, groundY - maxSpriteH * 0.55, 0.85);
      }
      if (tapBounceRef.current > 0) {
        tapBounceRef.current = Math.max(0, tapBounceRef.current - dt * 2.2);
      }
      if (tapLabelTtlRef.current > 0) {
        tapLabelTtlRef.current = Math.max(0, tapLabelTtlRef.current - dt);
      }

      // 0.00 -> 0.42s : Peek-a-boo rise from below with curious look
      // 0.42 -> 1.05s : Curious double-blink + head sniff tilt left & right
      // 1.05 -> 1.20s : Deep crouch anticipation
      // 1.20 -> 1.65s : Joyful leap + speech greeting + confetti & music notes!
      // 1.65 -> end   : Living playful bounce, eye blinks, pointer curiosity!
      const joyAt = 1.2;
      const isJoy = reducedMotion || t >= joyAt || tapBounceRef.current > 0.1;

      if (!reducedMotion && t >= joyAt && !burstFired) {
        burstFired = true;
        spawnBurst(cx, groundY - maxSpriteH * 0.55, 1.0);
      }
      if (!reducedMotion && t > joyAt + 0.6 && t - lastAmbient > 0.75) {
        lastAmbient = t;
        spawnBurst(cx + (Math.random() - 0.5) * 40, groundY - maxSpriteH * 0.65, 0.25);
      }

      let hopY = 0;
      let scaleX = 1;
      let scaleY = 1;
      let rot = 0;
      let spineBend = pointerXRef.current * 8;
      let breathe = 0;
      let happySquint = 0;

      if (!reducedMotion) {
        if (t < 0.42) {
          const u = t / 0.42;
          const e = 1 - Math.pow(1 - u, 3);
          hopY = -(1 - e) * 46;
          spineBend += (1 - e) * -10;
        } else if (t < 1.05) {
          const ct = t - 0.42;
          breathe = Math.sin(ct * 4.5) * 0.026;
          spineBend += Math.sin(ct * 5.2) * 10;
          rot = Math.sin(ct * 5.2) * 0.065;
          hopY = Math.max(0, Math.sin(ct * 5.2)) * 3.5;
        } else if (t < joyAt) {
          const cp = (t - 1.05) / (joyAt - 1.05);
          scaleX = 1 + cp * 0.14;
          scaleY = 1 - cp * 0.16;
          spineBend -= cp * 6;
        } else if (t < 1.68) {
          const jp = (t - joyAt) / 0.48;
          happySquint = Math.sin(jp * Math.PI) * 0.9;
          if (jp < 0.65) {
            const arc = Math.sin((jp / 0.65) * Math.PI);
            hopY = arc * Math.min(30, cssH * 0.15);
            scaleX = 1 - arc * 0.09;
            scaleY = 1 + arc * 0.13;
            spineBend += Math.sin(jp * Math.PI * 2) * 9;
            rot = Math.sin(jp * Math.PI * 2) * 0.08;
          } else {
            const lp = (jp - 0.65) / 0.35;
            const land = Math.sin(lp * Math.PI) * 0.12;
            scaleX = 1 + land;
            scaleY = 1 - land;
          }
        } else {
          const jt = t - 1.68;
          const hop = Math.abs(Math.sin(jt * 4.4));
          breathe = Math.sin(jt * 3.1) * 0.025;
          hopY = hop * Math.min(11, cssH * 0.055);
          scaleX = 1 - hop * 0.028 + breathe * 0.5;
          scaleY = 1 + hop * 0.036 - breathe * 0.4;
          spineBend += Math.sin(jt * 4.4) * 7;
          rot = Math.sin(jt * 4.4) * 0.048;
          happySquint = hop > 0.88 ? 0.72 : 0;
        }

        if (tapBounceRef.current > 0) {
          const arc = Math.sin(tapBounceRef.current * Math.PI);
          hopY += arc * Math.min(28, cssH * 0.14);
          scaleX -= arc * 0.08;
          scaleY += arc * 0.11;
          spineBend += Math.sin(tapBounceRef.current * Math.PI * 3) * 12;
          rot += Math.sin(tapBounceRef.current * Math.PI * 3) * 0.1;
          happySquint = Math.max(happySquint, arc);
        }
      }

      // Soft warm glow
      const auraR = maxSpriteH * (isJoy ? 0.66 : 0.54);
      const grad = ctx.createRadialGradient(cx, groundY - maxSpriteH * 0.5, 6, cx, groundY - maxSpriteH * 0.5, auraR);
      grad.addColorStop(0, prof.auraColor);
      grad.addColorStop(1, 'rgba(250, 247, 242, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, groundY - maxSpriteH * 0.5, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Contact shadow
      const shScale = Math.max(0.5, 1 - Math.max(0, hopY) / Math.max(40, cssH * 0.25));
      ctx.fillStyle = `rgba(59, 47, 38, ${0.15 * shScale})`;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 1, maxSpriteH * 0.34 * shScale, 5.5 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Articulated living character
      const blink = reducedMotion ? 0 : computeBlinkAmount(t, prof.blinkOffset, 3.1);
      drawLivingMascot(ctx, isJoy ? prof.joyKey : prof.introKey, {
        x: cx,
        y: groundY - hopY,
        height: maxSpriteH * (isJoy ? 0.96 : 0.9),
        scaleX,
        scaleY,
        rot,
        spineBend,
        breathe,
        blink,
        happySquint,
      });

      // Speech bubble on celebration or tap!
      if (!reducedMotion) {
        if (tapLabelTtlRef.current > 0) {
          const a = Math.min(1, tapLabelTtlRef.current * 2.5);
          drawSpeechPill(ctx, cx, Math.max(28, groundY - maxSpriteH - 6), prof.tapLine, {
            bg: '#FFFFFF',
            color: '#966F2F',
            border: '#B58A42',
            alpha: a,
            scale: 0.92 + a * 0.08,
          });
        } else if (t >= joyAt + 0.12 && t <= joyAt + 1.9) {
          const a = Math.min(1, (t - (joyAt + 0.12)) * 4, (joyAt + 1.9 - t) * 2.5);
          drawSpeechPill(ctx, cx, Math.max(28, groundY - maxSpriteH - 6), prof.greeting, {
            bg: '#EAF3EE',
            color: '#2D6A4F',
            border: 'rgba(45,106,79,0.32)',
            alpha: Math.max(0, a),
            scale: 0.92 + Math.max(0, a) * 0.08,
          });
        }
      }

      // Particles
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
          p.vx *= 0.95;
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
        if (p.kind === 'heart') drawHeart(ctx, p.size, p.color);
        else if (p.kind === 'star') drawSparkleStar(ctx, p.size, p.color);
        else if (p.kind === 'note') drawMusicNote(ctx, p.size, p.color);
        else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.6, -p.size * 0.34, p.size * 1.2, p.size * 0.68);
        }
        ctx.restore();
      }

      if (!loop && t >= 2.85 && !completed) {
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = hostRef.current?.getBoundingClientRect();
    if (!r || r.width <= 0) return;
    pointerXRef.current = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
  };

  const handleTap = () => {
    tapBounceRef.current = 1;
    tapBurstRef.current = true;
    tapLabelTtlRef.current = 1.3;
  };

  return (
    <div
      ref={hostRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        pointerXRef.current = 0;
      }}
      onPointerDown={handleTap}
      className={`relative w-full cursor-pointer select-none overflow-hidden ${className}`}
      aria-label={`Animated ${FRIEND_LABEL[chosen]} celebrating your reward pass`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-[#6B6056]">
          Waking up {FRIEND_LABEL[chosen]}…
        </div>
      )}
    </div>
  );
};

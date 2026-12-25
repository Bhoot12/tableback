import React, { useEffect, useRef, useState } from 'react';
import {
  computeBlinkAmount,
  drawHeart,
  drawLivingMascot,
  drawSparkleStar,
  drawSpeechPill,
  MASCOT_RIGS,
  preloadMascotSprites,
} from '../lib/livingMascot';

export type PeekingMood = 'idle' | 'typing' | 'happy' | 'excited';

export interface PeekingCardBuddyProps {
  /** Which friend peeks over the top edge of the card */
  character?: 'bear' | 'cat' | 'dog' | 'duck';
  /** Live reaction state connected to what the user is doing on the card */
  mood?: PeekingMood;
  /** Short warm speech bubble reaction (e.g. "Hi, Ananya!", "Copied!", "Saved!") */
  bubbleText?: string;
  /** Increment to trigger an immediate happy jump + sparkle burst */
  burstKey?: number;
  className?: string;
}

interface MiniSpark {
  kind: 'heart' | 'star';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

/**
 * A living, blinking mascot tucked right onto the top edge of the guest form or
 * live QR pass card. Reacts smoothly as the guest types their details, copies
 * their code, or taps the character.
 */
export const PeekingCardBuddy: React.FC<PeekingCardBuddyProps> = ({
  character = 'bear',
  mood = 'idle',
  bubbleText = '',
  burstKey = 0,
  className = 'h-[104px]',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const moodRef = useRef<PeekingMood>(mood);
  const bubbleRef = useRef<string>(bubbleText);
  moodRef.current = mood;
  bubbleRef.current = bubbleText;

  const popRef = useRef(0);
  const spawnBurstRef = useRef(false);
  const [ready, setReady] = useState(false);

  const curiousKey = character === 'bear' ? 'bear-curious' : character === 'cat' ? 'cat-curious' : `${character}-joy`;
  const joyKey = `${character}-joy`;

  useEffect(() => {
    let alive = true;
    preloadMascotSprites([MASCOT_RIGS[curiousKey].src, MASCOT_RIGS[joyKey].src]).then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [curiousKey, joyKey]);

  useEffect(() => {
    if (burstKey > 0) {
      popRef.current = 1;
      spawnBurstRef.current = true;
    }
  }, [burstKey]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || !ready) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let cssW = host.clientWidth || 340;
    let cssH = host.clientHeight || 86;

    const sync = () => {
      cssW = host.clientWidth || 340;
      cssH = host.clientHeight || 86;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(host);

    const sparks: MiniSpark[] = [];
    const spawnSparks = (cx: number, cy: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const isHeart = i % 2 === 0;
        sparks.push({
          kind: isHeart ? 'heart' : 'star',
          x: cx + (Math.random() - 0.5) * 44,
          y: cy + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 58,
          vy: -36 - Math.random() * 44,
          size: isHeart ? 6.5 + Math.random() * 2.5 : 5.5 + Math.random() * 2.5,
          color: isHeart ? '#D66D5E' : '#C89A4A',
          life: 0,
          maxLife: 0.9 + Math.random() * 0.45,
        });
      }
    };

    let rafId = 0;
    let start = performance.now();
    let lastNow = start;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const t = (now - start) / 1000;

      const dpr = canvas.width / Math.max(1, cssW);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const cx = cssW * 0.5;
      const activeMood = moodRef.current;
      const useJoy = activeMood === 'happy' || activeMood === 'excited' || popRef.current > 0.12;

      if (spawnBurstRef.current) {
        spawnBurstRef.current = false;
        spawnSparks(cx, cssH * 0.42, 7);
      }
      if (popRef.current > 0) {
        popRef.current = Math.max(0, popRef.current - dt * 2.2);
      }

      const spriteH = Math.min(118, cssH * 1.14);
      let peekLift = 0;
      let spine = 0;
      let rot = 0;
      let happySquint = 0;

      if (!reducedMotion) {
        if (activeMood === 'typing') {
          peekLift = 5 + Math.sin(t * 5.2) * 2.5;
          spine = Math.sin(t * 2.8) * 7;
          rot = Math.sin(t * 2.8) * 0.05;
        } else if (activeMood === 'happy' || activeMood === 'excited') {
          const hop = Math.abs(Math.sin(t * 5.4));
          peekLift = 8 + hop * 9;
          spine = Math.sin(t * 5.4) * 6;
          rot = Math.sin(t * 5.4) * 0.045;
          happySquint = hop > 0.8 ? 0.75 : 0;
        } else {
          peekLift = Math.sin(t * 2.6) * 2.5;
          spine = Math.sin(t * 1.8) * 4;
          rot = Math.sin(t * 1.8) * 0.03;
        }
        if (popRef.current > 0) {
          const arc = Math.sin(popRef.current * Math.PI);
          peekLift += arc * 16;
          spine += Math.sin(popRef.current * Math.PI * 3) * 8;
          happySquint = Math.max(happySquint, arc);
        }
      }

      // Draw buddy peeking snugly from below the bottom border of this container with generous jump headroom!
      drawLivingMascot(ctx, useJoy ? joyKey : curiousKey, {
        x: cx,
        y: cssH + spriteH * 0.34 - peekLift,
        height: spriteH,
        spineBend: spine,
        breathe: reducedMotion ? 0 : Math.sin(t * 3.0) * 0.022,
        blink: reducedMotion ? 0 : computeBlinkAmount(t, 0.7, 3.2),
        happySquint,
        rot,
      });

      // Speech pill tucked cleanly to the right of the peeking head
      const msg = bubbleRef.current.trim();
      if (msg) {
        const bx = Math.min(cssW - 68, cx + 84);
        const by = Math.max(32, cssH * 0.56);
        drawSpeechPill(ctx, bx, by, msg, {
          bg: useJoy ? '#EAF3EE' : '#FFFFFF',
          color: useJoy ? '#2D6A4F' : '#1F1A17',
          border: useJoy ? 'rgba(45, 106, 79, 0.35)' : '#E6DFD3',
          alpha: 0.98,
          scale: 1,
        });
      }

      // Sparkles & hearts
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        const pr = s.life / s.maxLife;
        const fade = pr > 0.55 ? 1 - (pr - 0.55) / 0.45 : 1;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = Math.max(0, fade);
        if (s.kind === 'heart') drawHeart(ctx, s.size, s.color);
        else drawSparkleStar(ctx, s.size, s.color);
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [curiousKey, joyKey, ready]);

  const handleTap = () => {
    popRef.current = 1;
    spawnBurstRef.current = true;
  };

  return (
    <div
      ref={hostRef}
      onPointerDown={handleTap}
      className={`relative -mb-1.5 w-full cursor-pointer select-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};

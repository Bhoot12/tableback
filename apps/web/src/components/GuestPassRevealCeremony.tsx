import React, { useEffect, useRef, useState } from 'react';
import {
  computeBlinkAmount,
  drawHeart,
  drawLivingMascot,
  drawMusicNote,
  drawRoundedRectPath,
  drawSparkleStar,
  drawSpeechPill,
  MASCOT_RIGS,
  preloadMascotSprites,
} from '../lib/livingMascot';

export interface GuestPassRevealCeremonyProps {
  cafeName: string;
  guestName?: string;
  offerLabel: string;
  couponCode: string;
  /** Fires automatically when the 3.65s ceremony finishes (unless loop=true) */
  onComplete?: () => void;
  /** Keep looping (for /preview-animation showcase) */
  loop?: boolean;
  className?: string;
}

interface BurstParticle {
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

function easeOutCubic(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(u: number, s = 1.65): number {
  const c = Math.max(0, Math.min(1, u)) - 1;
  return 1 + (s + 1) * c * c * c + s * c * c;
}

/**
 * Post-scan wax-sealed cafe envelope & connected 4-friend unboxing ceremony:
 *  Act 1 (0.00-1.05s): Cream linen envelope slides in; Teddy & Kitten peek from behind
 *                      the top rim, blink curiously, and nudge the brass wax seal together.
 *  Act 2 (1.05-2.15s): Wax seal pops in a golden ring, flap flips open, Pup & Duck sprint in
 *                      to help hoist YOUR personalized QR pass cleanly out of the envelope,
 *                      followed by a juicy sage/gold READY stamp thump + confetti fountain!
 *  Act 3 (2.15-3.65s): All 4 connected friends huddle & cheer around your risen QR pass
 *                      with paw-bump hearts before seamlessly handing off to the live ticket.
 */
export const GuestPassRevealCeremony: React.FC<GuestPassRevealCeremonyProps> = ({
  cafeName,
  guestName = '',
  offerLabel,
  couponCode,
  onComplete,
  loop = false,
  className = 'h-[355px] sm:h-[390px]',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const tapGiggleRef = useRef(0);
  const tapBurstRef = useRef(false);
  const [ready, setReady] = useState(false);

  const firstName = guestName.trim().split(/\s+/)[0] || '';

  useEffect(() => {
    let alive = true;
    preloadMascotSprites(Object.values(MASCOT_RIGS).map((r) => r.src)).then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || !ready) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const VW = 380;
    const VH = 370;

    let cssW = host.clientWidth || 360;
    let cssH = host.clientHeight || 360;

    const syncSize = () => {
      cssW = host.clientWidth || 360;
      cssH = host.clientHeight || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    const particles: BurstParticle[] = [];
    const palette = ['#D94F2A', '#146C43', '#0D241C', '#E8A87C', '#2E7D6F', '#E5C687'];

    const spawnBurst = (cx: number, cy: number, confettiN: number, emoteN: number) => {
      for (let i = 0; i < confettiN; i++) {
        const ang = -Math.PI * 0.94 + Math.random() * Math.PI * 0.88;
        const spd = 115 + Math.random() * 195;
        particles.push({
          kind: 'confetti',
          x: cx + (Math.random() - 0.5) * 48,
          y: cy + (Math.random() - 0.5) * 18,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 5.5 + Math.random() * 3.8,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 10,
          flip: Math.random() * Math.PI * 2,
          vFlip: 5 + Math.random() * 7,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 1.55 + Math.random() * 0.65,
        });
      }
      for (let i = 0; i < emoteN; i++) {
        const pick = i % 3 === 0 ? 'heart' : i % 3 === 1 ? 'star' : 'note';
        const spread = (i / Math.max(1, emoteN - 1) - 0.5) * 1.5;
        particles.push({
          kind: pick,
          x: cx + spread * 90 + (Math.random() - 0.5) * 18,
          y: cy - 16 + (Math.random() - 0.5) * 20,
          vx: spread * 48 + (Math.random() - 0.5) * 18,
          vy: -48 - Math.random() * 48,
          size: pick === 'heart' ? 8 + Math.random() * 3.5 : 6.5 + Math.random() * 3,
          rot: (Math.random() - 0.5) * 0.4,
          vRot: (Math.random() - 0.5) * 2.2,
          flip: 0,
          vFlip: 0,
          color: pick === 'heart' ? '#D66D5E' : pick === 'note' ? '#146C43' : '#D94F2A',
          life: 0,
          maxLife: 1.15 + Math.random() * 0.55,
        });
      }
    };

    let rafId = 0;
    let start = performance.now();
    let lastNow = start;
    let sealPopped = false;
    let stampFired = false;
    let completed = false;
    let lastAmbient = 0;

    const drawMiniTicket = (
      tx: number,
      ty: number,
      tilt: number,
      scaleVal: number,
      stampProg: number,
      sheenProg: number
    ) => {
      const tw = 228;
      const th = 148;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(tilt);
      ctx.scale(scaleVal, scaleVal);

      // Ticket shadow
      ctx.save();
      ctx.shadowColor = 'rgba(13, 36, 28, 0.18)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;
      drawRoundedRectPath(ctx, -tw / 2, -th / 2, tw, th, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, -tw / 2, -th / 2, tw, th, 14);
      ctx.clip();

      // Header band
      ctx.fillStyle = '#EEF1EC';
      ctx.fillRect(-tw / 2, -th / 2, tw, 38);
      ctx.strokeStyle = '#D7DDD5';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-tw / 2, -th / 2 + 38);
      ctx.lineTo(tw / 2, -th / 2 + 38);
      ctx.stroke();

      ctx.fillStyle = '#BC3F1E';
      ctx.font = '700 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const cleanCafe = cafeName.length > 22 ? `${cafeName.slice(0, 21)}…` : cafeName;
      ctx.fillText(cleanCafe, -tw / 2 + 14, -th / 2 + 19);

      // Offer title
      ctx.fillStyle = '#0D241C';
      ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(offerLabel.slice(0, 14), -tw / 2 + 14, -th / 2 + 65);

      if (firstName) {
        ctx.fillStyle = '#465850';
        ctx.font = '600 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(`For ${firstName}`, -tw / 2 + 14, -th / 2 + 87);
      }

      // Code pill
      drawRoundedRectPath(ctx, -tw / 2 + 14, th / 2 - 42, 82, 22, 6);
      ctx.fillStyle = '#F6F8F7';
      ctx.fill();
      ctx.strokeStyle = '#D7DDD5';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#0D241C';
      ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(couponCode, -tw / 2 + 22, th / 2 - 31);

      // Mini QR
      const qx = tw / 2 - 64;
      const qy = -th / 2 + 48;
      const qs = 52;
      drawRoundedRectPath(ctx, qx, qy, qs, qs, 7);
      ctx.fillStyle = '#F6F8F7';
      ctx.fill();
      ctx.strokeStyle = '#D7DDD5';
      ctx.lineWidth = 1;
      ctx.stroke();

      const c = 4.0;
      const ox = qx + 4.5;
      const oy = qy + 4.5;
      const finder = (fx: number, fy: number) => {
        ctx.fillStyle = '#0D241C';
        ctx.fillRect(fx, fy, c * 3, c * 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(fx + c * 0.55, fy + c * 0.55, c * 1.9, c * 1.9);
        ctx.fillStyle = '#0D241C';
        ctx.fillRect(fx + c, fy + c, c, c);
      };
      finder(ox, oy);
      finder(ox + c * 7.5, oy);
      finder(ox, oy + c * 7.5);
      ctx.fillStyle = '#0D241C';
      [
        [4, 1], [5, 0], [5, 2], [4, 4], [5, 5], [6, 4], [7, 5],
        [1, 5], [2, 4], [3, 6], [5, 7], [6, 7], [8, 5], [9, 6],
        [4, 8], [5, 9], [7, 8], [8, 8], [9, 9], [6, 10], [8, 10],
      ].forEach(([dx, dy]) => ctx.fillRect(ox + dx * c, oy + dy * c, c - 0.6, c - 0.6));

      // Diagonal light foil sweep
      if (sheenProg > 0 && sheenProg < 1) {
        const sx = -tw * 0.8 + sheenProg * tw * 1.8;
        const g = ctx.createLinearGradient(sx - 36, -th / 2, sx + 36, th / 2);
        g.addColorStop(0, 'rgba(246,248,247,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.72)');
        g.addColorStop(1, 'rgba(246,248,247,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-tw / 2, -th / 2, tw, th);
      }
      ctx.restore();

      // Border
      drawRoundedRectPath(ctx, -tw / 2, -th / 2, tw, th, 14);
      ctx.strokeStyle = '#0D241C';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Stamp badge
      if (stampProg > 0) {
        const sp = Math.min(1, stampProg);
        const sc = sp < 0.65 ? 2.0 - (sp / 0.65) * 1.12 : 0.88 + Math.sin(((sp - 0.65) / 0.35) * Math.PI) * 0.14 + ((sp - 0.65) / 0.35) * 0.12;
        if (sp < 0.72) {
          const rp = sp / 0.72;
          ctx.save();
          ctx.translate(18, 22);
          ctx.strokeStyle = `rgba(217,79,42,${(1 - rp) * 0.6})`;
          ctx.lineWidth = 2.2 * (1 - rp) + 0.6;
          ctx.beginPath();
          ctx.arc(0, 0, 14 + rp * 44, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(18, 22);
        ctx.rotate(-0.09);
        ctx.scale(sc, sc);
        ctx.globalAlpha = Math.min(1, sp * 2.2);
        drawRoundedRectPath(ctx, -44, -15, 88, 30, 6);
        ctx.fillStyle = 'rgba(246,248,247,0.98)';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#146C43';
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#146C43';
        ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText('READY', 0, -3.5);
        ctx.fillStyle = '#BC3F1E';
        ctx.font = '700 6px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText('PASS UNLOCKED', 0, 7.5);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const totalLen = loop ? 5.2 : 3.65;
      let t = (now - start) / 1000;
      if (loop && t >= totalLen) {
        start = now;
        t = 0;
        sealPopped = false;
        stampFired = false;
        lastAmbient = 0;
        particles.length = 0;
      }

      if (tapBurstRef.current) {
        tapBurstRef.current = false;
        spawnBurst(VW * 0.5, 160, 12, 6);
      }
      if (tapGiggleRef.current > 0) {
        tapGiggleRef.current = Math.max(0, tapGiggleRef.current - dt * 2.4);
      }

      const dpr = canvas.width / Math.max(1, cssW);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const sc = Math.min(cssW / VW, cssH / VH);
      const ox = (cssW - VW * sc) * 0.5;
      const oy = (cssH - VH * sc) * 0.5;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(sc, sc);

      const cx = VW * 0.5;
      const envW = 248;
      const envH = 148;

      // Key timeline milestones
      const SEAL_POP = 1.02;
      const CARD_RISE = 1.18;
      const STAMP_AT = 1.98;

      // Envelope motion: slides up -> wiggles excitedly -> opens -> drops gently down as pass takes hero stage
      const envEntry = reducedMotion ? 1 : easeOutBack(Math.min(1, t / 0.42), 1.35);
      const envDrop = reducedMotion ? 1 : t > 2.25 ? easeOutCubic((t - 2.25) / 0.55) : 0;
      const envWiggle =
        !reducedMotion && t >= 0.42 && t < SEAL_POP
          ? Math.sin((t - 0.42) * 26) * 0.032 * Math.sin(((t - 0.42) / (SEAL_POP - 0.42)) * Math.PI)
          : 0;
      const envY = 232 + (1 - envEntry) * 90 + envDrop * 64;
      const envAlpha = 1 - envDrop * 0.85;

      // Flap open progress (0 = closed, 1 = flipped fully up!)
      const flapOpen = reducedMotion ? 1 : t < SEAL_POP ? 0 : easeOutCubic((t - SEAL_POP) / 0.36);

      // Wax seal burst trigger
      if (!reducedMotion && t >= SEAL_POP && !sealPopped) {
        sealPopped = true;
        spawnBurst(cx, envY - 4, 14, 5);
      }

      // Stamp slam trigger
      if (!reducedMotion && t >= STAMP_AT && !stampFired) {
        stampFired = true;
        spawnBurst(cx, 142, 30, 8);
      }

      // Gentle celebration sparkles in Act 3
      if (!reducedMotion && t > STAMP_AT + 0.35 && t - lastAmbient > 0.48) {
        lastAmbient = t;
        spawnBurst(cx + (Math.random() - 0.5) * 140, 165, 0, 2);
      }

      // Soft radial glow behind center stage
      const glowR = t >= SEAL_POP ? 158 : 120;
      const bgGlow = ctx.createRadialGradient(cx, 175, 10, cx, 175, glowR);
      bgGlow.addColorStop(0, t >= STAMP_AT ? 'rgba(217, 79, 42, 0.16)' : 'rgba(20, 108, 67, 0.11)');
      bgGlow.addColorStop(1, 'rgba(246, 248, 247, 0)');
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(cx, 175, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 1. BACK LAYER OF ENVELOPE
      if (envAlpha > 0.04) {
        ctx.save();
        ctx.globalAlpha = envAlpha;
        ctx.translate(cx, envY);
        ctx.rotate(envWiggle);

        // Soft floor shadow
        ctx.fillStyle = 'rgba(13, 36, 28, 0.13)';
        ctx.beginPath();
        ctx.ellipse(0, envH * 0.5 + 10, envW * 0.44, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Back wall of mineral linen envelope
        drawRoundedRectPath(ctx, -envW / 2, -envH / 2, envW, envH, 14);
        ctx.fillStyle = '#E4EAE6';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#C6D0CA';
        ctx.stroke();

        // Open top flap (drawn behind ticket once flipped past midpoint!)
        if (flapOpen > 0.5) {
          const openH = (flapOpen - 0.5) * 2 * 76;
          ctx.beginPath();
          ctx.moveTo(-envW / 2 + 4, -envH / 2 + 2);
          ctx.lineTo(0, -envH / 2 - openH);
          ctx.lineTo(envW / 2 - 4, -envH / 2 + 2);
          ctx.closePath();
          ctx.fillStyle = '#DCE3DF';
          ctx.fill();
          ctx.strokeStyle = '#C6D0CA';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. BACK PEEKING CREW (Teddy Cub left & Tabby Kitten right — peek behind envelope, then hoist & celebrate!)
      const peekIn = reducedMotion ? 1 : easeOutBack(Math.min(1, Math.max(0, (t - 0.22) / 0.42)), 1.5);
      const isJoyCrew = reducedMotion || t >= STAMP_AT - 0.06;
      const tapArc = tapGiggleRef.current > 0 ? Math.sin(tapGiggleRef.current * Math.PI) : 0;

      // Teddy Cub (top-left peeking behind envelope, then steps out left to celebrate beside ticket!)
      const bearStepOut = reducedMotion ? 1 : t > CARD_RISE ? easeOutCubic((t - CARD_RISE) / 0.55) : 0;
      const bearX = cx - 64 - bearStepOut * 58;
      const bearBaseY = envY - envH * 0.42 + (1 - peekIn) * 65 + bearStepOut * 88;
      const bearHop = isJoyCrew
        ? Math.abs(Math.sin(t * 5.2)) * 11 + tapArc * 22
        : Math.max(0, Math.sin(t * 7)) * 4;
      const bearLean = isJoyCrew
        ? 6 + Math.sin(t * 4.2) * 5
        : 8 * Math.sin(t * 5.5); // leans curiously inward toward wax seal!

      drawLivingMascot(ctx, isJoyCrew ? 'bear-joy' : 'bear-curious', {
        x: bearX,
        y: bearBaseY - bearHop,
        height: isJoyCrew ? 118 : 104,
        spineBend: bearLean,
        breathe: Math.sin(t * 3.4) * 0.025,
        blink: reducedMotion ? 0 : computeBlinkAmount(t, 0.3, 3.0),
        happySquint: isJoyCrew ? Math.max(tapArc, bearHop > 8 ? 0.75 : 0) : 0,
        rot: isJoyCrew ? Math.sin(t * 4.2) * 0.05 : 0.08,
      });

      // Tabby Kitten (top-right peeking curiously behind envelope, then celebrates right!)
      const catStepOut = reducedMotion ? 1 : t > CARD_RISE ? easeOutCubic((t - CARD_RISE) / 0.55) : 0;
      const catX = cx + 64 + catStepOut * 58;
      const catBaseY = envY - envH * 0.42 + (1 - peekIn) * 65 + catStepOut * 88;
      const catHop = isJoyCrew
        ? Math.abs(Math.sin(t * 5.2 + 0.9)) * 11 + tapArc * 22
        : Math.max(0, Math.sin(t * 7 + 1.1)) * 4;
      const catLean = isJoyCrew
        ? -6 + Math.sin(t * 4.2 + 0.9) * 5
        : -8 * Math.sin(t * 5.5 + 0.8);

      drawLivingMascot(ctx, isJoyCrew ? 'cat-joy' : 'cat-curious', {
        x: catX,
        y: catBaseY - catHop,
        height: isJoyCrew ? 110 : 96,
        spineBend: catLean,
        breathe: Math.sin(t * 3.4 + 1.2) * 0.025,
        blink: reducedMotion ? 0 : computeBlinkAmount(t, 1.4, 3.3),
        happySquint: isJoyCrew ? Math.max(tapArc, catHop > 8 ? 0.75 : 0) : 0,
        rot: isJoyCrew ? Math.sin(t * 4.2 + 0.9) * 0.05 : -0.08,
      });

      // 3. PERSONALIZED QR REWARD PASS RISING OUT OF ENVELOPE!
      const riseProg = reducedMotion ? 1 : t < CARD_RISE ? 0 : easeOutBack(Math.min(1, (t - CARD_RISE) / 0.68), 1.35);
      const stampProg = reducedMotion ? 1 : t >= STAMP_AT ? Math.min(1, (t - STAMP_AT) / 0.34) : 0;
      const stampRecoil = t >= STAMP_AT && t < STAMP_AT + 0.24 ? Math.sin(((t - STAMP_AT) / 0.24) * Math.PI) * 5.5 : 0;
      const sheenProg = t >= CARD_RISE + 0.3 && t <= STAMP_AT + 0.65 ? (t - (CARD_RISE + 0.3)) / (STAMP_AT + 0.35 - CARD_RISE) : -1;

      if (riseProg > 0.01) {
        const cardY = envY - 4 - riseProg * 92 + stampRecoil;
        const cardScale = 0.84 + riseProg * 0.16;
        const cardTilt = (1 - riseProg) * -0.04 + Math.sin(t * 2.4) * 0.012;
        drawMiniTicket(cx, cardY, cardTilt, cardScale, stampProg, sheenProg);
      }

      // 4. FRONT POCKET OF ENVELOPE (masks bottom of card cleanly while rising!)
      if (envAlpha > 0.04) {
        ctx.save();
        ctx.globalAlpha = envAlpha;
        ctx.translate(cx, envY);
        ctx.rotate(envWiggle);

        // Front V-pocket folds
        ctx.beginPath();
        ctx.moveTo(-envW / 2, -envH / 2 + 8);
        ctx.lineTo(0, 12);
        ctx.lineTo(envW / 2, -envH / 2 + 8);
        ctx.lineTo(envW / 2, envH / 2 - 12);
        ctx.quadraticCurveTo(envW / 2, envH / 2, envW / 2 - 12, envH / 2);
        ctx.lineTo(-envW / 2 + 12, envH / 2);
        ctx.quadraticCurveTo(-envW / 2, envH / 2, -envW / 2, envH / 2 - 12);
        ctx.closePath();
        ctx.fillStyle = '#F6F8F7';
        ctx.fill();
        ctx.strokeStyle = '#C6D0CA';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Bottom envelope fold line
        ctx.beginPath();
        ctx.moveTo(-envW / 2 + 8, envH / 2 - 4);
        ctx.lineTo(0, -4);
        ctx.lineTo(envW / 2 - 8, envH / 2 - 4);
        ctx.strokeStyle = 'rgba(13, 36, 28, 0.16)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Closed top triangular flap (flips upward during SEAL_POP!)
        if (flapOpen <= 0.5) {
          const closeH = (1 - flapOpen * 2) * 82;
          ctx.beginPath();
          ctx.moveTo(-envW / 2 + 4, -envH / 2 + 2);
          ctx.lineTo(0, -envH / 2 + closeH);
          ctx.lineTo(envW / 2 - 4, -envH / 2 + 2);
          ctx.closePath();
          ctx.fillStyle = '#EEF1EC';
          ctx.fill();
          ctx.strokeStyle = '#C6D0CA';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Vermilion wax seal (pulses before popping cleanly at SEAL_POP!)
        if (t < SEAL_POP + 0.22) {
          const popP = t < SEAL_POP ? 0 : (t - SEAL_POP) / 0.22;
          const sealScale = t < SEAL_POP ? 1 + Math.sin(t * 10) * 0.05 : 1 + popP * 0.65;
          ctx.save();
          ctx.translate(0, 6);
          ctx.scale(sealScale, sealScale);
          ctx.globalAlpha = envAlpha * (1 - popP);
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, Math.PI * 2);
          ctx.fillStyle = '#D94F2A';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#BC3F1E';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
          ctx.strokeStyle = '#FDF0EB';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          drawSparkleStar(ctx, 8.5, '#F6F8F7');
          ctx.restore();
        }
        ctx.restore();
      }

      // 5. FOREGROUND CONNECTED CREW (Golden Pup sprints in bottom-left, Baby Duckling bottom-right!)
      const sideEnter = reducedMotion ? 1 : t < CARD_RISE + 0.08 ? 0 : easeOutBack(Math.min(1, (t - (CARD_RISE + 0.08)) / 0.52), 1.4);
      if (sideEnter > 0.01) {
        const groundY = 342;
        const pupX = 112 - (1 - sideEnter) * 140;
        const duckX = 274 + (1 - sideEnter) * 140;
        const pupHop = isJoyCrew ? Math.abs(Math.sin(t * 5.6 + 0.4)) * 13 + tapArc * 24 : 0;
        const duckHop = isJoyCrew ? Math.abs(Math.sin(t * 6.0 + 1.4)) * 14 + tapArc * 26 : 0;

        // Ground shadows
        ctx.fillStyle = 'rgba(13, 36, 28, 0.13)';
        ctx.beginPath();
        ctx.ellipse(pupX, groundY + 1, 34, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(duckX, groundY + 1, 28, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        drawLivingMascot(ctx, 'dog-joy', {
          x: pupX,
          y: groundY - pupHop,
          height: 112,
          spineBend: 5 + Math.sin(t * 4.5) * 6,
          breathe: Math.sin(t * 3.1) * 0.024,
          blink: reducedMotion ? 0 : computeBlinkAmount(t, 2.0, 3.1),
          happySquint: Math.max(tapArc, pupHop > 9 ? 0.8 : 0),
          rot: Math.sin(t * 4.5) * 0.05,
        });

        drawLivingMascot(ctx, 'duck-joy', {
          x: duckX,
          y: groundY - duckHop,
          height: 102,
          spineBend: -5 + Math.sin(t * 4.8 + 1) * 6,
          breathe: Math.sin(t * 3.5 + 0.6) * 0.024,
          blink: reducedMotion ? 0 : computeBlinkAmount(t, 2.8, 2.9),
          happySquint: Math.max(tapArc, duckHop > 9 ? 0.85 : 0),
          rot: Math.sin(t * 4.8 + 1) * 0.06,
        });
      }

      // 6. Warm story speech pills synced to each beat
      if (!reducedMotion) {
        if (t >= 0.35 && t < SEAL_POP) {
          const a = Math.min(1, (t - 0.35) * 4, (SEAL_POP - t) * 4);
          drawSpeechPill(ctx, cx, 78, firstName ? `For ${firstName}!` : 'Special treat!', {
            bg: '#FFFFFF',
            color: '#BC3F1E',
            border: '#D94F2A',
            alpha: Math.max(0, a),
            scale: 0.9 + Math.max(0, a) * 0.1,
          });
        } else if (t >= STAMP_AT + 0.15) {
          const a = Math.min(1, (t - (STAMP_AT + 0.15)) * 4);
          drawSpeechPill(ctx, cx, 42, 'Your QR pass is ready!', {
            bg: '#E8F6EE',
            color: '#146C43',
            border: 'rgba(20, 108, 67, 0.35)',
            alpha: a,
            scale: 0.92 + a * 0.08,
          });
        }
      }

      // 7. Particles (confetti, hearts, stars, music notes)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y > VH + 24) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'confetti') {
          p.vy += 380 * dt;
          p.vx *= 0.985;
          p.flip += p.vFlip * dt;
        } else {
          p.vx *= 0.95;
          p.x += Math.sin(p.life * 6 + i) * 12 * dt;
        }
        p.rot += p.vRot * dt;

        const pr = p.life / p.maxLife;
        const pop = Math.min(1, pr * 5);
        const fade = pr > 0.62 ? 1 - (pr - 0.62) / 0.38 : 1;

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

      ctx.restore();

      if (!loop && t >= totalLen && !completed) {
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
  }, [cafeName, firstName, offerLabel, couponCode, loop, ready]);

  const handleTap = () => {
    tapGiggleRef.current = 1;
    tapBurstRef.current = true;
  };

  return (
    <div
      ref={hostRef}
      onPointerDown={handleTap}
      className={`relative w-full cursor-pointer select-none overflow-hidden ${className}`}
      aria-label={`Animated TableBack crew unsealing your ${offerLabel} pass from ${cafeName}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-[#465850]">
          Unsealing your reward pass…
        </div>
      )}
    </div>
  );
};

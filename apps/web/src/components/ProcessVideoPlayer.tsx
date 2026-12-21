import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, QrCode, Gift, Send, CheckCircle2 } from 'lucide-react';

interface Scene {
  id: number;
  step: string;
  duration: string;
  title: string;
  narration: string;
  metric: string;
  image: string;
  icon: React.ComponentType<{ className?: string }>;
  cardTitle: string;
  cardSub: string;
}

const SCENES: Scene[] = [
  {
    id: 0,
    step: 'Step 1',
    duration: '0:00 – 0:15',
    title: 'Customer scans your counter QR stand',
    narration: 'Place a printed acrylic or paper QR stand at your reception, billing desk, salon mirror, or table. Works instantly on any smartphone camera with no app install.',
    metric: '15-second customer signup',
    image: '/images/step-qr-scan.jpg',
    icon: QrCode,
    cardTitle: 'Counter QR Scanned',
    cardSub: 'Name, mobile & birthday captured',
  },
  {
    id: 1,
    step: 'Step 2',
    duration: '0:15 – 0:30',
    title: 'Instant scratch-card reward & loyalty pass',
    narration: 'Guests swipe to scratch their digital pass and reveal a single-use welcome reward plus visit stamps. Duplicate phone numbers return their existing pass automatically.',
    metric: 'Single-use code prevents abuse',
    image: '/images/hero-cafe-bg.jpg',
    icon: Gift,
    cardTitle: '20% OFF Unlocked · VIP-8K4M',
    cardSub: 'Stamp 1 of 5 recorded',
  },
  {
    id: 2,
    step: 'Step 3',
    duration: '0:30 – 0:45',
    title: 'Automated birthday & festive reminders',
    narration: 'Messages go out strictly from your own WhatsApp, Brevo/Gmail email, or SMS identity — with automatic birthday wishes, win-back offers, and strict monthly caps.',
    metric: 'Zero surprise overage charges',
    image: '/images/step-salon-retail.jpg',
    icon: Send,
    cardTitle: 'Birthday Wish Sent',
    cardSub: 'From your business identity',
  },
  {
    id: 3,
    step: 'Step 4',
    duration: '0:45 – 1:00',
    title: 'Staff verifies code & tracks repeat revenue',
    narration: 'Your front-desk team uses a PIN-locked counter screen to verify codes in one tap and enter the bill value — updating your repeat revenue dashboard live.',
    metric: 'Every repeat bill measured in ₹',
    image: '/images/step-growth.jpg',
    icon: CheckCircle2,
    cardTitle: 'Redeemed · ₹1,450 Logged',
    cardSub: 'Visit #2 tracked on dashboard',
  },
];

export const ProcessVideoPlayer: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setActiveIdx((idx) => (idx + 1) % SCENES.length);
          return 0;
        }
        return prev + 2.5;
      });
    }, 115);
    return () => clearInterval(interval);
  }, [playing]);

  const scene = SCENES[activeIdx];
  const Icon = scene.icon;

  return (
    <div className="overflow-hidden rounded-3xl border border-[#E4E7EC] bg-[#090B0E] text-white shadow-xl">
      <div className="grid lg:grid-cols-12">
        {/* Left Narrative Column */}
        <div className="flex flex-col justify-between p-8 sm:p-10 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between text-xs text-white/60">
              <span className="inline-flex items-center gap-2 font-mono font-bold text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {scene.step.toUpperCase()}
              </span>
              <span className="font-mono">{scene.duration}</span>
            </div>

            <h3 className="font-display mt-5 text-2xl font-bold leading-tight text-white sm:text-3xl">
              {scene.title}
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-white/75">
              {scene.narration}
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {scene.metric}
            </div>
          </div>

          {/* Playback Controls */}
          <div className="mt-8 space-y-4 border-t border-white/10 pt-6">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-100"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-xs font-bold text-[#090B0E] transition hover:bg-white/90"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  onClick={() => {
                    setActiveIdx(0);
                    setProgress(0);
                    setPlaying(true);
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-white/70 hover:text-white"
                  aria-label="Restart"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex gap-1.5">
                {SCENES.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setActiveIdx(idx);
                      setProgress(0);
                    }}
                    className={`h-8 w-8 rounded-lg font-mono text-xs font-bold transition ${
                      idx === activeIdx
                        ? 'bg-emerald-500 text-[#090B0E]'
                        : 'border border-white/15 text-white/60 hover:text-white'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Full-Brightness Editorial Photo Stage (NO dark burial!) */}
        <div className="relative min-h-[320px] bg-[#141820] lg:col-span-7 lg:min-h-[440px]">
          <img
            src={scene.image}
            alt={scene.title}
            className="h-full w-full object-cover object-center transition-all duration-500"
          />
          {/* Subtle bottom-left status card */}
          <div className="absolute bottom-5 left-5 right-5 sm:right-auto sm:max-w-xs">
            <div className="flex items-center gap-3.5 rounded-2xl border border-white/25 bg-[#090B0E]/85 p-4 text-white shadow-2xl backdrop-blur-md">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-[#090B0E]">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">{scene.cardTitle}</div>
                <div className="truncate text-xs text-white/70">{scene.cardSub}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

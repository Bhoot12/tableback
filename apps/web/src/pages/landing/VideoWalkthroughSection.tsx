import React, { useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface Chapter {
  id: string;
  num: string;
  time: number;
  timestamp: string;
  title: string;
  detail: string;
}

const CHAPTERS: Chapter[] = [
  {
    id: 'intro',
    num: '01',
    time: 0,
    timestamp: '0:00',
    title: 'Why guests walk out and forget',
    detail: 'What happens when a first-time diner pays on UPI and leaves with no follow-up.',
  },
  {
    id: 'scan',
    num: '02',
    time: 7,
    timestamp: '0:07',
    title: 'Table QR scan to browser pass',
    detail: 'Guests point their camera at the standee and get a reward pass in 20 seconds.',
  },
  {
    id: 'counter',
    num: '03',
    time: 15,
    timestamp: '0:15',
    title: '3-second Counter Mode redeem',
    detail: 'Your barista verifies discounts and punches digital stamps with a Staff PIN.',
  },
  {
    id: 'outreach',
    num: '04',
    time: 24,
    timestamp: '0:24',
    title: 'Birthdays and quiet-week WhatsApp',
    detail: 'Scheduled invites go out on bundled credits with no Meta API setup.',
  },
  {
    id: 'owner',
    num: '05',
    time: 33,
    timestamp: '0:33',
    title: 'Owner dashboard and flat plans',
    detail: 'See table scans, redemptions, and remaining monthly credits in one view.',
  },
];

export const VideoWalkthroughSection: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(48);
  const [showScript, setShowScript] = useState(false);

  const activeChapter =
    [...CHAPTERS].reverse().find((c) => currentTime >= c.time - 0.25) || CHAPTERS[0];

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  };

  const seekTo = (sec: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = sec;
    setCurrentTime(sec);
    if (v.paused) {
      v.play().catch(() => {});
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      id="walkthrough"
      aria-labelledby="walkthrough-heading"
      className="scroll-mt-20 border-b border-[#1F1A17]/10 bg-[#FAF7F2]"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1F1A17]/10 pb-8 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2
              id="walkthrough-heading"
              className="font-display text-3xl font-medium tracking-tight text-[#1F1A17] sm:text-4xl"
            >
              See the full flow in 48 seconds.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5E544B]">
              Click any step on the left to jump straight to that screen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowScript((v) => !v)}
            aria-expanded={showScript}
            className="self-start text-sm font-medium text-[#1F1A17] underline decoration-[#B58A42] decoration-1 underline-offset-4 transition hover:text-[#966F2F] md:self-auto"
          >
            {showScript ? 'Hide text transcript' : 'Read text transcript'}
          </button>
        </div>

        {/* Asymmetric 12-column Studio Cinema Layout */}
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left 4 cols: Vertical Editorial Chapter Rail */}
          <div className="order-2 lg:order-1 lg:col-span-4">
            <ol className="divide-y divide-[#1F1A17]/10 border-y border-[#1F1A17]/10">
              {CHAPTERS.map((ch) => {
                const active = activeChapter.id === ch.id;
                return (
                  <li key={ch.id}>
                    <button
                      type="button"
                      onClick={() => seekTo(ch.time)}
                      className={`group relative flex w-full items-start gap-4 py-4 pl-4 pr-2 text-left transition ${
                        active ? 'bg-[#F3EEE5]/70' : 'hover:bg-[#F3EEE5]/40'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-0 left-0 top-0 w-[2.5px] transition ${
                          active ? 'bg-[#B58A42]' : 'bg-transparent group-hover:bg-[#1F1A17]/20'
                        }`}
                      />
                      <span className="tabular-nums pt-0.5 text-xs font-semibold text-[#8A7B6D]">
                        {ch.timestamp}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold leading-snug ${
                            active ? 'text-[#1F1A17]' : 'text-[#4B423A]'
                          }`}
                        >
                          {ch.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#6B6056]">
                          {ch.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Right 8 cols: Clean Frameless Cinema Viewport */}
          <div className="order-1 lg:order-2 lg:col-span-8">
            <div className="group relative overflow-hidden rounded-xl bg-[#171412] shadow-[0_32px_80px_-32px_rgba(23,20,18,0.45)] ring-1 ring-[#1F1A17]/12">
              <div className="relative aspect-video w-full">
                <video
                  ref={videoRef}
                  poster="/videos/tableback-guide-poster.jpg"
                  preload="metadata"
                  playsInline
                  onLoadedMetadata={(e) => {
                    if (e.currentTarget.duration) setDuration(e.currentTarget.duration);
                  }}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onClick={togglePlay}
                  className="h-full w-full cursor-pointer object-cover"
                  aria-label="TableBack 48-second product walkthrough video"
                >
                  <source src="/videos/tableback-guide.mp4" type="video/mp4" />
                  Your browser does not support video playback. Use the transcript link to read the walkthrough.
                </video>

                {/* Clean editorial poster play overlay (no competing text behind button) */}
                {!isPlaying && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label="Play 48-second TableBack product film"
                    className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#171412]/80 via-[#171412]/15 to-transparent p-6 text-left transition hover:from-[#171412]/85 sm:p-8"
                  >
                    <div className="flex justify-end">
                      <span className="tabular-nums rounded-md bg-[#171412]/70 px-2.5 py-1 text-xs font-medium text-[#FAF7F2] backdrop-blur-sm">
                        0:48 &middot; HD with audio
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <p className="font-display text-2xl font-medium text-[#FAF7F2] sm:text-3xl">
                          Table QR to repeat guest.
                        </p>
                        <p className="mt-1 text-sm text-[#DDD4C8]">
                          Watch the live guest pass, Counter Mode scan, and WhatsApp flow.
                        </p>
                      </div>
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FAF7F2] text-[#171412] shadow-lg transition duration-200 group-hover:scale-105 group-hover:bg-[#B58A42] group-hover:text-white">
                        <Play className="ml-0.5 h-5 w-5 fill-current" strokeWidth={1.75} />
                      </span>
                    </div>
                  </button>
                )}

                {/* Minimal Floating Cinema Controls while playing */}
                {isPlaying && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#171412]/90 via-[#171412]/45 to-transparent px-4 pb-3.5 pt-8">
                    <div
                      role="slider"
                      aria-label="Video playback progress"
                      aria-valuemin={0}
                      aria-valuemax={Math.round(duration)}
                      aria-valuenow={Math.round(currentTime)}
                      tabIndex={0}
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                        seekTo(ratio * duration);
                      }}
                      className="mb-3 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/25"
                    >
                      <div
                        className="h-full bg-[#E5C687] transition-[width] duration-150"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#FAF7F2]">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={togglePlay}
                          aria-label="Pause walkthrough"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                        >
                          <Pause className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                        <span className="tabular-nums font-medium">
                          0:{String(Math.floor(currentTime)).padStart(2, '0')} / 0:{String(Math.round(duration)).padStart(2, '0')}
                        </span>
                        <span className="hidden text-[#D8CEBF] sm:inline">
                          {activeChapter.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                        >
                          {isMuted ? (
                            <VolumeX className="h-3.5 w-3.5 text-[#E5C687]" strokeWidth={2} />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" strokeWidth={2} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => seekTo(0)}
                          aria-label="Replay walkthrough"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                        >
                          <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Transcript */}
        {showScript && (
          <div className="mt-8 border-t border-[#1F1A17]/10 pt-6 text-sm leading-relaxed text-[#5E544B]">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <p>
                <strong className="text-[#1F1A17]">0:00 Problem:</strong> First-time cafe guests pay and walk out. Without their phone number or birthday, most never come back.
              </p>
              <p>
                <strong className="text-[#1F1A17]">0:07 Table QR scan:</strong> Guests scan your printed table standee with their regular phone camera, type their name, mobile number, and birthday, and receive a browser reward pass in 20 seconds with no app download.
              </p>
              <p>
                <strong className="text-[#1F1A17]">0:15 Counter Mode:</strong> Counter staff sign in using a separate Staff PIN on any phone or the Android counter app, scan the guest pass, apply the offer, and add a digital visit stamp in 3 seconds.
              </p>
              <p>
                <strong className="text-[#1F1A17]">0:24 Automated outreach &amp; plans:</strong> TableBack sends birthday invites 7 days early and on the day itself, festival promos for Diwali or Holi, and 30-day win-back reminders using WhatsApp and email credits bundled inside ₹500, ₹1,000, or ₹2,000 prepaid monthly plans.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

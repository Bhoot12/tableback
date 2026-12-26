import React, { useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { PeekingCardBuddy } from '../../components/PeekingCardBuddy';
import { HandwrittenSideNote, ScrollReveal } from './CreativeWidgets';

interface Chapter {
  id: string;
  time: number;
  timestamp: string;
  title: string;
  detail: string;
}

const CHAPTERS: Chapter[] = [
  {
    id: 'intro',
    time: 0,
    timestamp: '0:00',
    title: 'Why guests walk out and forget',
    detail: 'What happens when a first-time diner pays on UPI and leaves with no follow-up.',
  },
  {
    id: 'scan',
    time: 7,
    timestamp: '0:07',
    title: 'Table QR scan to browser pass',
    detail: 'Guests scan your brass standee and get a reward pass in 20 seconds.',
  },
  {
    id: 'counter',
    time: 15,
    timestamp: '0:15',
    title: '3-second Counter Mode redeem',
    detail: 'Your barista verifies discounts and punches digital stamps with a Staff PIN.',
  },
  {
    id: 'outreach',
    time: 24,
    timestamp: '0:24',
    title: 'Birthdays and quiet-week WhatsApp',
    detail: 'Scheduled invites go out on bundled credits with no Meta API setup.',
  },
  {
    id: 'owner',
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
  const [duckBurst, setDuckBurst] = useState(0);

  const activeChapter =
    [...CHAPTERS].reverse().find((c) => currentTime >= c.time - 0.25) || CHAPTERS[0];

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setDuckBurst((n) => n + 1);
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
    setDuckBurst((n) => n + 1);
    if (v.paused) {
      v.play().catch(() => {});
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      id="walkthrough"
      aria-labelledby="walkthrough-heading"
      className="relative scroll-mt-20 overflow-hidden border-b border-[#14110E]/10 bg-[#FBF9F5]"
    >
      {/* Bespoke generated sunlit botanical plaster architectural background */}
      <img
        src="/images/bg-sunlit-plaster.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
      />

      <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-28">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-4 border-b border-[#14110E]/10 pb-8 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#A5611E]">
                Product walkthrough
              </p>
              <h2
                id="walkthrough-heading"
                className="font-display mt-2 text-3xl font-bold tracking-tight text-[#14110E] sm:text-[42px] sm:leading-[1.08]"
              >
                Watch the entire cafe flow in 48 seconds.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#5C534A]">
                Tap any timestamp on the left to jump straight to that screen.
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 md:items-end">
              <HandwrittenSideNote text="48 sec · sound on!" direction="down-left" className="hidden md:inline-flex" />
              <button
                type="button"
                onClick={() => setShowScript((v) => !v)}
                aria-expanded={showScript}
                className="text-sm font-semibold text-[#14110E] underline decoration-[#C87A2B] decoration-2 underline-offset-4 transition hover:text-[#A5611E]"
              >
                {showScript ? 'Hide text transcript' : 'Read text transcript'}
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Asymmetric 12-column Studio Cinema Layout with Padded Mat Frame & Peeking Baby Duckling */}
        <div className="mt-10 grid grid-cols-1 items-end gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left 4 cols: Clean Interactive Chapter Rail */}
          <ScrollReveal delayMs={60} className="order-2 lg:order-1 lg:col-span-4">
            <div className="rounded-2xl border border-[#14110E]/10 bg-white/90 p-2 shadow-[0_20px_50px_-30px_rgba(20,17,14,0.18)] backdrop-blur-sm">
              <ol className="divide-y divide-[#14110E]/10">
                {CHAPTERS.map((ch) => {
                  const active = activeChapter.id === ch.id;
                  return (
                    <li key={ch.id}>
                      <button
                        type="button"
                        onClick={() => seekTo(ch.time)}
                        className={`group relative flex w-full items-start gap-3.5 rounded-xl px-3.5 py-3.5 text-left transition ${
                          active ? 'bg-[#FDF4E8]' : 'hover:bg-[#F3EDE3]/60'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-2 left-0 top-2 w-[3px] rounded-full transition ${
                            active ? 'bg-[#C87A2B]' : 'bg-transparent group-hover:bg-[#14110E]/20'
                          }`}
                        />
                        <span
                          className={`tabular-nums mt-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                            active ? 'bg-[#C87A2B] text-white' : 'bg-[#F3EDE3] text-[#5C534A]'
                          }`}
                        >
                          {ch.timestamp}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-snug text-[#14110E]">
                            {ch.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#5C534A]">
                            {ch.detail}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </ScrollReveal>

          {/* Right 8 cols: Peeking Duckling + Studio-Padded Cinema Video Player */}
          <ScrollReveal delayMs={130} className="order-1 lg:order-2 lg:col-span-8">
            <div className="relative">
              {/* Cute living side character peeking snugly right over the top-right edge of the cinema frame */}
              <div className="relative z-10 mx-auto -mb-2.5 w-60 sm:ml-auto sm:mr-10">
                <PeekingCardBuddy
                  character="duck"
                  mood={isPlaying ? 'excited' : 'happy'}
                  bubbleText={isPlaying ? 'Look at this!' : 'Press play!'}
                  burstKey={duckBurst}
                  className="h-[96px]"
                />
              </div>

              {/* Generous Padded White Studio Gallery Mat Frame */}
              <div className="tb-gallery-frame relative">
                <div className="group relative overflow-hidden rounded-xl bg-[#14110E]">
                  <div className="relative aspect-video w-full">
                    <video
                      ref={videoRef}
                      poster="/images/studio-video-poster.jpg"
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

                    {/* Clean studio poster play trigger over our bespoke travertine + brass QR standee poster */}
                    {!isPlaying && (
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label="Play 48-second TableBack product film"
                        className="absolute inset-0 flex flex-col justify-between p-3.5 text-left transition sm:p-7"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(20,17,14,0.12) 0%, rgba(20,17,14,0.18) 55%, rgba(20,17,14,0.86) 100%)',
                        }}
                      >
                        <div className="flex justify-start">
                          <span className="tabular-nums rounded-full bg-[#14110E]/75 px-2.5 py-0.5 text-[10px] font-semibold text-[#FBF9F5] backdrop-blur-sm sm:px-3 sm:py-1 sm:text-xs">
                            0:48 &middot; Full HD Walkthrough
                          </span>
                        </div>

                        <div className="flex items-end justify-between gap-3 sm:gap-4">
                          <div className="min-w-0">
                            <p className="font-display text-base font-bold leading-snug text-[#FBF9F5] sm:text-3xl sm:leading-tight">
                              From table scan to repeat regular.
                            </p>
                            <p className="mt-1 hidden text-sm text-[#E5DDD0] sm:block">
                              Watch the guest pass, 3-second Counter Mode, and WhatsApp reminders.
                            </p>
                          </div>
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C87A2B] text-white shadow-xl ring-4 ring-white/25 transition duration-200 group-hover:scale-105 group-hover:bg-[#A5611E] sm:h-14 sm:w-14">
                            <Play className="ml-0.5 h-4 w-4 fill-current sm:h-5 sm:w-5" strokeWidth={1.75} />
                          </span>
                        </div>
                      </button>
                    )}

                    {/* Floating Cinema Controls while playing */}
                    {isPlaying && (
                      <div
                        className="absolute inset-x-0 bottom-0 px-4 pb-3.5 pt-8"
                        style={{
                          background:
                            'linear-gradient(to top, rgba(20,17,14,0.92) 0%, rgba(20,17,14,0.45) 60%, rgba(20,17,14,0) 100%)',
                        }}
                      >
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
                            className="h-full bg-[#F2B872] transition-[width] duration-150"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs text-[#FBF9F5]">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={togglePlay}
                              aria-label="Pause walkthrough"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                            >
                              <Pause className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                            <span className="tabular-nums font-semibold">
                              0:{String(Math.floor(currentTime)).padStart(2, '0')} / 0:{String(Math.round(duration)).padStart(2, '0')}
                            </span>
                            <span className="hidden text-[#DDD4C8] sm:inline">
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
                                <VolumeX className="h-3.5 w-3.5 text-[#F2B872]" strokeWidth={2} />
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
          </ScrollReveal>
        </div>

        {/* Collapsible Transcript */}
        {showScript && (
          <div className="mt-8 rounded-2xl border border-[#14110E]/10 bg-white/95 p-6 text-sm leading-relaxed text-[#5C534A] shadow-sm">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <p>
                <strong className="text-[#14110E]">0:00 Problem:</strong> First-time cafe guests pay and walk out. Without their phone number or birthday, most never come back.
              </p>
              <p>
                <strong className="text-[#14110E]">0:07 Table QR scan:</strong> Guests scan your printed table standee with their regular phone camera, type their name, mobile number, and birthday, and receive a browser reward pass in 20 seconds with no app download.
              </p>
              <p>
                <strong className="text-[#14110E]">0:15 Counter Mode:</strong> Counter staff sign in using a separate Staff PIN on any phone or the Android counter app, scan the guest pass, apply the offer, and add a digital visit stamp in 3 seconds.
              </p>
              <p>
                <strong className="text-[#14110E]">0:24 Automated outreach &amp; plans:</strong> TableBack sends WhatsApp birthday invites 7 days early and on the day itself, festival promos for Diwali or Holi, and 30-day win-back reminders using official Meta WhatsApp Cloud credits bundled inside ₹500 (750 msgs), ₹1,000 (1,750 msgs), or ₹2,000 (3,700 msgs) prepaid monthly plans.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

import React, { useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface Chapter {
  id: string;
  time: number;
  timestamp: string;
  title: string;
  detail: string;
}

const CHAPTERS: Chapter[] = [
  {
    id: 'disappear',
    time: 0,
    timestamp: '0:00',
    title: 'Why walk-in customers disappear',
    detail: 'What happens when a first-time client pays on UPI and leaves without a follow-up.',
  },
  {
    id: 'scan',
    time: 7,
    timestamp: '0:07',
    title: '20-sec QR scan to browser pass',
    detail: 'Customers scan your standee and open a live loyalty pass with zero app download.',
  },
  {
    id: 'counter',
    time: 15,
    timestamp: '0:15',
    title: '3-sec Counter Mode redeem',
    detail: 'Front-desk staff verify discounts and add digital stamps using a separate Staff PIN.',
  },
  {
    id: 'whatsapp',
    time: 24,
    timestamp: '0:24',
    title: 'Birthdays and quiet-week WhatsApp',
    detail: 'Scheduled nudges run on bundled Meta WhatsApp Cloud credits inside your plan.',
  },
  {
    id: 'dashboard',
    time: 33,
    timestamp: '0:33',
    title: 'Owner dashboard and flat plans',
    detail: 'Track counter scans, repeat visits, and remaining monthly credits in one view.',
  },
];

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const VideoWalkthroughSection: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(48);
  const [showTranscript, setShowTranscript] = useState(false);

  const activeChapter =
    [...CHAPTERS].reverse().find((ch) => currentTime >= ch.time - 0.25) || CHAPTERS[0];

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const seekTo = (sec: number) => {
    const el = videoRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(duration, sec));
    el.currentTime = clamped;
    setCurrentTime(clamped);
    if (el.paused) {
      el.play().catch(() => {});
    }
  };

  const handleScrubberKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekTo(currentTime + 5);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekTo(currentTime - 5);
    } else if (e.key === 'Home') {
      e.preventDefault();
      seekTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      seekTo(duration);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      id="walkthrough"
      aria-labelledby="walkthrough-heading"
      className="relative scroll-mt-20 overflow-hidden border-b border-[#D7DDD5] bg-[#F7F8F6]"
    >
      <img
        src="/images/v4-bg-mineral-linen.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
      />

      <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-4 border-b border-[#D7DDD5] pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-[13px] font-medium text-[#465850]">
              Product walkthrough
            </p>
            <h2
              id="walkthrough-heading"
              className="font-editorial mt-2 text-4xl font-normal tracking-tight text-[#0D241C] sm:text-5xl"
            >
              See the full walk-in loop in 48 seconds.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#465850]">
              Select any chapter to jump straight to that step, whether you run a salon, cafe, spa, boutique, or clinic.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            aria-expanded={showTranscript}
            aria-controls="walkthrough-transcript"
            className="shrink-0 self-start text-[14px] font-semibold text-[#0D241C] underline decoration-[#D94F2A] decoration-2 underline-offset-4 transition hover:text-[#BC3F1E] md:self-auto"
          >
            {showTranscript ? 'Hide text transcript' : 'Read text transcript'}
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="order-2 lg:order-1 lg:col-span-4">
            <ol className="divide-y divide-[#D7DDD5] rounded-xl border border-[#D7DDD5] bg-white/95 p-1.5">
              {CHAPTERS.map((chapter) => {
                const isActive = activeChapter.id === chapter.id;
                return (
                  <li key={chapter.id}>
                    <button
                      type="button"
                      onClick={() => seekTo(chapter.time)}
                      className={`relative flex w-full items-start gap-3.5 rounded-lg px-3.5 py-3.5 text-left transition active:scale-[0.99] ${
                        isActive ? 'bg-[#EEF1EC]' : 'hover:bg-[#F7F8F6]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-full transition ${
                          isActive ? 'bg-[#D94F2A]' : 'bg-transparent'
                        }`}
                      />
                      <span
                        className={`tabular-nums mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${
                          isActive
                            ? 'bg-[#0D241C] text-white'
                            : 'bg-[#EEF1EC] text-[#465850]'
                        }`}
                      >
                        {chapter.timestamp}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold leading-snug text-[#0D241C]">
                          {chapter.title}
                        </p>
                        <p className="mt-1 text-[13px] leading-relaxed text-[#465850]">
                          {chapter.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-8">
            <div className="rounded-xl border border-[#D7DDD5] bg-white p-2.5 sm:p-3">
              <div className="group relative overflow-hidden rounded-lg bg-[#0D241C]">
                <div className="relative aspect-video w-full">
                  <video
                    ref={videoRef}
                    poster="/images/v4-video-poster.jpg"
                    preload="none"
                    playsInline
                    onLoadedMetadata={(e) => {
                      if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
                        setDuration(e.currentTarget.duration);
                      }
                    }}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onClick={togglePlay}
                    aria-label="TableBack 48-second product walkthrough video"
                    aria-describedby="walkthrough-transcript-note"
                    className="h-full w-full cursor-pointer object-cover"
                  >
                    <source src="/videos/tableback-guide.mp4" type="video/mp4" />
                  </video>

                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label="Play 48-second TableBack product walkthrough"
                      className="absolute inset-0 flex flex-col justify-between p-4 text-left transition sm:p-6"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(13,36,28,0.14) 0%, rgba(13,36,28,0.22) 52%, rgba(13,36,28,0.86) 100%)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-nums rounded-md bg-[#0D241C]/80 px-2.5 py-1 text-[12px] font-medium text-[#F7F8F6] backdrop-blur-sm">
                          {formatClock(duration)} walkthrough
                        </span>
                      </div>

                      <div className="flex items-end justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-editorial text-2xl font-normal leading-tight text-white sm:text-3xl">
                            From counter scan to repeat customer.
                          </p>
                          <p className="mt-1 hidden text-[14px] text-[#DCE4DF] sm:block">
                            Watch the browser pass, 3-second Counter Mode, and WhatsApp follow-ups.
                          </p>
                        </div>
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#D94F2A] text-white transition group-hover:bg-[#BC3F1E] sm:h-14 sm:w-14">
                          <Play className="ml-0.5 h-5 w-5 fill-current" strokeWidth={1.75} />
                        </span>
                      </div>
                    </button>
                  )}

                  {isPlaying && (
                    <div
                      className="absolute inset-x-0 bottom-0 px-4 pb-3.5 pt-10"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(13,36,28,0.94) 0%, rgba(13,36,28,0.5) 60%, rgba(13,36,28,0) 100%)',
                      }}
                    >
                      <div
                        role="slider"
                        aria-label="Video playback progress"
                        aria-valuemin={0}
                        aria-valuemax={Math.round(duration)}
                        aria-valuenow={Math.round(currentTime)}
                        tabIndex={0}
                        onKeyDown={handleScrubberKeyDown}
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                          seekTo(ratio * duration);
                        }}
                        className="mb-3 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/25"
                      >
                        <div
                          className="h-full bg-[#D94F2A] transition-[width] duration-150 motion-reduce:transition-none"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3 text-[12px] text-white">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={togglePlay}
                            aria-label="Pause walkthrough"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-[0.96]"
                          >
                            <Pause className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                          <span className="tabular-nums font-semibold">
                            {formatClock(currentTime)} / {formatClock(duration)}
                          </span>
                          <span className="hidden text-[#DCE4DF] sm:inline">
                            {activeChapter.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={toggleMute}
                            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-[0.96]"
                          >
                            {isMuted ? (
                              <VolumeX className="h-3.5 w-3.5 text-[#FDE5DD]" strokeWidth={2} />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" strokeWidth={2} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => seekTo(0)}
                            aria-label="Replay walkthrough"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-[0.96]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <p
                id="walkthrough-transcript-note"
                className="mt-2.5 flex items-center justify-between gap-2 px-1 text-[12px] text-[#465850]"
              >
                <span>Currently showing: {activeChapter.title}</span>
                <button
                  type="button"
                  onClick={() => setShowTranscript((prev) => !prev)}
                  className="font-medium text-[#0D241C] underline decoration-[#D7DDD5] underline-offset-4 hover:decoration-[#D94F2A]"
                >
                  {showTranscript ? 'Close transcript' : 'Transcript'}
                </button>
              </p>
            </div>
          </div>
        </div>

        {showTranscript && (
          <div
            id="walkthrough-transcript"
            className="mt-8 rounded-xl border border-[#D7DDD5] bg-white p-6 text-[14px] leading-relaxed text-[#465850]"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <p>
                <strong className="text-[#0D241C]">0:00 Why customers disappear:</strong> Walk-in clients pay on UPI and leave. Without a phone number or birthday, you have no way to invite them back.
              </p>
              <p>
                <strong className="text-[#0D241C]">0:07 20-sec QR scan:</strong> Guests point their regular camera at your standee, enter their name, mobile number, and birthday, and receive a browser loyalty pass with zero app install.
              </p>
              <p>
                <strong className="text-[#0D241C]">0:15 Counter Mode redeem:</strong> Staff open Counter Mode with a separate Staff PIN on any phone or the Android counter APK, verify the code, and add a stamp in 3 seconds.
              </p>
              <p>
                <strong className="text-[#0D241C]">0:24 WhatsApp and flat plans:</strong> Birthdays, festivals, and 30-day win-backs send over official Meta WhatsApp Cloud credits bundled inside Starter (₹500, 750 msgs), Growth (₹1,000, 1,750 msgs), or Pro (₹2,000, 3,700 msgs).
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

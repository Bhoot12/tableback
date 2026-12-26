import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface SceneChapter {
  id: string;
  time: number;
  label: string;
  timestamp: string;
}

const CHAPTERS: SceneChapter[] = [
  { id: 'intro', time: 0, label: 'Intro', timestamp: '0:00' },
  { id: 'scan', time: 7, label: 'QR Scan', timestamp: '0:07' },
  { id: 'counter', time: 15, label: 'Counter Mode', timestamp: '0:15' },
  { id: 'automations', time: 24, label: 'Automations', timestamp: '0:24' },
  { id: 'dashboard', time: 33, label: 'Dashboard', timestamp: '0:33' },
];

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const VideoWalkthroughSection: React.FC = () => {
  const playerWrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(48);
  const [showTranscript, setShowTranscript] = useState(false);

  const activeChapter =
    [...CHAPTERS].reverse().find((ch) => currentTime >= ch.time - 0.25) || CHAPTERS[0];

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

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

  const toggleFullscreen = async () => {
    const wrap = playerWrapRef.current;
    if (!wrap) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (wrap.requestFullscreen) {
        await wrap.requestFullscreen();
      }
    } catch {
      // ignore if fullscreen is blocked by browser permissions
    }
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
      className="relative scroll-mt-20 overflow-hidden border-b border-[#D7DDD5] bg-[#F6F8F7]"
    >
      <img
        src="/images/v4-bg-mineral-linen.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
      />

      <div className="relative mx-auto max-w-5xl px-6 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[13px] font-medium text-[#465850]">
            Product walkthrough
          </p>
          <h2
            id="walkthrough-heading"
            className="font-editorial mt-2 text-3xl font-bold tracking-tight text-[#0D241C] sm:text-5xl"
          >
            See the full walk-in loop in 48 seconds.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#465850]">
            Watch how salons, cafes, spas, boutiques, and clinics turn UPI walk-ins into repeat regulars and grow a free WhatsApp Community.
          </p>
        </div>

        {/* Full-Width Centered Cinema Player */}
        <div className="mx-auto mt-10 max-w-4xl">
          <div className="rounded-2xl border border-[#D7DDD5] bg-white p-2 sm:p-2.5">
            <div
              ref={playerWrapRef}
              className="group relative overflow-hidden rounded-xl bg-[#0D241C]"
            >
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
                  className="h-full w-full cursor-pointer object-cover"
                >
                  <source src="/videos/tableback-guide.mp4" type="video/mp4" />
                </video>

                {!isPlaying && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label="Play 48-second TableBack product walkthrough"
                    className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center transition"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(13,36,28,0.18) 0%, rgba(13,36,28,0.34) 55%, rgba(13,36,28,0.72) 100%)',
                    }}
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D94F2A] text-white shadow-lg transition group-hover:scale-105 group-hover:bg-[#BC3F1E] sm:h-20 sm:w-20">
                      <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" strokeWidth={1.75} />
                    </span>
                    <span className="mt-4 rounded-full bg-[#0D241C]/80 px-3.5 py-1 text-[12px] font-semibold text-white backdrop-blur-sm tabular-nums">
                      Watch walkthrough ({formatClock(duration)})
                    </span>
                  </button>
                )}

                {/* Authentic Bottom Cinema Control Bar */}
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
                      className="relative mb-3 flex h-3 cursor-pointer items-center"
                    >
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                        <div
                          className="h-full bg-[#D94F2A] transition-[width] duration-150 motion-reduce:transition-none"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      {/* Chapter tick dots */}
                      {CHAPTERS.map((ch) => {
                        const leftPct = duration > 0 ? Math.min(98, (ch.time / duration) * 100) : 0;
                        return (
                          <span
                            key={ch.id}
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/85 ring-1 ring-[#0D241C]/50"
                            style={{ left: `${leftPct}%` }}
                          />
                        );
                      })}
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
                          {activeChapter.label}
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
                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-[0.96]"
                        >
                          {isFullscreen ? (
                            <Minimize2 className="h-3.5 w-3.5" strokeWidth={2} />
                          ) : (
                            <Maximize2 className="h-3.5 w-3.5" strokeWidth={2} />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Single-row minimal scene pills + Transcript toggle */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Jump to video chapter"
            >
              {CHAPTERS.map((chapter) => {
                const isActive = activeChapter.id === chapter.id;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => seekTo(chapter.time)}
                    className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition active:scale-[0.97] ${
                      isActive
                        ? 'bg-[#0D241C] text-white'
                        : 'border border-[#D7DDD5] bg-white text-[#465850] hover:border-[#0D241C]/40 hover:text-[#0D241C]'
                    }`}
                  >
                    {chapter.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowTranscript((prev) => !prev)}
              aria-expanded={showTranscript}
              aria-controls="walkthrough-transcript"
              className="text-[13px] font-semibold text-[#0D241C] underline decoration-[#D94F2A] decoration-2 underline-offset-4 transition hover:text-[#BC3F1E]"
            >
              {showTranscript ? 'Hide transcript' : 'Transcript'}
            </button>
          </div>

          {showTranscript && (
            <div
              id="walkthrough-transcript"
              className="mt-5 rounded-xl border border-[#D7DDD5] bg-white p-6 text-[14px] leading-relaxed text-[#465850]"
            >
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <p>
                  <strong className="text-[#0D241C]">Intro:</strong> Walk-in clients pay on UPI and leave. Without a phone number or birthday, you have no way to invite them back.
                </p>
                <p>
                  <strong className="text-[#0D241C]">QR Scan:</strong> Guests point their regular camera at your standee, enter their details, join your free WhatsApp Community or Channel (₹0/msg forever), and receive a browser loyalty pass with zero app install.
                </p>
                <p>
                  <strong className="text-[#0D241C]">Counter Mode:</strong> Staff open Counter Mode with a separate Staff PIN on any phone or the Android counter APK, verify the code, and add a stamp in 3 seconds.
                </p>
                <p>
                  <strong className="text-[#0D241C]">Automations &amp; Dashboard:</strong> With owner consent enabled, birthdays, festivals, and 30-day win-backs run on official Meta WhatsApp Cloud credits inside Starter (₹699, 150 msgs), Growth (₹1,499, 400 msgs), or Pro (₹2,999, 900 msgs), plus unlimited free WhatsApp Community growth.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

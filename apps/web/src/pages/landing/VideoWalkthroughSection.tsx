import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

export const VideoWalkthroughSection: React.FC = () => {
  const playerWrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(48);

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
            See how walk-in guests become regulars.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#465850]">
            Watch the live QR pass, WhatsApp Channel invite, 3-second Counter Mode, and automatic birthday win-backs in action for cafes, sweets shops, gyms, salons, and local businesses.
          </p>
        </div>

        {/* Clean Centered Cinema Player — no timestamps, no chapter clutter, no transcript */}
        <div className="mx-auto mt-10 max-w-4xl">
          <div className="rounded-2xl border border-[#D7DDD5] bg-white p-2 shadow-[0_24px_60px_-28px_rgba(13,36,28,0.22)] sm:p-2.5">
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
                  aria-label="TableBack product walkthrough video"
                  className="h-full w-full cursor-pointer object-cover"
                >
                  <source src="/videos/tableback-guide.mp4" type="video/mp4" />
                </video>

                {!isPlaying && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label="Play TableBack product walkthrough"
                    className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center transition"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(13,36,28,0.16) 0%, rgba(13,36,28,0.32) 55%, rgba(13,36,28,0.72) 100%)',
                    }}
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D94F2A] text-white shadow-lg transition group-hover:scale-105 group-hover:bg-[#BC3F1E] sm:h-20 sm:w-20">
                      <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" strokeWidth={1.75} />
                    </span>
                    <span className="mt-4 rounded-full bg-[#0D241C]/80 px-4 py-1.5 text-[13px] font-semibold text-white backdrop-blur-sm">
                      Watch product walkthrough
                    </span>
                  </button>
                )}

                {isPlaying && (
                  <div
                    className="absolute inset-x-0 bottom-0 px-4 pb-3.5 pt-10"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(13,36,28,0.92) 0%, rgba(13,36,28,0.45) 60%, rgba(13,36,28,0) 100%)',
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
                        <button
                          type="button"
                          onClick={() => seekTo(0)}
                          aria-label="Replay walkthrough"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-[0.96]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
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
        </div>
      </div>
    </section>
  );
};

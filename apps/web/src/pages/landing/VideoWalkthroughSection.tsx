import React, { useRef, useState } from 'react';
import {
  FileText,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface Chapter {
  id: string;
  time: number;
  label: string;
  duration: string;
  summary: string;
}

const CHAPTERS: Chapter[] = [
  {
    id: 'problem',
    time: 0,
    label: 'Why guests vanish',
    duration: '0:00',
    summary: 'How first-time cafe visits slip away without a guest list.',
  },
  {
    id: 'scan',
    time: 7,
    label: '20-sec table QR scan',
    duration: '0:07',
    summary: 'Guests scan the standee and unlock a branded reward pass in their browser.',
  },
  {
    id: 'counter',
    time: 15,
    label: '3-sec Counter Mode',
    duration: '0:15',
    summary: 'Baristas verify passes with a separate Staff PIN and update stamp cards.',
  },
  {
    id: 'automation',
    time: 24,
    label: 'WhatsApp & email',
    duration: '0:24',
    summary: 'Birthday invites, Diwali offers, and 30-day win-backs run on bundled credits.',
  },
  {
    id: 'dashboard',
    time: 33,
    label: 'Owner dashboard',
    duration: '0:33',
    summary: 'Track table scans, redemptions, and flat monthly prepaid quotas.',
  },
];

export const VideoWalkthroughSection: React.FC<{ onSignup: () => void }> = ({ onSignup }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);

  const activeChapter =
    [...CHAPTERS].reverse().find((c) => currentTime >= c.time - 0.2) || CHAPTERS[0];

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

  const replay = () => seekTo(0);

  return (
    <section
      id="walkthrough"
      aria-labelledby="walkthrough-heading"
      className="relative scroll-mt-24 overflow-hidden bg-[#1F1A17] text-[#FAF7F2]"
    >
      {/* Full-bleed roasted coffee atmospheric background */}
      <img
        src="/images/bg-espresso-roast.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1F1A17]/90 via-[#1F1A17]/82 to-[#1F1A17]/95"
      />

      <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#E5C687]">
              48-second product guide
            </p>
            <h2
              id="walkthrough-heading"
              className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#FAF7F2] sm:text-4xl"
            >
              Watch how a table QR scan turns into a repeat customer
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#D8CEBF]">
              See the full loop from a guest scanning your standee at Table 4 to your barista redeeming the pass in 3 seconds and TableBack sending a birthday invite a week early.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#FAF7F2]/20 bg-[#FAF7F2]/5 px-4 py-2.5 text-sm font-medium text-[#FAF7F2] transition hover:border-[#B58A42] hover:bg-[#FAF7F2]/10"
              aria-expanded={showTranscript}
            >
              <FileText className="h-4 w-4 text-[#E5C687]" strokeWidth={1.8} />
              {showTranscript ? 'Hide walkthrough script' : 'Read walkthrough script'}
            </button>
            <button
              type="button"
              onClick={onSignup}
              className="tb-btn-primary px-5 py-2.5 text-sm"
            >
              Set up your cafe now
            </button>
          </div>
        </div>

        {/* Studio Video Frame */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-[#FAF7F2]/15 bg-[#14100E] shadow-[0_32px_90px_-30px_rgba(0,0,0,0.85)]">
          <div className="relative aspect-video w-full bg-[#14100E]">
            <video
              ref={videoRef}
              poster="/videos/tableback-guide-poster.jpg"
              preload="metadata"
              playsInline
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              className="h-full w-full object-cover"
              aria-label="TableBack 48-second product walkthrough showing QR table scan, 3-second Counter Mode redemption, automated WhatsApp birthday campaigns, and owner dashboard"
            >
              <source src="/videos/tableback-guide.mp4" type="video/mp4" />
              Your browser does not support embedded HTML5 video. You can read the full step-by-step transcript below.
            </video>

            {/* Studio Overlay Play Trigger when paused */}
            {!isPlaying && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Play TableBack 48-second product walkthrough video"
                className="group absolute inset-0 flex flex-col items-center justify-center bg-[#1F1A17]/35 transition hover:bg-[#1F1A17]/25"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full border border-[#E5C687]/60 bg-[#1F1A17]/90 text-[#FAF7F2] shadow-2xl transition duration-200 group-hover:scale-105 group-hover:bg-[#B58A42]">
                  <Play className="ml-1 h-8 w-8 fill-current" strokeWidth={1.75} />
                </span>
                <span className="mt-4 rounded-full border border-[#FAF7F2]/20 bg-[#1F1A17]/85 px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] backdrop-blur">
                  Play studio walkthrough &middot; 0:48 with sound
                </span>
              </button>
            )}

            {/* Compact Floating Control Bar while playing */}
            {isPlaying && (
              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Pause video"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#FAF7F2]/20 bg-[#1F1A17]/85 text-[#FAF7F2] backdrop-blur transition hover:border-[#B58A42]"
                >
                  <Pause className="h-4 w-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#FAF7F2]/20 bg-[#1F1A17]/85 text-[#FAF7F2] backdrop-blur transition hover:border-[#B58A42]"
                >
                  {isMuted ? (
                    <VolumeX className="h-4 w-4 text-[#E5C687]" strokeWidth={2} />
                  ) : (
                    <Volume2 className="h-4 w-4" strokeWidth={2} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={replay}
                  aria-label="Replay walkthrough from start"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#FAF7F2]/20 bg-[#1F1A17]/85 text-[#FAF7F2] backdrop-blur transition hover:border-[#B58A42]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            )}
          </div>

          {/* Interactive Chapter Jump Bar */}
          <div className="grid grid-cols-2 gap-px border-t border-[#FAF7F2]/10 bg-[#FAF7F2]/10 sm:grid-cols-5">
            {CHAPTERS.map((ch) => {
              const active = activeChapter.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => seekTo(ch.time)}
                  className={`flex flex-col items-start px-4 py-3.5 text-left transition ${
                    active
                      ? 'bg-[#2B231E] text-[#FAF7F2]'
                      : 'bg-[#191512] text-[#D8CEBF] hover:bg-[#231D19]'
                  }`}
                >
                  <span
                    className={`tabular-nums text-[11px] font-semibold ${
                      active ? 'text-[#E5C687]' : 'text-[#9B8F82]'
                    }`}
                  >
                    {ch.duration}
                  </span>
                  <span className="mt-0.5 text-xs font-semibold leading-snug text-[#FAF7F2]">
                    {ch.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accessible & Indexable Walkthrough Transcript */}
        {showTranscript && (
          <div className="mt-6 rounded-2xl border border-[#FAF7F2]/15 bg-[#251F1B] p-6 text-sm leading-relaxed text-[#D8CEBF]">
            <h3 className="font-display text-lg font-semibold text-[#FAF7F2]">
              Full TableBack walkthrough transcript
            </h3>
            <ol className="mt-4 space-y-3">
              <li>
                <strong className="text-[#E5C687]">0:00 Why first-time guests disappear:</strong>{' '}
                Your coffee and food bring diners in once. Without capturing a phone number or birthday at the table, seven in ten first-time guests walk out and forget to come back.
              </li>
              <li>
                <strong className="text-[#E5C687]">0:07 Table QR scan to reward pass:</strong>{' '}
                Guests scan your printed brass or tabletop QR standee using their normal phone camera. No app download or login password stands in the way. They enter their name, WhatsApp number, and birthday, and receive a branded perforated reward pass right in their mobile browser.
              </li>
              <li>
                <strong className="text-[#E5C687]">0:15 Three-second Counter Mode redemption:</strong>{' '}
                Your cashier signs into Counter Mode with a separate Staff PIN on any phone or the TableBack Android counter app. Scanning the guest pass verifies the discount and punches their digital stamp card in under three seconds, alongside Petpooja, Posist, or any billing desk.
              </li>
              <li>
                <strong className="text-[#E5C687]">0:24 Automated WhatsApp and email outreach:</strong>{' '}
                TableBack sends birthday invitations seven days early and on the birthday itself, runs Diwali and Holi festival offers, and nudges guests who have been quiet for 30 days. Every WhatsApp and email credit is included in your monthly plan.
              </li>
              <li>
                <strong className="text-[#E5C687]">0:33 Owner clarity and flat prepaid pricing:</strong>{' '}
                Review weekly table scans, verified redemptions, and prepaid credit bars from one dashboard. Plans start at ₹500 per month via Razorpay or UPI with no external Meta or Brevo bills.
              </li>
            </ol>
          </div>
        )}
      </div>
    </section>
  );
};

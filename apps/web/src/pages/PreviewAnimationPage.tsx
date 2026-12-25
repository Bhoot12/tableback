import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Copy, Check, RotateCcw } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CuteCrewPullAnimation } from '../components/CuteCrewPullAnimation';
import { GuestPassRevealCeremony } from '../components/GuestPassRevealCeremony';
import { PeekingCardBuddy } from '../components/PeekingCardBuddy';
import { RandomCuteFriend3D, FRIEND_LABEL, type CuteFriendKind } from '../components/RandomCuteFriend3D';

const PREVIEW_FRIENDS: CuteFriendKind[] = ['duck', 'dog', 'bear', 'cat'];

export const PreviewAnimationPage: React.FC = () => {
  const [cafeName, setCafeName] = useState('Brew & Bean');
  const [guestName, setGuestName] = useState('Ananya');
  const [offerLabel, setOfferLabel] = useState('20% OFF');
  const [codePreview, setCodePreview] = useState('TBK-482');

  // Interactive demo of the exact post-scan claim -> wax envelope unseal -> living QR card flow!
  const [claimDemoStage, setClaimDemoStage] = useState<'ceremony' | 'pass'>('ceremony');
  const [ceremonyRun, setCeremonyRun] = useState(0);
  const [buddyBurst, setBuddyBurst] = useState(0);
  const [buddyText, setBuddyText] = useState('Tap me!');
  const [copied, setCopied] = useState(false);

  const replayClaimFlow = () => {
    setCeremonyRun((n) => n + 1);
    setClaimDemoStage('ceremony');
  };

  return (
    <div className="paper-grain min-h-screen bg-[#FAF7F2] text-[#1F1A17]">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
        <BrandLogo size="sm" subtext="Mascot & Card Animation Studio" />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-xs font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Back home
        </Link>
      </header>

      <main className="mx-auto max-w-4xl space-y-12 px-6 pb-20 pt-4">
        {/* 1. Connected 4-Friend Tug-of-War */}
        <section>
          <div className="mb-6 max-w-xl">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl">
              Connected crew reveal
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-[#6B6056]">
              Teddy Cub, Tabby Kitten, Golden Pup, and Baby Duckling pull your pass in three connected heaves, blink naturally, cuddle up when the stamp lands, and ripple with a chain-reaction giggle whenever you tap any friend.
            </p>
          </div>

          <div className="tb-card overflow-hidden p-6 sm:p-8">
            <CuteCrewPullAnimation
              cafeName={cafeName}
              offerLabel={offerLabel}
              stampStatus="READY"
              codePreview={codePreview}
              autoLoop
            />

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E6DFD3] pt-6 sm:grid-cols-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">Cafe name</span>
                <input
                  className="tb-input"
                  value={cafeName}
                  onChange={(e) => setCafeName(e.target.value)}
                  maxLength={28}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">Guest first name</span>
                <input
                  className="tb-input"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  maxLength={18}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">Offer label</span>
                <input
                  className="tb-input"
                  value={offerLabel}
                  onChange={(e) => setOfferLabel(e.target.value)}
                  maxLength={12}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">Pass code</span>
                <input
                  className="tb-input tabular-nums"
                  value={codePreview}
                  onChange={(e) => setCodePreview(e.target.value.toUpperCase())}
                  maxLength={10}
                />
              </label>
            </div>
          </div>
        </section>

        {/* 2. Exact Post-Scan Guest Claim -> Wax Envelope Unseal -> Living QR Card Flow */}
        <section>
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-semibold text-[#1F1A17]">
                Post-scan QR claim ceremony
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#6B6056]">
                What your guest sees right after scanning a table QR and submitting their details: Teddy and Kitten peek behind a wax-sealed envelope, crack it open with Pup and Duck, hoist the real QR pass out, and stay perched on top of the live card.
              </p>
            </div>
            <button
              type="button"
              onClick={replayClaimFlow}
              className="tb-btn-espresso inline-flex shrink-0 items-center justify-center gap-1.5 px-4 py-2.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
              Replay envelope unseal
            </button>
          </div>

          <div className="mx-auto max-w-[400px]">
            {claimDemoStage === 'ceremony' ? (
              <div className="tb-card tb-pass-enter overflow-hidden px-4 pb-5 pt-4 text-center">
                <GuestPassRevealCeremony
                  key={ceremonyRun}
                  cafeName={cafeName}
                  guestName={guestName}
                  offerLabel={offerLabel}
                  couponCode={codePreview}
                  loop={false}
                  onComplete={() => setClaimDemoStage('pass')}
                />
                <button
                  type="button"
                  onClick={() => setClaimDemoStage('pass')}
                  className="mt-1 text-xs font-medium text-[#6B6056] hover:text-[#1F1A17] hover:underline"
                >
                  Open pass now
                </button>
              </div>
            ) : (
              <div className="tb-pass-enter">
                <PeekingCardBuddy
                  character="cat"
                  mood="happy"
                  bubbleText={buddyText}
                  burstKey={buddyBurst}
                  className="h-[104px]"
                />
                <div className="ticket-pass tb-foil-sweep relative overflow-hidden">
                  <div className="bg-[#F7F1E3] px-6 py-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#966F2F]">{cafeName} · Welcome reward</p>
                        <p className="font-display mt-1 text-2xl font-semibold text-[#1F1A17]">{offerLabel}</p>
                        <p className="mt-0.5 text-xs text-[#6B6056]">Issued to {guestName || 'Guest'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={replayClaimFlow}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD3] bg-white px-3 py-1.5 text-[11px] font-medium text-[#1F1A17] hover:border-[#B58A42]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Replay
                      </button>
                    </div>
                  </div>
                  <div className="ticket-perforation px-6 py-6 text-center">
                    <div className="tb-qr-pop mx-auto inline-flex rounded-2xl border border-[#E6DFD3] bg-white p-4 shadow-sm">
                      <QRCodeSVG
                        value={`CODE=${codePreview}&CAFE=${cafeName}`}
                        size={156}
                        level="M"
                        fgColor="#1F1A17"
                        bgColor="#FFFFFF"
                      />
                    </div>
                    <div className="mt-4 flex items-center justify-center gap-2">
                      <span className="tabular-nums font-display text-2xl font-semibold tracking-[0.06em]">
                        {codePreview}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCopied(true);
                          setBuddyText('Copied!');
                          setBuddyBurst((n) => n + 1);
                          setTimeout(() => setCopied(false), 1600);
                        }}
                        className="rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] p-1.5 text-[#6B6056] hover:border-[#B58A42]"
                        aria-label="Copy sample code"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <div className="mt-5 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-4 py-3 text-left">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">Visit stamps</span>
                        <span className="tabular-nums text-[#6B6056]">3 / 5</span>
                      </div>
                      <div className="mt-2 flex gap-1.5">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <span
                            key={i}
                            style={{ animationDelay: `${160 + i * 60}ms` }}
                            className={`tb-stamp-pop h-2.5 flex-1 rounded-full ${i < 3 ? 'bg-[#B58A42]' : 'bg-[#E6DFD3]'}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Individual Living Friends */}
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#1F1A17]">
            Meet the crew
          </h2>
          <p className="mt-1 text-sm text-[#6B6056]">
            Each friend blinks, follows your cursor, and leaps with a voice bubble when tapped.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {PREVIEW_FRIENDS.map((kind) => (
              <div key={kind} className="tb-card overflow-hidden p-3 text-center">
                <RandomCuteFriend3D character={kind} className="h-[195px]" />
                <p className="mt-1 text-xs font-medium text-[#6B6056]">{FRIEND_LABEL[kind]}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

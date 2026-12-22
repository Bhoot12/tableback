import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CuteCrewPullAnimation } from '../components/CuteCrewPullAnimation';

export const PreviewAnimationPage: React.FC = () => {
  const [replayToken, setReplayToken] = useState(0);
  const [cafeName, setCafeName] = useState('Roast & Grain');
  const [offerLabel, setOfferLabel] = useState('20% OFF');
  const [codePreview, setCodePreview] = useState('RGT-482');

  return (
    <div className="paper-grain min-h-screen bg-[#FAF7F2] text-[#1F1A17]">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
        <BrandLogo size="sm" subtext="Animation Preview" />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-xs font-medium text-[#1F1A17] transition hover:border-[#B58A42]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Back home
        </Link>
      </header>

      <main className="mx-auto max-w-4xl px-6 pb-20 pt-4">
        <div className="mb-8 max-w-xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl">
            Post-scan reward pull
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[#6B6056]">
            The Labrador pup, tabby cat, teddy cub, wooden toy cart, and wheeled duck pull the braided twine rope to bring each guest’s perforated reward pass into view. Respects reduced-motion preferences automatically.
          </p>
        </div>

        <div className="tb-card p-6 sm:p-8">
          <CuteCrewPullAnimation
            cafeName={cafeName}
            offerLabel={offerLabel}
            stampStatus="READY"
            codePreview={codePreview}
            replayToken={replayToken}
            showReplay
          />

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E6DFD3] pt-6 sm:grid-cols-3">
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
              <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">Stamp offer label</span>
              <input
                className="tb-input"
                value={offerLabel}
                onChange={(e) => setOfferLabel(e.target.value)}
                maxLength={12}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#6B6056]">Sample code</span>
              <input
                className="tb-input tabular-nums"
                value={codePreview}
                onChange={(e) => setCodePreview(e.target.value.toUpperCase())}
                maxLength={10}
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#6B6056]">
              Coordinates locked on shared 720 × 220 grid with fill-box transform origins.
            </p>
            <button
              type="button"
              onClick={() => setReplayToken((n) => n + 1)}
              className="tb-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              Replay animation
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

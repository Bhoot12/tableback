import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CuteCrewPullAnimation } from '../components/CuteCrewPullAnimation';
import { RandomCuteFriend3D, FRIEND_LABEL, type CuteFriendKind } from '../components/RandomCuteFriend3D';

const PREVIEW_FRIENDS: CuteFriendKind[] = ['duck', 'dog', 'bear', 'cat'];

export const PreviewAnimationPage: React.FC = () => {
  const [cafeName, setCafeName] = useState('Roast & Grain');
  const [offerLabel, setOfferLabel] = useState('20% OFF');
  const [codePreview, setCodePreview] = useState('RGT-482');

  return (
    <div className="paper-grain min-h-screen bg-[#FAF7F2] text-[#1F1A17]">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
        <BrandLogo size="sm" subtext="3D Animation Preview" />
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
            Live 3D reward pass pull
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[#6B6056]">
            Built in real-time Three.js — the wooden duck on wheels, gift cart, teddy cub, tabby kitten, and golden puppy walk in sync with parented joints pulling each guest’s 3D reward pass card into view on a continuous loop.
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
        </div>

        <div className="mt-10">
          <h2 className="font-display text-2xl font-semibold text-[#1F1A17]">
            Random front-facing celebration friend
          </h2>
          <p className="mt-1 text-sm text-[#6B6056]">
            One of these four greets each guest randomly right after they claim their reward pass.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {PREVIEW_FRIENDS.map((kind) => (
              <div key={kind} className="tb-card overflow-hidden p-3 text-center">
                <RandomCuteFriend3D character={kind} className="h-[155px]" />
                <p className="mt-1 text-xs font-medium text-[#6B6056]">{FRIEND_LABEL[kind]}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

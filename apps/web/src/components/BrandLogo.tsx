import React from 'react';

interface BrandLogoProps {
  inverted?: boolean;
  size?: 'sm' | 'md';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ inverted = false, size = 'md' }) => {
  const iconSize = size === 'sm' ? 28 : 34;
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          fill={inverted ? '#FFFFFF' : '#090B0E'}
        />
        {/* Minimalist architectural "T" + return-loop mark */}
        <path
          d="M9.5 12H26.5M18 12V24.5"
          stroke={inverted ? '#090B0E' : '#FFFFFF'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M23.5 18.5C25.433 18.5 27 20.067 27 22C27 23.933 25.433 25.5 23.5 25.5H20.5"
          stroke="#10B981"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="11.5" cy="23.5" r="2.1" fill="#10B981" />
      </svg>
      <div className="leading-none">
        <span
          className={`font-display block font-extrabold tracking-tight ${
            size === 'sm' ? 'text-[15px]' : 'text-[17px]'
          } ${inverted ? 'text-white' : 'text-[#090B0E]'}`}
        >
          TableBack
        </span>
      </div>
    </div>
  );
};

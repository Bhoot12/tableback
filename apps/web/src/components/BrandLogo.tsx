import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  subtext?: string;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', subtext, inverted = false }) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 34;
  return (
    <div className="inline-flex select-none items-center gap-2.5">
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
          fill={inverted ? '#16382C' : '#0D241C'}
        />
        <rect
          x="3"
          y="3"
          width="30"
          height="30"
          rx="7.5"
          stroke={inverted ? '#F6F8F7' : '#D7DDD5'}
          strokeWidth="1"
          strokeOpacity="0.28"
        />
        <path
          d="M10.5 12.5H25.5M18 12.5V24"
          stroke="#F6F8F7"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M22.2 18.4C24.2 18.4 25.6 19.9 25.6 21.7C25.6 23.5 24.2 24.9 22.2 24.9H19.4"
          stroke="#DCE5DF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="11.8" cy="23.4" r="2.1" fill="#D94F2A" />
      </svg>
      <div className="leading-none">
        <span
          className={`block font-sans font-semibold tracking-tight ${
            inverted ? 'text-[#F6F8F7]' : 'text-[#0D241C]'
          } ${size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-[22px]' : 'text-[19px]'}`}
        >
          TableBack
        </span>
        {subtext && (
          <span
            className={`mt-0.5 block text-[11px] font-medium ${
              inverted ? 'text-[#CFE0D6]' : 'text-[#465850]'
            }`}
          >
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
};

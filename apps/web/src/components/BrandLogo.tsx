import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  subtext?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', subtext }) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 34;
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
          fill="#1F1A17"
        />
        <rect
          x="3"
          y="3"
          width="30"
          height="30"
          rx="7.5"
          stroke="#B58A42"
          strokeWidth="1"
          strokeOpacity="0.45"
        />
        <path
          d="M10 12.5H26M18 12.5V24"
          stroke="#FAF7F2"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M22.5 18.5C24.5 18.5 26 20 26 21.8C26 23.6 24.5 25 22.5 25H19.5"
          stroke="#B58A42"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="11.5" cy="23.5" r="1.9" fill="#B58A42" />
      </svg>
      <div className="leading-none">
        <span
          className={`font-display block font-semibold tracking-tight text-[#1F1A17] ${
            size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-[22px]' : 'text-[19px]'
          }`}
        >
          TableBack
        </span>
        {subtext && (
          <span className="mt-0.5 block text-[11px] font-medium text-[#6B6056]">
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
};

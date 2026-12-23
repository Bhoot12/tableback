import React, { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';

const INDIAN_CITIES = [
  'Ahmedabad',
  'Amritsar',
  'Bengaluru',
  'Bhopal',
  'Bhubaneswar',
  'Chandigarh',
  'Chennai',
  'Coimbatore',
  'Dehradun',
  'Delhi',
  'Faridabad',
  'Ghaziabad',
  'Goa',
  'Gurugram',
  'Guwahati',
  'Hyderabad',
  'Indore',
  'Jaipur',
  'Jalandhar',
  'Jodhpur',
  'Kanpur',
  'Kochi',
  'Kolkata',
  'Lucknow',
  'Ludhiana',
  'Madurai',
  'Mangaluru',
  'Mumbai',
  'Mysuru',
  'Nagpur',
  'Nashik',
  'Navi Mumbai',
  'New Delhi',
  'Noida',
  'Patna',
  'Pondicherry',
  'Pune',
  'Raipur',
  'Ranchi',
  'Rishikesh',
  'Shimla',
  'Surat',
  'Thane',
  'Thiruvananthapuram',
  'Udaipur',
  'Vadodara',
  'Varanasi',
  'Visakhapatnam',
];

interface CityAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  ariaLabel?: string;
}

export const CityAutocompleteInput: React.FC<CityAutocompleteInputProps> = ({
  value,
  onChange,
  placeholder = 'e.g. Indiranagar, Bengaluru',
  required = false,
  className = '',
  ariaLabel = 'City or area',
}) => {
  const [focused, setFocused] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const trimmed = value.trim().toLowerCase();

  // Never show all cities on empty input; only show up to 5 matching cities once typing starts
  const suggestions =
    trimmed.length >= 1
      ? (() => {
          const starts = INDIAN_CITIES.filter((c) => c.toLowerCase().startsWith(trimmed));
          const includes = INDIAN_CITIES.filter(
            (c) => !c.toLowerCase().startsWith(trimmed) && c.toLowerCase().includes(trimmed)
          );
          const merged = [...starts, ...includes].slice(0, 5);
          // Hide dropdown if the only match is already typed verbatim
          if (merged.length === 1 && merged[0].toLowerCase() === trimmed) return [];
          return merged;
        })()
      : [];

  const showMenu = focused && suggestions.length > 0;

  useEffect(() => {
    setActiveIdx(0);
  }, [trimmed]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, []);

  const pick = (city: string) => {
    onChange(city);
    setFocused(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <input
        type="text"
        autoComplete="off"
        spellCheck={false}
        aria-label={ariaLabel}
        required={required}
        placeholder={placeholder}
        value={value}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setFocused(true);
        }}
        onKeyDown={(e) => {
          if (!showMenu) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((i) => Math.min(suggestions.length - 1, i + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((i) => Math.max(0, i - 1));
          } else if (e.key === 'Enter' && suggestions[activeIdx]) {
            e.preventDefault();
            pick(suggestions[activeIdx]);
          } else if (e.key === 'Escape') {
            setFocused(false);
          }
        }}
        className={`tb-input ${className}`}
      />

      {showMenu && (
        <div
          role="listbox"
          className="anim-dropdown-in absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white p-1.5 shadow-[0_18px_45px_-18px_rgba(31,26,23,0.32)]"
        >
          {suggestions.map((city, idx) => (
            <button
              key={city}
              type="button"
              role="option"
              aria-selected={idx === activeIdx}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(city);
              }}
              className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${
                idx === activeIdx
                  ? 'bg-[#F7F1E3] font-semibold text-[#1F1A17]'
                  : 'text-[#6B6056] hover:bg-[#FAF7F2] hover:text-[#1F1A17]'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B58A42]" strokeWidth={1.85} />
              <span>{city}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

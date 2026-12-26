import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface PremiumSelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface PremiumSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: PremiumSelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
  disabled?: boolean;
}

export const PremiumSelect: React.FC<PremiumSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  ariaLabel,
  size = 'md',
  className = '',
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; flipUp: boolean }>({
    top: 0,
    left: 0,
    width: 200,
    flipUp: false,
  });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedMenuHeight = Math.min(260, options.length * 42 + 16);
    const spaceBelow = window.innerHeight - rect.bottom - 10;
    const flipUp = spaceBelow < estimatedMenuHeight && rect.top > spaceBelow;
    const hasHints = options.some((o) => Boolean(o.hint));
    const width = Math.min(window.innerWidth - 20, Math.max(rect.width, hasHints ? 268 : 160));
    const left = Math.max(10, Math.min(rect.left, window.innerWidth - width - 10));
    setPos({
      top: flipUp ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      flipUp,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const idx = options.findIndex((o) => o.value === value);
    setActiveIdx(idx >= 0 ? idx : 0);
  }, [open, value, options.length]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScrollOrResize = (e: Event) => {
      // Allow scrolling inside the dropdown menu itself without closing it
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  const selectAt = (idx: number) => {
    const opt = options[idx];
    if (!opt) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectAt(activeIdx);
    }
  };

  const paddingClass = size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-3.5 py-2.5 text-[14px] rounded-xl';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 border bg-white text-left font-medium transition focus:outline-none ${paddingClass} ${
          open
            ? 'border-[#D94F2A] ring-[3px] ring-[#FDF0EB]'
            : 'border-[#D7DDD5] hover:border-[#0D241C]/40'
        } ${disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'} ${className}`}
      >
        <span className={`truncate ${selected ? 'text-[#0D241C]' : 'text-[#64746C]'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#465850] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#D94F2A]' : ''
          }`}
          strokeWidth={2}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            style={{
              position: 'fixed',
              top: pos.flipUp ? undefined : pos.top,
              bottom: pos.flipUp ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              width: pos.width,
              zIndex: 9999,
            }}
            className="anim-dropdown-in max-h-60 overflow-y-auto rounded-2xl border border-[#D7DDD5] bg-white p-1.5 shadow-[0_18px_45px_-18px_rgba(13,36,28,0.28)]"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = idx === activeIdx;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => selectAt(idx)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                    size === 'sm' ? 'text-xs' : 'text-[13.5px]'
                  } ${
                    isSelected
                      ? 'bg-[#FDF0EB] font-semibold text-[#0D241C]'
                      : isActive
                        ? 'bg-[#EEF1EC] text-[#0D241C]'
                        : 'text-[#465850] hover:bg-[#F6F8F7] hover:text-[#0D241C]'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{opt.label}</span>
                    {opt.hint && (
                      <span className="block truncate text-[11px] font-normal text-[#64746C]">
                        {opt.hint}
                      </span>
                    )}
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#D94F2A]" strokeWidth={2.25} />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface ScratchCardProps {
  code: string;
  offerTitle: string;
  accentColor?: string;
  alreadyRevealed?: boolean;
  onReveal?: () => void;
}

export const ScratchCard: React.FC<ScratchCardProps> = ({
  code,
  offerTitle,
  accentColor = '#B3612D',
  alreadyRevealed = false,
  onReveal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [revealed, setRevealed] = useState(alreadyRevealed);
  const isDrawing = useRef(false);
  const strokesRef = useRef(0);

  useEffect(() => {
    if (revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Crisp slate-emerald metallic foil gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#1F2937');
    grad.addColorStop(0.5, '#0D6E4E');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal shimmer lines
    ctx.strokeStyle = 'rgba(255,244,230,0.16)';
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }

    // Center prompt
    ctx.fillStyle = '#FFF8F0';
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Scratch here to reveal your code', w / 2, h / 2 - 8);
    ctx.font = '400 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(255,248,240,0.82)';
    ctx.fillText('Swipe finger or drag mouse', w / 2, h / 2 + 14);
  }, [revealed]);

  const scratchAt = (clientX: number, clientY: number) => {
    if (revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    strokesRef.current += 1;
    if (strokesRef.current >= 14) {
      setRevealed(true);
      onReveal?.();
    }
  };

  return (
    <div className="space-y-2.5">
      <div
        className="relative mx-auto overflow-hidden rounded-xl border border-dashed"
        style={{ borderColor: accentColor, height: 116 }}
      >
        {/* Revealed coupon layer */}
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#FBF7F2] px-4 text-center">
          <span className="text-[11px] font-medium text-muted">{offerTitle}</span>
          <span
            className="font-mono-num mt-1 text-3xl font-semibold tracking-[0.14em]"
            style={{ color: accentColor }}
          >
            {code}
          </span>
          <span className="mt-1 text-[11px] text-muted">Show this code at the billing counter</span>
        </div>

        {/* Scratch foil overlay */}
        {!revealed && (
          <canvas
            ref={canvasRef}
            width={340}
            height={116}
            className="absolute inset-0 h-full w-full cursor-pointer touch-none select-none"
            onPointerDown={(e) => {
              isDrawing.current = true;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (isDrawing.current) scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => (isDrawing.current = false)}
            onPointerLeave={() => (isDrawing.current = false)}
          />
        )}
      </div>

      {!revealed && (
        <button
          type="button"
          onClick={() => {
            setRevealed(true);
            onReveal?.();
          }}
          className="mx-auto flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-muted transition hover:border-copper hover:text-ink"
        >
          <Sparkles className="h-3.5 w-3.5 text-copper" strokeWidth={1.6} />
          Tap to reveal code
        </button>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Check, Copy, ArrowRight, RotateCcw } from 'lucide-react';

interface Step {
  id: string;
  title: string;
  detail: string;
  actionLabel?: string;
  onAction?: () => void;
  copyValue?: string;
}

interface SetupGuideProps {
  storageKey: string;
  heading: string;
  subtitle: string;
  steps: Step[];
}

export const SetupGuide: React.FC<SetupGuideProps> = ({ storageKey, heading, subtitle, steps }) => {
  const [doneIds, setDoneIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(doneIds));
    } catch {
      // ignore storage errors
    }
  }, [doneIds, storageKey]);

  const toggle = (id: string) => {
    setDoneIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const pct = steps.length > 0 ? Math.round((doneIds.length / steps.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">{heading}</h2>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-semibold text-ink tabular-nums">
              {doneIds.length} of {steps.length} complete
            </div>
            <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-linen">
              <div className="h-full rounded-full bg-pine transition-all duration-200" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {doneIds.length > 0 && (
            <button
              onClick={() => setDoneIds([])}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink"
              title="Reset checklist"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="tb-panel divide-y divide-border">
        {steps.map((step, idx) => {
          const done = doneIds.includes(step.id);
          return (
            <div
              key={step.id}
              className={`flex flex-col gap-3 px-5 py-4 transition sm:flex-row sm:items-start sm:justify-between ${
                done ? 'bg-canvas/60' : 'bg-surface'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => toggle(step.id)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                    done
                      ? 'border-pine bg-pine text-white'
                      : 'border-border bg-surface text-transparent hover:border-pine'
                  }`}
                  aria-label={`Mark step ${idx + 1} complete`}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                </button>
                <div>
                  <div className={`text-sm font-semibold ${done ? 'text-muted line-through' : 'text-ink'}`}>
                    {step.title}
                  </div>
                  <p className="mt-1 max-w-[65ch] text-[13px] leading-relaxed text-muted">{step.detail}</p>
                  {step.copyValue && (
                    <div className="mt-2 inline-flex max-w-full items-center gap-2 rounded-md border border-border bg-canvas px-2.5 py-1">
                      <code className="truncate font-mono text-[11px] text-ink">{step.copyValue}</code>
                      <button
                        type="button"
                        onClick={() => handleCopy(step.id, step.copyValue!)}
                        className="shrink-0 text-muted hover:text-pine"
                        aria-label="Copy value"
                      >
                        {copiedId === step.id ? (
                          <Check className="h-3.5 w-3.5 text-pine" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {step.actionLabel && step.onAction && (
                <button
                  type="button"
                  onClick={step.onAction}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:border-pine hover:text-pine sm:ml-4"
                >
                  {step.actionLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

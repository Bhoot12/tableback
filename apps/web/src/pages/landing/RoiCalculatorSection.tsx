import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator } from 'lucide-react';

export const RoiCalculatorSection: React.FC<{ onSignup: () => void }> = ({ onSignup }) => {
  const [dailyBills, setDailyBills] = useState(55);
  const [avgBillInr, setAvgBillInr] = useState(420);
  const [scanRatePct, setScanRatePct] = useState(32);

  const metrics = useMemo(() => {
    const monthlyBills = dailyBills * 30;
    const monthlyScans = Math.round((monthlyBills * scanRatePct) / 100);
    // Conservative 26% of scanned guests return for at least 1 additional visit via welcome pass, stamp card, or birthday nudge
    const extraRepeatVisits = Math.round(monthlyScans * 0.26);
    const monthlyRecoveredInr = extraRepeatVisits * avgBillInr;
    const suggestedPlanInr =
      monthlyScans <= 400 ? 500 : monthlyScans <= 900 ? 1000 : 2000;
    const suggestedPlanName =
      suggestedPlanInr === 500 ? 'Starter' : suggestedPlanInr === 1000 ? 'Growth' : 'Pro';
    const roiMultiple = Math.max(1, Math.round(monthlyRecoveredInr / suggestedPlanInr));
    // Aggregator commission saved vs winning the same repeat order through a 25% delivery platform
    const aggregatorSavingsMonthly = Math.round(monthlyRecoveredInr * 0.25);

    return {
      monthlyScans,
      extraRepeatVisits,
      monthlyRecoveredInr,
      suggestedPlanInr,
      suggestedPlanName,
      roiMultiple,
      aggregatorSavingsMonthly,
    };
  }, [dailyBills, avgBillInr, scanRatePct]);

  return (
    <section
      id="calculator"
      aria-labelledby="calculator-heading"
      className="relative scroll-mt-24 overflow-hidden border-y border-[#E6DFD3] bg-[#FAF7F2]"
    >
      {/* Subtle sunlit warm cafe linen backdrop */}
      <img
        src="/images/bg-warm-linen.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
      />

      <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left Narrative + Sliders */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6DFD3] bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#966F2F]">
              <Calculator className="h-3.5 w-3.5" strokeWidth={1.9} />
              Cafe repeat-visit calculator
            </div>
            <h2
              id="calculator-heading"
              className="font-display mt-4 text-3xl font-semibold tracking-tight text-[#1F1A17] sm:text-4xl"
            >
              Calculate what one extra visit per month adds to your register
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#6B6056]">
              Food delivery apps take 25% to 30% on every repeat order and keep the customer relationship. Move the sliders to match your daily cafe bills and see what owning your guest list pays back on a flat monthly TableBack plan.
            </p>

            <div className="tb-card mt-8 space-y-6 p-6 sm:p-7">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-bills" className="font-semibold text-[#1F1A17]">
                    Average bills per day
                  </label>
                  <span className="tabular-nums rounded-lg bg-[#F7F1E3] px-2.5 py-1 font-bold text-[#966F2F]">
                    {dailyBills} bills / day
                  </span>
                </div>
                <input
                  id="calc-bills"
                  type="range"
                  min={15}
                  max={250}
                  step={5}
                  value={dailyBills}
                  onChange={(e) => setDailyBills(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E6DFD3] accent-[#B58A42]"
                />
                <div className="mt-1.5 flex justify-between text-[11px] text-[#6B6056]">
                  <span>15 (cozy coffee bar)</span>
                  <span>100 (busy neighborhood cafe)</span>
                  <span>250 (high-volume QSR)</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-ticket" className="font-semibold text-[#1F1A17]">
                    Average order value (INR)
                  </label>
                  <span className="tabular-nums rounded-lg bg-[#F7F1E3] px-2.5 py-1 font-bold text-[#966F2F]">
                    ₹{avgBillInr.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  id="calc-ticket"
                  type="range"
                  min={150}
                  max={1500}
                  step={25}
                  value={avgBillInr}
                  onChange={(e) => setAvgBillInr(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E6DFD3] accent-[#B58A42]"
                />
                <div className="mt-1.5 flex justify-between text-[11px] text-[#6B6056]">
                  <span>₹150 (chai &amp; snacks)</span>
                  <span>₹450 (coffee &amp; pastry)</span>
                  <span>₹1,500 (dine-in table)</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-scan" className="font-semibold text-[#1F1A17]">
                    Guests who scan your table QR standee
                  </label>
                  <span className="tabular-nums rounded-lg bg-[#F7F1E3] px-2.5 py-1 font-bold text-[#966F2F]">
                    {scanRatePct}% of tables
                  </span>
                </div>
                <input
                  id="calc-scan"
                  type="range"
                  min={15}
                  max={60}
                  step={1}
                  value={scanRatePct}
                  onChange={(e) => setScanRatePct(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E6DFD3] accent-[#B58A42]"
                />
                <div className="mt-1.5 flex justify-between text-[11px] text-[#6B6056]">
                  <span>15% conservative</span>
                  <span>35% typical with welcome offer</span>
                  <span>60% staff-prompted</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Output Panel */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#B58A42] bg-[#1F1A17] p-7 text-[#FAF7F2] shadow-[0_24px_60px_-24px_rgba(31,26,23,0.55)]">
              <p className="text-xs font-semibold text-[#E5C687]">
                Estimated monthly impact
              </p>
              <div className="mt-4">
                <p className="text-sm text-[#D8CEBF]">Recovered repeat-visit revenue</p>
                <p className="font-display tabular-nums mt-1 text-4xl font-semibold text-[#FAF7F2] sm:text-5xl">
                  ₹{metrics.monthlyRecoveredInr.toLocaleString('en-IN')}
                </p>
                <p className="mt-1.5 text-xs text-[#C4EDD9]">
                  Estimated {metrics.roiMultiple}&times; return on your ₹{metrics.suggestedPlanInr.toLocaleString('en-IN')}/mo {metrics.suggestedPlanName} plan
                </p>
              </div>

              <dl className="mt-6 space-y-3.5 border-t border-[#FAF7F2]/15 pt-5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#D8CEBF]">New guest profiles captured</dt>
                  <dd className="tabular-nums font-semibold text-[#FAF7F2]">
                    {metrics.monthlyScans.toLocaleString('en-IN')} / mo
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#D8CEBF]">Additional repeat visits (at 26% return)</dt>
                  <dd className="tabular-nums font-semibold text-[#FAF7F2]">
                    {metrics.extraRepeatVisits.toLocaleString('en-IN')} visits / mo
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#D8CEBF]">Commission saved vs 25% delivery apps</dt>
                  <dd className="tabular-nums font-semibold text-[#E5C687]">
                    ₹{metrics.aggregatorSavingsMonthly.toLocaleString('en-IN')} / mo
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#D8CEBF]">Recommended TableBack tier</dt>
                  <dd className="rounded-full bg-[#B58A42]/20 px-3 py-0.5 text-xs font-semibold text-[#E5C687]">
                    {metrics.suggestedPlanName} &middot; ₹{metrics.suggestedPlanInr.toLocaleString('en-IN')}/mo
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={onSignup}
                className="tb-btn-primary mt-7 inline-flex w-full items-center justify-center gap-2 py-3.5 text-sm"
              >
                Start capturing your regulars
                <ArrowRight className="h-4 w-4" strokeWidth={1.85} />
              </button>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-[#A99E92]">
                Projections use a conservative 26% repeat redemption benchmark across welcome passes, birthday invites, and 30-day win-back campaigns.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

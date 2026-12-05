import React, { useState } from 'react';
import {
  Target,
  TrendingUp,
  Calendar,
  Flame,
  ChevronRight,
  Award,
  CheckCircle2,
} from 'lucide-react';
import { AnnualGoalProgress } from '../../types/finance';
import { formatCurrency } from '../../utils/currency';
import { AnimatedNumber } from './AnimatedNumber';

interface AnnualGoalCardProps {
  progress: AnnualGoalProgress;
  compact?: boolean;
  onManageGoal?: () => void;
}

export const AnnualGoalCard: React.FC<AnnualGoalCardProps> = ({
  progress,
  compact = false,
  onManageGoal,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const clampedPercent = Math.min(100, Math.max(0, progress.completionPercent));

  const maxMonthBDT = Math.max(
    ...progress.monthlyBreakdown.map((m) => m.totalBDT),
    progress.monthlyTargetBDT,
    10000
  );

  return (
    <div className="relative overflow-hidden p-6 rounded-3xl bg-gradient-to-br from-[#061018] via-[#0B2231] to-[#071620] border border-sky-300/20 text-white shadow-2xl animate-card-rise">
      {/* Top Accent Beam & Subtle Ambient Radial Highlight */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-teal-400 to-emerald-400" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-teal-400/10 blur-3xl"
      />

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 shadow-inner">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                {progress.year} Annual Income Goal — 1+ Crore BDT
              </h3>
              <span className="text-[11px] font-semibold text-amber-300/90">
                · Realized Income Only
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Salary + Realized Trading Net P&amp;L + Business/Online/Other Income. Excludes loans, transfers &amp; deposits.
            </p>
          </div>
        </div>

        {onManageGoal && (
          <button
            type="button"
            onClick={onManageGoal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all duration-200 hover:translate-x-0.5 self-start sm:self-center flex-shrink-0 whitespace-nowrap"
          >
            <span>Open Income Tracker</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Main Numbers & Animated Shimmer Progress Bar */}
      <div className="relative space-y-3 mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold text-emerald-400 block">
              Actual Eligible Income ({progress.year})
            </span>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="text-2xl sm:text-3xl font-black text-white tracking-tight tabular-nums">
                <AnimatedNumber value={progress.actualIncomeBDT} currency="BDT" />
              </span>
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                / {formatCurrency(progress.targetBDT, 'BDT')}
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right tabular-nums">
            <span className="text-2xl sm:text-3xl font-black text-emerald-400">
              {progress.completionPercent.toFixed(2)}%
            </span>
            <span className="text-[11px] text-slate-400 block">
              {progress.remainingBDT <= 0 ? (
                <span className="text-amber-300 font-bold inline-flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Goal Achieved!
                </span>
              ) : (
                `${formatCurrency(progress.remainingBDT, 'BDT')} remaining`
              )}
            </span>
          </div>
        </div>

        {/* High-craft Shimmer Progress Track */}
        <div className="relative w-full h-4 rounded-full bg-slate-800/90 border border-slate-700/80 overflow-hidden p-0.5">
          <div
            style={{ width: `${Math.max(2, clampedPercent)}%` }}
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-all duration-700 ease-out relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-shimmer-sweep"
            />
          </div>
        </div>
      </div>

      {/* 6 Goal Metrics Strip (clean hairline cells, zero redundant nested heavy shadows) */}
      <div className="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-white/10 rounded-2xl bg-white/[0.04] border border-white/10 mb-5">
        <div className="p-3.5">
          <span className="text-[11px] font-medium text-slate-400 block">Annual Target</span>
          <span className="text-xs sm:text-sm font-bold text-white mt-0.5 block tabular-nums">
            {formatCurrency(progress.targetBDT, 'BDT', { compact: true })}
          </span>
        </div>

        <div className="p-3.5">
          <span className="text-[11px] font-medium text-slate-400 block">Actual Earned</span>
          <span className="text-xs sm:text-sm font-bold text-emerald-400 mt-0.5 block tabular-nums">
            {formatCurrency(progress.actualIncomeBDT, 'BDT', { compact: true })}
          </span>
        </div>

        <div className="p-3.5">
          <span className="text-[11px] font-medium text-slate-400 block">Remaining Target</span>
          <span className="text-xs sm:text-sm font-bold text-amber-300 mt-0.5 block tabular-nums">
            {formatCurrency(progress.remainingBDT, 'BDT', { compact: true })}
          </span>
        </div>

        <div className="p-3.5">
          <span className="text-[11px] font-medium text-slate-400 block">Monthly Target</span>
          <span className="text-xs sm:text-sm font-bold text-cyan-300 mt-0.5 block tabular-nums">
            {formatCurrency(progress.monthlyTargetBDT, 'BDT', { compact: true })}
          </span>
        </div>

        <div className="p-3.5">
          <span className="text-[11px] font-medium text-slate-400 block">Daily Avg Target</span>
          <span className="text-xs sm:text-sm font-bold text-slate-200 mt-0.5 block tabular-nums">
            {formatCurrency(progress.dailyAverageTargetBDT, 'BDT', { compact: true })}
          </span>
        </div>

        <div className="p-3.5 bg-emerald-500/10 rounded-b-2xl sm:rounded-b-none sm:rounded-r-2xl">
          <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
            <Flame className="w-3 h-3" /> Required Pace
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-emerald-300 mt-0.5 block tabular-nums">
            {formatCurrency(progress.requiredDailyAverageBDT, 'BDT', { compact: true })}/day
          </span>
        </div>
      </div>

      {/* Source Breakdown Strip */}
      <div className="relative flex flex-wrap items-center gap-4 text-[11px] text-slate-300 mb-4 px-1">
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <span className="w-2 h-2 rounded-sm bg-emerald-400" />
          Job Salary:{' '}
          <strong className="text-white">
            {formatCurrency(progress.salaryContributionBDT, 'BDT', { compact: true })}
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <span className="w-2 h-2 rounded-sm bg-cyan-400" />
          Trading Realized Net:{' '}
          <strong className="text-white">
            {formatCurrency(progress.tradingNetContributionBDT, 'BDT', { compact: true })}
          </strong>
        </span>
        <span className="text-slate-600" aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <span className="w-2 h-2 rounded-sm bg-amber-400" />
          Business &amp; Other:{' '}
          <strong className="text-white">
            {formatCurrency(progress.otherIncomeContributionBDT, 'BDT', { compact: true })}
          </strong>
        </span>
        <span className="ml-auto text-slate-400 flex items-center gap-1.5 tabular-nums">
          <Calendar className="w-3.5 h-3.5" /> {progress.daysRemaining} days left in {progress.year}
        </span>
      </div>

      {/* Jan - Dec Monthly Progress Bar Chart */}
      {!compact && (
        <div className="relative pt-4 border-t border-white/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold tracking-wide text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              January – December Monthly Progress (BDT)
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              Monthly benchmark: {formatCurrency(progress.monthlyTargetBDT, 'BDT', { compact: true })}
            </span>
          </div>

          <div className="h-44 flex items-end gap-1.5 sm:gap-3 pt-8 pb-2 px-1">
            {progress.monthlyBreakdown.map((m, idx) => {
              const heightPct = m.totalBDT > 0 ? Math.max(6, (m.totalBDT / maxMonthBDT) * 100) : 3;
              const hitBenchmark = m.totalBDT >= progress.monthlyTargetBDT;

              return (
                <div
                  key={m.monthIndex}
                  onMouseEnter={() => setHoveredMonth(m.monthIndex)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  className="flex-1 h-full flex flex-col items-center justify-end relative group cursor-pointer"
                >
                  {hoveredMonth === m.monthIndex && (
                    <div className="absolute -top-16 z-30 bg-slate-950/95 border border-slate-700 p-2.5 rounded-xl text-[10px] shadow-2xl whitespace-nowrap animate-modal-pop tabular-nums">
                      <div className="font-bold text-white mb-1">{m.label} {progress.year}</div>
                      <div className="text-emerald-400">
                        Month: {formatCurrency(m.totalBDT, 'BDT', { compact: true })}
                      </div>
                      <div className="text-cyan-300">
                        YTD: {formatCurrency(m.cumulativeBDT, 'BDT', { compact: true })}
                      </div>
                    </div>
                  )}

                  <div className="w-full flex items-end justify-center h-full">
                    <div
                      style={{
                        height: `${Math.min(100, heightPct)}%`,
                        animationDelay: `${idx * 35}ms`,
                      }}
                      className={`w-full max-w-[26px] rounded-t-lg animate-bar-rise transition-transform duration-200 group-hover:scale-x-110 ${
                        m.totalBDT <= 0
                          ? 'bg-slate-800/80'
                          : hitBenchmark
                          ? 'bg-gradient-to-t from-emerald-500 to-amber-400 shadow-lg shadow-emerald-500/30'
                          : 'bg-gradient-to-t from-emerald-600 to-teal-400'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 mt-1.5">{m.label}</span>
                  {hitBenchmark && <CheckCircle2 className="w-3 h-3 text-amber-400 mt-0.5" />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

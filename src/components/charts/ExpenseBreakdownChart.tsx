import React, { useState, useEffect } from 'react';
import { formatCurrency } from '../../utils/currency';
import { CurrencyCode } from '../../types/finance';

interface ExpenseBreakdownProps {
  categorySpending: Record<string, number>;
  totalExpense: number;
  currency: CurrencyCode;
}

const CATEGORY_COLORS: Record<string, string> = {
  'FREE FIRE': '#F97316',
  'FOOD & MEALS': '#F59E0B',
  'TRADING EXPENSE': '#6366F1',
  'ONLINE SHOPPING': '#EC4899',
  'GIRLFRIEND (GF)': '#F43F5E',
  'MOBILE & INTERNET': '#8B5CF6',
  'CLAUDE SUBSCRIPTION': '#06B6D4',
  TRANSPORT: '#3B82F6',
  'SELF TREAT': '#A855F7',
  'FAMILY SUPPORT': '#10B981',
  ACCOMMODATION: '#14B8A6',
  MEDICAL: '#EF4444',
  'OTHER EXPENSES': '#94A3B8',
  Food: '#F59E0B',
  Transport: '#3B82F6',
  Accommodation: '#14B8A6',
  Shopping: '#EC4899',
  'Mobile & Internet': '#8B5CF6',
  'Family Support': '#10B981',
  Trading: '#6366F1',
  Medical: '#EF4444',
  Other: '#94A3B8',
};

const FALLBACK_PALETTE = [
  '#10B981',
  '#3B82F6',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#06B6D4',
  '#EF4444',
  '#84CC16',
];

export function getCategoryColor(category: string, index: number = 0): string {
  return CATEGORY_COLORS[category] || FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
}

export const ExpenseBreakdownChart: React.FC<ExpenseBreakdownProps> = ({
  categorySpending,
  totalExpense,
  currency,
}) => {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setIsMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const categories = Object.entries(categorySpending)
    .filter(([_, amount]) => amount > 0)
    .sort((a, b) => b[1] - a[1]);

  if (categories.length === 0 || totalExpense <= 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400 bg-slate-100/70 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800/80">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          No expense records for this period.
        </p>
        <span className="text-xs text-slate-500 mt-1">
          Add daily expenses to see your category breakdown.
        </span>
      </div>
    );
  }

  let cumulativeAngle = 0;
  const radius = 68;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  const slices = categories.map(([cat, amount], idx) => {
    const fraction = amount / totalExpense;
    const arcLen = fraction * circumference;
    const strokeDasharray = isMounted ? `${arcLen} ${circumference}` : `0 ${circumference}`;
    const strokeDashoffset = -cumulativeAngle * circumference;
    cumulativeAngle += fraction;
    const color = getCategoryColor(cat, idx);
    const percentage = Math.round(fraction * 100);

    return {
      cat,
      amount,
      percentage,
      strokeDasharray,
      strokeDashoffset,
      color,
    };
  });

  const activeCategory = hoveredCategory
    ? slices.find((s) => s.cat === hoveredCategory)
    : slices[0];

  return (
    <div className="flex flex-col lg:flex-row items-center gap-6">
      {/* SVG Donut with radial halo */}
      <div className="relative w-48 h-48 flex-shrink-0 flex items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute inset-4 rounded-full blur-2xl opacity-25 transition-colors duration-300"
          style={{ backgroundColor: activeCategory?.color || '#10B981' }}
        />
        <svg className="relative w-full h-full -rotate-90 transform" viewBox="0 0 180 180">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200/60 dark:text-slate-800/60"
          />
          {slices.map((slice, idx) => {
            const isHovered = hoveredCategory === slice.cat;
            return (
              <circle
                key={slice.cat}
                cx="90"
                cy="90"
                r={radius}
                fill="transparent"
                stroke={slice.color}
                strokeWidth={isHovered ? strokeWidth + 5 : strokeWidth}
                strokeDasharray={slice.strokeDasharray}
                strokeDashoffset={slice.strokeDashoffset}
                strokeLinecap="round"
                style={{
                  transition: `stroke-dasharray 650ms cubic-bezier(0.16, 1, 0.3, 1) ${idx * 45}ms, stroke-width 180ms ease, opacity 180ms ease`,
                  opacity: hoveredCategory && !isHovered ? 0.45 : 1,
                }}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredCategory(slice.cat)}
                onMouseLeave={() => setHoveredCategory(null)}
              />
            );
          })}
        </svg>

        {/* Center Text Info */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[10px] font-bold tracking-wide text-slate-400 truncate max-w-[104px]">
            {activeCategory?.cat || 'Total'}
          </span>
          <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5 tabular-nums">
            {formatCurrency(activeCategory?.amount || totalExpense, currency, { compact: true })}
          </span>
          <span className="text-[10px] font-bold text-emerald-500 mt-0.5 tabular-nums">
            {activeCategory?.percentage ? `${activeCategory.percentage}%` : '100%'}
          </span>
        </div>
      </div>

      {/* Category Legend List */}
      <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
        {slices.map((slice) => {
          const isHovered = hoveredCategory === slice.cat;
          return (
            <div
              key={slice.cat}
              onMouseEnter={() => setHoveredCategory(slice.cat)}
              onMouseLeave={() => setHoveredCategory(null)}
              className={`flex flex-col gap-1.5 p-2.5 rounded-xl transition-all duration-200 cursor-pointer border ${
                isHovered
                  ? 'bg-slate-100 dark:bg-slate-800/90 border-slate-300 dark:border-slate-700 shadow-xs -translate-y-0.5'
                  : 'bg-slate-50/70 dark:bg-slate-900/40 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                    {slice.cat}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums flex-shrink-0">
                  {formatCurrency(slice.amount, currency, { compact: true })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{
                      width: isMounted ? `${slice.percentage}%` : '0%',
                      backgroundColor: slice.color,
                      transition: 'width 600ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className="h-full rounded-full"
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-400 tabular-nums w-7 text-right">
                  {slice.percentage}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

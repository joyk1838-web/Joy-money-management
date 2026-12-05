import React, { useMemo, useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { convertCurrency, formatCurrency } from '../../utils/currency';
import { isEligibleRealizedIncome, isTrueExpense } from '../../utils/financeCalculations';

interface DayCell {
  date: string;
  label: string;
  income: number;
  expense: number;
  net: number;
  volume: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export const PerformanceMatrixCard: React.FC<{ onClick?: () => void }> = ({ onClick }) => {
  const { transactions, salaryRecords, tradingRecords, displayCurrency, exchangeRates } = useFinance();
  const [hoveredCell, setHoveredCell] = useState<DayCell | null>(null);

  const cells = useMemo<DayCell[]>(() => {
    const today = new Date();
    const days: DayCell[] = [];
    const dailyMap = new Map<string, { income: number; expense: number }>();

    const ensureDay = (d: string) => {
      if (!dailyMap.has(d)) dailyMap.set(d, { income: 0, expense: 0 });
      return dailyMap.get(d)!;
    };

    transactions.forEach((txn) => {
      const bucket = ensureDay(txn.date);
      const val = convertCurrency(txn.amount, txn.currency, displayCurrency, exchangeRates);
      if (isEligibleRealizedIncome(txn)) bucket.income += val;
      else if (isTrueExpense(txn)) bucket.expense += val;
    });

    salaryRecords.forEach((sal) => {
      if (!sal.paymentDate) return;
      const bucket = ensureDay(sal.paymentDate);
      bucket.income += convertCurrency(sal.totalAmount, sal.currency, displayCurrency, exchangeRates);
    });

    tradingRecords.forEach((tr) => {
      if (!tr.tradingDate) return;
      const bucket = ensureDay(tr.tradingDate);
      const net = convertCurrency(tr.netResult, tr.currency, displayCurrency, exchangeRates);
      if (net >= 0) bucket.income += net;
      else bucket.expense += Math.abs(net);
    });

    // Build 28-day matrix (4 rows x 7 cols) matching the visual dot-matrix heatmap
    const rawDays: { date: string; label: string; income: number; expense: number; volume: number }[] = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const data = dailyMap.get(iso) || { income: 0, expense: 0 };
      const volume = data.income + data.expense;
      rawDays.push({ date: iso, label, income: data.income, expense: data.expense, volume });
    }

    const maxVol = Math.max(...rawDays.map((r) => r.volume), 1);

    for (const r of rawDays) {
      const ratio = r.volume / maxVol;
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (r.volume > 0) {
        if (ratio >= 0.72) level = 4;
        else if (ratio >= 0.45) level = 3;
        else if (ratio >= 0.2) level = 2;
        else level = 1;
      }
      days.push({
        date: r.date,
        label: r.label,
        income: r.income,
        expense: r.expense,
        net: r.income - r.expense,
        volume: r.volume,
        level,
      });
    }

    return days;
  }, [transactions, salaryRecords, tradingRecords, displayCurrency, exchangeRates]);

  const dotStyle = (level: DayCell['level'], isNetNegative: boolean) => {
    if (level === 0) {
      return 'bg-white/10 border border-white/10 hover:border-sky-300/40';
    }
    if (isNetNegative) {
      if (level >= 3) return 'bg-sky-300/75 shadow-[0_0_12px_rgba(125,211,252,0.45)]';
      return 'bg-sky-400/35 border border-sky-300/25';
    }
    switch (level) {
      case 4:
        return 'bg-sky-200 shadow-[0_0_14px_rgba(186,230,253,0.75)]';
      case 3:
        return 'bg-sky-300/90 shadow-[0_0_10px_rgba(125,211,252,0.5)]';
      case 2:
        return 'bg-sky-400/55 border border-sky-300/35';
      case 1:
      default:
        return 'bg-sky-500/30 border border-sky-400/25';
    }
  };

  return (
    <div
      onClick={onClick}
      className="relative rounded-2xl bg-[#07111A]/85 border border-sky-200/15 p-4 backdrop-blur-xl shadow-2xl w-full max-w-[300px] cursor-pointer transition-all duration-200 hover:border-sky-300/35"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-slate-200 tracking-tight">
          Cashflow Performance
        </span>
        <span className="text-[10px] font-medium text-sky-300/80 tabular-nums">
          {hoveredCell ? hoveredCell.label : 'Last 28 days'}
        </span>
      </div>

      {/* 7x4 Dot Matrix */}
      <div className="grid grid-cols-7 gap-2.5 py-1">
        {cells.map((cell, idx) => (
          <div
            key={cell.date}
            onMouseEnter={(e) => {
              e.stopPropagation();
              setHoveredCell(cell);
            }}
            onMouseLeave={() => setHoveredCell(null)}
            style={{ animationDelay: `${idx * 14}ms` }}
            className={`w-6 h-6 rounded-full transition-all duration-150 hover:scale-125 ${dotStyle(
              cell.level,
              cell.net < 0
            )}`}
            title={`${cell.label}: +${formatCurrency(cell.income, displayCurrency, { compact: true })} / -${formatCurrency(cell.expense, displayCurrency, { compact: true })}`}
          />
        ))}
      </div>

      {/* Footer Info / Intensity Legend */}
      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
        {hoveredCell ? (
          <span className="text-sky-200 font-medium truncate">
            {hoveredCell.net >= 0 ? '+' : ''}
            {formatCurrency(hoveredCell.net, displayCurrency, { compact: true })} net
          </span>
        ) : (
          <span>Daily volume</span>
        )}
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          <span className="w-2 h-2 rounded-full bg-white/15" />
          <span className="w-2 h-2 rounded-full bg-sky-400/45" />
          <span className="w-2 h-2 rounded-full bg-sky-300/80" />
          <span className="w-2 h-2 rounded-full bg-sky-200 shadow-[0_0_6px_rgba(186,230,253,0.8)]" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Transaction, CurrencyCode } from '../../types/finance';
import { convertCurrency, formatCurrency } from '../../utils/currency';
import { useFinance } from '../../context/FinanceContext';
import { isEligibleRealizedIncome, isTrueExpense } from '../../utils/financeCalculations';

interface IncomeExpenseChartProps {
  transactions: Transaction[];
  currency: CurrencyCode;
}

export const IncomeExpenseChart: React.FC<IncomeExpenseChartProps> = ({ transactions, currency }) => {
  const { exchangeRates, salaryRecords, tradingRecords } = useFinance();
  const [timeframe, setTimeframe] = useState<'monthly' | 'weekly'>('monthly');

  const monthsData = React.useMemo(() => {
    const months: { label: string; yearMonth: string; income: number; expense: number }[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      months.push({ label, yearMonth, income: 0, expense: 0 });
    }

    transactions.forEach((txn) => {
      const txnYearMonth = txn.date.substring(0, 7);
      const match = months.find((m) => m.yearMonth === txnYearMonth);
      if (match) {
        const inDisplay = convertCurrency(txn.amount, txn.currency, currency, exchangeRates);
        if (isEligibleRealizedIncome(txn)) {
          match.income += inDisplay;
        } else if (isTrueExpense(txn)) {
          match.expense += inDisplay;
        }
      }
    });

    salaryRecords.forEach((sal) => {
      const ym = sal.salaryMonth || sal.paymentDate?.substring(0, 7);
      const match = months.find((m) => m.yearMonth === ym);
      if (match) {
        match.income += convertCurrency(sal.totalAmount, sal.currency, currency, exchangeRates);
      }
    });

    tradingRecords.forEach((tr) => {
      const ym = tr.tradingDate?.substring(0, 7);
      const match = months.find((m) => m.yearMonth === ym);
      if (match) {
        match.income += convertCurrency(tr.netResult, tr.currency, currency, exchangeRates);
      }
    });

    return months;
  }, [transactions, salaryRecords, tradingRecords, currency, exchangeRates]);

  const weeksData = React.useMemo(() => {
    const weeks: { label: string; income: number; expense: number }[] = [
      { label: 'Week 1', income: 0, expense: 0 },
      { label: 'Week 2', income: 0, expense: 0 },
      { label: 'Week 3', income: 0, expense: 0 },
      { label: 'Week 4', income: 0, expense: 0 },
    ];

    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    transactions.forEach((txn) => {
      if (txn.date.startsWith(currentMonthPrefix)) {
        const day = parseInt(txn.date.substring(8, 10), 10) || 1;
        const weekIndex = Math.min(3, Math.floor((day - 1) / 7));
        const inDisplay = convertCurrency(txn.amount, txn.currency, currency, exchangeRates);
        if (isEligibleRealizedIncome(txn)) {
          weeks[weekIndex].income += inDisplay;
        } else if (isTrueExpense(txn)) {
          weeks[weekIndex].expense += inDisplay;
        }
      }
    });

    salaryRecords.forEach((sal) => {
      const dateStr = sal.paymentDate || '';
      if (dateStr.startsWith(currentMonthPrefix)) {
        const day = parseInt(dateStr.substring(8, 10), 10) || 1;
        const weekIndex = Math.min(3, Math.floor((day - 1) / 7));
        weeks[weekIndex].income += convertCurrency(sal.totalAmount, sal.currency, currency, exchangeRates);
      }
    });

    tradingRecords.forEach((tr) => {
      const dateStr = tr.tradingDate || '';
      if (dateStr.startsWith(currentMonthPrefix)) {
        const day = parseInt(dateStr.substring(8, 10), 10) || 1;
        const weekIndex = Math.min(3, Math.floor((day - 1) / 7));
        weeks[weekIndex].income += convertCurrency(tr.netResult, tr.currency, currency, exchangeRates);
      }
    });

    return weeks;
  }, [transactions, salaryRecords, tradingRecords, currency, exchangeRates]);

  const activeData = timeframe === 'monthly' ? monthsData : weeksData;

  const maxVal = Math.max(
    ...activeData.map((d) => Math.max(d.income, d.expense)),
    1000
  );

  return (
    <div className="w-full">
      {/* Timeframe toggle & legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 shadow-xs shadow-emerald-500/40" />
            <span className="font-medium text-slate-700 dark:text-slate-300">Realized Income</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 shadow-xs shadow-rose-500/40" />
            <span className="font-medium text-slate-700 dark:text-slate-300">True Expense</span>
          </div>
        </div>

        <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTimeframe('monthly')}
            className={`px-3 py-1 rounded-lg transition-all duration-200 ${
              timeframe === 'monthly'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            6 Months
          </button>
          <button
            type="button"
            onClick={() => setTimeframe('weekly')}
            className={`px-3 py-1 rounded-lg transition-all duration-200 ${
              timeframe === 'weekly'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            This Month
          </button>
        </div>
      </div>

      {/* Bar Chart Container with subtle hairline horizontal grid */}
      <div className="relative h-56 w-full flex items-end gap-3 sm:gap-6 pt-8 pb-2 px-2 border-b border-slate-200 dark:border-slate-800">
        {/* Background reference lines */}
        <div aria-hidden="true" className="absolute inset-x-0 top-8 bottom-8 flex flex-col justify-between pointer-events-none">
          {[0, 1, 2, 3].map((line) => (
            <div key={line} className="w-full border-t border-dashed border-slate-200/70 dark:border-slate-800/70" />
          ))}
        </div>

        {activeData.map((item, idx) => {
          const incomeHeight = Math.max(4, (Math.max(0, item.income) / maxVal) * 100);
          const expenseHeight = Math.max(4, (item.expense / maxVal) * 100);
          const net = item.income - item.expense;

          return (
            <div
              key={`${timeframe}-${item.label}`}
              className="relative flex-1 flex flex-col items-center h-full justify-end group"
            >
              <div className="absolute -top-14 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 pointer-events-none transition-all duration-200 z-20 bg-slate-900 text-white dark:bg-slate-800 dark:border dark:border-slate-700 p-2.5 rounded-xl text-[11px] shadow-xl whitespace-nowrap tabular-nums">
                <div className="font-bold text-slate-100">{item.label}</div>
                <div className="text-emerald-400">In: {formatCurrency(item.income, currency, { compact: true })}</div>
                <div className="text-rose-400">Ex: {formatCurrency(item.expense, currency, { compact: true })}</div>
                <div className={net >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                  Net: {formatCurrency(net, currency, { compact: true, showSign: true })}
                </div>
              </div>

              <div className="w-full flex items-end justify-center gap-1.5 sm:gap-2 h-full relative z-10">
                <div
                  style={{
                    height: `${incomeHeight}%`,
                    animationDelay: `${idx * 55}ms`,
                  }}
                  className="w-1/2 max-w-[22px] bg-gradient-to-t from-emerald-600 via-emerald-500 to-teal-300 rounded-t-lg animate-bar-rise transition-transform duration-200 group-hover:scale-x-105 shadow-sm shadow-emerald-500/20"
                />
                <div
                  style={{
                    height: `${expenseHeight}%`,
                    animationDelay: `${idx * 55 + 30}ms`,
                  }}
                  className="w-1/2 max-w-[22px] bg-gradient-to-t from-rose-600 via-rose-500 to-pink-400 rounded-t-lg animate-bar-rise transition-transform duration-200 group-hover:scale-x-105 shadow-sm shadow-rose-500/20"
                />
              </div>

              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-2 text-center">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

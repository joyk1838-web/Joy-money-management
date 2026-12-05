import React from 'react';
import { CurrencyCode, LoanPayment, Payable, Receivable } from '../../types/finance';
import { convertCurrency, formatCurrency } from '../../utils/currency';
import { useFinance } from '../../context/FinanceContext';

interface LoanChartsProps {
  receivables: Receivable[];
  payables: Payable[];
  loanPayments: LoanPayment[];
  currency: CurrencyCode;
}

export const LoanCharts: React.FC<LoanChartsProps> = ({
  receivables,
  payables,
  loanPayments,
  currency,
}) => {
  const { exchangeRates } = useFinance();

  let totalGiven = 0;
  let totalRecReceived = 0;
  receivables.forEach((r) => {
    totalGiven += convertCurrency(r.amount, r.currency, currency, exchangeRates);
    totalRecReceived += convertCurrency(r.amountReceived, r.currency, currency, exchangeRates);
  });
  const recRemaining = Math.max(0, totalGiven - totalRecReceived);
  const recPercentage = totalGiven > 0 ? Math.round((totalRecReceived / totalGiven) * 100) : 0;

  let totalBorrowed = 0;
  let totalPayRepaid = 0;
  payables.forEach((p) => {
    totalBorrowed += convertCurrency(p.loanAmount, p.currency, currency, exchangeRates);
    totalPayRepaid += convertCurrency(p.amountRepaid, p.currency, currency, exchangeRates);
  });
  const payRemaining = Math.max(0, totalBorrowed - totalPayRepaid);
  const payPercentage = totalBorrowed > 0 ? Math.round((totalPayRepaid / totalBorrowed) * 100) : 0;

  const monthlyHistory = React.useMemo(() => {
    const months: { label: string; yearMonth: string; received: number; repaid: number }[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      months.push({ label, yearMonth, received: 0, repaid: 0 });
    }

    loanPayments.forEach((lp) => {
      const ym = lp.paymentDate.substring(0, 7);
      const match = months.find((m) => m.yearMonth === ym);
      if (match) {
        const inDisplay = convertCurrency(lp.amount, lp.currency, currency, exchangeRates);
        if (lp.type === 'receivable_payment') {
          match.received += inDisplay;
        } else {
          match.repaid += inDisplay;
        }
      }
    });

    return months;
  }, [loanPayments, currency, exchangeRates]);

  const maxPayment = Math.max(
    ...monthlyHistory.map((m) => Math.max(m.received, m.repaid)),
    500
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Money Given vs Money Received */}
        <div className="p-5 rounded-3xl surface-card surface-card-interactive space-y-3 animate-card-rise stagger-1">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-slate-400">
                Receivables Recovery
              </span>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Money Given vs Money Received
              </h4>
            </div>
            <span className="text-xs font-extrabold text-emerald-500 tabular-nums">
              {recPercentage}% Collected
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${recPercentage}%` }}
              className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-700 relative overflow-hidden"
            >
              <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer-sweep" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1 tabular-nums">
            <div>
              <span className="text-slate-400 text-[10px] font-semibold block">Received</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalRecReceived, currency)}
              </span>
            </div>
            <div className="text-center">
              <span className="text-slate-400 text-[10px] font-semibold block">Outstanding</span>
              <span className="font-bold text-amber-500">
                {formatCurrency(recRemaining, currency)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 text-[10px] font-semibold block">Total Given</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatCurrency(totalGiven, currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Loans Borrowed vs Loans Repaid */}
        <div className="p-5 rounded-3xl surface-card surface-card-interactive space-y-3 animate-card-rise stagger-2">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-slate-400">
                Payables Clearance
              </span>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Loans Borrowed vs Loans Repaid
              </h4>
            </div>
            <span className="text-xs font-extrabold text-indigo-500 tabular-nums">
              {payPercentage}% Repaid
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${payPercentage}%` }}
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-700 relative overflow-hidden"
            >
              <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer-sweep" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1 tabular-nums">
            <div>
              <span className="text-slate-400 text-[10px] font-semibold block">Repaid</span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {formatCurrency(totalPayRepaid, currency)}
              </span>
            </div>
            <div className="text-center">
              <span className="text-slate-400 text-[10px] font-semibold block">Remaining Debt</span>
              <span className="font-bold text-rose-500">
                {formatCurrency(payRemaining, currency)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 text-[10px] font-semibold block">Total Borrowed</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatCurrency(totalBorrowed, currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Loan Payment History Chart */}
      <div className="p-6 rounded-3xl surface-card space-y-4 animate-card-rise stagger-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
              Monthly Loan Cash Flow History
            </h4>
            <p className="text-xs text-slate-500">Collections received vs Loan repayments made</p>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              <span className="text-slate-700 dark:text-slate-300">Collections Received</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
              <span className="text-slate-700 dark:text-slate-300">Repayments Made</span>
            </div>
          </div>
        </div>

        <div className="relative h-48 w-full flex items-end gap-3 sm:gap-6 pt-6 pb-2 px-2 border-b border-slate-100 dark:border-slate-800">
          <div aria-hidden="true" className="absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between pointer-events-none">
            {[0, 1, 2].map((line) => (
              <div key={line} className="w-full border-t border-dashed border-slate-200/70 dark:border-slate-800/70" />
            ))}
          </div>

          {monthlyHistory.map((item, idx) => {
            const recH = Math.max(4, (item.received / maxPayment) * 100);
            const payH = Math.max(4, (item.repaid / maxPayment) * 100);

            return (
              <div key={idx} className="relative flex-1 flex flex-col items-center h-full justify-end group z-10">
                <div className="w-full flex items-end justify-center gap-1.5 sm:gap-2 h-full">
                  <div
                    style={{ height: `${recH}%`, animationDelay: `${idx * 55}ms` }}
                    className="w-1/2 max-w-[20px] bg-gradient-to-t from-emerald-600 to-teal-400 rounded-t-md animate-bar-rise hover:brightness-110 transition-transform duration-200 group-hover:scale-x-105"
                    title={`Received: ${formatCurrency(item.received, currency)}`}
                  />
                  <div
                    style={{ height: `${payH}%`, animationDelay: `${idx * 55 + 30}ms` }}
                    className="w-1/2 max-w-[20px] bg-gradient-to-t from-indigo-600 to-blue-400 rounded-t-md animate-bar-rise hover:brightness-110 transition-transform duration-200 group-hover:scale-x-105"
                    title={`Repaid: ${formatCurrency(item.repaid, currency)}`}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-400 mt-2 block">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

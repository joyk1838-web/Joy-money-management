import React, { useState, useMemo } from 'react';
import {
  FileBarChart2,
  Download,
  FileSpreadsheet,
  Calendar,
  TrendingUp,
  TrendingDown,
  Save,
  CheckCircle2,
  Target,
  HandCoins,
  Scale,
  Award,
  Activity,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/currency';
import { computeMonthlyReport } from '../../utils/financeCalculations';
import {
  exportReportToPDF,
  exportTransactionsToExcel,
  exportYearlyReportToExcel,
  exportYearlyReportToPDF,
} from '../../utils/exportUtils';
import { ExpenseBreakdownChart, getCategoryColor } from '../charts/ExpenseBreakdownChart';
import { IncomeExpenseChart } from '../charts/IncomeExpenseChart';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const ReportsView: React.FC = () => {
  const {
    profile,
    accounts,
    transactions,
    salaryRecords,
    tradingRecords,
    receivables,
    payables,
    loanPayments,
    monthlyReports,
    displayCurrency,
    exchangeRates,
    saveMonthlyReportSnapshot,
  } = useFinance();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth());
  const [reportMode, setReportMode] = useState<'monthly' | 'yearly'>('monthly');
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false);
  const [snapshotSavedMsg, setSnapshotSavedMsg] = useState(false);

  const report = useMemo(() => {
    return computeMonthlyReport({
      year: selectedYear,
      monthIndex: selectedMonth,
      accounts,
      transactions,
      salaryRecords,
      tradingRecords,
      receivables,
      payables,
      loanPayments,
      annualGoalTargetBDT: profile.annualGoalTargetBDT || 10000000,
      displayCurrency,
      exchangeRates,
    });
  }, [
    selectedYear,
    selectedMonth,
    accounts,
    transactions,
    salaryRecords,
    tradingRecords,
    receivables,
    payables,
    loanPayments,
    profile.annualGoalTargetBDT,
    displayCurrency,
    exchangeRates,
  ]);

  // Selected month category map for ExpenseBreakdownChart
  const selectedMonthCategoryMap = useMemo(() => {
    const map: Record<string, number> = {};
    report.categoryBreakdown.forEach((c) => {
      map[c.category] = c.amount;
    });
    return map;
  }, [report]);

  // Yearly totals
  const yearlyTotals = useMemo(() => {
    const totalIncome = report.yearlyMonthlyTrend.reduce((s, m) => s + m.income, 0);
    const totalExpense = report.yearlyMonthlyTrend.reduce((s, m) => s + m.expense, 0);
    const totalSalary = report.yearlyMonthlyTrend.reduce((s, m) => s + m.salary, 0);
    const totalTradingNet = report.yearlyMonthlyTrend.reduce((s, m) => s + m.tradingNet, 0);
    const totalLoanCollected = report.yearlyMonthlyTrend.reduce((s, m) => s + m.loanCollected, 0);
    const totalLoanRepaid = report.yearlyMonthlyTrend.reduce((s, m) => s + m.loanRepaid, 0);
    return {
      totalIncome,
      totalExpense,
      netSavings: totalIncome - totalExpense,
      totalSalary,
      totalTradingNet,
      totalLoanCollected,
      totalLoanRepaid,
    };
  }, [report]);

  const handleSaveSnapshot = async () => {
    setIsSavingSnapshot(true);
    try {
      await saveMonthlyReportSnapshot({
        monthKey: report.monthKey,
        year: report.year,
        month: report.monthIndex + 1,
        currency: displayCurrency,
        totalIncome: report.totalIncome,
        totalExpense: report.totalExpense,
        netSavings: report.netSavings,
        salaryIncome: report.salaryIncome,
        tradingNet: report.tradingNet,
        otherIncome: report.businessFreelanceIncome + report.otherIncome,
        openingBalance: report.openingBalance,
        closingBalance: report.closingBalance,
        totalReceivables: report.outstandingReceivables,
        totalPayables: report.outstandingPayables,
        annualGoalActualBDT: report.annualGoalProgress.actualIncomeBDT,
        annualGoalTargetBDT: report.annualGoalProgress.targetBDT,
        generatedAt: new Date().toISOString(),
      });
      setSnapshotSavedMsg(true);
      setTimeout(() => setSnapshotSavedMsg(false), 3000);
    } finally {
      setIsSavingSnapshot(false);
    }
  };

  const handleExportPDF = () => {
    if (reportMode === 'yearly') {
      exportYearlyReportToPDF(report, displayCurrency);
    } else {
      exportReportToPDF(
        report.filteredTransactions,
        displayCurrency,
        {
          totalIncome: report.totalIncome,
          totalExpense: report.totalExpense,
          netSavings: report.netSavings,
          periodLabel: report.monthLabel,
        },
        report
      );
    }
  };

  const handleExportExcel = () => {
    if (reportMode === 'yearly') {
      exportYearlyReportToExcel(report, displayCurrency);
    } else {
      exportTransactionsToExcel(
        report.filteredTransactions,
        displayCurrency,
        `Monthly_${report.monthKey}`
      );
    }
  };

  const availableYears = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 2 + i);
  const maxTrendVal = Math.max(
    ...report.yearlyMonthlyTrend.map((m) => Math.max(m.income, m.expense)),
    100
  );
  const maxLoanTrendVal = Math.max(
    ...report.yearlyMonthlyTrend.map((m) => Math.max(m.loanCollected, m.loanRepaid)),
    100
  );
  const maxIncomeSource = Math.max(
    report.salaryIncome,
    Math.max(0, report.tradingNet),
    report.businessFreelanceIncome,
    report.otherIncome,
    100
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-emerald-500/10 text-emerald-500">
              <FileBarChart2 className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
              Monthly &amp; Yearly Report Center
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Structured Sections A–F analytics, 6 visual charts, Cloud Snapshots, and PDF / Excel exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Month & Year Selector */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-emerald-500" />
            {reportMode === 'monthly' && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-transparent font-bold text-slate-900 dark:text-white focus:outline-none"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx} className="bg-white dark:bg-slate-900">
                    {m}
                  </option>
                ))}
              </select>
            )}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="bg-transparent font-bold text-slate-900 dark:text-white focus:outline-none"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr} className="bg-white dark:bg-slate-900">
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* Save Cloud Snapshot */}
          <button
            type="button"
            onClick={handleSaveSnapshot}
            disabled={isSavingSnapshot}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold transition-all disabled:opacity-50"
          >
            {snapshotSavedMsg ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Snapshot Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Snapshot</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/20 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/60 rounded-2xl w-fit border border-slate-200/80 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setReportMode('monthly')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            reportMode === 'monthly'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Monthly Financial Report ({report.monthLabel})
        </button>
        <button
          type="button"
          onClick={() => setReportMode('yearly')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            reportMode === 'yearly'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Yearly Jan–Dec Report ({selectedYear})
        </button>
      </div>

      {/* =========================================
          MONTHLY REPORT CENTER (SECTIONS A-F + 6 CHARTS)
      ========================================= */}
      {reportMode === 'monthly' ? (
        <div className="space-y-6">
          {/* SECTIONS A & B GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section A: Income Summary */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Section A — Income Summary
                </h3>
                <span className="text-xs font-black text-emerald-500">
                  {formatCurrency(report.totalIncome, displayCurrency)}
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500">Job Salary (Base + Bonus + Overtime)</span>
                  <span className="font-bold text-slate-900 dark:text-white font-mono">
                    {formatCurrency(report.salaryIncome, displayCurrency)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500">Trading Realized Profit (Gross)</span>
                  <span className="font-bold text-emerald-500 font-mono">
                    +{formatCurrency(report.tradingRealizedProfit, displayCurrency)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500">Trading Realized Loss &amp; Fees</span>
                  <span className="font-bold text-rose-500 font-mono">
                    -{formatCurrency(report.tradingRealizedLoss + report.tradingFees, displayCurrency)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Net Realized Trading Result
                  </span>
                  <span
                    className={`font-black font-mono ${
                      report.tradingNet >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {formatCurrency(report.tradingNet, displayCurrency, { showSign: true })}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500">Business / Freelancing / Commission</span>
                  <span className="font-bold text-slate-900 dark:text-white font-mono">
                    {formatCurrency(report.businessFreelanceIncome, displayCurrency)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-500">Other Eligible Realized Income</span>
                  <span className="font-bold text-slate-900 dark:text-white font-mono">
                    {formatCurrency(report.otherIncome, displayCurrency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Section B: Expense Summary */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Section B — Expense Summary
                </h3>
                <span className="text-xs font-black text-rose-500">
                  {formatCurrency(report.totalExpense, displayCurrency)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-rose-500/5 border border-rose-500/20">
                  <span className="text-[10px] font-bold text-rose-500 uppercase block">
                    Highest Spending Category
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5 truncate">
                    {report.highestExpenseCategory?.category || 'None'}
                  </span>
                  <span className="font-mono text-[11px] text-rose-500">
                    {report.highestExpenseCategory
                      ? formatCurrency(report.highestExpenseCategory.amount, displayCurrency)
                      : '-'}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
                  <span className="text-[10px] font-bold text-emerald-500 uppercase block">
                    Lowest Active Category
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5 truncate">
                    {report.lowestExpenseCategory?.category || 'None'}
                  </span>
                  <span className="font-mono text-[11px] text-emerald-500">
                    {report.lowestExpenseCategory
                      ? formatCurrency(report.lowestExpenseCategory.amount, displayCurrency)
                      : '-'}
                  </span>
                </div>
              </div>

              {report.categoryBreakdown.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No true expenses recorded in {report.monthLabel}.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                  {report.categoryBreakdown.map((item) => (
                    <div key={item.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {item.category}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(item.amount, displayCurrency)}{' '}
                          <span className="text-slate-400 font-normal">({item.percentage}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: getCategoryColor(item.category),
                          }}
                          className="h-full rounded-full"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* SECTIONS C & D GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section C: Financial & Cash Flow Summary */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <Scale className="w-4 h-4 text-indigo-500" />
                  Section C — Financial Summary
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    report.cashFlowStatus === 'Surplus'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : report.cashFlowStatus === 'Deficit'
                      ? 'bg-rose-500/10 text-rose-500'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  {report.cashFlowStatus}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Opening Balance</span>
                  <span className="font-black text-sm text-slate-900 dark:text-white mt-0.5 block">
                    {formatCurrency(report.openingBalance, displayCurrency)}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Monthly Inflow</span>
                  <span className="font-black text-sm text-emerald-500 mt-0.5 block">
                    +{formatCurrency(report.totalInflow, displayCurrency)}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Monthly Outflow</span>
                  <span className="font-black text-sm text-rose-500 mt-0.5 block">
                    -{formatCurrency(report.totalOutflow, displayCurrency)}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Net Savings</span>
                  <span
                    className={`font-black text-sm mt-0.5 block ${
                      report.netSavings >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {formatCurrency(report.netSavings, displayCurrency, { showSign: true })}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Closing Balance</span>
                  <span className="font-black text-sm text-indigo-500 mt-0.5 block">
                    {formatCurrency(report.closingBalance, displayCurrency)}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Savings Rate</span>
                  <span className="font-black text-sm text-slate-900 dark:text-white mt-0.5 block">
                    {report.savingsRate.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Section D: Loan Summary */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <HandCoins className="w-4 h-4 text-emerald-500" />
                  Section D — Loan &amp; Receivable Summary
                </h3>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500">New Money Lent ({report.monthLabel})</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(report.newMoneyLent, displayCurrency)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500">New Loans Borrowed ({report.monthLabel})</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(report.newLoansBorrowed, displayCurrency)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500">Collections Received From Borrowers</span>
                  <span className="font-mono font-bold text-emerald-500">
                    +{formatCurrency(report.collectionsReceived, displayCurrency)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500">Loan Principal Repaid / Interest &amp; Fees</span>
                  <span className="font-mono font-bold text-indigo-500">
                    {formatCurrency(report.loanPrincipalRepaid, displayCurrency)}{' '}
                    <span className="text-amber-500 text-[10px]">
                      (+{formatCurrency(report.loanInterestAndFeesPaid, displayCurrency)} fee/int)
                    </span>
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Total Outstanding Receivables vs Payables
                  </span>
                  <span className="font-mono font-black">
                    <span className="text-emerald-500">
                      {formatCurrency(report.outstandingReceivables, displayCurrency, { compact: true })}
                    </span>{' '}
                    /{' '}
                    <span className="text-rose-500">
                      {formatCurrency(report.outstandingPayables, displayCurrency, { compact: true })}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTIONS E & F GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section E: Annual Goal Progress */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/80 border border-emerald-500/30 text-white shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                  <Target className="w-4 h-4 text-emerald-400" />
                  Section E — {selectedYear} Annual 1+ Crore Goal (BDT)
                </h3>
                <span className="text-sm font-black text-emerald-400">
                  {report.annualGoalProgress.completionPercent.toFixed(2)}%
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
                <div
                  style={{
                    width: `${Math.min(100, report.annualGoalProgress.completionPercent)}%`,
                  }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-700"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] text-slate-400 block">This Month (BDT)</span>
                  <span className="font-bold text-emerald-400">
                    {formatCurrency(report.monthContributionBDT, 'BDT', { compact: true })}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] text-slate-400 block">YTD Realized</span>
                  <span className="font-bold text-white">
                    {formatCurrency(report.annualGoalProgress.actualIncomeBDT, 'BDT', { compact: true })}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] text-slate-400 block">Target (BDT)</span>
                  <span className="font-bold text-slate-300">
                    {formatCurrency(report.annualGoalProgress.targetBDT, 'BDT', { compact: true })}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] text-slate-400 block">Remaining</span>
                  <span className="font-bold text-amber-300">
                    {formatCurrency(report.annualGoalProgress.remainingBDT, 'BDT', { compact: true })}
                  </span>
                </div>
              </div>
            </div>

            {/* Section F: Performance Analysis */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  Section F — Performance Analysis
                </h3>
                <span className="text-[11px] text-slate-400">vs Previous Month</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Income Growth MoM</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    {report.incomeGrowthPercent !== null ? (
                      <>
                        {report.incomeGrowthPercent >= 0 ? (
                          <TrendingUp className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-rose-500" />
                        )}
                        <span
                          className={`text-base font-black ${
                            report.incomeGrowthPercent >= 0 ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {report.incomeGrowthPercent >= 0 ? '+' : ''}
                          {report.incomeGrowthPercent.toFixed(1)}%
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-slate-400">No prior month baseline</span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Expense Change MoM</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    {report.expenseGrowthPercent !== null ? (
                      <span
                        className={`text-base font-black ${
                          report.expenseGrowthPercent <= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {report.expenseGrowthPercent >= 0 ? '+' : ''}
                        {report.expenseGrowthPercent.toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-slate-400">No prior month baseline</span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Biggest Income Driver</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-1 truncate">
                    {report.biggestIncomeSource?.source || 'No realized income'}
                  </span>
                  {report.biggestIncomeSource && (
                    <span className="text-[10px] text-emerald-500 font-mono">
                      {formatCurrency(report.biggestIncomeSource.amount, displayCurrency)}
                    </span>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-[10px] text-slate-400 block">Prev Month Net Savings</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-1">
                    {formatCurrency(report.prevMonthSavings, displayCurrency, { showSign: true })}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Current: {formatCurrency(report.netSavings, displayCurrency, { compact: true })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 6 VISUAL CHARTS SECTION */}
          <div className="space-y-6">
            {/* Charts 1 & 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Chart 1 — {report.monthLabel} Expense Breakdown
                </h4>
                <ExpenseBreakdownChart
                  categorySpending={selectedMonthCategoryMap}
                  totalExpense={report.totalExpense}
                  currency={displayCurrency}
                />
              </div>

              <div className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Chart 2 — Recent 6-Month Cash Flow Trend
                </h4>
                <IncomeExpenseChart transactions={transactions} currency={displayCurrency} />
              </div>
            </div>

            {/* Charts 3 & 4 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart 3: Income Sources Composition */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Chart 3 — {report.monthLabel} Income Sources Split
                </h4>
                <div className="space-y-3 text-xs">
                  {[
                    { label: 'Job Salary', val: report.salaryIncome, color: 'bg-teal-500' },
                    { label: 'Trading Net P&L', val: Math.max(0, report.tradingNet), color: 'bg-cyan-500' },
                    { label: 'Business / Freelancing', val: report.businessFreelanceIncome, color: 'bg-indigo-500' },
                    { label: 'Other Realized Income', val: report.otherIncome, color: 'bg-emerald-500' },
                  ].map((src) => {
                    const pct = Math.round((src.val / maxIncomeSource) * 100);
                    return (
                      <div key={src.label} className="space-y-1">
                        <div className="flex justify-between">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {src.label}
                          </span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {formatCurrency(src.val, displayCurrency)}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${src.color}`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 4: Selected Year Monthly Income vs Expense Bars */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Chart 4 — {selectedYear} Jan–Dec Income vs Expenses
                </h4>
                <div className="h-44 flex items-end gap-1.5 pt-4 border-b border-slate-100 dark:border-slate-800 pb-2">
                  {report.yearlyMonthlyTrend.map((m) => {
                    const incH = Math.max(4, Math.round((m.income / maxTrendVal) * 130));
                    const expH = Math.max(4, Math.round((m.expense / maxTrendVal) * 130));
                    return (
                      <div key={m.monthKey} className="flex-1 flex flex-col items-center gap-1 group">
                        <div className="flex items-end gap-0.5 h-[135px]">
                          <div
                            style={{ height: `${incH}px` }}
                            className="w-2 sm:w-2.5 bg-emerald-500 rounded-t transition-all"
                            title={`${m.label} Income: ${formatCurrency(m.income, displayCurrency)}`}
                          />
                          <div
                            style={{ height: `${expH}px` }}
                            className="w-2 sm:w-2.5 bg-rose-500 rounded-t transition-all"
                            title={`${m.label} Expense: ${formatCurrency(m.expense, displayCurrency)}`}
                          />
                        </div>
                        <span className="text-[9px] font-bold text-slate-400">{m.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Charts 5 & 6 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart 5: Annual 1+ Crore BDT Cumulative Trajectory */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Chart 5 — {selectedYear} Cumulative Trajectory vs 1+ Crore BDT Target
                </h4>
                <div className="h-40 flex items-end gap-1.5 pt-4 border-b border-slate-100 dark:border-slate-800 pb-2">
                  {report.annualGoalProgress.monthlyBreakdown.map((g) => {
                    const barH = Math.max(
                      4,
                      Math.round((g.cumulativeBDT / report.annualGoalProgress.targetBDT) * 125)
                    );
                    return (
                      <div key={g.label} className="flex-1 flex flex-col items-center gap-1">
                        <div
                          style={{ height: `${Math.min(128, barH)}px` }}
                          className="w-full max-w-[20px] bg-gradient-to-t from-emerald-600 to-teal-400 rounded-t-md"
                          title={`${g.label} YTD: ${formatCurrency(g.cumulativeBDT, 'BDT')}`}
                        />
                        <span className="text-[9px] font-bold text-slate-400">{g.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 6: Loan Collections vs Loan Repayments */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Chart 6 — {selectedYear} Loan Collections vs Repayments
                </h4>
                <div className="h-40 flex items-end gap-1.5 pt-4 border-b border-slate-100 dark:border-slate-800 pb-2">
                  {report.yearlyMonthlyTrend.map((m) => {
                    const colH = Math.max(4, Math.round((m.loanCollected / maxLoanTrendVal) * 120));
                    const repH = Math.max(4, Math.round((m.loanRepaid / maxLoanTrendVal) * 120));
                    return (
                      <div key={m.monthKey} className="flex-1 flex flex-col items-center gap-1">
                        <div className="flex items-end gap-0.5 h-[125px]">
                          <div
                            style={{ height: `${colH}px` }}
                            className="w-2 sm:w-2.5 bg-teal-500 rounded-t"
                            title={`${m.label} Collected: ${formatCurrency(m.loanCollected, displayCurrency)}`}
                          />
                          <div
                            style={{ height: `${repH}px` }}
                            className="w-2 sm:w-2.5 bg-indigo-500 rounded-t"
                            title={`${m.label} Repaid: ${formatCurrency(m.loanRepaid, displayCurrency)}`}
                          />
                        </div>
                        <span className="text-[9px] font-bold text-slate-400">{m.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Saved Cloud Snapshots History */}
          {monthlyReports.length > 0 && (
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                Saved Cloud Report Snapshots ({monthlyReports.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {monthlyReports.slice(0, 6).map((snap) => (
                  <div
                    key={snap.id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">
                        {snap.monthKey}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Sav: {formatCurrency(snap.netSavings, snap.currency, { compact: true })}
                      </span>
                    </div>
                    <div className="text-right font-mono text-[11px]">
                      <span className="text-emerald-500 block">
                        +{formatCurrency(snap.totalIncome, snap.currency, { compact: true })}
                      </span>
                      <span className="text-rose-500 block">
                        -{formatCurrency(snap.totalExpense, snap.currency, { compact: true })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* =========================================
           YEARLY JAN-DEC REPORT VIEW
        ========================================= */
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 uppercase block">
                {selectedYear} Total Realized Income
              </span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
                {formatCurrency(yearlyTotals.totalIncome, displayCurrency)}
              </span>
            </div>
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 uppercase block">
                {selectedYear} Total Expenses
              </span>
              <span className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 block">
                {formatCurrency(yearlyTotals.totalExpense, displayCurrency)}
              </span>
            </div>
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 uppercase block">
                {selectedYear} Net Savings
              </span>
              <span
                className={`text-2xl font-black mt-1 block ${
                  yearlyTotals.netSavings >= 0 ? 'text-indigo-500' : 'text-rose-500'
                }`}
              >
                {formatCurrency(yearlyTotals.netSavings, displayCurrency, { showSign: true })}
              </span>
            </div>
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 uppercase block">
                1 Crore BDT Goal YTD
              </span>
              <span className="text-2xl font-black text-emerald-500 mt-1 block">
                {report.annualGoalProgress.completionPercent.toFixed(2)}%
              </span>
              <span className="text-[11px] text-slate-500">
                {formatCurrency(report.annualGoalProgress.actualIncomeBDT, 'BDT', { compact: true })} /{' '}
                {formatCurrency(report.annualGoalProgress.targetBDT, 'BDT', { compact: true })}
              </span>
            </div>
          </div>

          {/* 12-Month Breakdown Table */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider mb-4">
              {selectedYear} Monthly Performance Ledger (Jan – Dec)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-bold text-slate-400 uppercase">
                    <th className="py-3 px-3">Month</th>
                    <th className="py-3 px-3 text-right">Job Salary</th>
                    <th className="py-3 px-3 text-right">Trading Net</th>
                    <th className="py-3 px-3 text-right">Other Inc</th>
                    <th className="py-3 px-3 text-right">Total Income</th>
                    <th className="py-3 px-3 text-right">Expenses</th>
                    <th className="py-3 px-3 text-right">Net Savings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.yearlyMonthlyTrend.map((m) => (
                    <tr
                      key={m.monthKey}
                      onClick={() => {
                        setSelectedMonth(m.monthIndex);
                        setReportMode('monthly');
                      }}
                      className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                        {m.label} {selectedYear}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-300">
                        {formatCurrency(m.salary, displayCurrency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono ${
                          m.tradingNet >= 0 ? 'text-cyan-500' : 'text-rose-500'
                        }`}
                      >
                        {formatCurrency(m.tradingNet, displayCurrency, { showSign: true })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-300">
                        {formatCurrency(m.otherIncome, displayCurrency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-500">
                        {formatCurrency(m.income, displayCurrency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-500">
                        {formatCurrency(m.expense, displayCurrency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-black ${
                          m.savings >= 0 ? 'text-indigo-500' : 'text-rose-500'
                        }`}
                      >
                        {formatCurrency(m.savings, displayCurrency, { showSign: true })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

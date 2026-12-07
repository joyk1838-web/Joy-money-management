import React from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ArrowUpRight,
  ArrowDownLeft,
  AlertTriangle,
  PlusCircle,
  Activity,
  ChevronRight,
  RefreshCw,
  HandCoins,
  Sparkles,
  Briefcase,
  CandlestickChart,
  Layers,
  FileBarChart2,
  CheckCircle2,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/currency';
import { ExpenseBreakdownChart } from '../charts/ExpenseBreakdownChart';
import { IncomeExpenseChart } from '../charts/IncomeExpenseChart';
import { AnnualGoalCard } from '../common/AnnualGoalCard';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { BankLogo } from '../common/BankLogo';
import { PerformanceMatrixCard } from '../common/PerformanceMatrixCard';

interface DashboardViewProps {
  onOpenAddModal: (type?: 'income' | 'expense' | 'transfer', defaultCategory?: string) => void;
  onNavigateToTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenAddModal,
  onNavigateToTab,
}) => {
  const {
    summary,
    loanSummary,
    annualGoalProgress,
    displayCurrency,
    categorySpending,
    transactions,
    salaryRecords,
    tradingRecords,
    accounts,
    alerts,
    habits,
    habitLogs,
  } = useFinance();

  const todayDateObj = new Date();
  const todayKey = `${todayDateObj.getFullYear()}-${String(todayDateObj.getMonth() + 1).padStart(2, '0')}-${String(todayDateObj.getDate()).padStart(2, '0')}`;
  const activeHabitsList = habits.filter((h) => h.active !== false);
  const todayHabitCompletedIds = habitLogs[todayKey]?.completedIds || [];
  const todayHabitDoneCount = activeHabitsList.filter((h) => todayHabitCompletedIds.includes(h.id)).length;
  const todayHabitPercent =
    activeHabitsList.length > 0 ? Math.round((todayHabitDoneCount / activeHabitsList.length) * 100) : 0;

  const recentTransactions = transactions.slice(0, 6);
  const hasAnyRecords =
    transactions.length > 0 || salaryRecords.length > 0 || tradingRecords.length > 0;

  return (
    <div className="space-y-6">
      {/* Oceanic Editorial Wealth Hero Showcase */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#061018] via-[#0F2F42] to-[#071520] border border-sky-200/15 shadow-2xl text-white p-6 sm:p-8 lg:p-10 animate-card-rise">
        {/* Atmospheric Radial Glow Arcs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/3 w-[620px] h-[360px] rounded-full bg-sky-400/20 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 w-[420px] h-[260px] rounded-full bg-teal-400/15 blur-[80px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(125,211,252,0.12),transparent_55%)]"
        />

        {/* Top Editorial Line */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-sky-200/85">
            <span className="px-2 py-0.5 rounded-full bg-white text-slate-950 font-bold text-[10px] tracking-wide">
              LIVE
            </span>
            <span>Personal Wealth Intelligence</span>
            <span aria-hidden="true" className="text-sky-300/50">·</span>
            <span className="text-slate-300">MD JOY HOSSEN</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToTab('accounts')}
            className="text-xs font-medium text-sky-200/80 hover:text-white transition-colors tabular-nums"
          >
            {accounts.length} Active Accounts · {annualGoalProgress.year} Portfolio
          </button>
        </div>

        {/* Center Sweeping Display Headline */}
        <div className="relative max-w-3xl mb-8">
          <h2 className="font-display text-3xl sm:text-5xl lg:text-[3.5rem] font-normal tracking-tight leading-[1.06] text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-sky-200/85 text-balance">
            Smart Wealth Starts Here
          </h2>
        </div>

        {/* Middle & Bottom Split Grid (Circular Start Node + Dot Matrix | 3-Col Metrics + Editorial CTAs) */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          {/* Left Column: Circular Start Now Node + Dot-Matrix Performance Card */}
          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-end lg:items-start xl:items-end gap-5">
            <button
              type="button"
              onClick={() => onOpenAddModal('expense')}
              className="group relative flex-shrink-0 w-24 h-24 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/20 backdrop-blur-md flex flex-col items-center justify-center gap-1 transition-all duration-200 hover:scale-105 active:scale-95 shadow-lg shadow-sky-950/50"
              title="Record a new transaction"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-full border border-sky-200/10 group-hover:border-sky-300/25 transition-colors"
              />
              <PlusCircle className="w-4 h-4 text-sky-200 group-hover:rotate-90 transition-transform duration-300" />
              <span className="text-[11px] font-medium text-slate-100">Start Now</span>
            </button>

            <PerformanceMatrixCard onClick={() => onNavigateToTab('transactions')} />
          </div>

          {/* Right Column: Signature 3-Metric Strip + Copy + Dual Action Buttons */}
          <div className="lg:col-span-7 flex flex-col justify-end lg:pl-6 space-y-6">
            {/* 3-Column Hero Metrics with Hairline Dividers */}
            <div className="grid grid-cols-3 divide-x divide-white/15">
              <div
                onClick={() => onNavigateToTab('accounts')}
                className="pr-3 sm:pr-6 cursor-pointer group"
              >
                <div className="font-display text-xl sm:text-3xl lg:text-4xl font-light tracking-tight text-white tabular-nums group-hover:text-sky-200 transition-colors truncate">
                  <AnimatedNumber value={summary.totalBalance} currency={displayCurrency} compact />
                </div>
                <div className="text-[11px] sm:text-xs text-slate-300/80 mt-1">
                  Net Liquidity
                </div>
              </div>

              <div
                onClick={() => onNavigateToTab('income')}
                className="px-3 sm:px-6 cursor-pointer group"
              >
                <div className="font-display text-xl sm:text-3xl lg:text-4xl font-light tracking-tight text-white tabular-nums group-hover:text-sky-200 transition-colors truncate">
                  <AnimatedNumber value={summary.monthlyIncome} currency={displayCurrency} compact />
                </div>
                <div className="text-[11px] sm:text-xs text-slate-300/80 mt-1">
                  Monthly Income
                </div>
              </div>

              <div
                onClick={() => onNavigateToTab('income')}
                className="pl-3 sm:pl-6 cursor-pointer group"
              >
                <div className="font-display text-xl sm:text-3xl lg:text-4xl font-light tracking-tight text-white tabular-nums group-hover:text-emerald-300 transition-colors">
                  {annualGoalProgress.completionPercent.toFixed(1)}%
                </div>
                <div className="text-[11px] sm:text-xs text-slate-300/80 mt-1">
                  1 Crore Goal Pace
                </div>
              </div>
            </div>

            {/* Editorial Subtitle + Dual CTAs */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 border-t border-white/10">
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300/85 max-w-md">
                Automate daily cashflow, balance multi-currency wallets, track realized trading P&amp;L, and compound toward your 1+ Crore BDT annual goal.
              </p>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAddModal('expense')}
                  className="px-4 py-2.5 rounded-full bg-white text-slate-950 hover:bg-sky-100 text-xs font-bold shadow-lg shadow-black/30 hover:-translate-y-0.5 active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Quick Add</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateToTab('reports')}
                  className="px-4 py-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/15 backdrop-blur-md text-xs font-semibold hover:-translate-y-0.5 active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileBarChart2 className="w-3.5 h-3.5 text-sky-300" />
                  <span>View Reports</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Starting State Banner */}
      {!hasAnyRecords && (
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-card-rise">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                System Ready for MD JOY HOSSEN
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Set your bank & wallet balances, or record your first daily income, salary, trading result, or expense.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onNavigateToTab('accounts')}
              className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold transition-all border border-slate-200 dark:border-slate-700"
            >
              Set Account Balances
            </button>
            <button
              type="button"
              onClick={() => onOpenAddModal('expense')}
              className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Transaction</span>
            </button>
          </div>
        </div>
      )}

      {/* Budget Alerts Banner */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                alert.type === 'danger'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle
                  className={`w-4 h-4 flex-shrink-0 ${
                    alert.type === 'danger' ? 'text-rose-500' : 'text-amber-500'
                  }`}
                />
                <span className="text-xs font-semibold">
                  {alert.type === 'danger' ? 'Budget Exceeded!' : 'Budget Warning:'}{' '}
                  <span className="font-bold underline">{alert.category}</span> is at{' '}
                  <span className="font-bold">{alert.percent}%</span> of monthly limit (
                  {formatCurrency(alert.spent, displayCurrency, { compact: true })} /{' '}
                  {formatCurrency(alert.limit, displayCurrency, { compact: true })})
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToTab('budgets')}
                className="text-xs font-bold underline hover:opacity-80 flex-shrink-0 ml-2"
              >
                View Budgets
              </button>
            </div>
          ))}
        </div>
      )}

      {/* KPI TIER 1 (Cards 1 - 5): Liquidity, Today's Flow, Monthly Income & Expenses */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* 1. Total Available Balance */}
        <div className="relative overflow-hidden p-5 rounded-3xl bg-gradient-to-br from-[#061018] via-[#0D2738] to-[#071520] border border-sky-300/20 shadow-xl text-white col-span-1 sm:col-span-2 lg:col-span-1 surface-card-interactive animate-card-rise stagger-1">
          <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-sky-400/20 blur-2xl" />
          <div className="relative flex items-center justify-between text-sky-200/75 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Balance</span>
            <span className="p-2 rounded-xl bg-white/10 text-sky-300 ring-1 ring-white/10">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="relative text-2xl font-black tracking-tight text-white mt-1 tabular-nums">
            <AnimatedNumber value={summary.totalBalance} currency={displayCurrency} />
          </div>
          <p className="relative text-[11px] text-slate-300/80 mt-2">
            Across {accounts.length} active accounts
          </p>
        </div>

        {/* 2. Today's Income */}
        <div
          onClick={() => onNavigateToTab('transactions')}
          className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-2 hover:border-emerald-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Today&apos;s Income</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            <AnimatedNumber value={summary.todayIncome} currency={displayCurrency} />
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            Realized today
          </div>
        </div>

        {/* 3. Today's Expenses */}
        <div
          onClick={() => onNavigateToTab('transactions')}
          className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-3 hover:border-rose-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Today&apos;s Expenses</span>
            <span className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black tracking-tight text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
            <AnimatedNumber value={summary.todayExpense} currency={displayCurrency} />
          </div>
          <div className="text-[11px] text-slate-500 mt-2 tabular-nums">
            Net today:{' '}
            <span
              className={`font-bold ${
                summary.todayNetCashFlow >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {formatCurrency(summary.todayNetCashFlow, displayCurrency, { showSign: true, compact: true })}
            </span>
          </div>
        </div>

        {/* 4. Monthly Income */}
        <div
          onClick={() => onNavigateToTab('income')}
          className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-4 hover:border-emerald-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Monthly Income</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            <AnimatedNumber value={summary.monthlyIncome} currency={displayCurrency} />
          </div>
          <div className="text-[11px] text-slate-500 mt-2">Salary + Trading + Other</div>
        </div>

        {/* 5. Monthly Expenses */}
        <div
          onClick={() => onNavigateToTab('expenses')}
          className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-5 hover:border-rose-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Monthly Expenses</span>
            <span className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black tracking-tight text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
            <AnimatedNumber value={summary.monthlyExpense} currency={displayCurrency} />
          </div>
          <div className="text-[11px] text-slate-500 mt-2">True monthly outflow</div>
        </div>
      </div>

      {/* KPI TIER 2 (Cards 6 - 10): Net Savings, Trading P&L, Job Salary, Receivables, Payables */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* 6. Monthly Net Savings */}
        <div className="p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Net Savings</span>
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
              <PiggyBank className="w-4 h-4" />
            </span>
          </div>
          <div
            className={`text-2xl font-black tracking-tight mt-1 tabular-nums ${
              summary.netSavings >= 0
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            <AnimatedNumber value={summary.netSavings} currency={displayCurrency} showSign />
          </div>
          <div className="text-[11px] text-slate-500 mt-2 tabular-nums">
            Rate: {summary.savingsRatePercentage.toFixed(1)}% • Goals:{' '}
            {formatCurrency(summary.totalSavingsInGoals, displayCurrency, { compact: true })}
          </div>
        </div>

        {/* 7. Trading Profit / Loss */}
        <div
          onClick={() => onNavigateToTab('income')}
          className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-7 hover:border-cyan-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Trading P&amp;L</span>
            <span className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
              <CandlestickChart className="w-4 h-4" />
            </span>
          </div>
          <div
            className={`text-2xl font-black tracking-tight mt-1 tabular-nums ${
              summary.monthlyTradingProfitLoss >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            <AnimatedNumber value={summary.monthlyTradingProfitLoss} currency={displayCurrency} showSign />
          </div>
          <div className="text-[11px] text-slate-500 mt-2">This month realized P&amp;L</div>
        </div>

        {/* 8. Job Salary */}
        <div
          onClick={() => onNavigateToTab('income')}
          className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-8 hover:border-teal-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Job Salary</span>
            <span className="p-2 rounded-xl bg-teal-500/10 text-teal-500">
              <Briefcase className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black tracking-tight text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
            <AnimatedNumber value={summary.monthlySalaryIncome} currency={displayCurrency} />
          </div>
          <div className="text-[11px] text-slate-500 mt-2">Monthly payroll &amp; bonus</div>
        </div>

        {/* 9. Money I Will Receive */}
        <div
          onClick={() => onNavigateToTab('loans')}
          className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-9 hover:border-emerald-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">I Will Receive</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <HandCoins className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            <AnimatedNumber value={loanSummary.totalReceivables} currency={displayCurrency} />
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            {loanSummary.activeBorrowersCount} active borrower{loanSummary.activeBorrowersCount === 1 ? '' : 's'}
          </div>
        </div>

        {/* 10. Total Loan I Owe */}
        <div
          onClick={() => onNavigateToTab('loans')}
          className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive animate-card-rise stagger-10 hover:border-amber-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Loan I Owe</span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black tracking-tight text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            <AnimatedNumber value={loanSummary.totalPayables} currency={displayCurrency} />
          </div>
          <div className="text-[11px] text-slate-500 mt-2 tabular-nums">
            Net loan pos:{' '}
            <strong
              className={
                loanSummary.netLoanBalance >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }
            >
              {formatCurrency(loanSummary.netLoanBalance, displayCurrency, {
                showSign: true,
                compact: true,
              })}
            </strong>
          </div>
        </div>
      </div>

      {/* KPI TIER 3 (Card 11): Annual 1+ Crore BDT Income Goal Progress Tracker */}
      <AnnualGoalCard
        progress={annualGoalProgress}
        compact={true}
        onManageGoal={() => onNavigateToTab('income')}
      />

      {/* Quick Action Shortcuts */}
      <div className="flex flex-wrap items-center gap-2.5 p-4 rounded-3xl surface-card">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2">
          Quick Actions:
        </span>
        <button
          type="button"
          onClick={() => onOpenAddModal('expense')}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-rose-500 text-white font-semibold text-xs shadow-md shadow-rose-500/20 hover:bg-rose-600 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          Quick Add Expense
        </button>
        <button
          type="button"
          onClick={() => onOpenAddModal('income')}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-600 text-white font-semibold text-xs shadow-md shadow-emerald-500/20 hover:bg-emerald-500 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
        >
          <ArrowDownLeft className="w-3.5 h-3.5" />
          Quick Add Income
        </button>
        <button
          type="button"
          onClick={() => onOpenAddModal('transfer')}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-indigo-600 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 hover:bg-indigo-500 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Transfer Money
        </button>
        <button
          type="button"
          onClick={() => onNavigateToTab('income')}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-100/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:-translate-y-0.5 transition-all"
        >
          <Briefcase className="w-3.5 h-3.5 text-teal-500" />
          Salary &amp; Trading
        </button>
        <button
          type="button"
          onClick={() => onNavigateToTab('expenses')}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-100/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:-translate-y-0.5 transition-all"
        >
          <Layers className="w-3.5 h-3.5 text-amber-500" />
          Expense Categories
        </button>
        <button
          type="button"
          onClick={() => onNavigateToTab('loans')}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold text-xs hover:bg-emerald-500/20 hover:-translate-y-0.5 transition-all"
        >
          <HandCoins className="w-3.5 h-3.5" />
          Loan Center
        </button>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-3xl surface-card surface-card-interactive flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Expense Breakdown
              </h3>
              <p className="text-xs text-slate-500">Current month by category</p>
            </div>
            <span className="text-xs font-bold tabular-nums px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
              {formatCurrency(summary.monthlyExpense, displayCurrency, { compact: true })}
            </span>
          </div>

          <ExpenseBreakdownChart
            categorySpending={categorySpending}
            totalExpense={summary.monthlyExpense}
            currency={displayCurrency}
          />
        </div>

        <div className="lg:col-span-7 p-6 rounded-3xl surface-card surface-card-interactive flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Income vs Expense
              </h3>
              <p className="text-xs text-slate-500">Monthly cash flow and trends</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block">Net Flow</span>
              <span
                className={`text-sm font-extrabold tabular-nums ${
                  summary.netSavings >= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                <AnimatedNumber value={summary.netSavings} currency={displayCurrency} showSign />
              </span>
            </div>
          </div>

          <IncomeExpenseChart transactions={transactions} currency={displayCurrency} />
        </div>
      </div>

      {/* Monthly Financial Summary Strip */}
      <div className="p-6 rounded-3xl surface-card">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-500" />
          Monthly Financial Summary
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 dark:divide-slate-800/80 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/80">
          <div className="p-4">
            <span className="text-[11px] font-medium text-slate-400 block">Remaining Monthly Budget</span>
            <span className="text-base font-bold text-amber-500 tabular-nums mt-0.5 block">
              <AnimatedNumber value={summary.remainingMonthlyBudget} currency={displayCurrency} />
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5 tabular-nums">
              Of {formatCurrency(summary.monthlyBudget, displayCurrency, { compact: true })} limit
            </span>
          </div>

          <div className="p-4">
            <span className="text-[11px] font-medium text-slate-400 block">Weekly Cash Flow</span>
            <span
              className={`text-base font-bold tabular-nums mt-0.5 block ${
                summary.weeklyNetCashFlow >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              <AnimatedNumber value={summary.weeklyNetCashFlow} currency={displayCurrency} showSign />
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">Last 7 days net</span>
          </div>

          <div className="p-4">
            <span className="text-[11px] font-medium text-slate-400 block">Top Expense Category</span>
            <span className="text-base font-bold text-slate-800 dark:text-slate-100 truncate block mt-0.5">
              {summary.topSpendingCategory?.category || 'None'}
            </span>
            <span className="text-[10px] text-slate-500 tabular-nums mt-0.5 block">
              {summary.topSpendingCategory
                ? formatCurrency(summary.topSpendingCategory.amount, displayCurrency, { compact: true })
                : '-'}
            </span>
          </div>

          <div className="p-4">
            <span className="text-[11px] font-medium text-slate-400 block">Daily Average Spend</span>
            <span className="text-base font-bold text-slate-800 dark:text-slate-100 tabular-nums mt-0.5 block">
              <AnimatedNumber value={summary.dailyAverageExpense} currency={displayCurrency} />
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">This month pace</span>
          </div>
        </div>
      </div>

      {/* Daily Habit & Prayer Tracker Shortcut Card */}
      <div
        onClick={() => onNavigateToTab('habits')}
        className="cursor-pointer p-5 rounded-3xl surface-card surface-card-interactive border border-emerald-500/20 hover:border-emerald-400/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                দৈনিক হ্যাবিট ও ৫ ওয়াক্ত নামাজ ট্র্যাকার
              </h3>
              <span className="text-[11px] font-black tabular-nums px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                {todayHabitDoneCount}/{activeHabitsList.length}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              আজকের অগ্রগতি {todayHabitPercent}% · নামাজ, পানি পান এবং আত্মনিয়ন্ত্রণ চেকলিস্ট দেখতে ক্লিক করুন
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:w-56">
          <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-500"
              style={{ width: `${todayHabitPercent}%` }}
            />
          </div>
          <span className="text-xs font-bold text-emerald-500 flex items-center gap-0.5 flex-shrink-0">
            Open <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="p-6 rounded-3xl surface-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Recent Daily Transactions
            </h3>
            <p className="text-xs text-slate-500">Latest income and expense entries</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToTab('transactions')}
            className="text-xs font-semibold text-emerald-500 hover:text-emerald-400 flex items-center gap-1 transition-colors"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">
            No transactions yet. Click Quick Add to create your first entry!
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.map((txn) => {
              const matchedAcc = accounts.find((a) => a.id === txn.account || a.name === txn.account);

              return (
                <div
                  key={txn.id}
                  className="py-3.5 flex items-center justify-between gap-3 group hover:bg-slate-50/90 dark:hover:bg-slate-800/45 rounded-xl px-2.5 transition-all duration-150"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`p-2.5 rounded-2xl flex-shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                        txn.type === 'income'
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : txn.type === 'expense'
                          ? 'bg-rose-500/10 text-rose-500'
                          : 'bg-indigo-500/10 text-indigo-500'
                      }`}
                    >
                      {txn.type === 'income' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : txn.type === 'expense' ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {txn.category}
                        </span>
                        {matchedAcc && (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium hidden sm:inline-flex items-center gap-1.5">
                            <BankLogo
                              name={matchedAcc.name}
                              institution={matchedAcc.institution}
                              currency={matchedAcc.currency}
                              size="xs"
                            />
                            {matchedAcc.name}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {txn.description || txn.paymentMethod || 'No description'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span
                      className={`text-sm font-bold tabular-nums block ${
                        txn.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : txn.type === 'expense'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                    >
                      {txn.type === 'income' ? '+' : txn.type === 'expense' ? '-' : ''}
                      {formatCurrency(txn.amount, txn.currency)}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 tabular-nums">
                      {txn.date}
                      {txn.time ? ` • ${txn.time}` : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

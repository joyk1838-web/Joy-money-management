import React, { useState } from 'react';
import {
  PieChart,
  Plus,
  AlertTriangle,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  TrendingDown,
  Info,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Budget, CurrencyCode } from '../../types/finance';
import { convertCurrency, formatCurrency } from '../../utils/currency';

export const BudgetsView: React.FC = () => {
  const {
    budgets,
    categorySpending,
    allExpenseCategories,
    displayCurrency,
    exchangeRates,
    addBudget,
    updateBudget,
    deleteBudget,
  } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState<string>(allExpenseCategories[0] || 'FOOD & MEALS');
  const [monthlyLimit, setMonthlyLimit] = useState<string>('');
  const [currency, setCurrency] = useState<CurrencyCode>('MYR');

  const openCreateModal = () => {
    setEditingBudget(null);
    setCategory(allExpenseCategories[0] || 'FOOD & MEALS');
    setMonthlyLimit('');
    setCurrency(displayCurrency);
    setIsModalOpen(true);
  };

  const openEditModal = (b: Budget) => {
    setEditingBudget(b);
    setCategory(b.category);
    setMonthlyLimit(b.monthlyLimit.toString());
    setCurrency(b.currency);
    setIsModalOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitNum = parseFloat(monthlyLimit);
    if (isNaN(limitNum) || limitNum <= 0) return;

    if (editingBudget) {
      await updateBudget(editingBudget.id, {
        category,
        monthlyLimit: limitNum,
        currency,
      });
    } else {
      await addBudget({
        category,
        monthlyLimit: limitNum,
        currency,
      });
    }

    setIsModalOpen(false);
  };

  // Overall budget metrics
  let totalLimitInDisplay = 0;
  let totalSpentInBudgetedCategories = 0;

  budgets.forEach((b) => {
    const limitInDisplay = convertCurrency(b.monthlyLimit, b.currency, displayCurrency, exchangeRates);
    totalLimitInDisplay += limitInDisplay;
    const spent = categorySpending[b.category] || 0;
    totalSpentInBudgetedCategories += spent;
  });

  const overallPercent = totalLimitInDisplay > 0 ? (totalSpentInBudgetedCategories / totalLimitInDisplay) * 100 : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Monthly Category Budgets
          </h2>
          <p className="text-xs text-slate-500">
            Set spending guardrails with 80% threshold warnings and overflow alerts
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Set Category Budget</span>
        </button>
      </div>

      {/* Overview Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white border border-slate-700/60 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Budget Utilization
            </span>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black">
                {formatCurrency(totalSpentInBudgetedCategories, displayCurrency)}
              </span>
              <span className="text-sm font-semibold text-slate-400">
                / {formatCurrency(totalLimitInDisplay, displayCurrency)}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {totalLimitInDisplay - totalSpentInBudgetedCategories >= 0 ? (
                <span className="text-emerald-400 font-semibold">
                  {formatCurrency(totalLimitInDisplay - totalSpentInBudgetedCategories, displayCurrency)} remaining
                </span>
              ) : (
                <span className="text-rose-400 font-semibold">
                  Exceeded by {formatCurrency(Math.abs(totalLimitInDisplay - totalSpentInBudgetedCategories), displayCurrency)}
                </span>
              )}
            </p>
          </div>

          <div className="w-full md:w-64 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Overall Progress</span>
              <span className={`font-bold ${overallPercent >= 100 ? 'text-rose-400' : overallPercent >= 80 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {overallPercent.toFixed(1)}%
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                style={{ width: `${Math.min(100, overallPercent)}%` }}
                className={`h-full rounded-full transition-all duration-500 ${
                  overallPercent >= 100
                    ? 'bg-rose-500'
                    : overallPercent >= 80
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Budgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {budgets.map((bgt) => {
          const limitInDisplay = convertCurrency(bgt.monthlyLimit, bgt.currency, displayCurrency, exchangeRates);
          const spent = categorySpending[bgt.category] || 0;
          const ratio = limitInDisplay > 0 ? (spent / limitInDisplay) * 100 : 0;
          const isDanger = ratio >= 100;
          const isWarning = ratio >= 80 && ratio < 100;
          const remaining = limitInDisplay - spent;

          return (
            <div
              key={bgt.id}
              className={`p-6 rounded-3xl bg-white dark:bg-slate-900/90 border transition-all shadow-sm ${
                isDanger
                  ? 'border-rose-500/50 dark:border-rose-500/40'
                  : isWarning
                  ? 'border-amber-500/50 dark:border-amber-500/40'
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {bgt.category}
                  </h4>
                  {isDanger ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-500">
                      Over Budget!
                    </span>
                  ) : isWarning ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500">
                      80% Reached
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                      On Track
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(bgt)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBudget(bgt.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Progress & Numbers */}
              <div className="space-y-2 mt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-black text-slate-900 dark:text-white">
                    {formatCurrency(spent, displayCurrency)}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    of {formatCurrency(limitInDisplay, displayCurrency)}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, ratio)}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      isDanger ? 'bg-rose-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                </div>

                {/* Status subline */}
                <div className="flex items-center justify-between text-[11px] pt-1">
                  <span className="text-slate-500">
                    {remaining >= 0 ? `${formatCurrency(remaining, displayCurrency)} left` : `Exceeded by ${formatCurrency(Math.abs(remaining), displayCurrency)}`}
                  </span>
                  <span
                    className={`font-bold ${
                      isDanger ? 'text-rose-500' : isWarning ? 'text-amber-500' : 'text-emerald-500'
                    }`}
                  >
                    {Math.round(ratio)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Budget Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingBudget ? 'Edit Budget' : 'Add Category Budget'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-400 mb-1">Expense Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
                >
                  {allExpenseCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Monthly Limit</label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="e.g. 1500"
                    value={monthlyLimit}
                    onChange={(e) => setMonthlyLimit(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-400 mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  >
                    <option value="MYR">MYR (RM)</option>
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20"
                >
                  Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

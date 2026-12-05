import React, { useState, useMemo } from 'react';
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  ArrowUpRight,
  PieChart,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { EXPENSE_CATEGORIES, Transaction } from '../../types/finance';
import { convertCurrency, formatCurrency } from '../../utils/currency';
import { ExpenseBreakdownChart, getCategoryColor } from '../charts/ExpenseBreakdownChart';
import { isTrueExpense } from '../../utils/financeCalculations';

interface ExpensesCategoriesViewProps {
  onOpenAddExpense: (defaultCategory?: string) => void;
  onEditTransaction: (txn: Transaction) => void;
}

export const ExpensesCategoriesView: React.FC<ExpensesCategoriesViewProps> = ({
  onOpenAddExpense,
  onEditTransaction,
}) => {
  const {
    allExpenseCategories,
    profile,
    transactions,
    budgets,
    categorySpending,
    summary,
    displayCurrency,
    exchangeRates,
    addCustomCategory,
    renameCustomCategory,
    deleteCustomCategory,
  } = useFinance();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  const customCats = profile.customExpenseCategories || [];

  const now = new Date();
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const monthlyExpenses = useMemo(
    () =>
      transactions.filter(
        (t) => t.date.startsWith(currentMonthPrefix) && isTrueExpense(t)
      ),
    [transactions, currentMonthPrefix]
  );

  const selectedHistory = useMemo(() => {
    if (!selectedCategory) return monthlyExpenses.slice(0, 20);
    return monthlyExpenses.filter((t) => t.category === selectedCategory);
  }, [monthlyExpenses, selectedCategory]);

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    await addCustomCategory('expense', newCategoryName.trim().toUpperCase());
    setNewCategoryName('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
            Expense Management &amp; Categories
          </h2>
          <p className="text-xs text-slate-500">
            13 core categories + custom categories, monthly spending totals, budget % utilization, and category history
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddExpense(selectedCategory || 'FOOD & MEALS')}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense{selectedCategory ? ` (${selectedCategory})` : ''}</span>
        </button>
      </div>

      {/* Top Chart + Custom Category Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <PieChart className="w-4 h-4 text-rose-500" />
                Monthly Category Distribution
              </h3>
              <p className="text-xs text-slate-500">
                Trading capital deposits &amp; transfers are automatically excluded from expenses
              </p>
            </div>
            <span className="text-sm font-black text-rose-600 dark:text-rose-400">
              {formatCurrency(summary.monthlyExpense, displayCurrency)}
            </span>
          </div>

          <ExpenseBreakdownChart
            categorySpending={categorySpending}
            totalExpense={summary.monthlyExpense}
            currency={displayCurrency}
          />
        </div>

        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Custom Expense Categories
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Add your own personal expense categories alongside the 13 default categories.
            </p>
            <form onSubmit={handleAddCustom} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. GYM & FITNESS"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white font-semibold"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                Add
              </button>
            </form>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 space-y-1">
            <div className="font-bold text-slate-700 dark:text-slate-200">
              Active Categories: {allExpenseCategories.length}
            </div>
            <div>Default: {EXPENSE_CATEGORIES.length} • Custom: {customCats.length}</div>
            <div>Click any category card below to filter transaction history.</div>
          </div>
        </div>
      </div>

      {/* 13+ Category Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {allExpenseCategories.map((cat, idx) => {
          const spent = categorySpending[cat] || 0;
          const sharePercent = summary.monthlyExpense > 0 ? (spent / summary.monthlyExpense) * 100 : 0;
          const budget = budgets.find((b) => b.category === cat);
          const budgetLimitDisplay = budget
            ? convertCurrency(budget.monthlyLimit, budget.currency, displayCurrency, exchangeRates)
            : 0;
          const budgetPct = budgetLimitDisplay > 0 ? (spent / budgetLimitDisplay) * 100 : 0;
          const txCount = monthlyExpenses.filter((t) => t.category === cat).length;
          const isCustom = customCats.includes(cat) && !(EXPENSE_CATEGORIES as readonly string[]).includes(cat);
          const isSelected = selectedCategory === cat;
          const color = getCategoryColor(cat, idx);

          return (
            <div
              key={cat}
              onClick={() => setSelectedCategory(isSelected ? null : cat)}
              className={`p-5 rounded-3xl bg-white dark:bg-slate-900/90 border transition-all cursor-pointer shadow-sm ${
                isSelected
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  {editingCat === cat ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 flex-1"
                    >
                      <input
                        type="text"
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        className="w-full px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-emerald-500 text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await renameCustomCategory('expense', cat, editingCatName.toUpperCase());
                          setEditingCat(null);
                        }}
                        className="p-1 text-emerald-500"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCat(null)}
                        className="p-1 text-slate-400"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {cat}
                    </h4>
                  )}
                </div>

                {isCustom && editingCat !== cat && (
                  <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(cat);
                        setEditingCatName(cat);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCustomCategory('expense', cat)}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <div className="text-xl font-black text-slate-900 dark:text-white">
                {formatCurrency(spent, displayCurrency)}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                <span>{txCount} txns this month</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {sharePercent.toFixed(1)}% of spend
                </span>
              </div>

              {/* Budget bar */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                {budgetLimitDisplay > 0 ? (
                  <>
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-400">
                        Budget: {formatCurrency(budgetLimitDisplay, displayCurrency, { compact: true })}
                      </span>
                      <span
                        className={`font-bold ${
                          budgetPct >= 100
                            ? 'text-rose-500'
                            : budgetPct >= 80
                            ? 'text-amber-500'
                            : 'text-emerald-500'
                        }`}
                      >
                        {Math.round(budgetPct)}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, budgetPct)}%` }}
                        className={`h-full rounded-full ${
                          budgetPct >= 100
                            ? 'bg-rose-500'
                            : budgetPct >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>No monthly budget set</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAddExpense(cat);
                      }}
                      className="text-rose-500 font-bold hover:underline"
                    >
                      + Log Expense
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Category Transaction History */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              {selectedCategory ? `${selectedCategory} — Monthly History` : 'This Month Expense History'}
            </h3>
            <p className="text-xs text-slate-500">
              {selectedHistory.length} expense records
            </p>
          </div>
          {selectedCategory && (
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className="text-xs font-bold text-emerald-500 hover:underline"
            >
              Show All Categories
            </button>
          )}
        </div>

        {selectedHistory.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            No expenses recorded {selectedCategory ? `in ${selectedCategory}` : ''} for this month yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {selectedHistory.map((txn) => (
              <div
                key={txn.id}
                onClick={() => onEditTransaction(txn)}
                className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 rounded-xl cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2 rounded-xl bg-rose-500/10 text-rose-500 flex-shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 dark:text-white block truncate">
                      {txn.category}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate block">
                      {txn.date} {txn.time || ''} • {txn.description || txn.notes || 'Expense'}
                    </span>
                  </div>
                </div>
                <span className="font-black text-rose-600 dark:text-rose-400 flex-shrink-0">
                  -{formatCurrency(txn.amount, txn.currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

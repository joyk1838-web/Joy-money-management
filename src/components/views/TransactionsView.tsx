import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Trash2,
  Edit2,
  X,
  Download,
  Image as ImageIcon,
  Calendar,
  Wallet,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Transaction, TransactionType } from '../../types/finance';
import { formatCurrency } from '../../utils/currency';
import { exportTransactionsToExcel } from '../../utils/exportUtils';
import { BankLogo } from '../common/BankLogo';

interface TransactionsViewProps {
  onOpenAddModal: (type?: TransactionType) => void;
  onEditTransaction: (txn: Transaction) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  onOpenAddModal,
  onEditTransaction,
}) => {
  const {
    transactions,
    accounts,
    summary,
    displayCurrency,
    allExpenseCategories,
    allIncomeCategories,
    deleteTransaction,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<'all' | 'income' | 'expense' | 'transfer'>('all');
  const [summaryWindow, setSummaryWindow] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'week' | 'month' | 'custom'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayStr = new Date().toISOString().split('T')[0];
  const weekAgoStr = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const monthPrefix = todayStr.slice(0, 7);

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((txn) => {
        if (activeTab !== 'all' && txn.type !== activeTab) return false;
        if (selectedCategory !== 'all' && txn.category !== selectedCategory) return false;
        if (selectedAccount !== 'all' && txn.account !== selectedAccount && txn.toAccount !== selectedAccount) {
          return false;
        }

        if (datePreset === 'today' && txn.date !== todayStr) return false;
        if (datePreset === 'week' && (txn.date < weekAgoStr || txn.date > todayStr)) return false;
        if (datePreset === 'month' && !txn.date.startsWith(monthPrefix)) return false;
        if (datePreset === 'custom') {
          if (fromDate && txn.date < fromDate) return false;
          if (toDate && txn.date > toDate) return false;
        }

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchDesc = txn.description?.toLowerCase().includes(q);
          const matchNotes = txn.notes?.toLowerCase().includes(q);
          const matchCat = txn.category.toLowerCase().includes(q);
          const matchId = txn.id.toLowerCase().includes(q);
          const matchMethod = txn.paymentMethod?.toLowerCase().includes(q);
          const matchAccount = accounts
            .find((a) => a.id === txn.account)
            ?.name.toLowerCase()
            .includes(q);

          if (!matchDesc && !matchNotes && !matchCat && !matchId && !matchMethod && !matchAccount) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const dtA = `${a.date} ${a.time || '00:00'}`;
        const dtB = `${b.date} ${b.time || '00:00'}`;
        if (sortBy === 'date-desc') return dtB.localeCompare(dtA);
        if (sortBy === 'date-asc') return dtA.localeCompare(dtB);
        if (sortBy === 'amount-desc') return b.amount - a.amount;
        if (sortBy === 'amount-asc') return a.amount - b.amount;
        return 0;
      });
  }, [
    transactions,
    activeTab,
    selectedCategory,
    selectedAccount,
    datePreset,
    fromDate,
    toDate,
    searchQuery,
    sortBy,
    accounts,
    todayStr,
    weekAgoStr,
    monthPrefix,
  ]);

  const allCategories = useMemo(() => {
    const set = new Set<string>([...allIncomeCategories, ...allExpenseCategories]);
    transactions.forEach((t) => set.add(t.category));
    return Array.from(set);
  }, [transactions, allIncomeCategories, allExpenseCategories]);

  const handleDelete = async (id: string) => {
    await deleteTransaction(id);
    setConfirmDeleteId(null);
  };

  const windowIncome =
    summaryWindow === 'daily'
      ? summary.todayIncome
      : summaryWindow === 'weekly'
      ? summary.weeklyIncome
      : summary.monthlyIncome;

  const windowExpense =
    summaryWindow === 'daily'
      ? summary.todayExpense
      : summaryWindow === 'weekly'
      ? summary.weeklyExpense
      : summary.monthlyExpense;

  const windowNet = windowIncome - windowExpense;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header & Quick Add Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
            Daily Income &amp; Expense Finance
          </h2>
          <p className="text-xs text-slate-500">
            Record every daily income and expense with timestamp, currency, account, and cash flow analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportTransactionsToExcel(filteredTransactions, displayCurrency, 'Daily_Finance')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAddModal('income')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Add Income</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAddModal('expense')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Add Expense</span>
          </button>
        </div>
      </div>

      {/* Daily / Weekly / Monthly Summary Strip */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Real-Time Cash Flow Summary
          </span>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
            {(['daily', 'weekly', 'monthly'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setSummaryWindow(w)}
                className={`px-3 py-1 rounded-lg capitalize transition-all ${
                  summaryWindow === w
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {w === 'daily' ? 'Daily (Today)' : w === 'weekly' ? 'Weekly (7 Days)' : 'Monthly'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
            <span className="text-[11px] font-bold uppercase text-slate-500 block">
              {summaryWindow === 'daily' ? 'Total Daily Income' : summaryWindow === 'weekly' ? 'Weekly Income' : 'Monthly Income'}
            </span>
            <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
              {formatCurrency(windowIncome, displayCurrency)}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20">
            <span className="text-[11px] font-bold uppercase text-slate-500 block">
              {summaryWindow === 'daily' ? 'Total Daily Expenses' : summaryWindow === 'weekly' ? 'Weekly Expenses' : 'Monthly Expenses'}
            </span>
            <span className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1 block">
              {formatCurrency(windowExpense, displayCurrency)}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-bold uppercase text-slate-500 block">
              {summaryWindow === 'daily' ? 'Daily Net Cash Flow' : summaryWindow === 'weekly' ? 'Weekly Net Cash Flow' : 'Monthly Net Cash Flow'}
            </span>
            <span
              className={`text-xl font-black mt-1 block ${
                windowNet >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(windowNet, displayCurrency, { showSign: true })}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-700">
            <span className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              Remaining Liquid Balance
            </span>
            <span className="text-xl font-black text-white mt-1 block">
              {formatCurrency(summary.totalBalance, displayCurrency)}
            </span>
          </div>
        </div>
      </div>

      {/* Type Tabs & Date Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/60 rounded-2xl w-fit border border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            All ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('income')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'income'
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-slate-500 hover:text-emerald-500'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            Income
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('expense')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'expense'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'text-slate-500 hover:text-rose-500'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            Expenses
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('transfer')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'transfer'
                ? 'bg-indigo-500 text-white shadow-sm'
                : 'text-slate-500 hover:text-indigo-500'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Transfers
          </button>
        </div>

        {/* Date Presets */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs font-bold">
          <Calendar className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1" />
          {[
            { id: 'all', label: 'All Dates' },
            { id: 'today', label: 'Today' },
            { id: 'week', label: '7 Days' },
            { id: 'month', label: 'This Month' },
            { id: 'custom', label: 'Custom' },
          ].map((dp) => (
            <button
              key={dp.id}
              type="button"
              onClick={() => setDatePreset(dp.id as any)}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                datePreset === dp.id
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {dp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Range Row */}
      {datePreset === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs">
          <div>
            <label className="block text-slate-400 font-medium mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 font-medium mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search description, notes, ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <option value="all">All Categories</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <option value="all">All Accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.currency})
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <option value="date-desc">Date &amp; Time (Newest First)</option>
            <option value="date-asc">Date &amp; Time (Oldest First)</option>
            <option value="amount-desc">Amount (Highest First)</option>
            <option value="amount-asc">Amount (Lowest First)</option>
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Date &amp; Time</th>
                <th className="py-3.5 px-4">Category, Description &amp; Notes</th>
                <th className="py-3.5 px-4">Account &amp; Method</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 text-center">Receipt</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No records matched your current filters. Use Quick Add Income or Quick Add Expense above!
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((txn) => {
                  const matchedAcc = accounts.find((a) => a.id === txn.account || a.name === txn.account);
                  const matchedToAcc = txn.toAccount
                    ? accounts.find((a) => a.id === txn.toAccount || a.name === txn.toAccount)
                    : null;

                  return (
                    <tr
                      key={txn.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[10px] font-semibold text-slate-400 block">
                          {txn.id}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-200 block">
                          {txn.date}
                        </span>
                        {txn.time && (
                          <span className="text-[10px] text-slate-400 font-mono">{txn.time}</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full flex-shrink-0 ${
                              txn.type === 'income'
                                ? 'bg-emerald-500'
                                : txn.type === 'expense'
                                ? 'bg-rose-500'
                                : 'bg-indigo-500'
                            }`}
                          />
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {txn.category}
                          </span>
                        </div>
                        {txn.description && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate max-w-xs mt-0.5">
                            {txn.description}
                          </p>
                        )}
                        {txn.notes && (
                          <p className="text-[10px] text-slate-400 italic truncate max-w-xs">
                            Note: {txn.notes}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                          <BankLogo
                            name={matchedAcc?.name || txn.account}
                            institution={matchedAcc?.institution}
                            currency={matchedAcc?.currency}
                            size="xs"
                          />
                          <span>
                            {matchedAcc ? matchedAcc.name : txn.account}
                            {matchedToAcc && ` → ${matchedToAcc.name}`}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block">
                          {txn.paymentMethod || 'Standard'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`font-black text-sm block ${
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
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {txn.receiptUrl ? (
                          <button
                            type="button"
                            onClick={() => setSelectedReceiptUrl(txn.receiptUrl!)}
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors"
                            title="View receipt"
                          >
                            <ImageIcon className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-700 text-xs">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(txn)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(txn.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt Image Lightbox Modal */}
      {selectedReceiptUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative max-w-xl w-full bg-white dark:bg-slate-900 rounded-3xl p-4 overflow-hidden border border-slate-700">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Receipt Attachment</h4>
              <button
                type="button"
                onClick={() => setSelectedReceiptUrl(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={selectedReceiptUrl}
              alt="Receipt"
              className="max-h-[70vh] w-full object-contain rounded-2xl"
            />
          </div>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Record</h3>
              <p className="text-xs text-slate-500 mt-1">
                Delete <span className="font-mono">{confirmDeleteId}</span>? This updates all live dashboards immediately.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold text-xs text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDeleteId)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 font-semibold text-xs text-white"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

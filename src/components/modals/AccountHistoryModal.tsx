import React, { useMemo, useState } from 'react';
import {
  X,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Briefcase,
  CandlestickChart,
  Download,
  History,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useFinance } from '../../context/FinanceContext';
import { Account, CurrencyCode } from '../../types/finance';
import { convertCurrency, formatCurrency } from '../../utils/currency';
import { BankLogo } from '../common/BankLogo';

interface AccountHistoryModalProps {
  account: Account | null;
  onClose: () => void;
}

interface UnifiedAccountEntry {
  id: string;
  date: string;
  time?: string;
  kind: 'income' | 'expense' | 'transfer_out' | 'transfer_in' | 'salary' | 'trading';
  title: string;
  subtitle: string;
  notes?: string;
  paymentMethod?: string;
  originalAmount: number;
  originalCurrency: CurrencyCode;
  accountImpact: number; // Positive or negative in account's native currency
}

export const AccountHistoryModal: React.FC<AccountHistoryModalProps> = ({
  account,
  onClose,
}) => {
  const {
    accounts,
    accountBalances,
    transactions,
    salaryRecords,
    tradingRecords,
    exchangeRates,
  } = useFinance();

  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'income' | 'expense' | 'transfer' | 'modules'>('all');

  const entries = useMemo<UnifiedAccountEntry[]>(() => {
    if (!account) return [];
    const list: UnifiedAccountEntry[] = [];

    const matchesAcc = (val?: string) =>
      Boolean(val && (val === account.id || val === account.name));

    // 1. Standard Transactions & Transfers
    transactions.forEach((txn) => {
      const isSource = matchesAcc(txn.account);
      const isDest = txn.type === 'transfer' && matchesAcc(txn.toAccount);

      if (isSource) {
        const converted = convertCurrency(txn.amount, txn.currency, account.currency, exchangeRates);
        if (txn.type === 'income') {
          list.push({
            id: txn.id,
            date: txn.date,
            time: txn.time,
            kind: 'income',
            title: txn.category,
            subtitle: txn.description || 'Income credited',
            notes: txn.notes,
            paymentMethod: txn.paymentMethod,
            originalAmount: txn.amount,
            originalCurrency: txn.currency,
            accountImpact: converted,
          });
        } else if (txn.type === 'expense') {
          list.push({
            id: txn.id,
            date: txn.date,
            time: txn.time,
            kind: 'expense',
            title: txn.category,
            subtitle: txn.description || 'Expense debited',
            notes: txn.notes,
            paymentMethod: txn.paymentMethod,
            originalAmount: txn.amount,
            originalCurrency: txn.currency,
            accountImpact: -converted,
          });
        } else if (txn.type === 'transfer') {
          const toAcc = accounts.find((a) => a.id === txn.toAccount || a.name === txn.toAccount);
          list.push({
            id: `${txn.id}-out`,
            date: txn.date,
            time: txn.time,
            kind: 'transfer_out',
            title: `Transfer → ${toAcc ? toAcc.name : txn.toAccount || 'Account'}`,
            subtitle: txn.description || 'Outgoing account transfer',
            notes: txn.notes,
            paymentMethod: txn.paymentMethod || 'Transfer',
            originalAmount: txn.amount,
            originalCurrency: txn.currency,
            accountImpact: -converted,
          });
        }
      }

      if (isDest && !isSource) {
        const fromAcc = accounts.find((a) => a.id === txn.account || a.name === txn.account);
        const converted = convertCurrency(txn.amount, txn.currency, account.currency, exchangeRates);
        list.push({
          id: `${txn.id}-in`,
          date: txn.date,
          time: txn.time,
          kind: 'transfer_in',
          title: `Transfer ← ${fromAcc ? fromAcc.name : txn.account}`,
          subtitle: txn.description || 'Incoming account transfer',
          notes: txn.notes,
          paymentMethod: txn.paymentMethod || 'Transfer',
          originalAmount: txn.amount,
          originalCurrency: txn.currency,
          accountImpact: converted,
        });
      }
    });

    // 2. Salary Credits linked to this account
    salaryRecords.forEach((sal) => {
      if (!matchesAcc(sal.accountId)) return;
      const converted = convertCurrency(sal.totalAmount, sal.currency, account.currency, exchangeRates);
      list.push({
        id: sal.id,
        date: sal.paymentDate || `${sal.salaryMonth}-01`,
        kind: 'salary',
        title: `Job Salary · ${sal.employer}`,
        subtitle: `Payroll ${sal.salaryMonth} (Base + Bonus/Allowances)`,
        notes: sal.notes,
        paymentMethod: 'Payroll Credit',
        originalAmount: sal.totalAmount,
        originalCurrency: sal.currency,
        accountImpact: converted,
      });
    });

    // 3. Trading Records linked to this account
    tradingRecords.forEach((tr) => {
      if (!matchesAcc(tr.accountId)) return;
      const netCashChange = (tr.deposits || 0) - (tr.withdrawals || 0) + (tr.netResult || 0);
      const converted = convertCurrency(netCashChange, tr.currency, account.currency, exchangeRates);
      list.push({
        id: tr.id,
        date: tr.tradingDate,
        kind: 'trading',
        title: `Trading · ${tr.platform}`,
        subtitle: `Net P&L: ${formatCurrency(tr.netResult, tr.currency, { showSign: true })} · Dep: ${formatCurrency(tr.deposits || 0, tr.currency)} · Wdr: ${formatCurrency(tr.withdrawals || 0, tr.currency)}`,
        notes: tr.notes,
        paymentMethod: 'Trading Ledger',
        originalAmount: netCashChange,
        originalCurrency: tr.currency,
        accountImpact: converted,
      });
    });

    return list.sort((a, b) => {
      const dtA = `${a.date} ${a.time || '00:00'}`;
      const dtB = `${b.date} ${b.time || '00:00'}`;
      return dtB.localeCompare(dtA);
    });
  }, [account, accounts, transactions, salaryRecords, tradingRecords, exchangeRates]);

  const filteredEntries = useMemo(() => {
    return entries.filter((item) => {
      if (kindFilter === 'income' && item.kind !== 'income' && item.kind !== 'salary') return false;
      if (kindFilter === 'expense' && item.kind !== 'expense') return false;
      if (kindFilter === 'transfer' && item.kind !== 'transfer_in' && item.kind !== 'transfer_out') {
        return false;
      }
      if (kindFilter === 'modules' && item.kind !== 'salary' && item.kind !== 'trading') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.notes?.toLowerCase().includes(q) ||
          item.paymentMethod?.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.date.includes(q)
        );
      }
      return true;
    });
  }, [entries, kindFilter, searchQuery]);

  if (!account) return null;

  const currentBalance = accountBalances[account.id] ?? account.initialBalance;

  const totalInflow = entries.reduce(
    (sum, item) => (item.accountImpact > 0 ? sum + item.accountImpact : sum),
    0
  );
  const totalOutflow = entries.reduce(
    (sum, item) => (item.accountImpact < 0 ? sum + Math.abs(item.accountImpact) : sum),
    0
  );

  const handleExportAccountHistory = () => {
    const rows = filteredEntries.map((e) => ({
      Date: e.date,
      Time: e.time || '',
      Type: e.kind.replace('_', ' ').toUpperCase(),
      Category_Or_Source: e.title,
      Description: e.subtitle,
      Payment_Method: e.paymentMethod || '',
      Notes: e.notes || '',
      Original_Amount: e.originalAmount,
      Original_Currency: e.originalCurrency,
      Account_Impact: Number(e.accountImpact.toFixed(2)),
      Account_Currency: account.currency,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Account History');
    XLSX.writeFile(wb, `${account.name.replace(/\s+/g, '_')}_History.xlsx`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#0B1722] border border-slate-200 dark:border-sky-200/15 rounded-3xl max-w-3xl w-full max-h-[88vh] shadow-2xl flex flex-col overflow-hidden animate-modal-pop"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#08121B]">
          <div className="flex items-center gap-3 min-w-0">
            <BankLogo
              name={account.name}
              institution={account.institution}
              currency={account.currency}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                  {account.name}
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-300 border border-sky-500/20">
                  {account.currency}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {account.institution || account.type}
                {account.accountNumber ? ` · ${account.accountNumber}` : ''} · Full Transaction History
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {filteredEntries.length > 0 && (
              <button
                type="button"
                onClick={handleExportAccountHistory}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                title="Export this account's history to Excel"
              >
                <Download className="w-3.5 h-3.5 text-emerald-500" />
                <span className="hidden sm:inline">Export</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Account Balance & Inflow/Outflow Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:px-6 bg-slate-50/40 dark:bg-[#091520] border-b border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Current Balance
            </span>
            <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
              {formatCurrency(currentBalance, account.currency)}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Initial Balance
            </span>
            <span className="text-sm sm:text-base font-bold text-slate-700 dark:text-slate-300 tabular-nums">
              {formatCurrency(account.initialBalance || 0, account.currency)}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Total Inflows
            </span>
            <span className="text-sm sm:text-base font-black text-emerald-500 tabular-nums">
              +{formatCurrency(totalInflow, account.currency)}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Total Outflows
            </span>
            <span className="text-sm sm:text-base font-black text-rose-500 tabular-nums">
              -{formatCurrency(totalOutflow, account.currency)}
            </span>
          </div>
        </div>

        {/* Search & Type Filter */}
        <div className="p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search category, description, notes, date..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/70 dark:border-slate-800">
            {[
              { id: 'all', label: `All (${entries.length})` },
              { id: 'income', label: 'Income' },
              { id: 'expense', label: 'Expense' },
              { id: 'transfer', label: 'Transfers' },
              { id: 'modules', label: 'Salary/Trade' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id as typeof kindFilter)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  kindFilter === tab.id
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Ledger List */}
        <div className="flex-1 overflow-y-auto p-4 sm:px-6">
          {filteredEntries.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 mx-auto flex items-center justify-center">
                <History className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No transactions found for {account.name}
              </p>
              <p className="text-xs text-slate-400">
                Any income, expense, transfer, salary, or trading entry linked to this account will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {filteredEntries.map((item) => {
                const isPositive = item.accountImpact >= 0;
                const iconBox =
                  item.kind === 'salary'
                    ? 'bg-teal-500/10 text-teal-500'
                    : item.kind === 'trading'
                    ? 'bg-cyan-500/10 text-cyan-500'
                    : item.kind === 'transfer_in' || item.kind === 'transfer_out'
                    ? 'bg-indigo-500/10 text-indigo-500'
                    : item.kind === 'income'
                    ? 'bg-emerald-500/10 text-emerald-500'
                    : 'bg-rose-500/10 text-rose-500';

                return (
                  <div
                    key={item.id}
                    className="py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 px-2.5 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`p-2.5 rounded-2xl flex-shrink-0 ${iconBox}`}>
                        {item.kind === 'salary' ? (
                          <Briefcase className="w-4 h-4" />
                        ) : item.kind === 'trading' ? (
                          <CandlestickChart className="w-4 h-4" />
                        ) : item.kind === 'transfer_in' || item.kind === 'transfer_out' ? (
                          <RefreshCw className="w-4 h-4" />
                        ) : item.kind === 'income' ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </span>
                          {item.paymentMethod && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                              {item.paymentMethod}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.subtitle}
                        </p>
                        {item.notes && (
                          <p className="text-[10px] text-slate-400 italic truncate">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span
                        className={`font-black text-sm tabular-nums block ${
                          item.kind === 'transfer_in' || item.kind === 'transfer_out'
                            ? 'text-indigo-500'
                            : isPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isPositive ? '+' : '-'}
                        {formatCurrency(Math.abs(item.accountImpact), account.currency)}
                      </span>
                      {item.originalCurrency !== account.currency && (
                        <span className="text-[10px] text-slate-400 block tabular-nums">
                          ({formatCurrency(item.originalAmount, item.originalCurrency)})
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 block mt-0.5 tabular-nums">
                        {item.date}
                        {item.time ? ` · ${item.time}` : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  Edit2,
  Trash2,
  Search,
  Wallet,
  ArrowLeftRight,
  Briefcase,
  HandCoins,
  Layers,
  X,
  Check,
  AlertTriangle,
  CheckSquare,
  RotateCcw,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  Account,
  AccountType,
  Budget,
  CurrencyCode,
  HabitCategory,
  HabitItem,
  Payable,
  Receivable,
  SalaryRecord,
  SavingsGoal,
  TradingRecord,
  Transaction,
} from '../../types/finance';
import { CURRENCY_SYMBOLS, formatCurrency } from '../../utils/currency';
import { BankLogo } from '../common/BankLogo';
import { PayableModal, ReceivableModal } from '../modals/LoanModals';

interface DataManagementCenterProps {
  onEditTransaction: (txn: Transaction) => void;
}

type ManagerTab = 'accounts' | 'transactions' | 'income' | 'loans' | 'planning' | 'habits';

export const DataManagementCenter: React.FC<DataManagementCenterProps> = ({
  onEditTransaction,
}) => {
  const {
    accounts,
    accountBalances,
    transactions,
    salaryRecords,
    tradingRecords,
    receivables,
    payables,
    loanPayments,
    budgets,
    goals,
    habits,
    profile,
    allExpenseCategories,
    displayCurrency,
    updateAccount,
    deleteAccount,
    deleteTransaction,
    updateSalaryRecord,
    deleteSalaryRecord,
    updateTradingRecord,
    deleteTradingRecord,
    deleteReceivable,
    deletePayable,
    deleteLoanPayment,
    updateBudget,
    deleteBudget,
    updateGoal,
    deleteGoal,
    updateHabit,
    deleteHabit,
    restoreDefaultHabits,
    renameCustomCategory,
    deleteCustomCategory,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<ManagerTab>('accounts');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{
    title: string;
    detail: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Account Edit Modal state
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('bank');
  const [accCurrency, setAccCurrency] = useState<CurrencyCode>('MYR');
  const [accInitialBalance, setAccInitialBalance] = useState('0');
  const [accInstitution, setAccInstitution] = useState('');
  const [accNumber, setAccNumber] = useState('');
  const [accColor, setAccColor] = useState('#3B82F6');

  // Salary Edit Modal state
  const [editingSalary, setEditingSalary] = useState<SalaryRecord | null>(null);
  const [salEmployer, setSalEmployer] = useState('');
  const [salMonth, setSalMonth] = useState('');
  const [salDate, setSalDate] = useState('');
  const [salBase, setSalBase] = useState('0');
  const [salBonus, setSalBonus] = useState('0');
  const [salOvertime, setSalOvertime] = useState('0');
  const [salAllowances, setSalAllowances] = useState('0');
  const [salCurrency, setSalCurrency] = useState<CurrencyCode>('MYR');
  const [salAccountId, setSalAccountId] = useState('');
  const [salNotes, setSalNotes] = useState('');

  // Trading Edit Modal state
  const [editingTrading, setEditingTrading] = useState<TradingRecord | null>(null);
  const [trPlatform, setTrPlatform] = useState('');
  const [trDate, setTrDate] = useState('');
  const [trStartBal, setTrStartBal] = useState('0');
  const [trEndBal, setTrEndBal] = useState('0');
  const [trDeposits, setTrDeposits] = useState('0');
  const [trWithdrawals, setTrWithdrawals] = useState('0');
  const [trProfit, setTrProfit] = useState('0');
  const [trLoss, setTrLoss] = useState('0');
  const [trFees, setTrFees] = useState('0');
  const [trCurrency, setTrCurrency] = useState<CurrencyCode>('USD');
  const [trAccountId, setTrAccountId] = useState('');
  const [trNotes, setTrNotes] = useState('');

  // Loan Edit Modal state
  const [editingRec, setEditingRec] = useState<Receivable | null>(null);
  const [editingPay, setEditingPay] = useState<Payable | null>(null);

  // Budget Edit Modal state
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [bgtCategory, setBgtCategory] = useState('');
  const [bgtLimit, setBgtLimit] = useState('');
  const [bgtCurrency, setBgtCurrency] = useState<CurrencyCode>('MYR');

  // Goal Edit Modal state
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');
  const [goalDate, setGoalDate] = useState('');
  const [goalCurrency, setGoalCurrency] = useState<CurrencyCode>('MYR');
  const [goalCategory, setGoalCategory] = useState('');
  const [goalColor, setGoalColor] = useState('#10B981');
  const [goalNotes, setGoalNotes] = useState('');

  // Custom Category inline rename state
  const [renamingCat, setRenamingCat] = useState<{
    kind: 'expense' | 'income';
    name: string;
    nextName: string;
  } | null>(null);

  // Habit Edit Modal state
  const [editingHabit, setEditingHabit] = useState<HabitItem | null>(null);
  const [habTitle, setHabTitle] = useState('');
  const [habSubtitle, setHabSubtitle] = useState('');
  const [habCategory, setHabCategory] = useState<HabitCategory>('custom');
  const [habOrder, setHabOrder] = useState('1');
  const [habActive, setHabActive] = useState(true);
  const [habTarget, setHabTarget] = useState('');
  const [habUnit, setHabUnit] = useState('');

  const customExpenseCats = profile.customExpenseCategories || [];
  const customIncomeCats = profile.customIncomeCategories || [];

  const q = searchQuery.trim().toLowerCase();

  const filteredTransactions = useMemo(() => {
    if (!q) return transactions;
    return transactions.filter((t) => {
      const accName = accounts.find((a) => a.id === t.account)?.name || '';
      return (
        t.category.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.notes?.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.date.includes(q) ||
        accName.toLowerCase().includes(q)
      );
    });
  }, [transactions, accounts, q]);

  const requestDelete = (title: string, detail: string, onConfirm: () => Promise<void>) => {
    setPendingDelete({ title, detail, onConfirm });
  };

  const executePendingDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await pendingDelete.onConfirm();
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  // Open Editors
  const openEditAccount = (acc: Account) => {
    setEditingAccount(acc);
    setAccName(acc.name);
    setAccType(acc.type);
    setAccCurrency(acc.currency);
    setAccInitialBalance(String(acc.initialBalance ?? 0));
    setAccInstitution(acc.institution || '');
    setAccNumber(acc.accountNumber || '');
    setAccColor(acc.color || '#3B82F6');
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || !accName.trim()) return;
    await updateAccount(editingAccount.id, {
      name: accName.trim(),
      type: accType,
      currency: accCurrency,
      initialBalance: parseFloat(accInitialBalance) || 0,
      institution: accInstitution.trim(),
      accountNumber: accNumber.trim(),
      color: accColor,
    });
    setEditingAccount(null);
  };

  const openEditSalary = (sal: SalaryRecord) => {
    setEditingSalary(sal);
    setSalEmployer(sal.employer);
    setSalMonth(sal.salaryMonth);
    setSalDate(sal.paymentDate);
    setSalBase(String(sal.baseSalary));
    setSalBonus(String(sal.bonus || 0));
    setSalOvertime(String(sal.overtime || 0));
    setSalAllowances(String(sal.allowances || 0));
    setSalCurrency(sal.currency);
    setSalAccountId(sal.accountId || accounts[0]?.id || '');
    setSalNotes(sal.notes || '');
  };

  const handleSaveSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSalary || !salEmployer.trim()) return;
    await updateSalaryRecord(editingSalary.id, {
      employer: salEmployer.trim(),
      salaryMonth: salMonth,
      paymentDate: salDate,
      baseSalary: parseFloat(salBase) || 0,
      bonus: parseFloat(salBonus) || 0,
      overtime: parseFloat(salOvertime) || 0,
      allowances: parseFloat(salAllowances) || 0,
      currency: salCurrency,
      accountId: salAccountId,
      notes: salNotes.trim(),
    });
    setEditingSalary(null);
  };

  const openEditTrading = (tr: TradingRecord) => {
    setEditingTrading(tr);
    setTrPlatform(tr.platform);
    setTrDate(tr.tradingDate);
    setTrStartBal(String(tr.startingBalance));
    setTrEndBal(String(tr.endingBalance));
    setTrDeposits(String(tr.deposits || 0));
    setTrWithdrawals(String(tr.withdrawals || 0));
    setTrProfit(String(tr.realizedProfit || 0));
    setTrLoss(String(tr.realizedLoss || 0));
    setTrFees(String(tr.tradingFees || 0));
    setTrCurrency(tr.currency);
    setTrAccountId(tr.accountId || '');
    setTrNotes(tr.notes || '');
  };

  const handleSaveTrading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrading || !trPlatform.trim()) return;
    await updateTradingRecord(editingTrading.id, {
      platform: trPlatform.trim(),
      tradingDate: trDate,
      startingBalance: parseFloat(trStartBal) || 0,
      endingBalance: parseFloat(trEndBal) || 0,
      deposits: parseFloat(trDeposits) || 0,
      withdrawals: parseFloat(trWithdrawals) || 0,
      realizedProfit: parseFloat(trProfit) || 0,
      realizedLoss: parseFloat(trLoss) || 0,
      tradingFees: parseFloat(trFees) || 0,
      currency: trCurrency,
      accountId: trAccountId,
      notes: trNotes.trim(),
    });
    setEditingTrading(null);
  };

  const openEditBudget = (b: Budget) => {
    setEditingBudget(b);
    setBgtCategory(b.category);
    setBgtLimit(String(b.monthlyLimit));
    setBgtCurrency(b.currency);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBudget) return;
    const limitNum = parseFloat(bgtLimit);
    if (isNaN(limitNum) || limitNum <= 0) return;
    await updateBudget(editingBudget.id, {
      category: bgtCategory,
      monthlyLimit: limitNum,
      currency: bgtCurrency,
    });
    setEditingBudget(null);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditingGoal(g);
    setGoalName(g.goalName);
    setGoalTarget(String(g.targetAmount));
    setGoalCurrent(String(g.currentSavings));
    setGoalDate(g.targetDate);
    setGoalCurrency(g.currency);
    setGoalCategory(g.category || 'Savings');
    setGoalColor(g.color || '#10B981');
    setGoalNotes(g.notes || '');
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGoal || !goalName.trim()) return;
    const targetNum = parseFloat(goalTarget);
    if (isNaN(targetNum) || targetNum <= 0) return;
    await updateGoal(editingGoal.id, {
      goalName: goalName.trim(),
      targetAmount: targetNum,
      currentSavings: parseFloat(goalCurrent) || 0,
      targetDate: goalDate,
      currency: goalCurrency,
      category: goalCategory.trim(),
      color: goalColor,
      notes: goalNotes.trim(),
    });
    setEditingGoal(null);
  };

  const openEditHabit = (h: HabitItem) => {
    setEditingHabit(h);
    setHabTitle(h.title);
    setHabSubtitle(h.subtitle || '');
    setHabCategory(h.category);
    setHabOrder(String(h.order ?? 1));
    setHabActive(h.active !== false);
    setHabTarget(h.targetCount !== undefined ? String(h.targetCount) : '');
    setHabUnit(h.unit || '');
  };

  const handleSaveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHabit || !habTitle.trim()) return;
    const parsedOrder = parseInt(habOrder, 10);
    const parsedTarget = parseInt(habTarget, 10);
    await updateHabit(editingHabit.id, {
      title: habTitle.trim(),
      subtitle: habSubtitle.trim() || undefined,
      category: habCategory,
      order: isNaN(parsedOrder) ? editingHabit.order : Math.max(0, parsedOrder),
      active: habActive,
      targetCount: !isNaN(parsedTarget) && parsedTarget > 0 ? parsedTarget : undefined,
      unit: habUnit.trim() || undefined,
    });
    setEditingHabit(null);
  };

  const tabs: { id: ManagerTab; label: string; count: number; icon: React.ReactNode }[] = [
    {
      id: 'accounts',
      label: 'Accounts',
      count: accounts.length,
      icon: <Wallet className="w-3.5 h-3.5 text-sky-500" />,
    },
    {
      id: 'transactions',
      label: 'Transactions',
      count: transactions.length,
      icon: <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-500" />,
    },
    {
      id: 'income',
      label: 'Salary & Trading',
      count: salaryRecords.length + tradingRecords.length,
      icon: <Briefcase className="w-3.5 h-3.5 text-cyan-500" />,
    },
    {
      id: 'loans',
      label: 'Loans & Payments',
      count: receivables.length + payables.length + loanPayments.length,
      icon: <HandCoins className="w-3.5 h-3.5 text-amber-500" />,
    },
    {
      id: 'planning',
      label: 'Budgets, Goals & Cats',
      count: budgets.length + goals.length + customExpenseCats.length + customIncomeCats.length,
      icon: <Layers className="w-3.5 h-3.5 text-indigo-500" />,
    },
    {
      id: 'habits',
      label: 'Habits',
      count: habits.length,
      icon: <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />,
    },
  ];

  return (
    <div className="p-6 rounded-3xl surface-card space-y-5 border border-amber-500/25">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 flex-shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Record Editing &amp; Deletion Center
            </h3>
            <p className="text-xs text-slate-500">
              All Edit &amp; Delete controls across your entire system are secured here in Settings
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search records..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Category Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-2xl border border-slate-200/70 dark:border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* TAB 1: ACCOUNTS */}
      {activeTab === 'accounts' && (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {accounts
            .filter((a) => !q || a.name.toLowerCase().includes(q) || a.institution?.toLowerCase().includes(q))
            .map((acc) => {
              const bal = accountBalances[acc.id] ?? acc.initialBalance;
              return (
                <div
                  key={acc.id}
                  className="py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 px-2.5 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <BankLogo
                      name={acc.name}
                      institution={acc.institution}
                      currency={acc.currency}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 dark:text-white block truncate">
                        {acc.name}
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        {acc.type.toUpperCase()} · Initial: {formatCurrency(acc.initialBalance || 0, acc.currency)} · Current:{' '}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {formatCurrency(bal, acc.currency)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditAccount(acc)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 hover:text-sky-500 text-slate-700 dark:text-slate-200 font-semibold transition-colors"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {accounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          requestDelete(
                            `Delete Account "${acc.name}"?`,
                            'The account will be permanently removed from Firestore. Existing transaction records remain in your ledger.',
                            () => deleteAccount(acc.id)
                          )
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                        title="Delete Account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* TAB 2: DAILY TRANSACTIONS */}
      {activeTab === 'transactions' && (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {filteredTransactions.length === 0 ? (
            <p className="py-8 text-center text-slate-400">No matching transactions found.</p>
          ) : (
            filteredTransactions.map((txn) => {
              const acc = accounts.find((a) => a.id === txn.account || a.name === txn.account);
              return (
                <div
                  key={txn.id}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 px-2.5 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] text-slate-400">{txn.id}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{txn.category}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                        {acc?.name || txn.account}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {txn.date} {txn.time || ''} · {txn.description || txn.notes || txn.type}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span
                      className={`font-black tabular-nums ${
                        txn.type === 'income'
                          ? 'text-emerald-500'
                          : txn.type === 'expense'
                          ? 'text-rose-500'
                          : 'text-indigo-500'
                      }`}
                    >
                      {txn.type === 'income' ? '+' : txn.type === 'expense' ? '-' : ''}
                      {formatCurrency(txn.amount, txn.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditTransaction(txn)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10 transition-colors"
                      title="Edit Transaction"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        requestDelete(
                          `Delete Transaction ${txn.id}?`,
                          `${txn.category} (${formatCurrency(txn.amount, txn.currency)}) on ${txn.date} will be removed.`,
                          () => deleteTransaction(txn.id)
                        )
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      title="Delete Transaction"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: SALARY & TRADING */}
      {activeTab === 'income' && (
        <div className="space-y-5 text-xs">
          {/* Salary Records */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Job Salary Records ({salaryRecords.length})
            </h4>
            {salaryRecords.length === 0 ? (
              <p className="text-slate-400 py-3">No salary records.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {salaryRecords
                  .filter((s) => !q || s.employer.toLowerCase().includes(q) || s.salaryMonth.includes(q))
                  .map((s) => (
                    <div key={s.id} className="py-2.5 flex items-center justify-between gap-3 px-2 rounded-xl hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">{s.employer}</span>
                        <span className="text-[11px] text-slate-500">
                          Month: {s.salaryMonth} · Paid: {s.paymentDate}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-emerald-500">
                          +{formatCurrency(s.totalAmount, s.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditSalary(s)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete(
                              `Delete Salary Record (${s.employer})?`,
                              `Payroll entry for ${s.salaryMonth} (${formatCurrency(s.totalAmount, s.currency)}) will be deleted.`,
                              () => deleteSalaryRecord(s.id)
                            )
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Trading Records */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Trading Records ({tradingRecords.length})
            </h4>
            {tradingRecords.length === 0 ? (
              <p className="text-slate-400 py-3">No trading records.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {tradingRecords
                  .filter((t) => !q || t.platform.toLowerCase().includes(q) || t.tradingDate.includes(q))
                  .map((tr) => (
                    <div key={tr.id} className="py-2.5 flex items-center justify-between gap-3 px-2 rounded-xl hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">{tr.platform}</span>
                        <span className="text-[11px] text-slate-500">
                          {tr.tradingDate} · Dep: {formatCurrency(tr.deposits || 0, tr.currency)} · Wdr: {formatCurrency(tr.withdrawals || 0, tr.currency)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`font-black ${tr.netResult >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {formatCurrency(tr.netResult, tr.currency, { showSign: true })}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditTrading(tr)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete(
                              `Delete Trading Record (${tr.platform})?`,
                              `Trading session on ${tr.tradingDate} will be removed.`,
                              () => deleteTradingRecord(tr.id)
                            )
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: LOANS & PAYMENTS */}
      {activeTab === 'loans' && (
        <div className="space-y-5 text-xs">
          {/* Receivables */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Money People Owe Me ({receivables.length})
            </h4>
            {receivables.length === 0 ? (
              <p className="text-slate-400 py-2">No receivables recorded.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {receivables
                  .filter((r) => !q || r.personName.toLowerCase().includes(q))
                  .map((r) => (
                    <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 px-2 rounded-xl hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">{r.personName}</span>
                        <span className="text-[11px] text-slate-500">
                          Due: {r.dueDate} · Status: {r.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-emerald-500">
                          {formatCurrency(r.remainingAmount, r.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingRec(r)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete(
                              `Delete Receivable (${r.personName})?`,
                              `Original amount ${formatCurrency(r.amount, r.currency)} will be removed.`,
                              () => deleteReceivable(r.id)
                            )
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Payables */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              My Personal Loans ({payables.length})
            </h4>
            {payables.length === 0 ? (
              <p className="text-slate-400 py-2">No payables recorded.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {payables
                  .filter((p) => !q || p.lenderName.toLowerCase().includes(q))
                  .map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 px-2 rounded-xl hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">{p.lenderName}</span>
                        <span className="text-[11px] text-slate-500">
                          Due: {p.dueDate} · Status: {p.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-indigo-500">
                          {formatCurrency(p.remainingBalance, p.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingPay(p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete(
                              `Delete Loan (${p.lenderName})?`,
                              `Remaining balance ${formatCurrency(p.remainingBalance, p.currency)} will be deleted.`,
                              () => deletePayable(p.id)
                            )
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Loan Payments */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Loan Payment Ledger ({loanPayments.length})
            </h4>
            {loanPayments.length === 0 ? (
              <p className="text-slate-400 py-2">No loan payments recorded.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto pr-1">
                {loanPayments
                  .filter((lp) => !q || lp.personOrLender.toLowerCase().includes(q))
                  .map((lp) => (
                    <div key={lp.id} className="py-2.5 flex items-center justify-between gap-3 px-2 rounded-xl hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {lp.personOrLender}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {lp.paymentDate} · {lp.type === 'receivable_payment' ? 'Collection' : 'Repayment'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {formatCurrency(lp.amount, lp.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete(
                              `Delete Payment ${lp.id}?`,
                              `This reverses the ${formatCurrency(lp.amount, lp.currency)} payment entry on ${lp.personOrLender}.`,
                              () => deleteLoanPayment(lp.id)
                            )
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: BUDGETS, GOALS & CUSTOM CATEGORIES */}
      {activeTab === 'planning' && (
        <div className="space-y-5 text-xs">
          {/* Budgets */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Monthly Budgets ({budgets.length})
            </h4>
            {budgets.length === 0 ? (
              <p className="text-slate-400 py-2">No budgets configured.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {budgets
                  .filter((b) => !q || b.category.toLowerCase().includes(q))
                  .map((b) => (
                    <div key={b.id} className="py-2.5 flex items-center justify-between gap-3 px-2 rounded-xl hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <span className="font-bold text-slate-900 dark:text-white">{b.category}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-amber-500">
                          {formatCurrency(b.monthlyLimit, b.currency)}/mo
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditBudget(b)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete(
                              `Delete Budget "${b.category}"?`,
                              `Monthly limit (${formatCurrency(b.monthlyLimit, b.currency)}) will be removed.`,
                              () => deleteBudget(b.id)
                            )
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Savings Goals */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Savings Goals ({goals.length})
            </h4>
            {goals.length === 0 ? (
              <p className="text-slate-400 py-2">No savings goals created.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {goals
                  .filter((g) => !q || g.goalName.toLowerCase().includes(q))
                  .map((g) => (
                    <div key={g.id} className="py-2.5 flex items-center justify-between gap-3 px-2 rounded-xl hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">{g.goalName}</span>
                        <span className="text-[11px] text-slate-500">
                          {formatCurrency(g.currentSavings, g.currency)} / {formatCurrency(g.targetAmount, g.currency)} · Due: {g.targetDate}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditGoal(g)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete(
                              `Delete Goal "${g.goalName}"?`,
                              'This savings goal will be permanently deleted.',
                              () => deleteGoal(g.id)
                            )
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Custom Expense & Income Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Custom Expense Categories ({customExpenseCats.length})
              </h4>
              {customExpenseCats.length === 0 ? (
                <p className="text-slate-400 py-2">No custom expense categories.</p>
              ) : (
                customExpenseCats.map((cat) => (
                  <div key={cat} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    {renamingCat?.kind === 'expense' && renamingCat.name === cat ? (
                      <div className="flex items-center gap-1.5 flex-1 mr-2">
                        <input
                          type="text"
                          value={renamingCat.nextName}
                          onChange={(e) =>
                            setRenamingCat({ ...renamingCat, nextName: e.target.value })
                          }
                          className="flex-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-500 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (renamingCat.nextName.trim()) {
                              await renameCustomCategory(
                                'expense',
                                cat,
                                renamingCat.nextName.trim().toUpperCase()
                              );
                            }
                            setRenamingCat(null);
                          }}
                          className="p-1 text-emerald-500"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="font-bold text-slate-800 dark:text-slate-200">{cat}</span>
                    )}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setRenamingCat({ kind: 'expense', name: cat, nextName: cat })
                        }
                        className="p-1 text-slate-400 hover:text-sky-500"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestDelete(
                            `Delete Expense Category "${cat}"?`,
                            'It will be removed from your custom category list.',
                            () => deleteCustomCategory('expense', cat)
                          )
                        }
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Custom Income Categories ({customIncomeCats.length})
              </h4>
              {customIncomeCats.length === 0 ? (
                <p className="text-slate-400 py-2">No custom income categories.</p>
              ) : (
                customIncomeCats.map((cat) => (
                  <div key={cat} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    {renamingCat?.kind === 'income' && renamingCat.name === cat ? (
                      <div className="flex items-center gap-1.5 flex-1 mr-2">
                        <input
                          type="text"
                          value={renamingCat.nextName}
                          onChange={(e) =>
                            setRenamingCat({ ...renamingCat, nextName: e.target.value })
                          }
                          className="flex-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-500 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (renamingCat.nextName.trim()) {
                              await renameCustomCategory(
                                'income',
                                cat,
                                renamingCat.nextName.trim()
                              );
                            }
                            setRenamingCat(null);
                          }}
                          className="p-1 text-emerald-500"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="font-bold text-slate-800 dark:text-slate-200">{cat}</span>
                    )}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setRenamingCat({ kind: 'income', name: cat, nextName: cat })
                        }
                        className="p-1 text-slate-400 hover:text-sky-500"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestDelete(
                            `Delete Income Category "${cat}"?`,
                            'It will be removed from your custom income list.',
                            () => deleteCustomCategory('income', cat)
                          )
                        }
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: HABITS MANAGEMENT */}
      {activeTab === 'habits' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-semibold text-slate-500">
              Manage daily prayer, health, and self-control habits ({habits.length})
            </span>
            <button
              type="button"
              onClick={restoreDefaultHabits}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore 8 Default Habits</span>
            </button>
          </div>

          {habits.length === 0 ? (
            <p className="py-6 text-center text-slate-400">
              No habits configured. Click &quot;Restore 8 Default Habits&quot; above or add one in Habit Tracker.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {habits
                .filter(
                  (h) =>
                    !q ||
                    h.title.toLowerCase().includes(q) ||
                    (h.subtitle || '').toLowerCase().includes(q) ||
                    h.category.toLowerCase().includes(q)
                )
                .map((h) => (
                  <div
                    key={h.id}
                    className="py-3 flex items-center justify-between gap-3 px-2.5 rounded-xl hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] text-slate-400">#{h.order}</span>
                        <span className="font-bold text-slate-900 dark:text-white">{h.title}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase font-semibold">
                          {h.category.replace('_', ' ')}
                        </span>
                        {!h.active && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-bold">
                            Paused
                          </span>
                        )}
                      </div>
                      {h.subtitle && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{h.subtitle}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditHabit(h)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 hover:text-sky-500 text-slate-700 dark:text-slate-200 font-semibold transition-colors"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestDelete(
                            `Delete Habit "${h.title}"?`,
                            'This habit will be removed from your daily checklist. Past daily completion logs remain intact.',
                            () => deleteHabit(h.id)
                          )
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                        title="Delete Habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4 animate-modal-pop">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                {pendingDelete.title}
              </h4>
              <p className="text-xs text-slate-500">{pendingDelete.detail}</p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setPendingDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={executePendingDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT ACCOUNT MODAL */}
      {editingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Account</h3>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAccount} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-400 mb-1">Account Name</label>
                <input
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Type</label>
                  <select
                    value={accType}
                    onChange={(e) => setAccType(e.target.value as AccountType)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  >
                    <option value="bank">Bank Account</option>
                    <option value="ewallet">E-Wallet</option>
                    <option value="cash">Cash Wallet</option>
                    <option value="other">Other / Trading</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Currency</label>
                  <select
                    value={accCurrency}
                    onChange={(e) => setAccCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  >
                    <option value="MYR">MYR</option>
                    <option value="BDT">BDT</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-400 mb-1">Initial Balance</label>
                <input
                  type="number"
                  step="any"
                  value={accInitialBalance}
                  onChange={(e) => setAccInitialBalance(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Institution</label>
                  <input
                    type="text"
                    value={accInstitution}
                    onChange={(e) => setAccInstitution(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Account Number</label>
                  <input
                    type="text"
                    value={accNumber}
                    onChange={(e) => setAccNumber(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                {['#F59E0B', '#EF4444', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#06B6D4'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAccColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-6 h-6 rounded-full ${accColor === c ? 'scale-125 ring-2 ring-white' : ''}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Save Account Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT SALARY MODAL */}
      {editingSalary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Salary Record</h3>
              <button type="button" onClick={() => setEditingSalary(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSalary} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-400 mb-1">Employer</label>
                <input
                  type="text"
                  required
                  value={salEmployer}
                  onChange={(e) => setSalEmployer(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Salary Month</label>
                  <input
                    type="month"
                    required
                    value={salMonth}
                    onChange={(e) => setSalMonth(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Payment Date</label>
                  <input
                    type="date"
                    required
                    value={salDate}
                    onChange={(e) => setSalDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">
                    Base ({CURRENCY_SYMBOLS[salCurrency]})
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={salBase}
                    onChange={(e) => setSalBase(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Bonus</label>
                  <input
                    type="number"
                    step="any"
                    value={salBonus}
                    onChange={(e) => setSalBonus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Overtime</label>
                  <input
                    type="number"
                    step="any"
                    value={salOvertime}
                    onChange={(e) => setSalOvertime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Allowances</label>
                  <input
                    type="number"
                    step="any"
                    value={salAllowances}
                    onChange={(e) => setSalAllowances(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={salCurrency}
                  onChange={(e) => setSalCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="MYR">MYR</option>
                  <option value="BDT">BDT</option>
                  <option value="USD">USD</option>
                </select>
                <select
                  value={salAccountId}
                  onChange={(e) => setSalAccountId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Notes"
                value={salNotes}
                onChange={(e) => setSalNotes(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Save Salary Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT TRADING MODAL */}
      {editingTrading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Trading Record</h3>
              <button type="button" onClick={() => setEditingTrading(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTrading} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Platform</label>
                  <input
                    type="text"
                    required
                    value={trPlatform}
                    onChange={(e) => setTrPlatform(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={trDate}
                    onChange={(e) => setTrDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Starting Bal</label>
                  <input type="number" step="any" value={trStartBal} onChange={(e) => setTrStartBal(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Ending Bal</label>
                  <input type="number" step="any" value={trEndBal} onChange={(e) => setTrEndBal(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Deposits</label>
                  <input type="number" step="any" value={trDeposits} onChange={(e) => setTrDeposits(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Withdrawals</label>
                  <input type="number" step="any" value={trWithdrawals} onChange={(e) => setTrWithdrawals(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-emerald-500 mb-1">Profit</label>
                  <input type="number" step="any" value={trProfit} onChange={(e) => setTrProfit(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-rose-500 mb-1">Loss</label>
                  <input type="number" step="any" value={trLoss} onChange={(e) => setTrLoss(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Fees</label>
                  <input type="number" step="any" value={trFees} onChange={(e) => setTrFees(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={trCurrency} onChange={(e) => setTrCurrency(e.target.value as CurrencyCode)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white">
                  <option value="USD">USD</option>
                  <option value="MYR">MYR</option>
                  <option value="BDT">BDT</option>
                </select>
                <select value={trAccountId} onChange={(e) => setTrAccountId(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white">
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <input type="text" placeholder="Notes" value={trNotes} onChange={(e) => setTrNotes(e.target.value)} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
              <button type="submit" className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold">
                Save Trading Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT BUDGET MODAL */}
      {editingBudget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Budget</h3>
              <button type="button" onClick={() => setEditingBudget(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBudget} className="space-y-3 text-xs">
              <select
                value={bgtCategory}
                onChange={(e) => setBgtCategory(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
              >
                {allExpenseCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="any"
                  required
                  value={bgtLimit}
                  onChange={(e) => setBgtLimit(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                />
                <select
                  value={bgtCurrency}
                  onChange={(e) => setBgtCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                >
                  <option value="MYR">MYR</option>
                  <option value="BDT">BDT</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold">
                Save Budget Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT GOAL MODAL */}
      {editingGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Savings Goal</h3>
              <button type="button" onClick={() => setEditingGoal(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} className="space-y-3 text-xs">
              <input type="text" required value={goalName} onChange={(e) => setGoalName(e.target.value)} placeholder="Goal Name" className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" step="any" required value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} placeholder="Target" className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
                <input type="number" step="any" value={goalCurrent} onChange={(e) => setGoalCurrent(e.target.value)} placeholder="Saved" className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={goalCurrency} onChange={(e) => setGoalCurrency(e.target.value as CurrencyCode)} className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white">
                  <option value="MYR">MYR</option>
                  <option value="BDT">BDT</option>
                  <option value="USD">USD</option>
                </select>
                <input type="date" required value={goalDate} onChange={(e) => setGoalDate(e.target.value)} className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
              </div>
              <input type="text" value={goalCategory} onChange={(e) => setGoalCategory(e.target.value)} placeholder="Category" className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
              <input type="text" value={goalNotes} onChange={(e) => setGoalNotes(e.target.value)} placeholder="Notes" className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white" />
              <button type="submit" className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold">
                Save Goal Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT HABIT MODAL */}
      {editingHabit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Habit</h3>
              <button
                type="button"
                onClick={() => setEditingHabit(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveHabit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-400 mb-1">Habit Title</label>
                <input
                  type="text"
                  required
                  value={habTitle}
                  onChange={(e) => setHabTitle(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-400 mb-1">Subtitle / Description</label>
                <input
                  type="text"
                  value={habSubtitle}
                  onChange={(e) => setHabSubtitle(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Category</label>
                  <select
                    value={habCategory}
                    onChange={(e) => setHabCategory(e.target.value as HabitCategory)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  >
                    <option value="prayer">Prayer</option>
                    <option value="health">Health</option>
                    <option value="self_control">Self Control</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Sort Order</label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={habOrder}
                    onChange={(e) => setHabOrder(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Daily Target (Optional)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={habTarget}
                    onChange={(e) => setHabTarget(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Unit (Optional)</label>
                  <input
                    type="text"
                    value={habUnit}
                    onChange={(e) => setHabUnit(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={habActive}
                  onChange={(e) => setHabActive(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Active in daily checklist
                </span>
              </label>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Save Habit Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REUSED LOAN MODALS */}
      <ReceivableModal
        isOpen={Boolean(editingRec)}
        onClose={() => setEditingRec(null)}
        editItem={editingRec}
      />
      <PayableModal
        isOpen={Boolean(editingPay)}
        onClose={() => setEditingPay(null)}
        editItem={editingPay}
      />
    </div>
  );
};

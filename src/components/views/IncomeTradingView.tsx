import React, { useState } from 'react';
import {
  Briefcase,
  TrendingUp,
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  X,
  Target,
  Tag,
  Check,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  CurrencyCode,
  INCOME_CATEGORIES,
  SalaryRecord,
  TradingRecord,
  Transaction,
} from '../../types/finance';
import { convertCurrency, CURRENCY_SYMBOLS, formatCurrency } from '../../utils/currency';
import { AnnualGoalCard } from '../common/AnnualGoalCard';
import { BankLogo } from '../common/BankLogo';
import { isEligibleRealizedIncome } from '../../utils/financeCalculations';

interface IncomeTradingViewProps {
  onOpenAddIncome: (defaultCategory?: string) => void;
  onEditTransaction: (txn: Transaction) => void;
}

export const IncomeTradingView: React.FC<IncomeTradingViewProps> = ({
  onOpenAddIncome,
  onEditTransaction,
}) => {
  const {
    accounts,
    salaryRecords,
    tradingRecords,
    transactions,
    annualGoalProgress,
    displayCurrency,
    exchangeRates,
    allIncomeCategories,
    profile,
    addSalaryRecord,
    updateSalaryRecord,
    deleteSalaryRecord,
    addTradingRecord,
    updateTradingRecord,
    deleteTradingRecord,
    addCustomCategory,
    renameCustomCategory,
    deleteCustomCategory,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<'goal' | 'salary' | 'trading' | 'other'>('goal');

  // Salary Modal State
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
  const [editingSalary, setEditingSalary] = useState<SalaryRecord | null>(null);
  const [employer, setEmployer] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [salaryMonth, setSalaryMonth] = useState(new Date().toISOString().slice(0, 7));
  const [baseSalary, setBaseSalary] = useState('');
  const [bonus, setBonus] = useState('0');
  const [overtime, setOvertime] = useState('0');
  const [allowances, setAllowances] = useState('0');
  const [salCurrency, setSalCurrency] = useState<CurrencyCode>(displayCurrency);
  const [salAccountId, setSalAccountId] = useState(accounts[0]?.id || '');
  const [salNotes, setSalNotes] = useState('');

  // Trading Modal State
  const [isTradingModalOpen, setIsTradingModalOpen] = useState(false);
  const [editingTrading, setEditingTrading] = useState<TradingRecord | null>(null);
  const [platform, setPlatform] = useState('Interactive Brokers / Deriv / Binance');
  const [tradingDate, setTradingDate] = useState(new Date().toISOString().split('T')[0]);
  const [startingBalance, setStartingBalance] = useState('');
  const [endingBalance, setEndingBalance] = useState('');
  const [deposits, setDeposits] = useState('0');
  const [withdrawals, setWithdrawals] = useState('0');
  const [realizedProfit, setRealizedProfit] = useState('0');
  const [realizedLoss, setRealizedLoss] = useState('0');
  const [tradingFees, setTradingFees] = useState('0');
  const [trCurrency, setTrCurrency] = useState<CurrencyCode>('USD');
  const [trAccountId, setTrAccountId] = useState(
    accounts.find((a) => a.type === 'other')?.id || accounts[0]?.id || ''
  );
  const [trNotes, setTrNotes] = useState('');

  // Custom Income Category Manager
  const [newIncomeCat, setNewIncomeCat] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  const customIncomeCats = profile.customIncomeCategories || [];

  // Summary Metrics
  const totalSalaryDisplay = salaryRecords.reduce(
    (sum, s) => sum + convertCurrency(s.totalAmount, s.currency, displayCurrency, exchangeRates),
    0
  );

  const totalTradingNetDisplay = tradingRecords.reduce(
    (sum, t) => sum + convertCurrency(t.netResult, t.currency, displayCurrency, exchangeRates),
    0
  );
  const totalTradingDepositsDisplay = tradingRecords.reduce(
    (sum, t) => sum + convertCurrency(t.deposits || 0, t.currency, displayCurrency, exchangeRates),
    0
  );
  const totalTradingWithdrawalsDisplay = tradingRecords.reduce(
    (sum, t) => sum + convertCurrency(t.withdrawals || 0, t.currency, displayCurrency, exchangeRates),
    0
  );

  const otherIncomeTxns = transactions.filter((t) => isEligibleRealizedIncome(t));

  // Handlers
  const openCreateSalary = () => {
    setEditingSalary(null);
    setEmployer('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setSalaryMonth(new Date().toISOString().slice(0, 7));
    setBaseSalary('');
    setBonus('0');
    setOvertime('0');
    setAllowances('0');
    setSalCurrency(displayCurrency);
    setSalAccountId(accounts[0]?.id || '');
    setSalNotes('');
    setIsSalaryModalOpen(true);
  };

  const openEditSalary = (s: SalaryRecord) => {
    setEditingSalary(s);
    setEmployer(s.employer);
    setPaymentDate(s.paymentDate);
    setSalaryMonth(s.salaryMonth);
    setBaseSalary(s.baseSalary.toString());
    setBonus((s.bonus || 0).toString());
    setOvertime((s.overtime || 0).toString());
    setAllowances((s.allowances || 0).toString());
    setSalCurrency(s.currency);
    setSalAccountId(s.accountId || accounts[0]?.id || '');
    setSalNotes(s.notes || '');
    setIsSalaryModalOpen(true);
  };

  const handleSaveSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    const baseNum = parseFloat(baseSalary) || 0;
    const bonusNum = parseFloat(bonus) || 0;
    const otNum = parseFloat(overtime) || 0;
    const allowNum = parseFloat(allowances) || 0;
    if (!employer.trim() || baseNum + bonusNum + otNum + allowNum <= 0) return;

    const payload = {
      employer: employer.trim(),
      paymentDate,
      salaryMonth,
      baseSalary: baseNum,
      bonus: bonusNum,
      overtime: otNum,
      allowances: allowNum,
      currency: salCurrency,
      accountId: salAccountId,
      notes: salNotes.trim(),
    };

    if (editingSalary) {
      await updateSalaryRecord(editingSalary.id, payload);
    } else {
      await addSalaryRecord(payload);
    }
    setIsSalaryModalOpen(false);
  };

  const openCreateTrading = () => {
    setEditingTrading(null);
    setPlatform('Exness / Binance / IBKR');
    setTradingDate(new Date().toISOString().split('T')[0]);
    setStartingBalance('0');
    setEndingBalance('0');
    setDeposits('0');
    setWithdrawals('0');
    setRealizedProfit('0');
    setRealizedLoss('0');
    setTradingFees('0');
    setTrCurrency('USD');
    setTrAccountId(accounts.find((a) => a.type === 'other')?.id || accounts[0]?.id || '');
    setTrNotes('');
    setIsTradingModalOpen(true);
  };

  const openEditTrading = (t: TradingRecord) => {
    setEditingTrading(t);
    setPlatform(t.platform);
    setTradingDate(t.tradingDate);
    setStartingBalance(t.startingBalance.toString());
    setEndingBalance(t.endingBalance.toString());
    setDeposits((t.deposits || 0).toString());
    setWithdrawals((t.withdrawals || 0).toString());
    setRealizedProfit((t.realizedProfit || 0).toString());
    setRealizedLoss((t.realizedLoss || 0).toString());
    setTradingFees((t.tradingFees || 0).toString());
    setTrCurrency(t.currency);
    setTrAccountId(t.accountId || '');
    setTrNotes(t.notes || '');
    setIsTradingModalOpen(true);
  };

  const handleSaveTrading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!platform.trim()) return;

    const payload = {
      platform: platform.trim(),
      tradingDate,
      startingBalance: parseFloat(startingBalance) || 0,
      endingBalance: parseFloat(endingBalance) || 0,
      deposits: parseFloat(deposits) || 0,
      withdrawals: parseFloat(withdrawals) || 0,
      realizedProfit: parseFloat(realizedProfit) || 0,
      realizedLoss: parseFloat(realizedLoss) || 0,
      tradingFees: parseFloat(tradingFees) || 0,
      currency: trCurrency,
      accountId: trAccountId,
      notes: trNotes.trim(),
    };

    if (editingTrading) {
      await updateTradingRecord(editingTrading.id, payload);
    } else {
      await addTradingRecord(payload);
    }
    setIsTradingModalOpen(false);
  };

  const handleAddCustomIncomeCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIncomeCat.trim()) return;
    await addCustomCategory('income', newIncomeCat.trim());
    setNewIncomeCat('');
  };

  const previewSalaryTotal =
    (parseFloat(baseSalary) || 0) +
    (parseFloat(bonus) || 0) +
    (parseFloat(overtime) || 0) +
    (parseFloat(allowances) || 0);

  const previewTradingNet =
    (parseFloat(realizedProfit) || 0) -
    (parseFloat(realizedLoss) || 0) -
    (parseFloat(tradingFees) || 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
            Income Management &amp; 1+ Crore Annual Goal
          </h2>
          <p className="text-xs text-slate-500">
            Separate Job Salary, Trading P&amp;L (excluding capital deposits/withdrawals), Other Income, and BDT 10M+ Goal Tracker
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateSalary}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Salary</span>
          </button>
          <button
            type="button"
            onClick={openCreateTrading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md shadow-cyan-600/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Trading Session</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAddIncome('Business Income')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Other Income</span>
          </button>
        </div>
      </div>

      {/* Top Module Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-2xl w-fit border border-slate-200/80 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('goal')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'goal'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>1+ Crore Goal</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('salary')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'salary'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 text-emerald-500" />
          <span>A. Job Salary ({salaryRecords.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('trading')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'trading'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-cyan-500" />
          <span>B. Trading Income ({tradingRecords.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('other')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'other'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>C. Other Income &amp; Categories ({otherIncomeTxns.length})</span>
        </button>
      </div>

      {/* TAB 1: ANNUAL INCOME GOAL (1+ CRORE BDT) */}
      {activeTab === 'goal' && (
        <div className="space-y-6">
          <AnnualGoalCard progress={annualGoalProgress} />

          {/* Summary Breakdown Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-400 block">
                Total Job Salary Recorded
              </span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
                {formatCurrency(totalSalaryDisplay, displayCurrency)}
              </span>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Across {salaryRecords.length} payroll entries
              </span>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-400 block">
                Realized Net Trading Result
              </span>
              <span
                className={`text-2xl font-black mt-1 block ${
                  totalTradingNetDisplay >= 0
                    ? 'text-cyan-600 dark:text-cyan-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatCurrency(totalTradingNetDisplay, displayCurrency, { showSign: true })}
              </span>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Capital deposits/withdrawals strictly excluded
              </span>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-400 block">
                Business &amp; Other Eligible Income
              </span>
              <span className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 block">
                {formatCurrency(annualGoalProgress.otherIncomeContributionBDT, 'BDT')}
              </span>
              <span className="text-[11px] text-slate-500 mt-1 block">
                {otherIncomeTxns.length} eligible income entries
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: A. JOB SALARY */}
      {activeTab === 'salary' && (
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase text-slate-400">Cumulative Job Salary</span>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalSalaryDisplay, displayCurrency)}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Includes Base Salary + Bonus + Overtime + Allowances. Automatically credits linked bank account &amp; Annual Goal.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateSalary}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold self-start sm:self-center"
            >
              <Plus className="w-4 h-4" /> Add Salary Record
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-[11px] font-bold text-slate-400 uppercase">
                    <th className="py-3 px-4">Employer &amp; Month</th>
                    <th className="py-3 px-4">Payment Date</th>
                    <th className="py-3 px-4 text-right">Base Salary</th>
                    <th className="py-3 px-4 text-right">Bonus / OT / Allow.</th>
                    <th className="py-3 px-4 text-right">Total Salary</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {salaryRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No salary records yet. Click &quot;Add Salary Record&quot; to log your monthly payroll.
                      </td>
                    </tr>
                  ) : (
                    salaryRecords.map((s) => {
                      const extras = (s.bonus || 0) + (s.overtime || 0) + (s.allowances || 0);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 dark:text-white block">{s.employer}</span>
                            <span className="text-[10px] text-slate-400">Month: {s.salaryMonth}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{s.paymentDate}</td>
                          <td className="py-3 px-4 text-right font-semibold text-slate-700 dark:text-slate-300">
                            {formatCurrency(s.baseSalary, s.currency)}
                          </td>
                          <td className="py-3 px-4 text-right text-slate-500">
                            {formatCurrency(extras, s.currency)}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-emerald-600 dark:text-emerald-400">
                            +{formatCurrency(s.totalAmount, s.currency)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEditSalary(s)}
                                className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteSalaryRecord(s.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg"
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
        </div>
      )}

      {/* TAB 3: B. TRADING INCOME */}
      {activeTab === 'trading' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">
                Realized Net Trading Result
              </span>
              <span
                className={`text-2xl font-black mt-1 block ${
                  totalTradingNetDisplay >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatCurrency(totalTradingNetDisplay, displayCurrency, { showSign: true })}
              </span>
              <span className="text-[10px] text-slate-500">Realized Profit − Loss − Fees</span>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">
                Total Capital Deposited
              </span>
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 block">
                {formatCurrency(totalTradingDepositsDisplay, displayCurrency)}
              </span>
              <span className="text-[10px] text-slate-500">Excluded from income &amp; expenses</span>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">
                Total Capital Withdrawn
              </span>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100 mt-1 block">
                {formatCurrency(totalTradingWithdrawalsDisplay, displayCurrency)}
              </span>
              <span className="text-[10px] text-slate-500">Excluded from trading profit</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Trading Performance Ledger
              </h3>
              <button
                type="button"
                onClick={openCreateTrading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Log Trading Record
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-[11px] font-bold text-slate-400 uppercase">
                    <th className="py-3 px-4">Platform &amp; Date</th>
                    <th className="py-3 px-4 text-right">Start → End Bal</th>
                    <th className="py-3 px-4 text-right">Deposits / Withdrawals</th>
                    <th className="py-3 px-4 text-right">Profit / Loss / Fees</th>
                    <th className="py-3 px-4 text-right">Realized Net</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tradingRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No trading records yet. Deposits and withdrawals are tracked separately from realized profit &amp; loss.
                      </td>
                    </tr>
                  ) : (
                    tradingRecords.map((tr) => (
                      <tr key={tr.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <BankLogo
                              name={
                                accounts.find((a) => a.id === tr.accountId)?.name ||
                                tr.platform
                              }
                              institution={
                                accounts.find((a) => a.id === tr.accountId)?.institution
                              }
                              size="sm"
                            />
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white block">{tr.platform}</span>
                              <span className="text-[10px] text-slate-400">{tr.tradingDate}</span>
                            </div>
                          </div>
                          {tr.notes && <p className="text-[10px] text-slate-500 truncate max-w-xs mt-0.5">{tr.notes}</p>}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-600 dark:text-slate-300">
                          {formatCurrency(tr.startingBalance, tr.currency)} → {formatCurrency(tr.endingBalance, tr.currency)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="text-indigo-500 block">+{formatCurrency(tr.deposits || 0, tr.currency)} dep</span>
                          <span className="text-slate-400 block">-{formatCurrency(tr.withdrawals || 0, tr.currency)} wdr</span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="text-emerald-500 block">+{formatCurrency(tr.realizedProfit || 0, tr.currency)}</span>
                          <span className="text-rose-500 block">
                            -{formatCurrency((tr.realizedLoss || 0) + (tr.tradingFees || 0), tr.currency)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-black">
                          <span className={tr.netResult >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                            {formatCurrency(tr.netResult, tr.currency, { showSign: true })}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEditTrading(tr)}
                              className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTradingRecord(tr.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: C. OTHER INCOME & CUSTOM INCOME CATEGORIES */}
      {activeTab === 'other' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Custom Income Categories Panel */}
          <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Income Categories
              </h3>
            </div>

            <form onSubmit={handleAddCustomIncomeCategory} className="flex gap-2">
              <input
                type="text"
                placeholder="New custom income source..."
                value={newIncomeCat}
                onChange={(e) => setNewIncomeCat(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                Add
              </button>
            </form>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1 text-xs">
              {allIncomeCategories.map((cat) => {
                const isDefault = (INCOME_CATEGORIES as readonly string[]).includes(cat);
                const isCustom = customIncomeCats.includes(cat);

                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                  >
                    {editingCat === cat ? (
                      <div className="flex items-center gap-1.5 flex-1 mr-2">
                        <input
                          type="text"
                          value={editingCatName}
                          onChange={(e) => setEditingCatName(e.target.value)}
                          className="flex-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-500 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await renameCustomCategory('income', cat, editingCatName);
                            setEditingCat(null);
                          }}
                          className="p-1 text-emerald-500"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {cat}
                      </span>
                    )}

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenAddIncome(cat)}
                        className="text-[10px] font-bold text-emerald-500 hover:underline mr-1"
                      >
                        + Add
                      </button>
                      {isCustom && !isDefault && (
                        <>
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
                            onClick={() => deleteCustomCategory('income', cat)}
                            className="p-1 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Other Eligible Income Entries */}
          <div className="lg:col-span-8 p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Business, Freelancing, Online &amp; Other Realized Income
                </h3>
                <p className="text-xs text-slate-500">
                  Click any entry to edit or inspect details
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAddIncome('Freelancing')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Income
              </button>
            </div>

            {otherIncomeTxns.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">
                No Business, Freelancing, Commission, Gifts, or Other realized income entries recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {otherIncomeTxns.map((txn) => (
                  <div
                    key={txn.id}
                    onClick={() => onEditTransaction(txn)}
                    className="py-3 flex items-center justify-between hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 rounded-xl cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{txn.category}</span>
                      <span className="text-[11px] text-slate-500">
                        {txn.date} {txn.time || ''} • {txn.description || txn.notes || 'No description'}
                      </span>
                    </div>
                    <span className="font-black text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(txn.amount, txn.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SALARY MODAL */}
      {isSalaryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingSalary ? 'Edit Salary Record' : 'Log Job Salary'}
              </h3>
              <button type="button" onClick={() => setIsSalaryModalOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSalary} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-400 mb-1">Employer / Company</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tech Solutions Sdn Bhd"
                  value={employer}
                  onChange={(e) => setEmployer(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Salary Month</label>
                  <input
                    type="month"
                    required
                    value={salaryMonth}
                    onChange={(e) => setSalaryMonth(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Payment Date</label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">
                    Monthly Base Salary ({CURRENCY_SYMBOLS[salCurrency]})
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="0.00"
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Bonus</label>
                  <input
                    type="number"
                    step="any"
                    value={bonus}
                    onChange={(e) => setBonus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Overtime</label>
                  <input
                    type="number"
                    step="any"
                    value={overtime}
                    onChange={(e) => setOvertime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Allowances</label>
                  <input
                    type="number"
                    step="any"
                    value={allowances}
                    onChange={(e) => setAllowances(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Currency</label>
                  <select
                    value={salCurrency}
                    onChange={(e) => setSalCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  >
                    <option value="MYR">MYR (RM)</option>
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Credited Account</label>
                  <select
                    value={salAccountId}
                    onChange={(e) => setSalAccountId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.currency})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="Optional payroll notes"
                  value={salNotes}
                  onChange={(e) => setSalNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                <span className="font-bold text-slate-600 dark:text-slate-300">Auto-Calculated Total:</span>
                <span className="text-base font-black text-emerald-500">
                  {formatCurrency(previewSalaryTotal, salCurrency)}
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20"
              >
                {editingSalary ? 'Save Salary Changes' : 'Save Salary Record'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TRADING MODAL */}
      {isTradingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingTrading ? 'Edit Trading Record' : 'Log Trading Income & Capital'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Deposits &amp; withdrawals are isolated from realized profit/loss
                </p>
              </div>
              <button type="button" onClick={() => setIsTradingModalOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTrading} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Trading Platform</label>
                  <input
                    type="text"
                    required
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Trading Date</label>
                  <input
                    type="date"
                    required
                    value={tradingDate}
                    onChange={(e) => setTradingDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Starting Balance</label>
                  <input
                    type="number"
                    step="any"
                    value={startingBalance}
                    onChange={(e) => setStartingBalance(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Ending Balance</label>
                  <input
                    type="number"
                    step="any"
                    value={endingBalance}
                    onChange={(e) => setEndingBalance(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-indigo-400 mb-1">Deposits (Capital — Not Income)</label>
                  <input
                    type="number"
                    step="any"
                    value={deposits}
                    onChange={(e) => setDeposits(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-indigo-400 mb-1">Withdrawals (Capital — Not Profit)</label>
                  <input
                    type="number"
                    step="any"
                    value={withdrawals}
                    onChange={(e) => setWithdrawals(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-emerald-500 mb-1">Realized Profit</label>
                  <input
                    type="number"
                    step="any"
                    value={realizedProfit}
                    onChange={(e) => setRealizedProfit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-rose-500 mb-1">Realized Loss</label>
                  <input
                    type="number"
                    step="any"
                    value={realizedLoss}
                    onChange={(e) => setRealizedLoss(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Trading Fees</label>
                  <input
                    type="number"
                    step="any"
                    value={tradingFees}
                    onChange={(e) => setTradingFees(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Currency</label>
                  <select
                    value={trCurrency}
                    onChange={(e) => setTrCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="MYR">MYR (RM)</option>
                    <option value="BDT">BDT (৳)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Linked Trading Account</label>
                  <select
                    value={trAccountId}
                    onChange={(e) => setTrAccountId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.currency})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="Pairs traded, session notes..."
                  value={trNotes}
                  onChange={(e) => setTrNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-between">
                <span className="font-bold text-slate-600 dark:text-slate-300">Net Trading Result (Counts Toward Goal):</span>
                <span className={`text-base font-black ${previewTradingNet >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {formatCurrency(previewTradingNet, trCurrency, { showSign: true })}
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md shadow-cyan-500/20"
              >
                {editingTrading ? 'Save Trading Changes' : 'Save Trading Record'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

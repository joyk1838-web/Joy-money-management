import React, { useState } from 'react';
import {
  Wallet,
  Building2,
  Smartphone,
  Layers,
  Plus,
  RefreshCw,
  Edit2,
  Trash2,
  X,
  CreditCard,
  DollarSign,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Account, AccountType, CurrencyCode } from '../../types/finance';
import { convertCurrency, formatCurrency } from '../../utils/currency';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { BankLogo, isCimbEntity } from '../common/BankLogo';

export const AccountsView: React.FC = () => {
  const {
    accounts,
    accountBalances,
    displayCurrency,
    exchangeRates,
    addAccount,
    updateAccount,
    deleteAccount,
    addTransaction,
    resetAllBalances,
  } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Form states for Account Modal
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [currency, setCurrency] = useState<CurrencyCode>('MYR');
  const [initialBalance, setInitialBalance] = useState('');
  const [color, setColor] = useState('#3B82F6');
  const [accountNumber, setAccountNumber] = useState('');
  const [institution, setInstitution] = useState('');

  // Transfer Modal states
  const [fromAccId, setFromAccId] = useState('');
  const [toAccId, setToAccId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');

  const openCreateModal = () => {
    setEditingAccount(null);
    setName('');
    setType('bank');
    setCurrency(displayCurrency);
    setInitialBalance('');
    setColor('#3B82F6');
    setAccountNumber('');
    setInstitution('');
    setIsModalOpen(true);
  };

  const openEditModal = (acc: Account) => {
    setEditingAccount(acc);
    setName(acc.name);
    setType(acc.type);
    setCurrency(acc.currency);
    setInitialBalance(acc.initialBalance.toString());
    setColor(acc.color || '#3B82F6');
    setAccountNumber(acc.accountNumber || '');
    setInstitution(acc.institution || '');
    setIsModalOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const balanceNum = parseFloat(initialBalance) || 0;

    if (!name.trim()) return;

    if (editingAccount) {
      await updateAccount(editingAccount.id, {
        name,
        type,
        currency,
        initialBalance: balanceNum,
        color,
        accountNumber,
        institution,
      });
    } else {
      await addAccount({
        name,
        type,
        currency,
        initialBalance: balanceNum,
        color,
        accountNumber,
        institution,
      });
    }

    setIsModalOpen(false);
  };

  const handleExecuteTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(transferAmount);
    if (isNaN(amt) || amt <= 0 || !fromAccId || !toAccId || fromAccId === toAccId) {
      return;
    }

    const fromAcc = accounts.find((a) => a.id === fromAccId);
    if (!fromAcc) return;

    await addTransaction({
      type: 'transfer',
      amount: amt,
      currency: fromAcc.currency,
      category: 'Account Transfer',
      account: fromAccId,
      toAccount: toAccId,
      description: transferNote || `Transfer to ${accounts.find((a) => a.id === toAccId)?.name}`,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'Instant Transfer',
    });

    setIsTransferOpen(false);
    setTransferAmount('');
    setTransferNote('');
  };

  const getAccountIcon = (t: AccountType) => {
    switch (t) {
      case 'cash':
        return <Wallet className="w-5 h-5" />;
      case 'bank':
        return <Building2 className="w-5 h-5" />;
      case 'ewallet':
        return <Smartphone className="w-5 h-5" />;
      case 'other':
      default:
        return <Layers className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Accounts &amp; Portfolios
          </h2>
          <p className="text-xs text-slate-500">
            Track real-time balances across Cash, Bank Accounts, E-Wallets, and Trading
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-semibold border border-rose-500/20 transition-all"
            title="Reset all balances to 0.00 and clear sample transactions"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete All Balance</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (accounts.length >= 2) {
                setFromAccId(accounts[0].id);
                setToAccId(accounts[1].id);
                setIsTransferOpen(true);
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20 text-xs font-semibold transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Transfer Funds</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Account</span>
          </button>
        </div>
      </div>

      {/* Account Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {accounts.map((acc, idx) => {
          const balance = accountBalances[acc.id] ?? acc.initialBalance;
          const balanceInDisplay = convertCurrency(balance, acc.currency, displayCurrency, exchangeRates);
          const hasBrandLogo = isCimbEntity(acc.name, acc.institution, acc.currency);
          const staggerClass = `stagger-${Math.min(10, idx + 1)}`;

          return (
            <div
              key={acc.id}
              className={`relative overflow-hidden p-6 rounded-3xl surface-card surface-card-interactive animate-card-rise ${staggerClass} flex flex-col justify-between group`}
            >
              {/* Top Accent Strip */}
              <div
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ backgroundColor: acc.color || '#3B82F6' }}
              />
              {/* Subtle Radial Sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-[0.08] blur-2xl transition-opacity duration-300 group-hover:opacity-20"
                style={{ backgroundColor: acc.color || '#3B82F6' }}
              />

              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    {hasBrandLogo ? (
                      <BankLogo
                        name={acc.name}
                        institution={acc.institution}
                        currency={acc.currency}
                        size="md"
                      />
                    ) : (
                      <span
                        className="p-2.5 rounded-2xl text-white shadow-xs"
                        style={{ backgroundColor: acc.color || '#3B82F6' }}
                      >
                        {getAccountIcon(acc.type)}
                      </span>
                    )}
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {acc.name}
                      </h4>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {acc.type} • {acc.currency}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(acc)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {accounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => deleteAccount(acc.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Balance Section */}
                <div className="my-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400 font-medium">
                      Current Balance
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(acc)}
                      className="text-[11px] font-bold text-emerald-500 hover:text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                      <span>Set Balance</span>
                    </button>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5 tabular-nums">
                    <AnimatedNumber value={balance} currency={acc.currency} />
                  </div>
                  {acc.currency !== displayCurrency && (
                    <span className="text-xs font-semibold text-emerald-500 block mt-1 tabular-nums">
                      ≈ <AnimatedNumber value={balanceInDisplay} currency={displayCurrency} />
                    </span>
                  )}
                </div>
              </div>

              {/* Account Meta Footer */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                <span>{acc.institution || 'Personal Account'}</span>
                {acc.accountNumber && (
                  <span className="font-mono text-slate-400">{acc.accountNumber}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Account Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingAccount ? 'Edit Account' : 'Add New Account'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-400 mb-1">Account Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maybank Premier Savings"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Account Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as AccountType)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="MYR">MYR (RM)</option>
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">
                  Starting / Initial Balance
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">
                    Institution / Provider
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CIMB / TNG"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-400 mb-1">Account Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 1140-xxxx-8921"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">Theme Accent Color</label>
                <div className="flex items-center gap-2">
                  {['#F59E0B', '#EF4444', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#06B6D4'].map(
                    (c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded-full transition-transform ${
                          color === c ? 'scale-125 ring-2 ring-white' : ''
                        }`}
                      />
                    )
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20"
                >
                  {editingAccount ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Transfer Modal */}
      {isTransferOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-indigo-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Transfer Between Accounts
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteTransfer} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">From Account</label>
                  <select
                    value={fromAccId}
                    onChange={(e) => setFromAccId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.currency})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-400 mb-1">To Account</label>
                  <select
                    value={toAccId}
                    onChange={(e) => setToAccId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
                  >
                    {accounts
                      .filter((a) => a.id !== fromAccId)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.currency})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">Transfer Amount</label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-base font-bold font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">Note (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Monthly liquidity rebalancing"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-500/20"
                >
                  Confirm Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete All Balance Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Delete All Balance & Start Clean?
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                This will reset all your account balances to <span className="font-bold text-slate-200">0.00</span>, delete all sample transactions, and clear all sample loans from the centralized cloud database so you can add your own real balances.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isResetting}
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isResetting}
                onClick={async () => {
                  setIsResetting(true);
                  try {
                    await resetAllBalances();
                    setShowResetConfirm(false);
                  } finally {
                    setIsResetting(false);
                  }
                }}
                className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all flex items-center justify-center gap-1.5"
              >
                {isResetting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Resetting...</span>
                  </>
                ) : (
                  <span>Yes, Delete All</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

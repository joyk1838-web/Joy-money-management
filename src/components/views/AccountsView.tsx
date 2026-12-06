import React, { useEffect, useState } from 'react';
import {
  Wallet,
  Building2,
  Smartphone,
  Layers,
  Plus,
  RefreshCw,
  X,
  MoreVertical,
  History,
  ArrowRightLeft,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Account, AccountType, CurrencyCode } from '../../types/finance';
import { convertCurrency, formatCurrency } from '../../utils/currency';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { BankLogo, isCimbEntity } from '../common/BankLogo';
import { AccountHistoryModal } from '../modals/AccountHistoryModal';

export const AccountsView: React.FC = () => {
  const {
    accounts,
    accountBalances,
    transactions,
    salaryRecords,
    tradingRecords,
    displayCurrency,
    exchangeRates,
    addAccount,
    addTransaction,
  } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [openMenuAccountId, setOpenMenuAccountId] = useState<string | null>(null);
  const [historyAccount, setHistoryAccount] = useState<Account | null>(null);

  // Form states for Create Account Modal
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

  useEffect(() => {
    if (!openMenuAccountId) return;
    const handleOutsideClick = () => setOpenMenuAccountId(null);
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [openMenuAccountId]);

  const openCreateModal = () => {
    setName('');
    setType('bank');
    setCurrency(displayCurrency);
    setInitialBalance('');
    setColor('#3B82F6');
    setAccountNumber('');
    setInstitution('');
    setIsModalOpen(true);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const balanceNum = parseFloat(initialBalance) || 0;
    if (!name.trim()) return;

    await addAccount({
      name,
      type,
      currency,
      initialBalance: balanceNum,
      color,
      accountNumber,
      institution,
    });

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

  const getAccountEntryCount = (acc: Account) => {
    const match = (val?: string) => Boolean(val && (val === acc.id || val === acc.name));
    const txnCount = transactions.filter(
      (t) => match(t.account) || (t.type === 'transfer' && match(t.toAccount))
    ).length;
    const salCount = salaryRecords.filter((s) => match(s.accountId)).length;
    const trCount = tradingRecords.filter((tr) => match(tr.accountId)).length;
    return txnCount + salCount + trCount;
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
            Track real-time balances across Cash, Bank Accounts, E-Wallets, and Trading. Use the 3-dot menu on any account to view its full transaction history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
          const entryCount = getAccountEntryCount(acc);
          const isMenuOpen = openMenuAccountId === acc.id;

          return (
            <div
              key={acc.id}
              className={`relative overflow-visible p-6 rounded-3xl surface-card surface-card-interactive animate-card-rise ${staggerClass} flex flex-col justify-between group`}
            >
              {/* Top Accent Strip (Clipped to top rounded corners) */}
              <div className="pointer-events-none absolute inset-0 rounded-3xl overflow-hidden">
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ backgroundColor: acc.color || '#3B82F6' }}
                />
                <div
                  aria-hidden="true"
                  className="absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-[0.08] blur-2xl transition-opacity duration-300 group-hover:opacity-20"
                  style={{ backgroundColor: acc.color || '#3B82F6' }}
                />
              </div>

              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {hasBrandLogo ? (
                      <BankLogo
                        name={acc.name}
                        institution={acc.institution}
                        currency={acc.currency}
                        size="md"
                      />
                    ) : (
                      <span
                        className="p-2.5 rounded-2xl text-white shadow-xs flex-shrink-0"
                        style={{ backgroundColor: acc.color || '#3B82F6' }}
                      >
                        {getAccountIcon(acc.type)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {acc.name}
                      </h4>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {acc.type} • {acc.currency}
                      </span>
                    </div>
                  </div>

                  {/* 3-Dot Action Menu */}
                  <div className="relative flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuAccountId(isMenuOpen ? null : acc.id);
                      }}
                      className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                      aria-label={`Account options for ${acc.name}`}
                      title="Account History & Options"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isMenuOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 top-10 z-30 w-56 rounded-2xl bg-white dark:bg-[#0B1722] border border-slate-200 dark:border-sky-200/15 shadow-2xl p-1.5 space-y-0.5 animate-in fade-in"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuAccountId(null);
                            setHistoryAccount(acc);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-sky-300 transition-colors text-left"
                        >
                          <span className="flex items-center gap-2">
                            <History className="w-3.5 h-3.5 text-sky-500" />
                            <span>Transaction History</span>
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                            {entryCount}
                          </span>
                        </button>

                        {accounts.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuAccountId(null);
                              setFromAccId(acc.id);
                              const other = accounts.find((a) => a.id !== acc.id);
                              if (other) setToAccId(other.id);
                              setIsTransferOpen(true);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-indigo-500/10 hover:text-indigo-500 transition-colors text-left"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Transfer From Account</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Balance Section */}
                <div className="my-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400 font-medium">
                      Current Balance
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                      {entryCount} {entryCount === 1 ? 'record' : 'records'}
                    </span>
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
              <div className="relative pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                <span>{acc.institution || 'Personal Account'}</span>
                {acc.accountNumber && (
                  <span className="font-mono text-slate-400">{acc.accountNumber}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Account History Modal (Opened via 3-dot menu) */}
      <AccountHistoryModal
        account={historyAccount}
        onClose={() => setHistoryAccount(null)}
      />

      {/* Account Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Add New Account
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-3.5 text-xs">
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
                  Create Account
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
    </div>
  );
};

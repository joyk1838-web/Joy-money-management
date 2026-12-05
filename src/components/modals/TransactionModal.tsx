import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Upload,
  Calendar,
  Clock,
  CreditCard,
  Wallet,
  Sparkles,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  CurrencyCode,
  Transaction,
  TransactionType,
} from '../../types/finance';
import { CURRENCY_SYMBOLS } from '../../utils/currency';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  editTransaction?: Transaction | null;
  defaultType?: TransactionType;
  defaultCategory?: string;
}

const PAYMENT_METHODS = [
  'Cash',
  'Online Banking',
  'Debit Card',
  'Credit Card',
  'Touch n Go eWallet',
  'bKash / Nagad',
  'DuitNow Transfer',
  'GrabPay',
  'Bank Transfer / Wire',
  'Other',
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  editTransaction,
  defaultType = 'expense',
  defaultCategory,
}) => {
  const {
    accounts,
    displayCurrency,
    allIncomeCategories,
    allExpenseCategories,
    addTransaction,
    updateTransaction,
  } = useFinance();

  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState<string>('');
  const [currency, setCurrency] = useState<CurrencyCode>(displayCurrency);
  const [category, setCategory] = useState<string>(allExpenseCategories[0] || 'FOOD & MEALS');
  const [account, setAccount] = useState<string>('');
  const [toAccount, setToAccount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Online Banking');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState<string>(new Date().toTimeString().slice(0, 5));
  const [description, setDescription] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [receiptUrl, setReceiptUrl] = useState<string>('');
  const [excludeFromGoal, setExcludeFromGoal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (editTransaction) {
      setType(editTransaction.type);
      setAmount(editTransaction.amount.toString());
      setCurrency(editTransaction.currency);
      setCategory(editTransaction.category);
      setAccount(editTransaction.account);
      setToAccount(editTransaction.toAccount || '');
      setPaymentMethod(editTransaction.paymentMethod || 'Online Banking');
      setDate(editTransaction.date);
      setTime(editTransaction.time || '12:00');
      setDescription(editTransaction.description || '');
      setNotes(editTransaction.notes || '');
      setReceiptUrl(editTransaction.receiptUrl || '');
      setExcludeFromGoal(Boolean(editTransaction.excludeFromIncomeGoal));
    } else {
      setType(defaultType);
      setAmount('');
      setCurrency(displayCurrency);
      if (defaultCategory) {
        setCategory(defaultCategory);
      } else {
        setCategory(
          defaultType === 'income'
            ? allIncomeCategories[2] || 'Business Income'
            : defaultType === 'transfer'
            ? 'Account Transfer'
            : allExpenseCategories[1] || 'FOOD & MEALS'
        );
      }
      setAccount(accounts[0]?.id || '');
      setToAccount(accounts[1]?.id || '');
      setPaymentMethod('Online Banking');
      setDate(new Date().toISOString().split('T')[0]);
      setTime(new Date().toTimeString().slice(0, 5));
      setDescription('');
      setNotes('');
      setReceiptUrl('');
      setExcludeFromGoal(false);
    }
    setErrorMsg('');
  }, [editTransaction, isOpen, defaultType, defaultCategory, displayCurrency, accounts, allIncomeCategories, allExpenseCategories]);

  if (!isOpen) return null;

  const handleQuickAmount = (val: number) => {
    const current = parseFloat(amount) || 0;
    setAmount((current + val).toString());
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setErrorMsg('Receipt image must be under 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Please enter a valid amount greater than 0.');
      return;
    }

    if (!account) {
      setErrorMsg('Please select an account.');
      return;
    }

    if (type === 'transfer' && account === toAccount) {
      setErrorMsg('Source and destination accounts must be different for transfer.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const payload: Omit<Transaction, 'id' | 'userId' | 'createdAt'> = {
        type,
        amount: parsedAmount,
        currency,
        category,
        account,
        date,
        time: time || new Date().toTimeString().slice(0, 5),
        sourceModule: 'daily',
        excludeFromIncomeGoal: type === 'income' ? excludeFromGoal : undefined,
      };
      if (paymentMethod && paymentMethod.trim()) payload.paymentMethod = paymentMethod.trim();
      if (description && description.trim()) payload.description = description.trim();
      if (notes && notes.trim()) payload.notes = notes.trim();
      if (type === 'transfer' && toAccount) payload.toAccount = toAccount;
      if (receiptUrl) payload.receiptUrl = receiptUrl;

      if (editTransaction) {
        await updateTransaction(editTransaction.id, payload);
      } else {
        await addTransaction(payload);
      }
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save transaction');
    } finally {
      setIsSubmitting(false);
    }
  };

  const availableCategories =
    type === 'income'
      ? allIncomeCategories
      : type === 'expense'
      ? allExpenseCategories
      : ['Account Transfer'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-modal-pop">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editTransaction ? 'Edit Daily Entry' : 'Quick Add Daily Entry'}
              </h3>
              <p className="text-xs text-slate-500">
                {editTransaction ? `ID: ${editTransaction.id}` : 'Real-time Cloud Firestore entry'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs font-medium text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-xl">
              {errorMsg}
            </div>
          )}

          {/* Type Selector */}
          <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 dark:bg-slate-800/70 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                if (allIncomeCategories.includes(category) || category === 'Account Transfer') {
                  setCategory(allExpenseCategories[1] || 'FOOD & MEALS');
                }
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              Expense
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                if (allExpenseCategories.includes(category) || category === 'Account Transfer') {
                  setCategory(allIncomeCategories[2] || 'Business Income');
                }
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              Income
            </button>
            <button
              type="button"
              onClick={() => {
                setType('transfer');
                setCategory('Account Transfer');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                type === 'transfer'
                  ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <RefreshCw className="w-4 h-4" />
              Transfer
            </button>
          </div>

          {/* Amount and Currency */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Amount & Currency
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  {CURRENCY_SYMBOLS[currency]}
                </span>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-lg font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  autoFocus
                />
              </div>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-28 px-3 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                <option value="MYR">MYR (RM)</option>
                <option value="BDT">BDT (৳)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-1">
              {[10, 50, 100, 500, 1000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAmount(val)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-500/10 hover:text-emerald-500 transition-colors flex-shrink-0"
                >
                  +{val}
                </button>
              ))}
            </div>
          </div>

          {/* Category Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Category
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/30">
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all ${
                    category === cat
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Account Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                {type === 'transfer' ? 'From Account' : 'Account'}
              </label>
              <div className="relative">
                <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {type === 'transfer' ? (
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  To Account
                </label>
                <div className="relative">
                  <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <select
                    value={toAccount}
                    onChange={(e) => setToAccount(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  >
                    {accounts
                      .filter((a) => a.id !== account)
                      .map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({acc.currency})
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Payment Method
                </label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Time</label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>
          </div>

          {/* Description & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Description</label>
              <input
                type="text"
                placeholder="e.g. Lunch / Client payment"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Notes (Optional)</label>
              <input
                type="text"
                placeholder="Extra remarks or reference..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {type === 'income' && (
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={excludeFromGoal}
                onChange={(e) => setExcludeFromGoal(e.target.checked)}
                className="rounded border-slate-400 text-emerald-600"
              />
              <span>
                Exclude from 1 Crore Annual Income Goal (e.g. borrowed funds / loan repayment / capital return)
              </span>
            </label>
          )}

          {/* Receipt Upload */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Receipt / Bill Image (Optional)
            </label>
            <div className="flex items-center gap-3">
              <label className="cursor-pointer flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {receiptUrl && (
                <div className="flex items-center gap-2">
                  <img
                    src={receiptUrl}
                    alt="Receipt preview"
                    className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => setReceiptUrl('')}
                    className="text-xs text-rose-500 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-3.5 px-4 rounded-2xl font-bold text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
                type === 'income'
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/25'
                  : type === 'expense'
                  ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-500/25'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/25'
              } disabled:opacity-50`}
            >
              {isSubmitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : editTransaction ? (
                'Save Changes'
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Save Daily Record
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

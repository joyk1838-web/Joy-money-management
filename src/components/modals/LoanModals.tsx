import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Phone,
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
} from 'lucide-react';
import { CurrencyCode, LenderCategory, Payable, Receivable } from '../../types/finance';
import { useFinance } from '../../context/FinanceContext';
import { CURRENCY_SYMBOLS, formatCurrency } from '../../utils/currency';

// =============================
// 1. ADD / EDIT RECEIVABLE MODAL
// =============================
interface ReceivableModalProps {
  isOpen: boolean;
  onClose: () => void;
  editItem?: Receivable | null;
}

export const ReceivableModal: React.FC<ReceivableModalProps> = ({ isOpen, onClose, editItem }) => {
  const { displayCurrency, addReceivable, updateReceivable } = useFinance();

  const [personName, setPersonName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(displayCurrency);
  const [dateGiven, setDateGiven] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editItem) {
      setPersonName(editItem.personName);
      setPhoneNumber(editItem.phoneNumber || '');
      setAmount(editItem.amount.toString());
      setCurrency(editItem.currency);
      setDateGiven(editItem.dateGiven);
      setDueDate(editItem.dueDate);
      setPurpose(editItem.purpose || '');
      setNotes(editItem.notes || '');
    } else {
      setPersonName('');
      setPhoneNumber('');
      setAmount('');
      setCurrency(displayCurrency);
      setDateGiven(new Date().toISOString().split('T')[0]);
      const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setDueDate(nextMonth);
      setPurpose('');
      setNotes('');
    }
  }, [editItem, isOpen, displayCurrency]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!personName.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;

    setIsSubmitting(true);
    try {
      if (editItem) {
        await updateReceivable(editItem.id, {
          personName,
          phoneNumber,
          amount: parsedAmount,
          currency,
          dateGiven,
          dueDate,
          purpose,
          notes,
          remainingAmount: Math.max(0, parsedAmount - (editItem.amountReceived || 0)),
        });
      } else {
        await addReceivable({
          personName,
          phoneNumber,
          amount: parsedAmount,
          currency,
          dateGiven,
          dueDate,
          purpose,
          notes,
          status: 'Pending',
        });
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <ArrowDownLeft className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editItem ? 'Edit Money Owed to Me' : 'New Receivable (Money I Will Receive)'}
              </h3>
              <p className="text-xs text-slate-500">Track funds lent to friends, clients, or colleagues</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-400 mb-1">Borrower / Person&apos;s Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                required
                placeholder="e.g. Anisur Rahman"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Amount Lent</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                  {CURRENCY_SYMBOLS[currency]}
                </span>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              >
                <option value="MYR">MYR (RM)</option>
                <option value="BDT">BDT (৳)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Date Money Given</label>
              <input
                type="date"
                required
                value={dateGiven}
                onChange={(e) => setDateGiven(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Expected Repayment</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Phone Number (Optional)</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="+60 1x-xxxx-xxxx"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Purpose / Reason</label>
              <input
                type="text"
                placeholder="e.g. Emergency assistance"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-400 mb-1">Notes</label>
            <input
              type="text"
              placeholder="e.g. Agreed to pay after next payroll"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 disabled:opacity-50"
            >
              {editItem ? 'Save Changes' : 'Record Money Given'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// =============================
// 2. ADD / EDIT PAYABLE MODAL
// =============================
interface PayableModalProps {
  isOpen: boolean;
  onClose: () => void;
  editItem?: Payable | null;
}

export const PayableModal: React.FC<PayableModalProps> = ({ isOpen, onClose, editItem }) => {
  const { displayCurrency, addPayable, updatePayable } = useFinance();

  const [lenderName, setLenderName] = useState('');
  const [lenderCategory, setLenderCategory] = useState<LenderCategory>('Personal Friend');
  const [loanAccountRef, setLoanAccountRef] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [totalRepaymentAmount, setTotalRepaymentAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(displayCurrency);
  const [loanDate, setLoanDate] = useState(new Date().toISOString().split('T')[0]);
  const [nextPaymentDate, setNextPaymentDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [monthlyInstallment, setMonthlyInstallment] = useState('');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editItem) {
      setLenderName(editItem.lenderName);
      setLenderCategory(editItem.lenderCategory || 'Personal Friend');
      setLoanAccountRef(editItem.loanAccountRef || '');
      setLoanAmount(editItem.loanAmount.toString());
      setTotalRepaymentAmount(
        editItem.totalRepaymentAmount ? editItem.totalRepaymentAmount.toString() : ''
      );
      setCurrency(editItem.currency);
      setLoanDate(editItem.loanDate);
      setNextPaymentDate(editItem.nextPaymentDate || '');
      setDueDate(editItem.dueDate);
      setInterestRate(editItem.interestRate ? editItem.interestRate.toString() : '');
      setMonthlyInstallment(editItem.monthlyInstallment ? editItem.monthlyInstallment.toString() : '');
      setPurpose(editItem.purpose || '');
      setNotes(editItem.notes || '');
    } else {
      setLenderName('');
      setLenderCategory('Personal Friend');
      setLoanAccountRef('');
      setLoanAmount('');
      setTotalRepaymentAmount('');
      setCurrency(displayCurrency);
      setLoanDate(new Date().toISOString().split('T')[0]);
      const nextMo = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const futureDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setNextPaymentDate(nextMo);
      setDueDate(futureDate);
      setInterestRate('');
      setMonthlyInstallment('');
      setPurpose('');
      setNotes('');
    }
  }, [editItem, isOpen, displayCurrency]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(loanAmount);
    if (!lenderName.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;

    setIsSubmitting(true);
    try {
      const common = {
        lenderName,
        lenderCategory,
        loanAccountRef: loanAccountRef.trim() || undefined,
        loanAmount: parsedAmount,
        totalRepaymentAmount: totalRepaymentAmount ? parseFloat(totalRepaymentAmount) : undefined,
        currency,
        loanDate,
        nextPaymentDate: nextPaymentDate || undefined,
        dueDate,
        interestRate: interestRate ? parseFloat(interestRate) : undefined,
        monthlyInstallment: monthlyInstallment ? parseFloat(monthlyInstallment) : undefined,
        purpose,
        notes,
      };

      if (editItem) {
        await updatePayable(editItem.id, {
          ...common,
          remainingBalance: Math.max(0, parsedAmount - (editItem.amountRepaid || 0)),
        });
      } else {
        await addPayable({
          ...common,
          status: 'Active',
        });
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto animate-modal-pop">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
              <ArrowUpRight className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editItem ? 'Edit My Personal Loan' : 'New Loan (My Loans / Payables)'}
              </h3>
              <p className="text-xs text-slate-500">Track Bank, Financial Institution, Friend, or Family loans</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Lender / Institution Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Maybank / Personal Friend"
                value={lenderName}
                onChange={(e) => setLenderName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Lender Category</label>
              <select
                value={lenderCategory}
                onChange={(e) => setLenderCategory(e.target.value as LenderCategory)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              >
                <option value="Bank">Bank</option>
                <option value="Financial Institution">Financial Institution</option>
                <option value="Personal Friend">Personal Friend</option>
                <option value="Family">Family</option>
                <option value="Individual">Individual</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Principal Amount</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                  {CURRENCY_SYMBOLS[currency]}
                </span>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  className="w-full pl-9 pr-2.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Total Contract (Opt.)</label>
              <input
                type="number"
                step="any"
                placeholder="Incl. interest"
                value={totalRepaymentAmount}
                onChange={(e) => setTotalRepaymentAmount(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              >
                <option value="MYR">MYR (RM)</option>
                <option value="BDT">BDT (৳)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Loan Start Date</label>
              <input
                type="date"
                required
                value={loanDate}
                onChange={(e) => setLoanDate(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-400 mb-1">Next Payment</label>
              <input
                type="date"
                value={nextPaymentDate}
                onChange={(e) => setNextPaymentDate(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-400 mb-1">Final Due Date</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Monthly Installment</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 500"
                value={monthlyInstallment}
                onChange={(e) => setMonthlyInstallment(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-400 mb-1">Interest Rate %</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 4.5"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-400 mb-1">Loan Account Ref</label>
              <input
                type="text"
                placeholder="e.g. LN-9981"
                value={loanAccountRef}
                onChange={(e) => setLoanAccountRef(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-400 mb-1">Purpose / Description</label>
            <input
              type="text"
              placeholder="e.g. Personal financing / Capital bridge"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-400 mb-1">Notes</label>
            <input
              type="text"
              placeholder="e.g. Direct debit on 28th"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-500/20 disabled:opacity-50"
            >
              {editItem ? 'Save Changes' : 'Record Loan I Owe'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// =============================
// 3. RECORD LOAN PAYMENT MODAL
// =============================
interface LoanPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: 'receivable_payment' | 'payable_repayment';
  defaultReferenceId?: string;
}

export const LoanPaymentModal: React.FC<LoanPaymentModalProps> = ({
  isOpen,
  onClose,
  defaultType = 'receivable_payment',
  defaultReferenceId = '',
}) => {
  const { receivables, payables, recordLoanPayment } = useFinance();

  const [type, setType] = useState<'receivable_payment' | 'payable_repayment'>(defaultType);
  const [referenceId, setReferenceId] = useState(defaultReferenceId);
  const [principalAmount, setPrincipalAmount] = useState('');
  const [interestAmount, setInterestAmount] = useState('0');
  const [feeAmount, setFeeAmount] = useState('0');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('Online Bank Transfer');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setType(defaultType);
    if (defaultReferenceId) {
      setReferenceId(defaultReferenceId);
    } else {
      if (defaultType === 'receivable_payment' && receivables.length > 0) {
        setReferenceId(receivables[0].id);
      } else if (defaultType === 'payable_repayment' && payables.length > 0) {
        setReferenceId(payables[0].id);
      }
    }
    setInterestAmount('0');
    setFeeAmount('0');
  }, [defaultType, defaultReferenceId, receivables, payables, isOpen]);

  const selectedItem =
    type === 'receivable_payment'
      ? receivables.find((r) => r.id === referenceId)
      : payables.find((p) => p.id === referenceId);

  const remaining = selectedItem
    ? 'remainingAmount' in selectedItem
      ? selectedItem.remainingAmount
      : selectedItem.remainingBalance
    : 0;

  const currency = selectedItem?.currency || 'MYR';

  if (!isOpen) return null;

  const handlePayFullRemaining = () => {
    if (remaining > 0) {
      setPrincipalAmount(remaining.toString());
    }
  };

  const parsedPrincipal = parseFloat(principalAmount) || 0;
  const parsedInterest = type === 'payable_repayment' ? parseFloat(interestAmount) || 0 : 0;
  const parsedFees = type === 'payable_repayment' ? parseFloat(feeAmount) || 0 : 0;
  const totalCash = parsedPrincipal + parsedInterest + parsedFees;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalCash <= 0 || !selectedItem) return;

    setIsSubmitting(true);
    try {
      const personOrLender =
        'personName' in selectedItem ? selectedItem.personName : selectedItem.lenderName;

      await recordLoanPayment({
        type,
        referenceId: selectedItem.id,
        personOrLender,
        amount: totalCash,
        principalAmount: parsedPrincipal,
        interestAmount: parsedInterest,
        feeAmount: parsedFees,
        currency,
        paymentDate,
        paymentMethod,
        notes,
      });

      onClose();
      setPrincipalAmount('');
      setInterestAmount('0');
      setFeeAmount('0');
      setNotes('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <CreditCard className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Record Loan Payment / Installment
              </h3>
              <p className="text-xs text-slate-500">
                Original loan amounts stay preserved; principal is never counted as income/expense
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setType('receivable_payment');
              if (receivables.length > 0) setReferenceId(receivables[0].id);
            }}
            className={`py-2 text-xs font-bold rounded-xl transition-all ${
              type === 'receivable_payment'
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Receive from Others
          </button>
          <button
            type="button"
            onClick={() => {
              setType('payable_repayment');
              if (payables.length > 0) setReferenceId(payables[0].id);
            }}
            className={`py-2 text-xs font-bold rounded-xl transition-all ${
              type === 'payable_repayment'
                ? 'bg-indigo-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Repay My Loan
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-400 mb-1">
              {type === 'receivable_payment' ? 'Select Person Who Paid' : 'Select Loan Being Repaid'}
            </label>
            <select
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
            >
              {type === 'receivable_payment'
                ? receivables.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.personName} — Remaining: {formatCurrency(r.remainingAmount, r.currency)}
                    </option>
                  ))
                : payables.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.lenderName} — Remaining: {formatCurrency(p.remainingBalance, p.currency)}
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-medium text-slate-400">
                {type === 'payable_repayment' ? 'Principal Amount Repaid' : 'Collection Amount'}
              </label>
              {remaining > 0 && (
                <button
                  type="button"
                  onClick={handlePayFullRemaining}
                  className="text-emerald-500 font-bold hover:underline text-[11px]"
                >
                  Pay Full Balance ({formatCurrency(remaining, currency)})
                </button>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                {CURRENCY_SYMBOLS[currency]}
              </span>
              <input
                type="number"
                step="any"
                required
                placeholder="0.00"
                value={principalAmount}
                onChange={(e) => setPrincipalAmount(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold text-base"
                autoFocus
              />
            </div>
          </div>

          {type === 'payable_repayment' && (
            <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-indigo-500/5 border border-indigo-500/20">
              <div>
                <label className="block font-medium text-indigo-400 mb-1">
                  Interest Portion (Expense)
                </label>
                <input
                  type="number"
                  step="any"
                  value={interestAmount}
                  onChange={(e) => setInterestAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="block font-medium text-indigo-400 mb-1">
                  Fee / Charge (Expense)
                </label>
                <input
                  type="number"
                  step="any"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                />
              </div>
              <p className="col-span-2 text-[10px] text-slate-500">
                Total Cash Paid: <strong>{formatCurrency(totalCash, currency)}</strong> — Only Interest + Fees ({formatCurrency(parsedInterest + parsedFees, currency)}) will be logged as a separate expense.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Payment Date</label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
              >
                <option value="Online Bank Transfer">Online Bank Transfer</option>
                <option value="Touch n Go eWallet">Touch n Go eWallet</option>
                <option value="Cash">Physical Cash</option>
                <option value="bKash / Nagad">bKash / Nagad</option>
                <option value="DuitNow Transfer">DuitNow Transfer</option>
                <option value="Other">Other Method</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-400 mb-1">Notes / Reference</label>
            <input
              type="text"
              placeholder="e.g. Month 2 installment via Maybank"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || totalCash <= 0}
              className={`w-full py-3 rounded-xl font-bold text-xs text-white shadow-md disabled:opacity-50 ${
                type === 'receivable_payment'
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/20'
              }`}
            >
              {type === 'receivable_payment' ? 'Confirm Received Payment' : 'Confirm Repayment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

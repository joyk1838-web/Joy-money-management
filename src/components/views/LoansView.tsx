import React, { useState } from 'react';
import {
  HandCoins,
  ArrowDownLeft,
  ArrowUpRight,
  Scale,
  AlertTriangle,
  Plus,
  CreditCard,
  CheckCircle2,
  Clock,
  Phone,
  Search,
  Download,
  FileSpreadsheet,
  Trash2,
  Edit2,
  Bell,
  ChevronRight,
  Users,
  Building2,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Payable, Receivable } from '../../types/finance';
import { formatCurrency } from '../../utils/currency';
import { LoanCharts } from '../charts/LoanCharts';
import { BankLogo } from '../common/BankLogo';
import { LoanPaymentModal, PayableModal, ReceivableModal } from '../modals/LoanModals';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const LoansView: React.FC = () => {
  const {
    receivables,
    payables,
    loanPayments,
    loanReminders,
    borrowerRegister,
    loanSummary,
    displayCurrency,
    deleteReceivable,
    deletePayable,
    deleteLoanPayment,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'receivables' | 'borrowers' | 'payables' | 'payments' | 'reminders'
  >('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals state
  const [isRecModalOpen, setIsRecModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<Receivable | null>(null);

  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [editingPay, setEditingPay] = useState<Payable | null>(null);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentModalType, setPaymentModalType] = useState<
    'receivable_payment' | 'payable_repayment'
  >('receivable_payment');
  const [paymentReferenceId, setPaymentReferenceId] = useState('');

  // Quick action helpers
  const handleOpenReceivePayment = (recId?: string) => {
    setPaymentModalType('receivable_payment');
    setPaymentReferenceId(recId || receivables[0]?.id || '');
    setIsPaymentModalOpen(true);
  };

  const handleOpenRepayLoan = (payId?: string) => {
    setPaymentModalType('payable_repayment');
    setPaymentReferenceId(payId || payables[0]?.id || '');
    setIsPaymentModalOpen(true);
  };

  // Filtered Receivables
  const filteredReceivables = receivables.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        r.personName.toLowerCase().includes(q) ||
        r.purpose?.toLowerCase().includes(q) ||
        r.phoneNumber?.includes(q) ||
        r.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Filtered Borrowers
  const filteredBorrowers = borrowerRegister.filter((b) => {
    if (statusFilter !== 'all' && b.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        b.personName.toLowerCase().includes(q) ||
        b.phoneNumber?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Filtered Payables
  const filteredPayables = payables.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.lenderName.toLowerCase().includes(q) ||
        p.lenderCategory?.toLowerCase().includes(q) ||
        p.loanAccountRef?.toLowerCase().includes(q) ||
        p.purpose?.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Export Loan Summary to Excel
  const handleExportLoanExcel = () => {
    const wb = XLSX.utils.book_new();

    const recData = receivables.map((r, i) => ({
      '#': i + 1,
      ID: r.id,
      'Person Name': r.personName,
      Phone: r.phoneNumber || '-',
      'Amount Lent': r.amount,
      Currency: r.currency,
      'Amount Received': r.amountReceived,
      'Remaining Balance': r.remainingAmount,
      'Date Given': r.dateGiven,
      'Due Date': r.dueDate,
      Status: r.status,
      Purpose: r.purpose || '-',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(recData), 'A_Money_I_Will_Receive');

    const borData = borrowerRegister.map((b, i) => ({
      '#': i + 1,
      'Borrower Name': b.personName,
      Phone: b.phoneNumber || '-',
      [`Total Lent (${displayCurrency})`]: Number(b.totalLentDisplay.toFixed(2)),
      [`Total Collected (${displayCurrency})`]: Number(b.totalCollectedDisplay.toFixed(2)),
      [`Remaining Owed (${displayCurrency})`]: Number(b.remainingOwedDisplay.toFixed(2)),
      'Active Records': b.activeCount,
      'Nearest Due Date': b.nearestDueDate || '-',
      Status: b.status,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(borData), 'B_Borrowers_Register');

    const payData = payables.map((p, i) => ({
      '#': i + 1,
      ID: p.id,
      'Lender Name': p.lenderName,
      Category: p.lenderCategory || 'Personal',
      'Loan Ref': p.loanAccountRef || '-',
      'Principal Amount': p.loanAmount,
      Currency: p.currency,
      'Principal Repaid': p.amountRepaid,
      'Remaining Principal': p.remainingBalance,
      'Interest Paid': p.interestPaid || 0,
      'Fees Paid': p.feesPaid || 0,
      'Interest Rate %': p.interestRate || 0,
      'Monthly Installment': p.monthlyInstallment || 0,
      'Loan Date': p.loanDate,
      'Next Payment Date': p.nextPaymentDate || '-',
      'Final Due Date': p.dueDate,
      Status: p.status,
      Purpose: p.purpose || '-',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(payData), 'C_My_Personal_Loans');

    const paymHistory = loanPayments.map((lp, i) => ({
      '#': i + 1,
      ID: lp.id,
      Type: lp.type === 'receivable_payment' ? 'Collection Received' : 'Repayment Made',
      'Person / Lender': lp.personOrLender,
      'Total Paid': lp.amount,
      Principal: lp.principalAmount ?? lp.amount,
      'Interest Expense': lp.interestAmount || 0,
      'Fee Expense': lp.feeAmount || 0,
      Currency: lp.currency,
      'Payment Date': lp.paymentDate,
      Method: lp.paymentMethod || 'Standard',
      Notes: lp.notes || '-',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(paymHistory), 'Payment_History');

    const dateStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `JOY_FINANCE_LOANS_REPORT_${dateStr}.xlsx`);
  };

  // Export Loan Summary to PDF
  const handleExportLoanPDF = () => {
    const doc = new jsPDF();
    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text('JOY PERSONAL FINANCE PRO — LOANS & RECEIVABLES', 14, 20);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Owner: MD JOY HOSSEN  |  Generated on: ${dateStr}`, 14, 26);

    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 32, 182, 24, 3, 3, 'FD');

    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('MONEY I WILL RECEIVE', 20, 40);
    doc.text('TOTAL LOAN I OWE', 80, 40);
    doc.text('NET LOAN BALANCE', 140, 40);

    doc.setFontSize(12);
    doc.setTextColor(16, 185, 129);
    doc.text(formatCurrency(loanSummary.totalReceivables, displayCurrency), 20, 50);

    doc.setTextColor(239, 68, 68);
    doc.text(formatCurrency(loanSummary.totalPayables, displayCurrency), 80, 50);

    doc.setTextColor(
      loanSummary.netLoanBalance >= 0 ? 16 : 239,
      loanSummary.netLoanBalance >= 0 ? 185 : 68,
      129
    );
    doc.text(formatCurrency(loanSummary.netLoanBalance, displayCurrency), 140, 50);

    const recTable = receivables.map((r) => [
      r.personName,
      formatCurrency(r.amount, r.currency),
      formatCurrency(r.amountReceived, r.currency),
      formatCurrency(r.remainingAmount, r.currency),
      r.dueDate,
      r.status,
    ]);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('A. Money I Will Receive (Receivables)', 14, 66);

    autoTable(doc, {
      startY: 70,
      head: [['Person Name', 'Given', 'Received', 'Remaining', 'Due Date', 'Status']],
      body: recTable,
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
    });

    const lastY = (doc as any).lastAutoTable.finalY + 12;
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('C. My Personal Loans (Payables)', 14, lastY);

    const payTable = payables.map((p) => [
      `${p.lenderName}${p.lenderCategory ? ` (${p.lenderCategory})` : ''}`,
      formatCurrency(p.loanAmount, p.currency),
      formatCurrency(p.amountRepaid, p.currency),
      formatCurrency(p.remainingBalance, p.currency),
      p.nextPaymentDate || p.dueDate,
      p.status,
    ]);

    autoTable(doc, {
      startY: lastY + 4,
      head: [['Lender Name', 'Principal', 'Repaid', 'Remaining', 'Next / Due', 'Status']],
      body: payTable,
      theme: 'striped',
      headStyles: { fillColor: [99, 102, 241], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
    });

    const fileNameDate = new Date().toISOString().split('T')[0];
    doc.save(`JOY_FINANCE_LOANS_REPORT_${fileNameDate}.pdf`);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-emerald-500/10 text-emerald-500">
              <HandCoins className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
              Personal Loan & Money Tracking
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Principal repayments never inflate expenses — loan interest & fees are tracked separately
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportLoanExcel}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportLoanPDF}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/20 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingRec(null);
              setIsRecModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Lent Money</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingPay(null);
              setIsPayModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Borrowed Loan</span>
          </button>
        </div>
      </div>

      {/* 1. FINANCIAL OVERVIEW: 4 Primary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total I Will Receive
            </span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight mt-1">
            {formatCurrency(loanSummary.totalReceivables, displayCurrency)}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {loanSummary.activeBorrowersCount} active borrower{loanSummary.activeBorrowersCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Loan I Owe
            </span>
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight mt-1">
            {formatCurrency(loanSummary.totalPayables, displayCurrency)}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Outstanding principal I must repay
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Net Loan Position
            </span>
            <span className="p-2 rounded-xl bg-teal-500/10 text-teal-500">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div
            className={`text-2xl font-black tracking-tight mt-1 ${
              loanSummary.netLoanBalance >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(loanSummary.netLoanBalance, displayCurrency, { showSign: true })}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {loanSummary.netLoanBalance >= 0 ? 'Net positive asset position' : 'Net borrowing liability'}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Overdue
            </span>
            <span className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 tracking-tight mt-1">
            {formatCurrency(loanSummary.totalOverdue, displayCurrency)}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {loanSummary.overdueReceivablesCount + loanSummary.overduePayablesCount} accounts past due date
          </p>
        </div>
      </div>

      {/* Secondary 4-Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Received This Month
          </span>
          <span className="text-base font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
            {formatCurrency(loanSummary.totalReceivedThisMonth, displayCurrency)}
          </span>
          <span className="text-[10px] text-slate-500">
            All-time: {formatCurrency(loanSummary.totalCollectionsAllTime, displayCurrency, { compact: true })}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Repaid This Month
          </span>
          <span className="text-base font-black text-indigo-600 dark:text-indigo-400 mt-0.5 block">
            {formatCurrency(loanSummary.totalRepaidThisMonth, displayCurrency)}
          </span>
          <span className="text-[10px] text-slate-500">
            All-time: {formatCurrency(loanSummary.totalLoanRepaidAllTime, displayCurrency, { compact: true })}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Bank / Institution Loans
          </span>
          <span className="text-base font-black text-slate-900 dark:text-white mt-0.5 block">
            {formatCurrency(loanSummary.bankLoanDebt, displayCurrency)}
          </span>
          <span className="text-[10px] text-slate-500">
            Personal / Friend: {formatCurrency(loanSummary.personalLoanDebt, displayCurrency, { compact: true })}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Active Borrowers Count
          </span>
          <span className="text-base font-black text-slate-900 dark:text-white mt-0.5 block">
            {loanSummary.activeBorrowersCount} {loanSummary.activeBorrowersCount === 1 ? 'Person' : 'People'}
          </span>
          <span className="text-[10px] text-slate-500">
            {borrowerRegister.length} total unique people
          </span>
        </div>
      </div>

      {/* Module Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-2xl overflow-x-auto border border-slate-200/80 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Analytics & Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('receivables')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'receivables'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-slate-500 hover:text-emerald-500'
          }`}
        >
          <ArrowDownLeft className="w-3.5 h-3.5" />
          A. Money I Will Receive ({receivables.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('borrowers')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'borrowers'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-teal-500'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          B. People Who Borrowed ({borrowerRegister.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payables')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'payables'
              ? 'bg-indigo-500 text-white shadow-sm'
              : 'text-slate-500 hover:text-indigo-500'
          }`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          C. My Personal Loans ({payables.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'payments'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Payment History ({loanPayments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reminders')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'reminders'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Bell className="w-3.5 h-3.5 text-amber-500" />
          Reminders ({loanReminders.length})
        </button>
      </div>

      {/* =========================================
          TAB 1: OVERVIEW & ANALYTICS CHARTS
      ========================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <LoanCharts
            receivables={receivables}
            payables={payables}
            loanPayments={loanPayments}
            currency={displayCurrency}
          />

          {/* Quick Action Split Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                    A. Pending Collections
                  </h4>
                  <p className="text-xs text-slate-500">People who owe you money</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('receivables')}
                  className="text-xs font-bold text-emerald-500 hover:underline flex items-center gap-1"
                >
                  View All <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {receivables.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No receivables recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {receivables.slice(0, 4).map((r) => (
                    <div key={r.id} className="py-3 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">
                          {r.personName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Due: {r.dueDate} • {r.status}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400 block">
                          {formatCurrency(r.remainingAmount, r.currency)}
                        </span>
                        {r.remainingAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => handleOpenReceivePayment(r.id)}
                            className="text-[10px] font-bold text-emerald-500 hover:underline"
                          >
                            + Record Payment
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                    C. Upcoming Loan Repayments
                  </h4>
                  <p className="text-xs text-slate-500">Money you must repay</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('payables')}
                  className="text-xs font-bold text-indigo-500 hover:underline flex items-center gap-1"
                >
                  View All <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {payables.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No personal loans recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {payables.slice(0, 4).map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">
                          {p.lenderName}{' '}
                          {p.lenderCategory && (
                            <span className="text-[10px] font-normal text-slate-400">({p.lenderCategory})</span>
                          )}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Next/Due: {p.nextPaymentDate || p.dueDate} • {p.status}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-sm text-indigo-600 dark:text-indigo-400 block">
                          {formatCurrency(p.remainingBalance, p.currency)}
                        </span>
                        {p.remainingBalance > 0 && (
                          <button
                            type="button"
                            onClick={() => handleOpenRepayLoan(p.id)}
                            className="text-[10px] font-bold text-indigo-500 hover:underline"
                          >
                            + Repay Now
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          TAB 2: A. MONEY I WILL RECEIVE (RECEIVABLES)
      ========================================= */}
      {activeTab === 'receivables' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search person, phone, purpose..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Fully Paid">Fully Paid</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredReceivables.length === 0 ? (
              <div className="col-span-full py-12 text-center text-slate-400 text-xs">
                No receivables found. Click &quot;Lent Money&quot; to record a new loan given to someone.
              </div>
            ) : (
              filteredReceivables.map((rec) => {
                const percentReceived = Math.min(
                  100,
                  Math.round(((rec.amountReceived || 0) / Math.max(1, rec.amount)) * 100)
                );
                const isOverdue =
                  rec.status === 'Overdue' ||
                  (rec.remainingAmount > 0 && rec.dueDate < new Date().toISOString().split('T')[0]);

                return (
                  <div
                    key={rec.id}
                    className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              rec.status === 'Fully Paid'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : isOverdue
                                ? 'bg-rose-500/10 text-rose-500'
                                : 'bg-amber-500/10 text-amber-500'
                            }`}
                          >
                            {isOverdue && rec.status !== 'Fully Paid' ? 'Overdue' : rec.status}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">{rec.id}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRec(rec);
                              setIsRecModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteReceivable(rec.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1 mb-3">
                        <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                          {rec.personName}
                        </h4>
                        {rec.phoneNumber && (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <Phone className="w-3 h-3 text-emerald-500" />
                            <span>{rec.phoneNumber}</span>
                          </div>
                        )}
                        {rec.purpose && <p className="text-[11px] text-slate-500">{rec.purpose}</p>}
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2 mb-3">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-slate-400">Remaining to Collect</span>
                          <span className="font-black text-base text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(rec.remainingAmount, rec.currency)}
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            style={{ width: `${percentReceived}%` }}
                            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                          />
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                          <span>Received: {formatCurrency(rec.amountReceived, rec.currency)}</span>
                          <span>Original: {formatCurrency(rec.amount, rec.currency)}</span>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-500 space-y-1 mb-4">
                        <div className="flex items-center justify-between">
                          <span>Given Date:</span>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {rec.dateGiven}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Repayment Due:</span>
                          <span
                            className={`font-bold ${
                              isOverdue ? 'text-rose-500' : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {rec.dueDate}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      {rec.remainingAmount > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleOpenReceivePayment(rec.id)}
                          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all"
                        >
                          + Record Payment Received
                        </button>
                      ) : (
                        <div className="text-center py-2 text-xs font-bold text-emerald-500 flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Fully Settled
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =========================================
          TAB 3: B. PEOPLE WHO BORROWED FROM ME (PERSON-WISE REGISTER)
      ========================================= */}
      {activeTab === 'borrowers' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  B. People Who Borrowed From Me (Person-Wise Register)
                </h3>
                <p className="text-xs text-slate-500">
                  Consolidated borrower balances grouped by person across all receivable entries
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter borrower name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {filteredBorrowers.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                No borrowers recorded yet. Add a Receivable when someone borrows money from you.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Person</th>
                      <th className="py-3 px-4 text-right">Total Lent</th>
                      <th className="py-3 px-4 text-right">Collected</th>
                      <th className="py-3 px-4 text-right">Remaining Owed</th>
                      <th className="py-3 px-4">Active / Due</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredBorrowers.map((b) => (
                      <tr
                        key={b.personName}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {b.personName}
                          </span>
                          {b.phoneNumber && (
                            <span className="text-[10px] text-slate-400">{b.phoneNumber}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-700 dark:text-slate-300">
                          {formatCurrency(b.totalLentDisplay, displayCurrency)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(b.totalCollectedDisplay, displayCurrency)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900 dark:text-white">
                          {formatCurrency(b.remainingOwedDisplay, displayCurrency)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-slate-700 dark:text-slate-300 block">
                            {b.activeCount} active
                          </span>
                          {b.nearestDueDate && (
                            <span className="text-[10px] text-slate-400">
                              Next due: {b.nearestDueDate}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              b.status === 'Fully Paid'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : b.status === 'Overdue'
                                ? 'bg-rose-500/10 text-rose-500'
                                : 'bg-amber-500/10 text-amber-500'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery(b.personName);
                              setStatusFilter('all');
                              setActiveTab('receivables');
                            }}
                            className="text-xs font-bold text-emerald-500 hover:underline"
                          >
                            View Loans
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================
          TAB 4: C. MY PERSONAL LOANS (PAYABLES)
      ========================================= */}
      {activeTab === 'payables' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search lender, bank, category, account ref..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="all">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Partially Repaid">Partially Repaid</option>
                <option value="Fully Paid">Fully Paid</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPayables.length === 0 ? (
              <div className="col-span-full py-12 text-center text-slate-400 text-xs">
                No payables found. Click &quot;Borrowed Loan&quot; to record a loan from a friend, bank, or institution.
              </div>
            ) : (
              filteredPayables.map((pay) => {
                const percentRepaid = Math.min(
                  100,
                  Math.round(((pay.amountRepaid || 0) / Math.max(1, pay.loanAmount)) * 100)
                );
                const checkDue = pay.nextPaymentDate || pay.dueDate;
                const isOverdue =
                  pay.status === 'Overdue' ||
                  (pay.remainingBalance > 0 && checkDue < new Date().toISOString().split('T')[0]);

                return (
                  <div
                    key={pay.id}
                    className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              pay.status === 'Fully Paid'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : isOverdue
                                ? 'bg-rose-500/10 text-rose-500'
                                : 'bg-indigo-500/10 text-indigo-500'
                            }`}
                          >
                            {isOverdue && pay.status !== 'Fully Paid' ? 'Overdue' : pay.status}
                          </span>
                          {pay.lenderCategory && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 flex items-center gap-1">
                              <Building2 className="w-2.5 h-2.5" />
                              {pay.lenderCategory}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPay(pay);
                              setIsPayModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePayable(pay.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1 mb-3">
                        <div className="flex items-center gap-2">
                          <BankLogo name={pay.lenderName} size="sm" />
                          <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {pay.lenderName}
                          </h4>
                        </div>
                        {pay.loanAccountRef && (
                          <span className="text-[10px] font-mono text-slate-400 block">
                            Ref: {pay.loanAccountRef}
                          </span>
                        )}
                        {pay.purpose && <p className="text-[11px] text-slate-500">{pay.purpose}</p>}
                        {pay.monthlyInstallment && (
                          <span className="text-[11px] font-semibold text-indigo-500 block">
                            Installment: {formatCurrency(pay.monthlyInstallment, pay.currency)}/mo
                          </span>
                        )}
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2 mb-3">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-slate-400">Remaining Principal</span>
                          <span className="font-black text-base text-indigo-600 dark:text-indigo-400">
                            {formatCurrency(pay.remainingBalance, pay.currency)}
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            style={{ width: `${percentRepaid}%` }}
                            className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                          />
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                          <span>Principal Repaid: {formatCurrency(pay.amountRepaid, pay.currency)}</span>
                          <span>Original: {formatCurrency(pay.loanAmount, pay.currency)}</span>
                        </div>
                        {((pay.interestPaid || 0) > 0 || (pay.feesPaid || 0) > 0) && (
                          <div className="flex items-center justify-between text-[10px] text-amber-500 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                            <span>Interest Paid: {formatCurrency(pay.interestPaid || 0, pay.currency)}</span>
                            <span>Fees: {formatCurrency(pay.feesPaid || 0, pay.currency)}</span>
                          </div>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-500 space-y-1 mb-4">
                        <div className="flex items-center justify-between">
                          <span>Loan Date:</span>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {pay.loanDate}
                          </span>
                        </div>
                        {pay.nextPaymentDate && (
                          <div className="flex items-center justify-between">
                            <span>Next Payment:</span>
                            <span
                              className={`font-bold ${
                                isOverdue ? 'text-rose-500' : 'text-indigo-500'
                              }`}
                            >
                              {pay.nextPaymentDate}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span>Final Due Date:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {pay.dueDate}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      {pay.remainingBalance > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleOpenRepayLoan(pay.id)}
                          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition-all"
                        >
                          + Repay Loan Installment
                        </button>
                      ) : (
                        <div className="text-center py-2 text-xs font-bold text-emerald-500 flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Fully Repaid
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =========================================
          TAB 5: PAYMENT HISTORY SUB-LEDGER
      ========================================= */}
      {activeTab === 'payments' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Loan & Receivable Payment Ledger
              </h3>
              <p className="text-xs text-slate-500">
                Audited principal vs interest & fee split synced automatically with loan balances
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOpenReceivePayment()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Payment</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Payment ID & Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Person / Lender</th>
                  <th className="py-3 px-4">Method & Note</th>
                  <th className="py-3 px-4 text-right">Principal</th>
                  <th className="py-3 px-4 text-right">Interest / Fees</th>
                  <th className="py-3 px-4 text-right">Total Cash</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loanPayments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  loanPayments.map((lp) => {
                    const interestAndFees = (lp.interestAmount || 0) + (lp.feeAmount || 0);
                    const principal =
                      lp.principalAmount !== undefined
                        ? lp.principalAmount
                        : Math.max(0, lp.amount - interestAndFees);

                    return (
                      <tr
                        key={lp.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono text-[10px] text-slate-400 block">{lp.id}</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {lp.paymentDate}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              lp.type === 'receivable_payment'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : 'bg-indigo-500/10 text-indigo-500'
                            }`}
                          >
                            {lp.type === 'receivable_payment' ? 'Collection Received' : 'Repayment Paid'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          {lp.personOrLender}
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-slate-700 dark:text-slate-300 block">
                            {lp.paymentMethod || 'Standard'}
                          </span>
                          <span className="text-[10px] text-slate-400">{lp.notes || '-'}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-700 dark:text-slate-300">
                          {formatCurrency(principal, lp.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-amber-500">
                          {interestAndFees > 0 ? formatCurrency(interestAndFees, lp.currency) : '-'}
                        </td>
                        <td className="py-3 px-4 text-right font-black text-sm">
                          <span
                            className={
                              lp.type === 'receivable_payment' ? 'text-emerald-500' : 'text-indigo-500'
                            }
                          >
                            {lp.type === 'receivable_payment' ? '+' : '-'}{' '}
                            {formatCurrency(lp.amount, lp.currency)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => deleteLoanPayment(lp.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================
          TAB 6: REMINDERS
      ========================================= */}
      {activeTab === 'reminders' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Active Loan Due-Date Reminders
              </h3>
              <p className="text-xs text-slate-500">
                Automated alerts for money you must collect and installments you must repay
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {loanReminders.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  All loans and receivables are completely settled! No active reminders.
                </p>
              ) : (
                loanReminders.map((rem) => {
                  const isOverdue = rem.status === 'overdue';

                  return (
                    <div
                      key={rem.id}
                      className="py-3.5 flex items-center justify-between gap-3 group hover:bg-slate-50/80 dark:hover:bg-slate-800/40 rounded-xl px-2 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`p-2 rounded-xl flex-shrink-0 ${
                            isOverdue
                              ? 'bg-rose-500/10 text-rose-500'
                              : rem.referenceType === 'receivable'
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'bg-indigo-500/10 text-indigo-500'
                          }`}
                        >
                          {isOverdue ? <AlertTriangle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {rem.title}
                            </span>
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                isOverdue
                                  ? 'bg-rose-500/10 text-rose-500'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                              }`}
                            >
                              {isOverdue ? 'OVERDUE' : 'UPCOMING'}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 block mt-0.5">
                            Due Date: {rem.dueDate}
                          </span>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="text-sm font-black text-slate-900 dark:text-white block">
                          {formatCurrency(rem.amount, rem.currency)}
                        </span>
                        {rem.referenceType === 'receivable' ? (
                          <button
                            type="button"
                            onClick={() => handleOpenReceivePayment(rem.referenceId)}
                            className="text-[10px] font-bold text-emerald-500 hover:underline"
                          >
                            Collect Now
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenRepayLoan(rem.referenceId)}
                            className="text-[10px] font-bold text-indigo-500 hover:underline"
                          >
                            Repay Now
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ReceivableModal
        isOpen={isRecModalOpen}
        onClose={() => setIsRecModalOpen(false)}
        editItem={editingRec}
      />

      <PayableModal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        editItem={editingPay}
      />

      <LoanPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        defaultType={paymentModalType}
        defaultReferenceId={paymentReferenceId}
      />
    </div>
  );
};

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Transaction, CurrencyCode } from '../types/finance';
import { formatCurrency } from './currency';
import { MonthlyReportBundle } from './financeCalculations';

export function exportTransactionsToExcel(
  transactions: Transaction[],
  _currency: CurrencyCode,
  reportTitle: string = 'Financial_Report'
) {
  const data = transactions.map((t, idx) => ({
    '#': idx + 1,
    'Transaction ID': t.id,
    Date: t.date,
    Time: t.time || '-',
    Type: t.type.toUpperCase(),
    Category: t.category,
    Amount: t.amount,
    Currency: t.currency,
    Account: t.account,
    'Payment Method': t.paymentMethod || '-',
    Description: t.description || '-',
    Notes: t.notes || '-',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Transactions');

  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `JOY_FINANCE_${reportTitle}_${dateStr}.xlsx`);
}

export function exportReportToPDF(
  transactions: Transaction[],
  currency: CurrencyCode,
  summary: {
    totalIncome: number;
    totalExpense: number;
    netSavings: number;
    periodLabel: string;
  },
  reportBundle?: MonthlyReportBundle
) {
  const doc = new jsPDF();
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Header Title
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('JOY PERSONAL FINANCE PRO — FINANCIAL REPORT', 14, 20);

  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Owner: MD JOY HOSSEN  |  Generated on: ${dateStr}`, 14, 27);
  doc.text(`Report Period: ${summary.periodLabel}  |  Display Currency: ${currency}`, 14, 32);

  // Summary Metrics Box
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, 38, 182, 24, 3, 3, 'FD');

  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('TOTAL INCOME', 20, 46);
  doc.text('TOTAL EXPENSES', 80, 46);
  doc.text('NET SAVINGS', 140, 46);

  doc.setFontSize(12);
  doc.setTextColor(16, 185, 129);
  doc.text(formatCurrency(summary.totalIncome, currency), 20, 56);

  doc.setTextColor(239, 68, 68);
  doc.text(formatCurrency(summary.totalExpense, currency), 80, 56);

  doc.setTextColor(
    summary.netSavings >= 0 ? 16 : 239,
    summary.netSavings >= 0 ? 185 : 68,
    summary.netSavings >= 0 ? 129 : 68
  );
  doc.text(formatCurrency(summary.netSavings, currency), 140, 56);

  let nextY = 70;

  if (reportBundle) {
    // Sections A-E Structured Table
    autoTable(doc, {
      startY: nextY,
      head: [['Financial Section', 'Metric', 'Value']],
      body: [
        ['A. Income Summary', 'Job Salary', formatCurrency(reportBundle.salaryIncome, currency)],
        ['A. Income Summary', 'Trading Realized Net P&L', formatCurrency(reportBundle.tradingNet, currency)],
        ['A. Income Summary', 'Business / Freelancing', formatCurrency(reportBundle.businessFreelanceIncome, currency)],
        ['A. Income Summary', 'Other Realized Income', formatCurrency(reportBundle.otherIncome, currency)],
        ['B. Expense Summary', 'Highest Category', reportBundle.highestExpenseCategory ? `${reportBundle.highestExpenseCategory.category} (${formatCurrency(reportBundle.highestExpenseCategory.amount, currency)})` : '-'],
        ['C. Financial Summary', 'Opening Balance', formatCurrency(reportBundle.openingBalance, currency)],
        ['C. Financial Summary', 'Closing Balance', formatCurrency(reportBundle.closingBalance, currency)],
        ['D. Loan Summary', 'Collections / Repaid Principal', `${formatCurrency(reportBundle.collectionsReceived, currency)} / ${formatCurrency(reportBundle.loanPrincipalRepaid, currency)}`],
        ['D. Loan Summary', 'Outstanding Receivables / Payables', `${formatCurrency(reportBundle.outstandingReceivables, currency)} / ${formatCurrency(reportBundle.outstandingPayables, currency)}`],
        ['E. Annual 1Cr+ Goal (BDT)', 'YTD Realized vs Target', `${formatCurrency(reportBundle.annualGoalProgress.actualIncomeBDT, 'BDT')} / ${formatCurrency(reportBundle.annualGoalProgress.targetBDT, 'BDT')} (${reportBundle.annualGoalProgress.completionPercent.toFixed(2)}%)`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255], fontSize: 8.5 },
      bodyStyles: { fontSize: 8 },
    });
    nextY = ((doc as any).lastAutoTable?.finalY || nextY) + 10;
  }

  // Table of Transactions
  const tableData = transactions.slice(0, 100).map((t) => [
    `${t.date}${t.time ? ` ${t.time}` : ''}`,
    t.type.toUpperCase(),
    t.category,
    t.account,
    formatCurrency(t.amount, t.currency),
    t.description || '-',
  ]);

  autoTable(doc, {
    startY: nextY,
    head: [['Date & Time', 'Type', 'Category', 'Account', 'Amount', 'Description']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [51, 65, 85],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const fileNameDate = new Date().toISOString().split('T')[0];
  doc.save(`JOY_FINANCE_Report_${summary.periodLabel.replace(/\s+/g, '_')}_${fileNameDate}.pdf`);
}

export function exportYearlyReportToExcel(
  reportBundle: MonthlyReportBundle,
  currency: CurrencyCode
) {
  const wb = XLSX.utils.book_new();

  const monthlySheetData = reportBundle.yearlyMonthlyTrend.map((m) => ({
    Month: `${m.label} ${reportBundle.year}`,
    [`Income (${currency})`]: Number(m.income.toFixed(2)),
    [`Job Salary (${currency})`]: Number(m.salary.toFixed(2)),
    [`Trading Net (${currency})`]: Number(m.tradingNet.toFixed(2)),
    [`Other Income (${currency})`]: Number(m.otherIncome.toFixed(2)),
    [`Expenses (${currency})`]: Number(m.expense.toFixed(2)),
    [`Net Savings (${currency})`]: Number(m.savings.toFixed(2)),
    [`Loan Collected (${currency})`]: Number(m.loanCollected.toFixed(2)),
    [`Loan Repaid (${currency})`]: Number(m.loanRepaid.toFixed(2)),
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(monthlySheetData), `Yearly_${reportBundle.year}`);

  const goalSheetData = reportBundle.annualGoalProgress.monthlyBreakdown.map((g) => ({
    Month: `${g.label} ${reportBundle.year}`,
    'Job Salary (BDT)': Number(g.salaryBDT.toFixed(2)),
    'Trading Realized Net (BDT)': Number(g.tradingNetBDT.toFixed(2)),
    'Other Realized Income (BDT)': Number(g.otherIncomeBDT.toFixed(2)),
    'Month Total (BDT)': Number(g.totalBDT.toFixed(2)),
    'Cumulative YTD (BDT)': Number(g.cumulativeBDT.toFixed(2)),
    'Goal Target (BDT)': reportBundle.annualGoalProgress.targetBDT,
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(goalSheetData), '1Cr_Annual_Goal_BDT');

  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `JOY_FINANCE_YEARLY_${reportBundle.year}_${dateStr}.xlsx`);
}

export function exportYearlyReportToPDF(
  reportBundle: MonthlyReportBundle,
  currency: CurrencyCode
) {
  const doc = new jsPDF();
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(`JOY PERSONAL FINANCE PRO — ${reportBundle.year} YEARLY REPORT`, 14, 20);

  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Owner: MD JOY HOSSEN  |  Generated: ${dateStr}  |  Currency: ${currency}`, 14, 27);

  const totalAnnualInc = reportBundle.yearlyMonthlyTrend.reduce((s, m) => s + m.income, 0);
  const totalAnnualExp = reportBundle.yearlyMonthlyTrend.reduce((s, m) => s + m.expense, 0);
  const totalAnnualSav = totalAnnualInc - totalAnnualExp;

  autoTable(doc, {
    startY: 34,
    head: [['Annual Summary Metric', 'Value']],
    body: [
      [`Total ${reportBundle.year} Realized Income`, formatCurrency(totalAnnualInc, currency)],
      [`Total ${reportBundle.year} Expenses`, formatCurrency(totalAnnualExp, currency)],
      [`Total ${reportBundle.year} Net Savings`, formatCurrency(totalAnnualSav, currency)],
      ['Annual Goal Target (BDT)', formatCurrency(reportBundle.annualGoalProgress.targetBDT, 'BDT')],
      ['Annual Goal Realized YTD (BDT)', `${formatCurrency(reportBundle.annualGoalProgress.actualIncomeBDT, 'BDT')} (${reportBundle.annualGoalProgress.completionPercent.toFixed(2)}%)`],
      ['Outstanding Receivables / Loan Debt', `${formatCurrency(reportBundle.outstandingReceivables, currency)} / ${formatCurrency(reportBundle.outstandingPayables, currency)}`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
  });

  const nextY = ((doc as any).lastAutoTable?.finalY || 90) + 10;

  autoTable(doc, {
    startY: nextY,
    head: [['Month', 'Salary', 'Trading Net', 'Other Inc', 'Total Income', 'Expenses', 'Net Savings']],
    body: reportBundle.yearlyMonthlyTrend.map((m) => [
      m.label,
      formatCurrency(m.salary, currency, { compact: true }),
      formatCurrency(m.tradingNet, currency, { compact: true }),
      formatCurrency(m.otherIncome, currency, { compact: true }),
      formatCurrency(m.income, currency, { compact: true }),
      formatCurrency(m.expense, currency, { compact: true }),
      formatCurrency(m.savings, currency, { compact: true }),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
  });

  const fileNameDate = new Date().toISOString().split('T')[0];
  doc.save(`JOY_FINANCE_YEARLY_${reportBundle.year}_${fileNameDate}.pdf`);
}

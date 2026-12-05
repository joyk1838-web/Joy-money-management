import {
  Account,
  AnnualGoalProgress,
  BorrowerRegisterEntry,
  Budget,
  CurrencyCode,
  ExchangeRates,
  FinancialSummary,
  LoanPayment,
  LoanReminder,
  LoanSummary,
  MonthlyGoalSlice,
  Payable,
  Receivable,
  SavingsGoal,
  SalaryRecord,
  TradingRecord,
  Transaction,
} from '../types/finance';
import { convertCurrency } from './currency';

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const NON_INCOME_GOAL_CATEGORIES = [
  'loan received',
  'borrowed money',
  'loan repayment received',
  'receivable collection',
  'loan collection',
  'account transfer',
  'trading deposit',
  'capital deposit',
  'trading withdrawal',
  'capital withdrawal',
  'transfer',
];

const CAPITAL_EXPENSE_EXCLUSION_CATEGORIES = [
  'trading deposit',
  'capital deposit',
  'trading withdrawal',
  'capital withdrawal',
  'loan principal repayment',
  'principal repayment',
  'account transfer',
];

/**
 * Strictly determines whether a transaction represents eligible realized income
 * (excludes borrowed loans, loan collections, internal transfers, and capital deposits/withdrawals).
 */
export function isEligibleRealizedIncome(txn: Transaction): boolean {
  if (txn.type !== 'income') return false;
  if (txn.excludeFromIncomeGoal || txn.isCapitalTransfer) return false;
  if (txn.sourceModule === 'salary' || txn.sourceModule === 'trading') {
    // Dedicated salaryRecords and tradingRecords collections handle salary & trading P&L
    // unless a transaction was manually added without a linkedRecordId
    if (txn.linkedRecordId) return false;
  }
  const catLower = (txn.category || '').trim().toLowerCase();
  const descLower = (txn.description || '').trim().toLowerCase();
  if (NON_INCOME_GOAL_CATEGORIES.some((c) => catLower === c || catLower.includes(c))) {
    return false;
  }
  if (
    descLower.includes('loan borrowed') ||
    descLower.includes('loan repayment collected') ||
    descLower.includes('capital deposit')
  ) {
    return false;
  }
  return true;
}

/**
 * Strictly determines whether a transaction is a true expense
 * (excludes internal transfers, trading capital deposits/withdrawals, and pure loan principal).
 */
export function isTrueExpense(txn: Transaction): boolean {
  if (txn.type !== 'expense') return false;
  if (txn.isCapitalTransfer) return false;
  const catLower = (txn.category || '').trim().toLowerCase();
  if (CAPITAL_EXPENSE_EXCLUSION_CATEGORIES.some((c) => catLower === c)) {
    return false;
  }
  return true;
}

/**
 * Computes real-time balance per account across transactions, salary credits,
 * trading deposits/withdrawals, and realized trading P&L.
 */
export function computeAccountBalances(
  accounts: Account[],
  transactions: Transaction[],
  salaryRecords: SalaryRecord[],
  tradingRecords: TradingRecord[],
  exchangeRates: ExchangeRates
): Record<string, number> {
  const balances: Record<string, number> = {};

  accounts.forEach((acc) => {
    balances[acc.id] = acc.initialBalance || 0;
  });

  transactions.forEach((txn) => {
    const acc = accounts.find((a) => a.id === txn.account || a.name === txn.account);
    if (acc) {
      const txnInAccCurrency = convertCurrency(txn.amount, txn.currency, acc.currency, exchangeRates);
      if (txn.type === 'income') {
        balances[acc.id] = (balances[acc.id] || 0) + txnInAccCurrency;
      } else if (txn.type === 'expense' || txn.type === 'transfer') {
        balances[acc.id] = (balances[acc.id] || 0) - txnInAccCurrency;
      }
    }

    if (txn.type === 'transfer' && txn.toAccount) {
      const toAcc = accounts.find((a) => a.id === txn.toAccount || a.name === txn.toAccount);
      if (toAcc) {
        const txnInToCurrency = convertCurrency(txn.amount, txn.currency, toAcc.currency, exchangeRates);
        balances[toAcc.id] = (balances[toAcc.id] || 0) + txnInToCurrency;
      }
    }
  });

  // Credit linked account for Salary records (no duplicate transaction needed)
  salaryRecords.forEach((sal) => {
    if (!sal.accountId) return;
    const acc = accounts.find((a) => a.id === sal.accountId || a.name === sal.accountId);
    if (!acc) return;
    const amt = convertCurrency(sal.totalAmount, sal.currency, acc.currency, exchangeRates);
    balances[acc.id] = (balances[acc.id] || 0) + amt;
  });

  // Reflect trading capital movement & realized P&L on linked trading account
  tradingRecords.forEach((tr) => {
    if (!tr.accountId) return;
    const acc = accounts.find((a) => a.id === tr.accountId || a.name === tr.accountId);
    if (!acc) return;
    const netCashChange = (tr.deposits || 0) - (tr.withdrawals || 0) + (tr.netResult || 0);
    const converted = convertCurrency(netCashChange, tr.currency, acc.currency, exchangeRates);
    balances[acc.id] = (balances[acc.id] || 0) + converted;
  });

  return balances;
}

/**
 * Computes all Dashboard KPI metrics including today's/weekly/monthly cashflows,
 * salary income, trading realized P&L, category spending, and budget alerts.
 */
export function computeFinancialSummary(params: {
  accounts: Account[];
  accountBalances: Record<string, number>;
  transactions: Transaction[];
  salaryRecords: SalaryRecord[];
  tradingRecords: TradingRecord[];
  budgets: Budget[];
  goals: SavingsGoal[];
  displayCurrency: CurrencyCode;
  exchangeRates: ExchangeRates;
}): {
  summary: FinancialSummary;
  categorySpending: Record<string, number>;
  alerts: {
    id: string;
    category: string;
    percent: number;
    spent: number;
    limit: number;
    type: 'warning' | 'danger';
  }[];
} {
  const {
    accounts,
    accountBalances,
    transactions,
    salaryRecords,
    tradingRecords,
    budgets,
    goals,
    displayCurrency,
    exchangeRates,
  } = params;

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentMonthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;

  let totalBalance = 0;
  accounts.forEach((acc) => {
    const balanceInNative = accountBalances[acc.id] ?? acc.initialBalance;
    totalBalance += convertCurrency(balanceInNative, acc.currency, displayCurrency, exchangeRates);
  });

  let todayIncome = 0;
  let todayExpense = 0;
  let weeklyIncome = 0;
  let weeklyExpense = 0;
  let monthlyOtherIncome = 0;
  let monthlyExpense = 0;
  let monthlySalaryIncome = 0;
  let monthlyTradingProfitLoss = 0;
  const spendingMap: Record<string, number> = {};

  transactions.forEach((txn) => {
    const amt = convertCurrency(txn.amount, txn.currency, displayCurrency, exchangeRates);
    const eligibleInc = isEligibleRealizedIncome(txn);
    const trueExp = isTrueExpense(txn);

    if (txn.date === todayStr) {
      if (eligibleInc) todayIncome += amt;
      if (trueExp) todayExpense += amt;
    }

    if (txn.date >= sevenDaysAgoStr && txn.date <= todayStr) {
      if (eligibleInc) weeklyIncome += amt;
      if (trueExp) weeklyExpense += amt;
    }

    if (txn.date.startsWith(currentMonthPrefix)) {
      if (eligibleInc) monthlyOtherIncome += amt;
      if (trueExp) {
        monthlyExpense += amt;
        spendingMap[txn.category] = (spendingMap[txn.category] || 0) + amt;
      }
    }
  });

  salaryRecords.forEach((sal) => {
    const amt = convertCurrency(sal.totalAmount, sal.currency, displayCurrency, exchangeRates);
    const dateKey = sal.paymentDate || '';
    const monthMatch =
      (sal.salaryMonth && sal.salaryMonth === currentMonthPrefix) ||
      dateKey.startsWith(currentMonthPrefix);

    if (dateKey === todayStr) todayIncome += amt;
    if (dateKey >= sevenDaysAgoStr && dateKey <= todayStr) weeklyIncome += amt;
    if (monthMatch) monthlySalaryIncome += amt;
  });

  tradingRecords.forEach((tr) => {
    const netAmt = convertCurrency(tr.netResult, tr.currency, displayCurrency, exchangeRates);
    const dateKey = tr.tradingDate || '';

    if (dateKey === todayStr) todayIncome += netAmt;
    if (dateKey >= sevenDaysAgoStr && dateKey <= todayStr) weeklyIncome += netAmt;
    if (dateKey.startsWith(currentMonthPrefix)) monthlyTradingProfitLoss += netAmt;
  });

  const monthlyIncome = monthlyOtherIncome + monthlySalaryIncome + monthlyTradingProfitLoss;

  let totalSavingsInGoals = 0;
  goals.forEach((g) => {
    totalSavingsInGoals += convertCurrency(g.currentSavings, g.currency, displayCurrency, exchangeRates);
  });

  let monthlyBudgetTotal = 0;
  budgets.forEach((b) => {
    monthlyBudgetTotal += convertCurrency(b.monthlyLimit, b.currency, displayCurrency, exchangeRates);
  });

  const netSavings = monthlyIncome - monthlyExpense;
  const remainingMonthlyBudget = Math.max(0, monthlyBudgetTotal - monthlyExpense);
  const savingsRatePercentage =
    monthlyIncome > 0 ? Math.max(0, Math.min(100, (netSavings / monthlyIncome) * 100)) : 0;

  let topCategory: { category: string; amount: number } | null = null;
  let highestSpend = 0;
  Object.entries(spendingMap).forEach(([cat, amt]) => {
    if (amt > highestSpend) {
      highestSpend = amt;
      topCategory = { category: cat, amount: amt };
    }
  });

  const daysPassed = Math.max(1, now.getDate());
  const dailyAverageExpense = monthlyExpense / daysPassed;

  const alertList: {
    id: string;
    category: string;
    percent: number;
    spent: number;
    limit: number;
    type: 'warning' | 'danger';
  }[] = [];

  budgets.forEach((bgt) => {
    const limitInDisplay = convertCurrency(bgt.monthlyLimit, bgt.currency, displayCurrency, exchangeRates);
    const spent = spendingMap[bgt.category] || 0;
    const ratio = limitInDisplay > 0 ? (spent / limitInDisplay) * 100 : 0;

    if (ratio >= 100) {
      alertList.push({
        id: bgt.id,
        category: bgt.category,
        percent: Math.round(ratio),
        spent,
        limit: limitInDisplay,
        type: 'danger',
      });
    } else if (ratio >= 80) {
      alertList.push({
        id: bgt.id,
        category: bgt.category,
        percent: Math.round(ratio),
        spent,
        limit: limitInDisplay,
        type: 'warning',
      });
    }
  });

  return {
    summary: {
      totalBalance,
      todayIncome,
      todayExpense,
      todayNetCashFlow: todayIncome - todayExpense,
      weeklyIncome,
      weeklyExpense,
      weeklyNetCashFlow: weeklyIncome - weeklyExpense,
      monthlyIncome,
      monthlyExpense,
      monthlySalaryIncome,
      monthlyTradingProfitLoss,
      monthlyOtherIncome,
      netSavings,
      totalSavingsInGoals,
      monthlyBudget: monthlyBudgetTotal,
      remainingMonthlyBudget,
      savingsRatePercentage,
      topSpendingCategory: topCategory,
      dailyAverageExpense,
    },
    categorySpending: spendingMap,
    alerts: alertList,
  };
}

/**
 * Computes Annual 1+ Crore BDT Income Goal progress for a target calendar year.
 * Strictly counts ONLY realized income (Salary + Trading Realized P&L + Eligible Other Income).
 */
export function computeAnnualGoalProgress(params: {
  year: number;
  targetBDT: number;
  transactions: Transaction[];
  salaryRecords: SalaryRecord[];
  tradingRecords: TradingRecord[];
  exchangeRates: ExchangeRates;
}): AnnualGoalProgress {
  const { year, targetBDT, transactions, salaryRecords, tradingRecords, exchangeRates } = params;
  const yearPrefix = `${year}-`;

  const slices: MonthlyGoalSlice[] = MONTH_NAMES_SHORT.map((label, idx) => ({
    monthIndex: idx,
    label,
    salaryBDT: 0,
    tradingNetBDT: 0,
    otherIncomeBDT: 0,
    totalBDT: 0,
    cumulativeBDT: 0,
  }));

  salaryRecords.forEach((sal) => {
    const monthKey = sal.salaryMonth || sal.paymentDate?.slice(0, 7) || '';
    if (!monthKey.startsWith(yearPrefix)) return;
    const mIdx = parseInt(monthKey.slice(5, 7), 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      slices[mIdx].salaryBDT += convertCurrency(sal.totalAmount, sal.currency, 'BDT', exchangeRates);
    }
  });

  tradingRecords.forEach((tr) => {
    if (!tr.tradingDate?.startsWith(yearPrefix)) return;
    const mIdx = parseInt(tr.tradingDate.slice(5, 7), 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      slices[mIdx].tradingNetBDT += convertCurrency(tr.netResult, tr.currency, 'BDT', exchangeRates);
    }
  });

  transactions.forEach((txn) => {
    if (!txn.date?.startsWith(yearPrefix)) return;
    if (!isEligibleRealizedIncome(txn)) return;
    const mIdx = parseInt(txn.date.slice(5, 7), 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      slices[mIdx].otherIncomeBDT += convertCurrency(txn.amount, txn.currency, 'BDT', exchangeRates);
    }
  });

  let runningCumulative = 0;
  let salaryContributionBDT = 0;
  let tradingNetContributionBDT = 0;
  let otherIncomeContributionBDT = 0;

  slices.forEach((slice) => {
    slice.totalBDT = slice.salaryBDT + slice.tradingNetBDT + slice.otherIncomeBDT;
    runningCumulative += slice.totalBDT;
    slice.cumulativeBDT = runningCumulative;
    salaryContributionBDT += slice.salaryBDT;
    tradingNetContributionBDT += slice.tradingNetBDT;
    otherIncomeContributionBDT += slice.otherIncomeBDT;
  });

  const actualIncomeBDT = Math.max(0, runningCumulative);
  const safeTarget = Math.max(1, targetBDT || 10000000);
  const remainingBDT = Math.max(0, safeTarget - actualIncomeBDT);
  const completionPercent = Math.min(999, (actualIncomeBDT / safeTarget) * 100);

  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const totalDaysInYear = isLeapYear ? 366 : 365;
  const now = new Date();
  let daysElapsed = totalDaysInYear;
  let daysRemaining = 0;

  if (now.getFullYear() === year) {
    const startOfYear = new Date(year, 0, 1);
    daysElapsed = Math.max(1, Math.floor((now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    daysRemaining = Math.max(1, totalDaysInYear - daysElapsed + 1);
  } else if (now.getFullYear() < year) {
    daysElapsed = 0;
    daysRemaining = totalDaysInYear;
  }

  const monthlyTargetBDT = safeTarget / 12;
  const dailyAverageTargetBDT = safeTarget / totalDaysInYear;
  const requiredDailyAverageBDT = daysRemaining > 0 ? remainingBDT / daysRemaining : remainingBDT;

  return {
    year,
    targetBDT: safeTarget,
    actualIncomeBDT,
    remainingBDT,
    completionPercent,
    monthlyTargetBDT,
    dailyAverageTargetBDT,
    requiredDailyAverageBDT,
    salaryContributionBDT,
    tradingNetContributionBDT,
    otherIncomeContributionBDT,
    daysElapsed,
    daysRemaining,
    monthlyBreakdown: slices,
  };
}

/**
 * Computes Loan & Receivable analytics, reminders, and person-wise borrower register.
 */
export function computeLoanAnalytics(params: {
  receivables: Receivable[];
  payables: Payable[];
  loanPayments: LoanPayment[];
  displayCurrency: CurrencyCode;
  exchangeRates: ExchangeRates;
}): {
  loanSummary: LoanSummary;
  loanReminders: LoanReminder[];
  borrowerRegister: BorrowerRegisterEntry[];
} {
  const { receivables, payables, loanPayments, displayCurrency, exchangeRates } = params;
  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  let totalRec = 0;
  let overdueRecCount = 0;
  let totalOverdue = 0;

  const borrowerMap = new Map<string, BorrowerRegisterEntry>();

  receivables.forEach((r) => {
    const amtDisplay = convertCurrency(r.amount, r.currency, displayCurrency, exchangeRates);
    const recvdDisplay = convertCurrency(r.amountReceived || 0, r.currency, displayCurrency, exchangeRates);
    const remDisplay = convertCurrency(r.remainingAmount, r.currency, displayCurrency, exchangeRates);

    totalRec += remDisplay;

    const isOverdue = r.remainingAmount > 0 && r.dueDate < today;
    if (isOverdue) {
      overdueRecCount++;
      totalOverdue += remDisplay;
    }

    const key = r.personName.trim().toLowerCase();
    const existing = borrowerMap.get(key);
    if (!existing) {
      borrowerMap.set(key, {
        personName: r.personName.trim(),
        phoneNumber: r.phoneNumber,
        totalLentDisplay: amtDisplay,
        totalCollectedDisplay: recvdDisplay,
        remainingOwedDisplay: remDisplay,
        activeCount: r.remainingAmount > 0 ? 1 : 0,
        overdueCount: isOverdue ? 1 : 0,
        nearestDueDate: r.remainingAmount > 0 ? r.dueDate : undefined,
        status: isOverdue ? 'Overdue' : r.status,
      });
    } else {
      existing.totalLentDisplay += amtDisplay;
      existing.totalCollectedDisplay += recvdDisplay;
      existing.remainingOwedDisplay += remDisplay;
      if (r.remainingAmount > 0) existing.activeCount += 1;
      if (isOverdue) existing.overdueCount += 1;
      if (!existing.phoneNumber && r.phoneNumber) existing.phoneNumber = r.phoneNumber;
      if (
        r.remainingAmount > 0 &&
        (!existing.nearestDueDate || r.dueDate < existing.nearestDueDate)
      ) {
        existing.nearestDueDate = r.dueDate;
      }
      if (existing.overdueCount > 0) {
        existing.status = 'Overdue';
      } else if (existing.remainingOwedDisplay <= 0) {
        existing.status = 'Fully Paid';
      } else if (existing.totalCollectedDisplay > 0) {
        existing.status = 'Partially Paid';
      } else {
        existing.status = 'Pending';
      }
    }
  });

  let totalPay = 0;
  let overduePayCount = 0;
  let bankLoanDebt = 0;
  let personalLoanDebt = 0;

  payables.forEach((p) => {
    const remainingInDisplay = convertCurrency(p.remainingBalance, p.currency, displayCurrency, exchangeRates);
    totalPay += remainingInDisplay;

    if (p.lenderCategory === 'Bank' || p.lenderCategory === 'Financial Institution') {
      bankLoanDebt += remainingInDisplay;
    } else {
      personalLoanDebt += remainingInDisplay;
    }

    const dueCheck = p.nextPaymentDate || p.dueDate;
    if (p.remainingBalance > 0 && dueCheck < today) {
      overduePayCount++;
      totalOverdue += remainingInDisplay;
    }
  });

  let totalReceivedThisMonth = 0;
  let totalRepaidThisMonth = 0;
  let totalCollectionsAllTime = 0;
  let totalLoanRepaidAllTime = 0;

  loanPayments.forEach((lp) => {
    const pDate = new Date(lp.paymentDate);
    const isThisMonth = pDate.getFullYear() === currentYear && pDate.getMonth() === currentMonth;
    const amtInDisplay = convertCurrency(lp.amount, lp.currency, displayCurrency, exchangeRates);

    if (lp.type === 'receivable_payment') {
      totalCollectionsAllTime += amtInDisplay;
      if (isThisMonth) totalReceivedThisMonth += amtInDisplay;
    } else {
      totalLoanRepaidAllTime += amtInDisplay;
      if (isThisMonth) totalRepaidThisMonth += amtInDisplay;
    }
  });

  const reminders: LoanReminder[] = [];

  receivables.forEach((r) => {
    if (r.remainingAmount > 0) {
      const isOverdue = r.dueDate < today;
      reminders.push({
        id: `rem-rec-${r.id}`,
        userId: r.userId,
        referenceId: r.id,
        referenceType: 'receivable',
        title: `Collect from ${r.personName} (${r.purpose || 'Personal Receivable'})`,
        dueDate: r.dueDate,
        amount: r.remainingAmount,
        currency: r.currency,
        status: isOverdue ? 'overdue' : 'upcoming',
      });
    }
  });

  payables.forEach((p) => {
    if (p.remainingBalance > 0) {
      const effectiveDue = p.nextPaymentDate || p.dueDate;
      const isOverdue = effectiveDue < today;
      reminders.push({
        id: `rem-pay-${p.id}`,
        userId: p.userId,
        referenceId: p.id,
        referenceType: 'payable',
        title: `Repay ${p.lenderName}${p.loanAccountRef ? ` (${p.loanAccountRef})` : ''}`,
        dueDate: effectiveDue,
        amount: p.monthlyInstallment || p.remainingBalance,
        currency: p.currency,
        status: isOverdue ? 'overdue' : 'upcoming',
      });
    }
  });

  reminders.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  const borrowerRegister = Array.from(borrowerMap.values()).sort(
    (a, b) => b.remainingOwedDisplay - a.remainingOwedDisplay
  );

  return {
    loanSummary: {
      totalReceivables: totalRec,
      totalPayables: totalPay,
      netLoanBalance: totalRec - totalPay,
      totalOverdue,
      overdueReceivablesCount: overdueRecCount,
      overduePayablesCount: overduePayCount,
      totalReceivedThisMonth,
      totalRepaidThisMonth,
      totalLoanRepaidAllTime,
      totalCollectionsAllTime,
      bankLoanDebt,
      personalLoanDebt,
      activeBorrowersCount: borrowerRegister.filter((b) => b.remainingOwedDisplay > 0).length,
    },
    loanReminders: reminders,
    borrowerRegister,
  };
}

export interface MonthlyReportBundle {
  year: number;
  monthIndex: number; // 0..11
  monthKey: string;
  monthLabel: string;
  // Section A: Income Summary
  salaryIncome: number;
  tradingRealizedProfit: number;
  tradingRealizedLoss: number;
  tradingFees: number;
  tradingNet: number;
  businessFreelanceIncome: number;
  otherIncome: number;
  totalIncome: number;
  // Section B: Expense Summary
  totalExpense: number;
  highestExpenseCategory: { category: string; amount: number } | null;
  lowestExpenseCategory: { category: string; amount: number } | null;
  categoryBreakdown: { category: string; amount: number; percentage: number }[];
  // Section C: Financial Summary
  openingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  netSavings: number;
  closingBalance: number;
  cashFlowStatus: 'Surplus' | 'Deficit' | 'Balanced';
  savingsRate: number;
  // Section D: Loan Summary
  newMoneyLent: number;
  newLoansBorrowed: number;
  collectionsReceived: number;
  loanPrincipalRepaid: number;
  loanInterestAndFeesPaid: number;
  outstandingReceivables: number;
  outstandingPayables: number;
  // Section E: Annual Goal Progress (BDT)
  annualGoalProgress: AnnualGoalProgress;
  monthContributionBDT: number;
  // Section F: Performance Analysis
  prevMonthIncome: number;
  prevMonthExpense: number;
  prevMonthSavings: number;
  incomeGrowthPercent: number | null;
  expenseGrowthPercent: number | null;
  biggestIncomeSource: { source: string; amount: number } | null;
  // Full 12-month series for selected year (charts & yearly report)
  yearlyMonthlyTrend: {
    monthIndex: number;
    label: string;
    monthKey: string;
    income: number;
    expense: number;
    savings: number;
    salary: number;
    tradingNet: number;
    otherIncome: number;
    loanCollected: number;
    loanRepaid: number;
  }[];
  filteredTransactions: Transaction[];
}

export function computeMonthlyReport(params: {
  year: number;
  monthIndex: number; // 0..11
  accounts: Account[];
  transactions: Transaction[];
  salaryRecords: SalaryRecord[];
  tradingRecords: TradingRecord[];
  receivables: Receivable[];
  payables: Payable[];
  loanPayments: LoanPayment[];
  annualGoalTargetBDT: number;
  displayCurrency: CurrencyCode;
  exchangeRates: ExchangeRates;
}): MonthlyReportBundle {
  const {
    year,
    monthIndex,
    accounts,
    transactions,
    salaryRecords,
    tradingRecords,
    receivables,
    payables,
    loanPayments,
    annualGoalTargetBDT,
    displayCurrency,
    exchangeRates,
  } = params;

  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const monthLabel = new Date(year, monthIndex, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // Helper to compute totals for any YYYY-MM key
  const getMonthMetrics = (targetMonthKey: string) => {
    let sal = 0;
    let trProfit = 0;
    let trLoss = 0;
    let trFees = 0;
    let trNet = 0;
    let bizInc = 0;
    let othInc = 0;
    let exp = 0;
    const catMap: Record<string, number> = {};
    const txns: Transaction[] = [];

    salaryRecords.forEach((s) => {
      const m = s.salaryMonth || s.paymentDate?.slice(0, 7);
      if (m === targetMonthKey) {
        sal += convertCurrency(s.totalAmount, s.currency, displayCurrency, exchangeRates);
      }
    });

    tradingRecords.forEach((t) => {
      if (t.tradingDate?.startsWith(targetMonthKey)) {
        trProfit += convertCurrency(t.realizedProfit, t.currency, displayCurrency, exchangeRates);
        trLoss += convertCurrency(t.realizedLoss, t.currency, displayCurrency, exchangeRates);
        trFees += convertCurrency(t.tradingFees, t.currency, displayCurrency, exchangeRates);
        trNet += convertCurrency(t.netResult, t.currency, displayCurrency, exchangeRates);
      }
    });

    transactions.forEach((txn) => {
      if (!txn.date?.startsWith(targetMonthKey)) return;
      txns.push(txn);
      const amt = convertCurrency(txn.amount, txn.currency, displayCurrency, exchangeRates);
      if (isEligibleRealizedIncome(txn)) {
        const cLower = txn.category.toLowerCase();
        if (
          cLower.includes('business') ||
          cLower.includes('freelanc') ||
          cLower.includes('online') ||
          cLower.includes('commission')
        ) {
          bizInc += amt;
        } else {
          othInc += amt;
        }
      } else if (isTrueExpense(txn)) {
        exp += amt;
        catMap[txn.category] = (catMap[txn.category] || 0) + amt;
      }
    });

    return {
      sal,
      trProfit,
      trLoss,
      trFees,
      trNet,
      bizInc,
      othInc,
      totalIncome: sal + trNet + bizInc + othInc,
      exp,
      catMap,
      txns,
    };
  };

  const currentM = getMonthMetrics(monthKey);

  // Previous month
  const prevDate = new Date(year, monthIndex - 1, 1);
  const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  const prevM = getMonthMetrics(prevMonthKey);

  const incomeGrowthPercent =
    prevM.totalIncome > 0
      ? ((currentM.totalIncome - prevM.totalIncome) / prevM.totalIncome) * 100
      : null;
  const expenseGrowthPercent =
    prevM.exp > 0 ? ((currentM.exp - prevM.exp) / prevM.exp) * 100 : null;

  const categoryBreakdown = Object.entries(currentM.catMap)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: currentM.exp > 0 ? Math.round((amount / currentM.exp) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const highestExpenseCategory =
    categoryBreakdown.length > 0
      ? { category: categoryBreakdown[0].category, amount: categoryBreakdown[0].amount }
      : null;
  const lowestExpenseCategory =
    categoryBreakdown.length > 0
      ? {
          category: categoryBreakdown[categoryBreakdown.length - 1].category,
          amount: categoryBreakdown[categoryBreakdown.length - 1].amount,
        }
      : null;

  // Opening balance up to the start of selected month
  const monthStartStr = `${monthKey}-01`;
  let openingBalance = 0;
  accounts.forEach((acc) => {
    openingBalance += convertCurrency(acc.initialBalance || 0, acc.currency, displayCurrency, exchangeRates);
  });
  transactions.forEach((txn) => {
    if (txn.date < monthStartStr) {
      const amt = convertCurrency(txn.amount, txn.currency, displayCurrency, exchangeRates);
      if (txn.type === 'income') openingBalance += amt;
      else if (txn.type === 'expense') openingBalance -= amt;
    }
  });
  salaryRecords.forEach((s) => {
    const d = s.paymentDate || `${s.salaryMonth}-01`;
    if (d < monthStartStr) {
      openingBalance += convertCurrency(s.totalAmount, s.currency, displayCurrency, exchangeRates);
    }
  });
  tradingRecords.forEach((t) => {
    if (t.tradingDate < monthStartStr) {
      openingBalance += convertCurrency(
        (t.deposits || 0) - (t.withdrawals || 0) + (t.netResult || 0),
        t.currency,
        displayCurrency,
        exchangeRates
      );
    }
  });

  const netSavings = currentM.totalIncome - currentM.exp;
  const closingBalance = openingBalance + netSavings;
  const cashFlowStatus: 'Surplus' | 'Deficit' | 'Balanced' =
    netSavings > 0.01 ? 'Surplus' : netSavings < -0.01 ? 'Deficit' : 'Balanced';
  const savingsRate =
    currentM.totalIncome > 0
      ? Math.max(0, Math.min(100, (netSavings / currentM.totalIncome) * 100))
      : 0;

  // Section D: Loan Summary for selected month + outstanding totals
  let newMoneyLent = 0;
  let newLoansBorrowed = 0;
  let collectionsReceived = 0;
  let loanPrincipalRepaid = 0;
  let loanInterestAndFeesPaid = 0;
  let outstandingReceivables = 0;
  let outstandingPayables = 0;

  receivables.forEach((r) => {
    outstandingReceivables += convertCurrency(r.remainingAmount, r.currency, displayCurrency, exchangeRates);
    if (r.dateGiven?.startsWith(monthKey)) {
      newMoneyLent += convertCurrency(r.amount, r.currency, displayCurrency, exchangeRates);
    }
  });

  payables.forEach((p) => {
    outstandingPayables += convertCurrency(p.remainingBalance, p.currency, displayCurrency, exchangeRates);
    if (p.loanDate?.startsWith(monthKey)) {
      newLoansBorrowed += convertCurrency(p.loanAmount, p.currency, displayCurrency, exchangeRates);
    }
  });

  loanPayments.forEach((lp) => {
    if (!lp.paymentDate?.startsWith(monthKey)) return;
    const totalAmt = convertCurrency(lp.amount, lp.currency, displayCurrency, exchangeRates);
    if (lp.type === 'receivable_payment') {
      collectionsReceived += totalAmt;
    } else {
      const interest = convertCurrency(lp.interestAmount || 0, lp.currency, displayCurrency, exchangeRates);
      const fees = convertCurrency(lp.feeAmount || 0, lp.currency, displayCurrency, exchangeRates);
      const principal =
        lp.principalAmount !== undefined
          ? convertCurrency(lp.principalAmount, lp.currency, displayCurrency, exchangeRates)
          : Math.max(0, totalAmt - interest - fees);
      loanPrincipalRepaid += principal;
      loanInterestAndFeesPaid += interest + fees;
    }
  });

  const annualGoalProgress = computeAnnualGoalProgress({
    year,
    targetBDT: annualGoalTargetBDT,
    transactions,
    salaryRecords,
    tradingRecords,
    exchangeRates,
  });

  const monthContributionBDT = annualGoalProgress.monthlyBreakdown[monthIndex]?.totalBDT || 0;

  const sources = [
    { source: 'Job Salary', amount: currentM.sal },
    { source: 'Trading Realized P&L', amount: currentM.trNet },
    { source: 'Business / Freelancing', amount: currentM.bizInc },
    { source: 'Other Realized Income', amount: currentM.othInc },
  ].filter((s) => s.amount > 0);
  sources.sort((a, b) => b.amount - a.amount);
  const biggestIncomeSource = sources[0] || null;

  // Build full 12-month Jan-Dec trend for selected year
  const yearlyMonthlyTrend = MONTH_NAMES_SHORT.map((label, idx) => {
    const mk = `${year}-${String(idx + 1).padStart(2, '0')}`;
    const mData = getMonthMetrics(mk);
    let loanCollected = 0;
    let loanRepaid = 0;
    loanPayments.forEach((lp) => {
      if (!lp.paymentDate?.startsWith(mk)) return;
      const amt = convertCurrency(lp.amount, lp.currency, displayCurrency, exchangeRates);
      if (lp.type === 'receivable_payment') loanCollected += amt;
      else loanRepaid += amt;
    });
    return {
      monthIndex: idx,
      label,
      monthKey: mk,
      income: mData.totalIncome,
      expense: mData.exp,
      savings: mData.totalIncome - mData.exp,
      salary: mData.sal,
      tradingNet: mData.trNet,
      otherIncome: mData.bizInc + mData.othInc,
      loanCollected,
      loanRepaid,
    };
  });

  return {
    year,
    monthIndex,
    monthKey,
    monthLabel,
    salaryIncome: currentM.sal,
    tradingRealizedProfit: currentM.trProfit,
    tradingRealizedLoss: currentM.trLoss,
    tradingFees: currentM.trFees,
    tradingNet: currentM.trNet,
    businessFreelanceIncome: currentM.bizInc,
    otherIncome: currentM.othInc,
    totalIncome: currentM.totalIncome,
    totalExpense: currentM.exp,
    highestExpenseCategory,
    lowestExpenseCategory,
    categoryBreakdown,
    openingBalance,
    totalInflow: currentM.totalIncome,
    totalOutflow: currentM.exp,
    netSavings,
    closingBalance,
    cashFlowStatus,
    savingsRate,
    newMoneyLent,
    newLoansBorrowed,
    collectionsReceived,
    loanPrincipalRepaid,
    loanInterestAndFeesPaid,
    outstandingReceivables,
    outstandingPayables,
    annualGoalProgress,
    monthContributionBDT,
    prevMonthIncome: prevM.totalIncome,
    prevMonthExpense: prevM.exp,
    prevMonthSavings: prevM.totalIncome - prevM.exp,
    incomeGrowthPercent,
    expenseGrowthPercent,
    biggestIncomeSource,
    yearlyMonthlyTrend,
    filteredTransactions: currentM.txns,
  };
}

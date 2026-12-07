export type CurrencyCode = 'MYR' | 'BDT' | 'USD';

export type TransactionType = 'income' | 'expense' | 'transfer';

export const INCOME_CATEGORIES = [
  'Job Salary',
  'Trading Income',
  'Business Income',
  'Freelancing',
  'Online Income',
  'Commission',
  'Gifts',
  'Other Income',
] as const;

export const EXPENSE_CATEGORIES = [
  'FREE FIRE',
  'FOOD & MEALS',
  'TRADING EXPENSE',
  'ONLINE SHOPPING',
  'GIRLFRIEND (GF)',
  'MOBILE & INTERNET',
  'CLAUDE SUBSCRIPTION',
  'TRANSPORT',
  'SELF TREAT',
  'FAMILY SUPPORT',
  'ACCOMMODATION',
  'MEDICAL',
  'OTHER EXPENSES',
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number] | string;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number] | string;

export type AccountType = 'cash' | 'bank' | 'ewallet' | 'other';

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  currency: CurrencyCode;
  initialBalance: number;
  color: string;
  accountNumber?: string;
  institution?: string;
  createdAt?: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  amount: number;
  currency: CurrencyCode;
  category: string;
  paymentMethod?: string;
  account: string; // Account ID or Name
  toAccount?: string; // For transfers
  description?: string;
  notes?: string;
  receiptUrl?: string; // Base64 or URL
  sourceCollection?: 'transactions' | 'income' | 'expenses';
  sourceModule?: 'daily' | 'salary' | 'trading' | 'loan_interest' | 'loan_fee' | 'other';
  isCapitalTransfer?: boolean;
  excludeFromIncomeGoal?: boolean;
  linkedRecordId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SalaryRecord {
  id: string;
  userId: string;
  employer: string;
  paymentDate: string; // YYYY-MM-DD
  salaryMonth: string; // YYYY-MM
  baseSalary: number;
  bonus: number;
  overtime: number;
  allowances: number;
  totalAmount: number;
  currency: CurrencyCode;
  accountId?: string;
  paymentMethod?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TradingRecord {
  id: string;
  userId: string;
  platform: string;
  tradingDate: string; // YYYY-MM-DD
  startingBalance: number;
  endingBalance: number;
  deposits: number; // Capital deposit — NOT income & NOT expense
  withdrawals: number; // Capital withdrawal — NOT profit
  realizedProfit: number;
  realizedLoss: number;
  tradingFees: number;
  netResult: number; // realizedProfit - realizedLoss - tradingFees
  currency: CurrencyCode;
  accountId?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  monthlyLimit: number;
  currency: CurrencyCode;
  month?: string;
  createdAt?: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  goalName: string;
  targetAmount: number;
  currentSavings: number;
  targetDate: string;
  currency: CurrencyCode;
  category?: string;
  color?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ========================
// LOAN & RECEIVABLES TYPES
// ========================

export type ReceivableStatus = 'Pending' | 'Partially Paid' | 'Fully Paid' | 'Overdue';
export type PayableStatus = 'Active' | 'Partially Repaid' | 'Fully Paid' | 'Overdue';
export type LenderCategory = 'Bank' | 'Financial Institution' | 'Personal Friend' | 'Family' | 'Individual';

export interface Receivable {
  id: string;
  userId: string;
  personName: string;
  phoneNumber?: string;
  amount: number; // original receivable amount
  currency: CurrencyCode;
  dateGiven: string; // YYYY-MM-DD
  dueDate: string; // expected repayment date
  amountReceived: number;
  remainingAmount: number; // amount - amountReceived
  purpose?: string;
  status: ReceivableStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Payable {
  id: string;
  userId: string;
  lenderName: string;
  lenderCategory?: LenderCategory;
  loanAccountRef?: string;
  loanAmount: number;
  currency: CurrencyCode;
  loanDate: string; // YYYY-MM-DD
  dueDate: string; // final repayment due date
  nextPaymentDate?: string; // next installment due date
  amountRepaid: number;
  remainingBalance: number; // loanAmount - amountRepaid
  totalRepaymentAmount?: number;
  interestRate?: number; // % annual (optional)
  monthlyInstallment?: number; // (optional)
  interestPaid?: number;
  feesPaid?: number;
  remainingInterestAndFees?: number;
  purpose?: string;
  notes?: string;
  status: PayableStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoanPayment {
  id: string;
  userId: string;
  type: 'receivable_payment' | 'payable_repayment';
  referenceId: string; // ID of the Receivable or Payable
  personOrLender: string;
  amount: number; // Total cash movement
  principalAmount?: number; // Portion applied to principal (never counted as expense)
  interestAmount?: number; // Portion for interest (logged separately as expense)
  feeAmount?: number; // Portion for fees/charges (logged separately as expense)
  linkedExpenseId?: string;
  currency: CurrencyCode;
  paymentDate: string; // YYYY-MM-DD
  paymentMethod?: string;
  notes?: string;
  createdAt?: string;
}

export interface LoanReminder {
  id: string;
  userId: string;
  referenceId: string;
  referenceType: 'receivable' | 'payable';
  title: string;
  dueDate: string;
  amount: number;
  currency: CurrencyCode;
  status: 'upcoming' | 'overdue' | 'settled';
}

export interface BorrowerRegisterEntry {
  personName: string;
  phoneNumber?: string;
  totalLentDisplay: number;
  totalCollectedDisplay: number;
  remainingOwedDisplay: number;
  activeCount: number;
  overdueCount: number;
  nearestDueDate?: string;
  status: ReceivableStatus;
}

export interface LoanSummary {
  totalReceivables: number; // Money owed to me
  totalPayables: number; // Money I owe
  netLoanBalance: number; // totalReceivables - totalPayables
  totalOverdue: number; // Overdue receivables + overdue payables
  overdueReceivablesCount: number;
  overduePayablesCount: number;
  totalReceivedThisMonth: number;
  totalRepaidThisMonth: number;
  totalLoanRepaidAllTime: number;
  totalCollectionsAllTime: number;
  bankLoanDebt: number;
  personalLoanDebt: number;
  activeBorrowersCount: number;
}

export interface MonthlyGoalSlice {
  monthIndex: number; // 0..11
  label: string;
  salaryBDT: number;
  tradingNetBDT: number;
  otherIncomeBDT: number;
  totalBDT: number;
  cumulativeBDT: number;
}

export interface AnnualGoalProgress {
  year: number;
  targetBDT: number;
  actualIncomeBDT: number;
  remainingBDT: number;
  completionPercent: number;
  monthlyTargetBDT: number;
  dailyAverageTargetBDT: number;
  requiredDailyAverageBDT: number;
  salaryContributionBDT: number;
  tradingNetContributionBDT: number;
  otherIncomeContributionBDT: number;
  daysElapsed: number;
  daysRemaining: number;
  monthlyBreakdown: MonthlyGoalSlice[];
}

export interface MonthlyReportSnapshot {
  id: string;
  userId: string;
  monthKey: string; // YYYY-MM
  year: number;
  month: number; // 1..12
  currency: CurrencyCode;
  totalIncome: number;
  totalExpense: number;
  netSavings: number;
  salaryIncome: number;
  tradingNet: number;
  otherIncome: number;
  openingBalance: number;
  closingBalance: number;
  totalReceivables: number;
  totalPayables: number;
  annualGoalActualBDT: number;
  annualGoalTargetBDT: number;
  generatedAt: string;
}

export interface ExchangeRates {
  MYR: number; // 1
  BDT: number; // e.g. 27.5
  USD: number; // e.g. 0.225
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  appName: string;
  primaryCurrency: CurrencyCode;
  exchangeRates: ExchangeRates;
  theme: 'dark' | 'light' | 'system';
  avatarUrl?: string;
  bio?: string;
  customExpenseCategories?: string[];
  customIncomeCategories?: string[];
  annualGoalTargetBDT?: number;
  annualGoalYear?: number;
  habitsInitialized?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type HabitCategory = 'prayer' | 'health' | 'self_control' | 'custom';

export interface HabitItem {
  id: string;
  userId: string;
  title: string;
  subtitle?: string;
  category: HabitCategory;
  order: number;
  active: boolean;
  targetCount?: number;
  unit?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DailyHabitLog {
  date: string; // YYYY-MM-DD
  userId: string;
  completedIds: string[];
  waterCount?: number;
  notes?: string;
  updatedAt?: string;
}

export interface FinancialSummary {
  totalBalance: number;
  todayIncome: number;
  todayExpense: number;
  todayNetCashFlow: number;
  weeklyIncome: number;
  weeklyExpense: number;
  weeklyNetCashFlow: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlySalaryIncome: number;
  monthlyTradingProfitLoss: number;
  monthlyOtherIncome: number;
  netSavings: number;
  totalSavingsInGoals: number;
  monthlyBudget: number;
  remainingMonthlyBudget: number;
  savingsRatePercentage: number;
  topSpendingCategory: { category: string; amount: number } | null;
  dailyAverageExpense: number;
}

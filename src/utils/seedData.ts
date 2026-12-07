import {
  Account,
  Budget,
  HabitItem,
  LoanPayment,
  Payable,
  Receivable,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '../types/finance';
import { DEFAULT_EXCHANGE_RATES } from './currency';

export const DEFAULT_USER_PROFILE: UserProfile = {
  userId: 'joy-default-user',
  name: 'MD JOY HOSSEN',
  email: 'joyk1838@gmail.com',
  appName: 'JOY PERSONAL FINANCE PRO',
  primaryCurrency: 'MYR',
  exchangeRates: DEFAULT_EXCHANGE_RATES,
  theme: 'dark',
  avatarUrl: '/assets/aistudio/IMG_5379_ec369bdb.jpeg',
  bio: 'Personal Wealth & Financial Management Portal',
  customIncomeCategories: [],
  customExpenseCategories: [],
  annualGoalTargetBDT: 10000000, // 1+ Crore BDT
  annualGoalYear: new Date().getFullYear(),
};

export const INITIAL_ACCOUNTS: Account[] = [
  {
    id: 'acc-maybank',
    userId: 'joy-default-user',
    name: 'Maybank Premier Savings',
    type: 'bank',
    currency: 'MYR',
    initialBalance: 0,
    color: '#F59E0B',
    accountNumber: '1140-xxxx-8921',
    institution: 'Malayan Banking Berhad',
  },
  {
    id: 'acc-cimb',
    userId: 'joy-default-user',
    name: 'CIMB Salary Account',
    type: 'bank',
    currency: 'MYR',
    initialBalance: 0,
    color: '#EF4444',
    accountNumber: '7058-xxxx-4412',
    institution: 'CIMB Bank',
  },
  {
    id: 'acc-tng',
    userId: 'joy-default-user',
    name: 'Touch n Go eWallet',
    type: 'ewallet',
    currency: 'MYR',
    initialBalance: 0,
    color: '#3B82F6',
    accountNumber: '+60 11-xxxx-782',
    institution: 'TNG Digital Sdn Bhd',
  },
  {
    id: 'acc-cash',
    userId: 'joy-default-user',
    name: 'Physical Cash Wallet',
    type: 'cash',
    currency: 'MYR',
    initialBalance: 0,
    color: '#10B981',
    institution: 'Physical Wallet',
  },
  {
    id: 'acc-trading',
    userId: 'joy-default-user',
    name: 'Interactive Brokers / Trading',
    type: 'other',
    currency: 'USD',
    initialBalance: 0,
    color: '#8B5CF6',
    accountNumber: 'U982145',
    institution: 'Trading Capital Account',
  },
  {
    id: 'acc-bkash',
    userId: 'joy-default-user',
    name: 'bKash Personal (BD)',
    type: 'ewallet',
    currency: 'BDT',
    initialBalance: 0,
    color: '#EC4899',
    accountNumber: '+880 17-xxxx-901',
    institution: 'bKash Bangladesh',
  },
];

export const INITIAL_BUDGETS: Budget[] = [
  { id: 'bgt-food', userId: 'joy-default-user', category: 'FOOD & MEALS', monthlyLimit: 1400, currency: 'MYR' },
  { id: 'bgt-transport', userId: 'joy-default-user', category: 'TRANSPORT', monthlyLimit: 500, currency: 'MYR' },
  { id: 'bgt-accom', userId: 'joy-default-user', category: 'ACCOMMODATION', monthlyLimit: 2200, currency: 'MYR' },
  { id: 'bgt-family', userId: 'joy-default-user', category: 'FAMILY SUPPORT', monthlyLimit: 1500, currency: 'MYR' },
  { id: 'bgt-shopping', userId: 'joy-default-user', category: 'ONLINE SHOPPING', monthlyLimit: 600, currency: 'MYR' },
  { id: 'bgt-mobile', userId: 'joy-default-user', category: 'MOBILE & INTERNET', monthlyLimit: 200, currency: 'MYR' },
  { id: 'bgt-medical', userId: 'joy-default-user', category: 'MEDICAL', monthlyLimit: 300, currency: 'MYR' },
];

export const INITIAL_GOALS: SavingsGoal[] = [
  {
    id: 'goal-emergency',
    userId: 'joy-default-user',
    goalName: '6-Month Emergency Reserve Fund',
    targetAmount: 36000,
    currentSavings: 0,
    targetDate: '2026-12-31',
    currency: 'MYR',
    category: 'Safety Net',
    color: '#10B981',
    notes: 'Safe liquid buffer stored across Maybank High Yield Savings.',
  },
  {
    id: 'goal-hajj',
    userId: 'joy-default-user',
    goalName: 'Umrah & Hajj Pilgrimage Fund',
    targetAmount: 25000,
    currentSavings: 0,
    targetDate: '2027-06-30',
    currency: 'MYR',
    category: 'Spiritual',
    color: '#06B6D4',
    notes: 'Dedicated spiritual journey savings.',
  },
  {
    id: 'goal-trading-cap',
    userId: 'joy-default-user',
    goalName: 'Global Investment & Trading Expansion',
    targetAmount: 50000,
    currentSavings: 0,
    targetDate: '2027-11-01',
    currency: 'MYR',
    category: 'Wealth Growth',
    color: '#8B5CF6',
    notes: 'Long-term equity portfolio and algorithmic trading expansion.',
  },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [];

// Initial Receivables (Money I Will Receive)
export const INITIAL_RECEIVABLES: Receivable[] = [];

// Initial Payables (My Loans / Debts)
export const INITIAL_PAYABLES: Payable[] = [];

// Initial Loan Payments History
export const INITIAL_LOAN_PAYMENTS: LoanPayment[] = [];

// Default Daily Habits (5 Prayers + Water + Self Control)
export const DEFAULT_HABITS: HabitItem[] = [
  {
    id: 'HABIT-01',
    userId: 'joy-default-user',
    title: 'ফজর এর নামাজ',
    subtitle: 'ভোরের ফরজ নামাজ সময়মতো আদায়',
    category: 'prayer',
    order: 1,
    active: true,
  },
  {
    id: 'HABIT-02',
    userId: 'joy-default-user',
    title: 'যোহর এর নামাজ',
    subtitle: 'দুপুরের ফরজ নামাজ আদায়',
    category: 'prayer',
    order: 2,
    active: true,
  },
  {
    id: 'HABIT-03',
    userId: 'joy-default-user',
    title: 'আসর এর নামাজ',
    subtitle: 'বিকালের ফরজ নামাজ আদায়',
    category: 'prayer',
    order: 3,
    active: true,
  },
  {
    id: 'HABIT-04',
    userId: 'joy-default-user',
    title: 'মাগরিব এর নামাজ',
    subtitle: 'সন্ধ্যার ফরজ নামাজ আদায়',
    category: 'prayer',
    order: 4,
    active: true,
  },
  {
    id: 'HABIT-05',
    userId: 'joy-default-user',
    title: 'এশার নামাজ',
    subtitle: 'রাতের ফরজ নামাজ আদায়',
    category: 'prayer',
    order: 5,
    active: true,
  },
  {
    id: 'HABIT-06',
    userId: 'joy-default-user',
    title: 'পানি পান করা',
    subtitle: 'প্রতিদিন পর্যাপ্ত বিশুদ্ধ পানি পান',
    category: 'health',
    order: 6,
    active: true,
    targetCount: 8,
    unit: 'গ্লাস',
  },
  {
    id: 'HABIT-07',
    userId: 'joy-default-user',
    title: 'হস্তমৈথুন না করা',
    subtitle: 'নিজেকে সংযত ও পবিত্র রাখা',
    category: 'self_control',
    order: 7,
    active: true,
  },
  {
    id: 'HABIT-08',
    userId: 'joy-default-user',
    title: 'খারাপ ভিডিও না দেখা',
    subtitle: 'চোখ ও মনের হেফাজত করা',
    category: 'self_control',
    order: 8,
    active: true,
  },
];

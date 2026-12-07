import React, { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  writeBatch,
  enableNetwork,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { auth, db, signOut } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import {
  Account,
  AnnualGoalProgress,
  BorrowerRegisterEntry,
  Budget,
  CurrencyCode,
  DailyHabitLog,
  EXPENSE_CATEGORIES,
  ExchangeRates,
  FinancialSummary,
  HabitItem,
  INCOME_CATEGORIES,
  LoanPayment,
  LoanReminder,
  LoanSummary,
  MonthlyReportSnapshot,
  Payable,
  Receivable,
  SalaryRecord,
  SavingsGoal,
  TradingRecord,
  Transaction,
  UserProfile,
} from '../types/finance';
import {
  DEFAULT_HABITS,
  DEFAULT_USER_PROFILE,
  INITIAL_ACCOUNTS,
  INITIAL_BUDGETS,
  INITIAL_GOALS,
  INITIAL_LOAN_PAYMENTS,
  INITIAL_PAYABLES,
  INITIAL_RECEIVABLES,
  INITIAL_TRANSACTIONS,
} from '../utils/seedData';
import { DEFAULT_EXCHANGE_RATES } from '../utils/currency';
import {
  computeAccountBalances,
  computeAnnualGoalProgress,
  computeFinancialSummary,
  computeLoanAnalytics,
} from '../utils/financeCalculations';

/**
 * Strips out any `undefined` values recursively so Firestore setDoc/updateDoc never fails.
 */
export function cleanFirestoreData<T extends Record<string, any>>(obj: T): any {
  if (obj === null || obj === undefined) return obj;
  const sanitized = JSON.parse(
    JSON.stringify(obj, (_key, value) => {
      if (value === undefined) return undefined;
      return value;
    })
  );
  if (sanitized && typeof sanitized === 'object' && sanitized.type && sanitized.type !== 'transfer') {
    delete sanitized.toAccount;
  }
  return sanitized;
}

export type CloudSyncStatus = 'connected' | 'syncing' | 'offline' | 'error';

interface FinanceContextType {
  currentUser: User | null;
  authLoading: boolean;
  syncStatus: CloudSyncStatus;
  profile: UserProfile;
  accounts: Account[];
  transactions: Transaction[];
  salaryRecords: SalaryRecord[];
  tradingRecords: TradingRecord[];
  monthlyReports: MonthlyReportSnapshot[];
  budgets: Budget[];
  goals: SavingsGoal[];
  receivables: Receivable[];
  payables: Payable[];
  loanPayments: LoanPayment[];
  loanReminders: LoanReminder[];
  borrowerRegister: BorrowerRegisterEntry[];
  displayCurrency: CurrencyCode;
  exchangeRates: ExchangeRates;
  summary: FinancialSummary;
  loanSummary: LoanSummary;
  annualGoalProgress: AnnualGoalProgress;
  accountBalances: Record<string, number>;
  categorySpending: Record<string, number>;
  allExpenseCategories: string[];
  allIncomeCategories: string[];
  alerts: { id: string; category: string; percent: number; spent: number; limit: number; type: 'warning' | 'danger' }[];

  // Actions
  setDisplayCurrency: (currency: CurrencyCode) => void;
  updateExchangeRates: (rates: Partial<ExchangeRates>) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;

  // Custom categories CRUD
  addCustomCategory: (kind: 'expense' | 'income', name: string) => Promise<void>;
  renameCustomCategory: (kind: 'expense' | 'income', oldName: string, newName: string) => Promise<void>;
  deleteCustomCategory: (kind: 'expense' | 'income', name: string) => Promise<void>;

  // Transactions CRUD
  addTransaction: (txn: Omit<Transaction, 'id' | 'userId' | 'createdAt'>) => Promise<string>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  // Salary Records CRUD
  addSalaryRecord: (sal: Omit<SalaryRecord, 'id' | 'userId' | 'totalAmount' | 'createdAt'>) => Promise<string>;
  updateSalaryRecord: (id: string, updates: Partial<SalaryRecord>) => Promise<void>;
  deleteSalaryRecord: (id: string) => Promise<void>;

  // Trading Records CRUD
  addTradingRecord: (tr: Omit<TradingRecord, 'id' | 'userId' | 'netResult' | 'createdAt'>) => Promise<string>;
  updateTradingRecord: (id: string, updates: Partial<TradingRecord>) => Promise<void>;
  deleteTradingRecord: (id: string) => Promise<void>;

  // Monthly Report Snapshot
  saveMonthlyReportSnapshot: (snapshot: Omit<MonthlyReportSnapshot, 'id' | 'userId'>) => Promise<string>;

  // Accounts CRUD
  addAccount: (acc: Omit<Account, 'id' | 'userId'>) => Promise<string>;
  updateAccount: (id: string, updates: Partial<Account>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;

  // Budgets CRUD
  addBudget: (bgt: Omit<Budget, 'id' | 'userId'>) => Promise<string>;
  updateBudget: (id: string, updates: Partial<Budget>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;

  // Goals CRUD
  addGoal: (goal: Omit<SavingsGoal, 'id' | 'userId'>) => Promise<string>;
  updateGoal: (id: string, updates: Partial<SavingsGoal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  contributeToGoal: (id: string, amount: number) => Promise<void>;

  // Loan & Receivables CRUD
  addReceivable: (rec: Omit<Receivable, 'id' | 'userId' | 'amountReceived' | 'remainingAmount' | 'createdAt'>) => Promise<string>;
  updateReceivable: (id: string, updates: Partial<Receivable>) => Promise<void>;
  deleteReceivable: (id: string) => Promise<void>;

  addPayable: (pay: Omit<Payable, 'id' | 'userId' | 'amountRepaid' | 'remainingBalance' | 'createdAt'>) => Promise<string>;
  updatePayable: (id: string, updates: Partial<Payable>) => Promise<void>;
  deletePayable: (id: string) => Promise<void>;

  recordLoanPayment: (payment: {
    type: 'receivable_payment' | 'payable_repayment';
    referenceId: string;
    personOrLender: string;
    amount: number;
    principalAmount?: number;
    interestAmount?: number;
    feeAmount?: number;
    currency: CurrencyCode;
    paymentDate: string;
    paymentMethod?: string;
    notes?: string;
  }) => Promise<string>;

  deleteLoanPayment: (id: string) => Promise<void>;

  // Habit Tracker
  habits: HabitItem[];
  habitLogs: Record<string, DailyHabitLog>;
  toggleHabitForDate: (dateKey: string, habitId: string) => Promise<void>;
  updateHabitDayExtras: (dateKey: string, extras: { waterCount?: number; notes?: string }) => Promise<void>;
  addHabit: (habit: Omit<HabitItem, 'id' | 'userId' | 'order' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateHabit: (id: string, updates: Partial<HabitItem>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  restoreDefaultHabits: () => Promise<void>;

  // Auth & Cloud Management
  logout: () => Promise<void>;
  seedCloudDatabase: () => Promise<void>;
  refreshCloudSync: () => Promise<void>;
  resetAllBalances: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

const CLOUD_WORKSPACE_ID = 'primary';

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('syncing');

  // Core collections
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [accounts, setAccounts] = useState<Account[]>(INITIAL_ACCOUNTS);
  const [coreTransactions, setCoreTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [incomeDocs, setIncomeDocs] = useState<Transaction[]>([]);
  const [expenseDocs, setExpenseDocs] = useState<Transaction[]>([]);
  const [salaryRecords, setSalaryRecords] = useState<SalaryRecord[]>([]);
  const [tradingRecords, setTradingRecords] = useState<TradingRecord[]>([]);
  const [monthlyReports, setMonthlyReports] = useState<MonthlyReportSnapshot[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>(INITIAL_BUDGETS);
  const [legacyGoals, setLegacyGoals] = useState<SavingsGoal[]>(INITIAL_GOALS);
  const [newGoals, setNewGoals] = useState<SavingsGoal[]>([]);
  const [receivables, setReceivables] = useState<Receivable[]>(INITIAL_RECEIVABLES);
  const [payables, setPayables] = useState<Payable[]>(INITIAL_PAYABLES);
  const [loanPayments, setLoanPayments] = useState<LoanPayment[]>(INITIAL_LOAN_PAYMENTS);
  const [habits, setHabits] = useState<HabitItem[]>(DEFAULT_HABITS);
  const [habitLogs, setHabitLogs] = useState<Record<string, DailyHabitLog>>({});
  const [displayCurrency, setDisplayCurrencyState] = useState<CurrencyCode>('MYR');
  const habitsInitAttemptedRef = useRef(false);

  const exchangeRates = profile.exchangeRates || DEFAULT_EXCHANGE_RATES;

  // Non-destructive merged transactions list (deduplicated by id across transactions, income, expenses)
  const transactions = useMemo(() => {
    const map = new Map<string, Transaction>();
    coreTransactions.forEach((t) => map.set(t.id, { ...t, sourceCollection: t.sourceCollection || 'transactions' }));
    incomeDocs.forEach((t) => {
      if (!map.has(t.id)) {
        map.set(t.id, { ...t, type: 'income', sourceCollection: 'income' });
      }
    });
    expenseDocs.forEach((t) => {
      if (!map.has(t.id)) {
        map.set(t.id, { ...t, type: 'expense', sourceCollection: 'expenses' });
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      const da = `${a.date} ${a.time || '00:00'}`;
      const dbStr = `${b.date} ${b.time || '00:00'}`;
      return dbStr.localeCompare(da);
    });
  }, [coreTransactions, incomeDocs, expenseDocs]);

  const goals = useMemo(() => {
    if (newGoals.length === 0) return legacyGoals;
    const map = new Map<string, SavingsGoal>();
    legacyGoals.forEach((g) => map.set(g.id, g));
    newGoals.forEach((g) => map.set(g.id, g));
    return Array.from(map.values());
  }, [legacyGoals, newGoals]);

  const allExpenseCategories = useMemo(() => {
    const set = new Set<string>([...EXPENSE_CATEGORIES]);
    (profile.customExpenseCategories || []).forEach((c) => {
      if (c?.trim()) set.add(c.trim());
    });
    return Array.from(set);
  }, [profile.customExpenseCategories]);

  const allIncomeCategories = useMemo(() => {
    const set = new Set<string>([...INCOME_CATEGORIES]);
    (profile.customIncomeCategories || []).forEach((c) => {
      if (c?.trim()) set.add(c.trim());
    });
    return Array.from(set);
  }, [profile.customIncomeCategories]);

  // Track online/offline
  useEffect(() => {
    const handleOnline = () => {
      enableNetwork(db).catch(() => {});
      setSyncStatus('connected');
    };
    const handleOffline = () => setSyncStatus('offline');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (!navigator.onLine) {
      setSyncStatus('offline');
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Seed live cloud database (only runs when profile doc does not exist yet or explicitly triggered)
  const seedCloudDatabase = useCallback(async () => {
    setSyncStatus('syncing');
    try {
      const batch = writeBatch(db);
      const profileRef = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID);
      batch.set(
        profileRef,
        {
          ...DEFAULT_USER_PROFILE,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );

      for (const acc of INITIAL_ACCOUNTS) {
        const ref = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'accounts', acc.id);
        batch.set(ref, acc, { merge: true });
      }
      for (const bgt of INITIAL_BUDGETS) {
        const ref = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'budgets', bgt.id);
        batch.set(ref, bgt, { merge: true });
      }
      for (const goal of INITIAL_GOALS) {
        const ref = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'goals', goal.id);
        batch.set(ref, goal, { merge: true });
      }
      for (const habit of DEFAULT_HABITS) {
        const ref = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habits', habit.id);
        batch.set(ref, { ...habit, createdAt: new Date().toISOString() }, { merge: true });
      }
      batch.set(profileRef, { habitsInitialized: true }, { merge: true });

      await batch.commit();
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cloud_finance/${CLOUD_WORKSPACE_ID}`);
      setSyncStatus('error');
    }
  }, []);

  // One-time non-destructive initialization of default habits for existing cloud workspaces
  const initializeDefaultHabitsIfNeeded = useCallback(async () => {
    if (habitsInitAttemptedRef.current) return;
    habitsInitAttemptedRef.current = true;
    try {
      const habitsSnap = await getDocs(
        collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habits')
      );
      const batch = writeBatch(db);
      const nowIso = new Date().toISOString();
      if (habitsSnap.empty) {
        for (const habit of DEFAULT_HABITS) {
          const ref = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habits', habit.id);
          batch.set(ref, cleanFirestoreData({ ...habit, createdAt: nowIso }), { merge: true });
        }
      }
      batch.set(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID),
        { habitsInitialized: true, updatedAt: nowIso },
        { merge: true }
      );
      await batch.commit();
    } catch (err) {
      console.error('Default habits initialization deferred:', err);
    }
  }, []);

  // Listen to Cloud Firestore real-time collections
  useEffect(() => {
    setSyncStatus('syncing');

    const unsubProfile = onSnapshot(
      doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as UserProfile;
          setProfile((prev) => ({ ...prev, ...data }));
          if (data.primaryCurrency) {
            setDisplayCurrencyState(data.primaryCurrency);
          }
          if (!data.habitsInitialized) {
            initializeDefaultHabitsIfNeeded();
          }
        } else {
          seedCloudDatabase();
        }
        setSyncStatus('connected');
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}`);
        setSyncStatus('error');
      }
    );

    const unsubTxns = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'transactions'),
      (snapshot) => {
        const items: Transaction[] = [];
        snapshot.forEach((d) => items.push(d.data() as Transaction));
        setCoreTransactions(items);
        setSyncStatus('connected');
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}/transactions`);
      }
    );

    const unsubIncome = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'income'),
      (snapshot) => {
        const items: Transaction[] = [];
        snapshot.forEach((d) => items.push(d.data() as Transaction));
        setIncomeDocs(items);
      },
      () => {}
    );

    const unsubExpenses = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'expenses'),
      (snapshot) => {
        const items: Transaction[] = [];
        snapshot.forEach((d) => items.push(d.data() as Transaction));
        setExpenseDocs(items);
      },
      () => {}
    );

    const unsubSalary = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'salaryRecords'),
      (snapshot) => {
        const items: SalaryRecord[] = [];
        snapshot.forEach((d) => items.push(d.data() as SalaryRecord));
        items.sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || ''));
        setSalaryRecords(items);
      },
      () => {}
    );

    const unsubTrading = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'tradingRecords'),
      (snapshot) => {
        const items: TradingRecord[] = [];
        snapshot.forEach((d) => items.push(d.data() as TradingRecord));
        items.sort((a, b) => (b.tradingDate || '').localeCompare(a.tradingDate || ''));
        setTradingRecords(items);
      },
      () => {}
    );

    const unsubReports = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'monthlyReports'),
      (snapshot) => {
        const items: MonthlyReportSnapshot[] = [];
        snapshot.forEach((d) => items.push(d.data() as MonthlyReportSnapshot));
        items.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
        setMonthlyReports(items);
      },
      () => {}
    );

    const unsubAccs = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'accounts'),
      (snapshot) => {
        if (!snapshot.empty) {
          const items: Account[] = [];
          snapshot.forEach((d) => items.push(d.data() as Account));
          setAccounts(items);
        } else {
          setAccounts(INITIAL_ACCOUNTS);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}/accounts`);
      }
    );

    const unsubBudgets = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'budgets'),
      (snapshot) => {
        if (!snapshot.empty) {
          const items: Budget[] = [];
          snapshot.forEach((d) => items.push(d.data() as Budget));
          setBudgets(items);
        } else {
          setBudgets(INITIAL_BUDGETS);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}/budgets`);
      }
    );

    const unsubGoals = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'goals'),
      (snapshot) => {
        if (!snapshot.empty) {
          const items: SavingsGoal[] = [];
          snapshot.forEach((d) => items.push(d.data() as SavingsGoal));
          setLegacyGoals(items);
        } else {
          setLegacyGoals(INITIAL_GOALS);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}/goals`);
      }
    );

    const unsubSavingsGoals = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'savingsGoals'),
      (snapshot) => {
        const items: SavingsGoal[] = [];
        snapshot.forEach((d) => items.push(d.data() as SavingsGoal));
        setNewGoals(items);
      },
      () => {}
    );

    const unsubRecs = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'receivables'),
      (snapshot) => {
        const items: Receivable[] = [];
        snapshot.forEach((d) => items.push(d.data() as Receivable));
        items.sort((a, b) => (b.dateGiven || '').localeCompare(a.dateGiven || ''));
        setReceivables(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}/receivables`);
      }
    );

    const unsubPays = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'payables'),
      (snapshot) => {
        const items: Payable[] = [];
        snapshot.forEach((d) => items.push(d.data() as Payable));
        items.sort((a, b) => (b.loanDate || '').localeCompare(a.loanDate || ''));
        setPayables(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}/payables`);
      }
    );

    const unsubLoanPayments = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'loanPayments'),
      (snapshot) => {
        const items: LoanPayment[] = [];
        snapshot.forEach((d) => items.push(d.data() as LoanPayment));
        items.sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || ''));
        setLoanPayments(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}/loanPayments`);
      }
    );

    const unsubHabits = onSnapshot(
      collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habits'),
      (snapshot) => {
        if (!snapshot.empty) {
          const items: HabitItem[] = [];
          snapshot.forEach((d) => items.push(d.data() as HabitItem));
          items.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
          setHabits(items);
        } else if (habitsInitAttemptedRef.current) {
          setHabits([]);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cloud_finance/${CLOUD_WORKSPACE_ID}/habits`);
      }
    );

    const unsubHabitLogs = onSnapshot(
      query(
        collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habitLogs'),
        orderBy('date', 'desc'),
        limit(400)
      ),
      (snapshot) => {
        const logMap: Record<string, DailyHabitLog> = {};
        snapshot.forEach((d) => {
          const data = d.data() as DailyHabitLog;
          if (data?.date) {
            logMap[data.date] = data;
          }
        });
        setHabitLogs(logMap);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `cloud_finance/${CLOUD_WORKSPACE_ID}/habitLogs`);
      }
    );

    return () => {
      unsubProfile();
      unsubTxns();
      unsubIncome();
      unsubExpenses();
      unsubSalary();
      unsubTrading();
      unsubReports();
      unsubAccs();
      unsubBudgets();
      unsubGoals();
      unsubSavingsGoals();
      unsubRecs();
      unsubPays();
      unsubLoanPayments();
      unsubHabits();
      unsubHabitLogs();
    };
  }, [seedCloudDatabase, initializeDefaultHabitsIfNeeded]);

  const refreshCloudSync = async () => {
    setSyncStatus('syncing');
    try {
      await enableNetwork(db);
      setSyncStatus('connected');
    } catch {
      setSyncStatus('error');
    }
  };

  // Explicit balance reset action (preserved for user trigger in Settings/Accounts)
  const resetAllBalances = useCallback(async () => {
    setSyncStatus('syncing');
    try {
      const batch = writeBatch(db);

      const accSnap = await getDocs(collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'accounts'));
      if (!accSnap.empty) {
        accSnap.forEach((docSnap) => batch.update(docSnap.ref, { initialBalance: 0 }));
      }

      const collectionsToClear = [
        'transactions',
        'income',
        'expenses',
        'salaryRecords',
        'tradingRecords',
        'receivables',
        'payables',
        'loanPayments',
      ];
      for (const colName of collectionsToClear) {
        const snap = await getDocs(collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, colName));
        snap.forEach((docSnap) => batch.delete(docSnap.ref));
      }

      const goalSnap = await getDocs(collection(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'goals'));
      goalSnap.forEach((docSnap) => batch.update(docSnap.ref, { currentSavings: 0 }));

      await batch.commit();
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cloud_finance/${CLOUD_WORKSPACE_ID}/reset`);
      setSyncStatus('error');
    }
  }, []);

  // Keep existing PURGE_KEY so existing live data is NEVER wiped again on update
  useEffect(() => {
    const PURGE_KEY = 'joy_finance_balance_purged_v3';
    if (!localStorage.getItem(PURGE_KEY)) {
      localStorage.setItem(PURGE_KEY, 'true');
    }
  }, []);

  const logout = async () => {
    await signOut(auth);
    setCurrentUser(null);
  };

  const setDisplayCurrency = (curr: CurrencyCode) => {
    setDisplayCurrencyState(curr);
    updateProfile({ primaryCurrency: curr });
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    setSyncStatus('syncing');
    const docRef = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID);
    const updated = {
      ...profile,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(docRef, cleanFirestoreData(updated), { merge: true });
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}`);
      setSyncStatus('error');
    }
  };

  const updateExchangeRates = async (ratesUpdate: Partial<ExchangeRates>) => {
    const newRates = { ...exchangeRates, ...ratesUpdate, MYR: 1 };
    await updateProfile({ exchangeRates: newRates });
  };

  // Custom Categories CRUD
  const addCustomCategory = async (kind: 'expense' | 'income', name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (kind === 'expense') {
      const existing = profile.customExpenseCategories || [];
      if (allExpenseCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) return;
      await updateProfile({ customExpenseCategories: [...existing, trimmed] });
    } else {
      const existing = profile.customIncomeCategories || [];
      if (allIncomeCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) return;
      await updateProfile({ customIncomeCategories: [...existing, trimmed] });
    }
  };

  const renameCustomCategory = async (kind: 'expense' | 'income', oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) return;
    if (kind === 'expense') {
      const updated = (profile.customExpenseCategories || []).map((c) => (c === oldName ? trimmed : c));
      await updateProfile({ customExpenseCategories: updated });
    } else {
      const updated = (profile.customIncomeCategories || []).map((c) => (c === oldName ? trimmed : c));
      await updateProfile({ customIncomeCategories: updated });
    }
  };

  const deleteCustomCategory = async (kind: 'expense' | 'income', name: string) => {
    if (kind === 'expense') {
      const updated = (profile.customExpenseCategories || []).filter((c) => c !== name);
      await updateProfile({ customExpenseCategories: updated });
    } else {
      const updated = (profile.customIncomeCategories || []).filter((c) => c !== name);
      await updateProfile({ customIncomeCategories: updated });
    }
  };

  // Transactions CRUD
  const addTransaction = async (
    txnData: Omit<Transaction, 'id' | 'userId' | 'createdAt'>
  ): Promise<string> => {
    setSyncStatus('syncing');
    const id = `TXN-${Date.now().toString().slice(-6)}`;
    const nowTime = new Date().toTimeString().slice(0, 5);

    const rawTxn: Record<string, any> = {
      type: txnData.type,
      amount: txnData.amount,
      currency: txnData.currency,
      category: txnData.category,
      account: txnData.account,
      date: txnData.date,
      time: txnData.time || nowTime,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
      createdAt: new Date().toISOString(),
    };

    if (txnData.paymentMethod?.trim()) rawTxn.paymentMethod = txnData.paymentMethod.trim();
    if (txnData.description?.trim()) rawTxn.description = txnData.description.trim();
    if (txnData.notes?.trim()) rawTxn.notes = txnData.notes.trim();
    if (txnData.type === 'transfer' && txnData.toAccount) rawTxn.toAccount = txnData.toAccount;
    if (txnData.receiptUrl) rawTxn.receiptUrl = txnData.receiptUrl;
    if (txnData.sourceModule) rawTxn.sourceModule = txnData.sourceModule;
    if (txnData.isCapitalTransfer !== undefined) rawTxn.isCapitalTransfer = txnData.isCapitalTransfer;
    if (txnData.excludeFromIncomeGoal !== undefined) {
      rawTxn.excludeFromIncomeGoal = txnData.excludeFromIncomeGoal;
    }

    const newTxn = cleanFirestoreData(rawTxn);

    try {
      await setDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'transactions', id), newTxn);
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/transactions/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateTransaction = async (id: string, updates: Partial<Transaction>) => {
    setSyncStatus('syncing');
    try {
      const existing = transactions.find((t) => t.id === id);
      const targetCol = existing?.sourceCollection || 'transactions';
      const rawUpdates: Record<string, any> = {
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      if (rawUpdates.type && rawUpdates.type !== 'transfer') {
        delete rawUpdates.toAccount;
      }
      const cleaned = cleanFirestoreData(rawUpdates);
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, targetCol, id),
        cleaned,
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/transactions/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteTransaction = async (id: string) => {
    setSyncStatus('syncing');
    try {
      const existing = transactions.find((t) => t.id === id);
      const targetCol = existing?.sourceCollection || 'transactions';
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, targetCol, id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/transactions/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Salary Records CRUD
  const addSalaryRecord = async (
    salData: Omit<SalaryRecord, 'id' | 'userId' | 'totalAmount' | 'createdAt'>
  ): Promise<string> => {
    setSyncStatus('syncing');
    const id = `SAL-${Date.now().toString().slice(-6)}`;
    const totalAmount =
      (Number(salData.baseSalary) || 0) +
      (Number(salData.bonus) || 0) +
      (Number(salData.overtime) || 0) +
      (Number(salData.allowances) || 0);

    const payload: SalaryRecord = {
      ...salData,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
      totalAmount,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'salaryRecords', id),
        cleanFirestoreData(payload)
      );
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/salaryRecords/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateSalaryRecord = async (id: string, updates: Partial<SalaryRecord>) => {
    setSyncStatus('syncing');
    const existing = salaryRecords.find((s) => s.id === id);
    const merged = { ...existing, ...updates };
    const totalAmount =
      (Number(merged.baseSalary) || 0) +
      (Number(merged.bonus) || 0) +
      (Number(merged.overtime) || 0) +
      (Number(merged.allowances) || 0);

    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'salaryRecords', id),
        cleanFirestoreData({ ...updates, totalAmount, updatedAt: new Date().toISOString() }),
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/salaryRecords/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteSalaryRecord = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'salaryRecords', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/salaryRecords/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Trading Records CRUD
  const addTradingRecord = async (
    trData: Omit<TradingRecord, 'id' | 'userId' | 'netResult' | 'createdAt'>
  ): Promise<string> => {
    setSyncStatus('syncing');
    const id = `TRD-${Date.now().toString().slice(-6)}`;
    const netResult =
      (Number(trData.realizedProfit) || 0) -
      (Number(trData.realizedLoss) || 0) -
      (Number(trData.tradingFees) || 0);

    const payload: TradingRecord = {
      ...trData,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
      netResult,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'tradingRecords', id),
        cleanFirestoreData(payload)
      );
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/tradingRecords/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateTradingRecord = async (id: string, updates: Partial<TradingRecord>) => {
    setSyncStatus('syncing');
    const existing = tradingRecords.find((t) => t.id === id);
    const merged = { ...existing, ...updates };
    const netResult =
      (Number(merged.realizedProfit) || 0) -
      (Number(merged.realizedLoss) || 0) -
      (Number(merged.tradingFees) || 0);

    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'tradingRecords', id),
        cleanFirestoreData({ ...updates, netResult, updatedAt: new Date().toISOString() }),
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/tradingRecords/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteTradingRecord = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'tradingRecords', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/tradingRecords/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Monthly Report Snapshot
  const saveMonthlyReportSnapshot = async (
    snapshot: Omit<MonthlyReportSnapshot, 'id' | 'userId'>
  ): Promise<string> => {
    setSyncStatus('syncing');
    const id = `RPT-${snapshot.monthKey}`;
    const payload: MonthlyReportSnapshot = {
      ...snapshot,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
    };
    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'monthlyReports', id),
        cleanFirestoreData(payload),
        { merge: true }
      );
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cloud_finance/${CLOUD_WORKSPACE_ID}/monthlyReports/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Accounts CRUD
  const addAccount = async (accData: Omit<Account, 'id' | 'userId'>): Promise<string> => {
    setSyncStatus('syncing');
    const id = `acc-${Date.now().toString().slice(-5)}`;
    const newAcc: Account = {
      ...accData,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'accounts', id), cleanFirestoreData(newAcc));
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/accounts/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateAccount = async (id: string, updates: Partial<Account>) => {
    setSyncStatus('syncing');
    try {
      await setDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'accounts', id), cleanFirestoreData(updates), { merge: true });
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/accounts/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteAccount = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'accounts', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/accounts/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Budgets CRUD
  const addBudget = async (bgtData: Omit<Budget, 'id' | 'userId'>): Promise<string> => {
    setSyncStatus('syncing');
    const id = `bgt-${Date.now().toString().slice(-5)}`;
    const newBudget: Budget = {
      ...bgtData,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'budgets', id), cleanFirestoreData(newBudget));
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/budgets/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateBudget = async (id: string, updates: Partial<Budget>) => {
    setSyncStatus('syncing');
    try {
      await setDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'budgets', id), cleanFirestoreData(updates), { merge: true });
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/budgets/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteBudget = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'budgets', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/budgets/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Goals CRUD
  const addGoal = async (goalData: Omit<SavingsGoal, 'id' | 'userId'>): Promise<string> => {
    setSyncStatus('syncing');
    const id = `goal-${Date.now().toString().slice(-5)}`;
    const newGoal: SavingsGoal = {
      ...goalData,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'goals', id), cleanFirestoreData(newGoal));
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/goals/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateGoal = async (id: string, updates: Partial<SavingsGoal>) => {
    setSyncStatus('syncing');
    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'goals', id),
        cleanFirestoreData({ ...updates, updatedAt: new Date().toISOString() }),
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/goals/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteGoal = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'goals', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/goals/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const contributeToGoal = async (id: string, amount: number) => {
    const goal = goals.find((g) => g.id === id);
    if (!goal) return;
    const newSavings = Math.max(0, goal.currentSavings + amount);
    await updateGoal(id, { currentSavings: newSavings });
  };

  // ===============================
  // LOANS & RECEIVABLES ACTIONS
  // ===============================

  const addReceivable = async (
    recData: Omit<Receivable, 'id' | 'userId' | 'amountReceived' | 'remainingAmount' | 'createdAt'>
  ): Promise<string> => {
    setSyncStatus('syncing');
    const id = `REC-${Date.now().toString().slice(-5)}`;
    const today = new Date().toISOString().split('T')[0];
    const isPastDue = recData.dueDate < today;
    const initialStatus = isPastDue ? 'Overdue' : 'Pending';

    const newRec: Receivable = {
      ...recData,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
      amountReceived: 0,
      remainingAmount: recData.amount,
      status: initialStatus,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'receivables', id), cleanFirestoreData(newRec));
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/receivables/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateReceivable = async (id: string, updates: Partial<Receivable>) => {
    setSyncStatus('syncing');
    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'receivables', id),
        cleanFirestoreData({ ...updates, updatedAt: new Date().toISOString() }),
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/receivables/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteReceivable = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'receivables', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/receivables/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const addPayable = async (
    payData: Omit<Payable, 'id' | 'userId' | 'amountRepaid' | 'remainingBalance' | 'createdAt'>
  ): Promise<string> => {
    setSyncStatus('syncing');
    const id = `PAY-${Date.now().toString().slice(-5)}`;
    const today = new Date().toISOString().split('T')[0];
    const isPastDue = (payData.nextPaymentDate || payData.dueDate) < today;
    const initialStatus = isPastDue ? 'Overdue' : 'Active';

    const newPay: Payable = {
      ...payData,
      id,
      userId: currentUser ? currentUser.uid : 'joy-owner',
      amountRepaid: 0,
      remainingBalance: payData.loanAmount,
      interestPaid: 0,
      feesPaid: 0,
      status: initialStatus,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'payables', id), cleanFirestoreData(newPay));
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/payables/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updatePayable = async (id: string, updates: Partial<Payable>) => {
    setSyncStatus('syncing');
    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'payables', id),
        cleanFirestoreData({ ...updates, updatedAt: new Date().toISOString() }),
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/payables/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deletePayable = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'payables', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/payables/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Atomic payment recording: separates Principal from Interest & Fees.
  // Principal NEVER becomes an expense or income. Interest & Fees log separately in `expenses`.
  const recordLoanPayment = async (paymentData: {
    type: 'receivable_payment' | 'payable_repayment';
    referenceId: string;
    personOrLender: string;
    amount: number;
    principalAmount?: number;
    interestAmount?: number;
    feeAmount?: number;
    currency: CurrencyCode;
    paymentDate: string;
    paymentMethod?: string;
    notes?: string;
  }): Promise<string> => {
    setSyncStatus('syncing');
    const paymentId = `LPAY-${Date.now().toString().slice(-6)}`;
    const batch = writeBatch(db);
    const uid = currentUser ? currentUser.uid : 'joy-owner';

    const interestAmt = Math.max(0, Number(paymentData.interestAmount) || 0);
    const feeAmt = Math.max(0, Number(paymentData.feeAmount) || 0);
    const principalAmt =
      paymentData.principalAmount !== undefined
        ? Math.max(0, Number(paymentData.principalAmount))
        : Math.max(0, paymentData.amount - interestAmt - feeAmt);
    const totalCash = principalAmt + interestAmt + feeAmt;

    let linkedExpenseId: string | undefined;

    if (paymentData.type === 'payable_repayment' && interestAmt + feeAmt > 0) {
      linkedExpenseId = `LEXP-${Date.now().toString().slice(-6)}`;
      const expRef = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'expenses', linkedExpenseId);
      batch.set(
        expRef,
        cleanFirestoreData({
          id: linkedExpenseId,
          userId: uid,
          type: 'expense',
          date: paymentData.paymentDate,
          time: new Date().toTimeString().slice(0, 5),
          amount: interestAmt + feeAmt,
          currency: paymentData.currency,
          category: 'OTHER EXPENSES',
          account: accounts[0]?.id || 'acc-maybank',
          paymentMethod: paymentData.paymentMethod || 'Online Bank Transfer',
          description: `Loan Interest & Fees — ${paymentData.personOrLender}`,
          notes: `Interest: ${interestAmt}, Fees: ${feeAmt}${paymentData.notes ? ` | ${paymentData.notes}` : ''}`,
          sourceCollection: 'expenses',
          sourceModule: 'loan_interest',
          linkedRecordId: paymentId,
          createdAt: new Date().toISOString(),
        })
      );
    }

    const paymentDocRef = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'loanPayments', paymentId);
    batch.set(
      paymentDocRef,
      cleanFirestoreData({
        ...paymentData,
        amount: totalCash,
        principalAmount: principalAmt,
        interestAmount: interestAmt,
        feeAmount: feeAmt,
        linkedExpenseId,
        id: paymentId,
        userId: uid,
        createdAt: new Date().toISOString(),
      })
    );

    const today = new Date().toISOString().split('T')[0];

    if (paymentData.type === 'receivable_payment') {
      const rec = receivables.find((r) => r.id === paymentData.referenceId);
      if (rec) {
        const newReceived = (rec.amountReceived || 0) + totalCash;
        const newRemaining = Math.max(0, rec.amount - newReceived);
        let newStatus: Receivable['status'] = rec.status;

        if (newRemaining <= 0) {
          newStatus = 'Fully Paid';
        } else if (rec.dueDate < today) {
          newStatus = 'Overdue';
        } else {
          newStatus = 'Partially Paid';
        }

        const recDocRef = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'receivables', rec.id);
        batch.set(
          recDocRef,
          {
            amountReceived: newReceived,
            remainingAmount: newRemaining,
            status: newStatus,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
    } else {
      const pay = payables.find((p) => p.id === paymentData.referenceId);
      if (pay) {
        const newRepaid = (pay.amountRepaid || 0) + principalAmt;
        const newRemaining = Math.max(0, pay.loanAmount - newRepaid);
        const newInterestPaid = (pay.interestPaid || 0) + interestAmt;
        const newFeesPaid = (pay.feesPaid || 0) + feeAmt;
        let newStatus: Payable['status'] = pay.status;

        if (newRemaining <= 0) {
          newStatus = 'Fully Paid';
        } else if ((pay.nextPaymentDate || pay.dueDate) < today) {
          newStatus = 'Overdue';
        } else {
          newStatus = 'Partially Repaid';
        }

        const payDocRef = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'payables', pay.id);
        batch.set(
          payDocRef,
          {
            amountRepaid: newRepaid,
            remainingBalance: newRemaining,
            interestPaid: newInterestPaid,
            feesPaid: newFeesPaid,
            status: newStatus,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
    }

    try {
      await batch.commit();
      setSyncStatus('connected');
      return paymentId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cloud_finance/${CLOUD_WORKSPACE_ID}/loanPayments/${paymentId}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteLoanPayment = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'loanPayments', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/loanPayments/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Habit Tracker CRUD & Daily Toggle
  const toggleHabitForDate = async (dateKey: string, habitId: string) => {
    setSyncStatus('syncing');
    const existingLog = habitLogs[dateKey];
    const currentIds = existingLog?.completedIds || [];
    const isCompleted = currentIds.includes(habitId);
    const nextIds = isCompleted
      ? currentIds.filter((id) => id !== habitId)
      : [...currentIds, habitId];

    const payload: DailyHabitLog = {
      date: dateKey,
      userId: profile.userId || 'joy-default-user',
      completedIds: nextIds,
      ...(existingLog?.waterCount !== undefined ? { waterCount: existingLog.waterCount } : {}),
      ...(existingLog?.notes !== undefined ? { notes: existingLog.notes } : {}),
      updatedAt: new Date().toISOString(),
    };

    // Optimistic local state update
    setHabitLogs((prev) => ({ ...prev, [dateKey]: payload }));
    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habitLogs', dateKey),
        cleanFirestoreData(payload),
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cloud_finance/${CLOUD_WORKSPACE_ID}/habitLogs/${dateKey}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateHabitDayExtras = async (
    dateKey: string,
    extras: { waterCount?: number; notes?: string }
  ) => {
    setSyncStatus('syncing');
    const existingLog = habitLogs[dateKey];
    const payload: DailyHabitLog = {
      date: dateKey,
      userId: profile.userId || 'joy-default-user',
      completedIds: existingLog?.completedIds || [],
      ...(extras.waterCount !== undefined
        ? { waterCount: Math.max(0, Math.min(50, extras.waterCount)) }
        : existingLog?.waterCount !== undefined
        ? { waterCount: existingLog.waterCount }
        : {}),
      ...(extras.notes !== undefined
        ? { notes: extras.notes.slice(0, 1000) }
        : existingLog?.notes !== undefined
        ? { notes: existingLog.notes }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    setHabitLogs((prev) => ({ ...prev, [dateKey]: payload }));
    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habitLogs', dateKey),
        cleanFirestoreData(payload),
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cloud_finance/${CLOUD_WORKSPACE_ID}/habitLogs/${dateKey}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const addHabit = async (
    habitData: Omit<HabitItem, 'id' | 'userId' | 'order' | 'createdAt' | 'updatedAt'>
  ): Promise<string> => {
    setSyncStatus('syncing');
    const id = `HABIT-${Date.now()}`;
    const maxOrder = habits.reduce((max, h) => Math.max(max, h.order || 0), 0);
    const newHabit: HabitItem = {
      id,
      userId: profile.userId || 'joy-default-user',
      title: habitData.title.trim(),
      ...(habitData.subtitle?.trim() ? { subtitle: habitData.subtitle.trim() } : {}),
      category: habitData.category || 'custom',
      order: maxOrder + 1,
      active: habitData.active ?? true,
      ...(habitData.targetCount !== undefined ? { targetCount: habitData.targetCount } : {}),
      ...(habitData.unit?.trim() ? { unit: habitData.unit.trim() } : {}),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habits', id),
        cleanFirestoreData(newHabit)
      );
      setSyncStatus('connected');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/habits/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const updateHabit = async (id: string, updates: Partial<HabitItem>) => {
    setSyncStatus('syncing');
    const existing = habits.find((h) => h.id === id);
    if (!existing) return;
    const updated: HabitItem = {
      ...existing,
      ...updates,
      id: existing.id,
      userId: existing.userId || profile.userId || 'joy-default-user',
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habits', id),
        cleanFirestoreData(updated),
        { merge: true }
      );
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cloud_finance/${CLOUD_WORKSPACE_ID}/habits/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const deleteHabit = async (id: string) => {
    setSyncStatus('syncing');
    try {
      await deleteDoc(doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habits', id));
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cloud_finance/${CLOUD_WORKSPACE_ID}/habits/${id}`);
      setSyncStatus('error');
      throw err;
    }
  };

  const restoreDefaultHabits = async () => {
    setSyncStatus('syncing');
    try {
      const batch = writeBatch(db);
      const nowIso = new Date().toISOString();
      for (const h of DEFAULT_HABITS) {
        const ref = doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID, 'habits', h.id);
        batch.set(ref, cleanFirestoreData({ ...h, createdAt: nowIso, updatedAt: nowIso }), { merge: true });
      }
      batch.set(
        doc(db, 'cloud_finance', CLOUD_WORKSPACE_ID),
        { habitsInitialized: true, updatedAt: nowIso },
        { merge: true }
      );
      await batch.commit();
      setSyncStatus('connected');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cloud_finance/${CLOUD_WORKSPACE_ID}/habits`);
      setSyncStatus('error');
      throw err;
    }
  };

  // Account Balances (includes transactions + linked salary + trading deposits/withdrawals/realized P&L)
  const accountBalances = useMemo(
    () =>
      computeAccountBalances(
        accounts,
        transactions,
        salaryRecords,
        tradingRecords,
        exchangeRates
      ),
    [accounts, transactions, salaryRecords, tradingRecords, exchangeRates]
  );

  // Financial Summary, Category Spending & Budget Alerts
  const { summary, categorySpending, alerts } = useMemo(
    () =>
      computeFinancialSummary({
        accounts,
        accountBalances,
        transactions,
        salaryRecords,
        tradingRecords,
        budgets,
        goals,
        displayCurrency,
        exchangeRates,
      }),
    [accounts, accountBalances, transactions, salaryRecords, tradingRecords, budgets, goals, displayCurrency, exchangeRates]
  );

  // Annual 1+ Crore BDT Income Goal Progress
  const annualGoalProgress = useMemo(
    () =>
      computeAnnualGoalProgress({
        year: profile.annualGoalYear || new Date().getFullYear(),
        targetBDT: profile.annualGoalTargetBDT || 10000000,
        transactions,
        salaryRecords,
        tradingRecords,
        exchangeRates,
      }),
    [profile.annualGoalYear, profile.annualGoalTargetBDT, transactions, salaryRecords, tradingRecords, exchangeRates]
  );

  // Derived Loan & Receivables Summary + Borrower Register
  const { loanSummary, loanReminders, borrowerRegister } = useMemo(
    () =>
      computeLoanAnalytics({
        receivables,
        payables,
        loanPayments,
        displayCurrency,
        exchangeRates,
      }),
    [receivables, payables, loanPayments, displayCurrency, exchangeRates]
  );

  const value = {
    currentUser,
    authLoading,
    syncStatus,
    profile,
    accounts,
    transactions,
    salaryRecords,
    tradingRecords,
    monthlyReports,
    budgets,
    goals,
    receivables,
    payables,
    loanPayments,
    loanReminders,
    borrowerRegister,
    displayCurrency,
    exchangeRates,
    summary,
    loanSummary,
    annualGoalProgress,
    accountBalances,
    categorySpending,
    allExpenseCategories,
    allIncomeCategories,
    alerts,

    setDisplayCurrency,
    updateExchangeRates,
    updateProfile,
    addCustomCategory,
    renameCustomCategory,
    deleteCustomCategory,

    addTransaction,
    updateTransaction,
    deleteTransaction,

    addSalaryRecord,
    updateSalaryRecord,
    deleteSalaryRecord,

    addTradingRecord,
    updateTradingRecord,
    deleteTradingRecord,

    saveMonthlyReportSnapshot,

    addAccount,
    updateAccount,
    deleteAccount,
    addBudget,
    updateBudget,
    deleteBudget,
    addGoal,
    updateGoal,
    deleteGoal,
    contributeToGoal,

    addReceivable,
    updateReceivable,
    deleteReceivable,
    addPayable,
    updatePayable,
    deletePayable,
    recordLoanPayment,
    deleteLoanPayment,

    habits,
    habitLogs,
    toggleHabitForDate,
    updateHabitDayExtras,
    addHabit,
    updateHabit,
    deleteHabit,
    restoreDefaultHabits,

    logout,
    seedCloudDatabase,
    refreshCloudSync,
    resetAllBalances,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};

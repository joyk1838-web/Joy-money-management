import React, { useState } from 'react';
import { Plus, WifiOff } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Header } from './components/layout/Header';
import { DashboardView } from './components/views/DashboardView';
import { TransactionsView } from './components/views/TransactionsView';
import { IncomeTradingView } from './components/views/IncomeTradingView';
import { ExpensesCategoriesView } from './components/views/ExpensesCategoriesView';
import { AccountsView } from './components/views/AccountsView';
import { BudgetsView } from './components/views/BudgetsView';
import { GoalsView } from './components/views/GoalsView';
import { ReportsView } from './components/views/ReportsView';
import { LoansView } from './components/views/LoansView';
import { HabitTrackerView } from './components/views/HabitTrackerView';
import { SettingsView } from './components/views/SettingsView';
import { TransactionModal } from './components/modals/TransactionModal';
import { AuthModal } from './components/auth/AuthModal';
import { Transaction, TransactionType } from './types/finance';

function FinanceApp() {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isTxnModalOpen, setIsTxnModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [defaultTxnType, setDefaultTxnType] = useState<TransactionType>('expense');
  const [defaultTxnCategory, setDefaultTxnCategory] = useState<string | undefined>(undefined);

  const { profile, displayCurrency, syncStatus } = useFinance();

  const handleOpenQuickAdd = (type: TransactionType = 'expense', defaultCategory?: string) => {
    setEditingTransaction(null);
    setDefaultTxnType(type);
    setDefaultTxnCategory(defaultCategory);
    setIsTxnModalOpen(true);
  };

  const handleEditTransaction = (txn: Transaction) => {
    setEditingTransaction(txn);
    setDefaultTxnType(txn.type);
    setDefaultTxnCategory(txn.category);
    setIsTxnModalOpen(true);
  };

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-[#050B11] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors overflow-x-clip">
      {/* Atmospheric Oceanic Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-44 left-1/4 w-[640px] h-[520px] rounded-full bg-sky-500/[0.06] dark:bg-sky-400/[0.09] blur-[110px]" />
        <div className="absolute top-1/3 -right-32 w-[480px] h-[480px] rounded-full bg-teal-500/[0.04] dark:bg-teal-400/[0.06] blur-[110px]" />
      </div>

      {/* Offline Toast Banner */}
      {syncStatus === 'offline' && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 sticky top-0 z-50 shadow-md">
          <WifiOff className="w-4 h-4" />
          <span>Device is offline. Local changes will automatically synchronize to Cloud Firestore when reconnected.</span>
        </div>
      )}

      {/* Top Header */}
      <Header
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenQuickAdd={() => handleOpenQuickAdd('expense')}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div key={currentTab} className="animate-view-enter">
          {currentTab === 'dashboard' && (
            <DashboardView
              onOpenAddModal={handleOpenQuickAdd}
              onNavigateToTab={setCurrentTab}
            />
          )}

          {currentTab === 'transactions' && (
            <TransactionsView
              onOpenAddModal={handleOpenQuickAdd}
            />
          )}

          {currentTab === 'income' && (
            <IncomeTradingView
              onOpenAddIncome={(defaultCat) => handleOpenQuickAdd('income', defaultCat)}
            />
          )}

          {currentTab === 'expenses' && (
            <ExpensesCategoriesView
              onOpenAddExpense={(defaultCat) => handleOpenQuickAdd('expense', defaultCat)}
            />
          )}

          {currentTab === 'loans' && <LoansView />}

          {currentTab === 'accounts' && <AccountsView />}

          {currentTab === 'budgets' && <BudgetsView />}

          {currentTab === 'goals' && <GoalsView />}

          {currentTab === 'habits' && (
            <HabitTrackerView onNavigateToSettings={() => setCurrentTab('settings')} />
          )}

          {currentTab === 'reports' && <ReportsView />}

          {currentTab === 'settings' && (
            <SettingsView onEditTransaction={handleEditTransaction} />
          )}
        </div>
      </main>

      {/* Floating Action Button (Quick Add in < 10s) */}
      <button
        type="button"
        onClick={() => handleOpenQuickAdd('expense')}
        className="fixed bottom-6 right-6 z-40 p-4 rounded-full bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-2xl shadow-sky-500/35 hover:shadow-sky-400/50 hover:scale-105 active:scale-95 transition-all flex items-center justify-center group"
        title="Quick Add Transaction (+)"
      >
        <Plus className="w-6 h-6 transition-transform group-hover:rotate-90 duration-300" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:ml-2 text-xs font-bold transition-all duration-300">
          Quick Add
        </span>
      </button>

      {/* Transaction Modal */}
      <TransactionModal
        isOpen={isTxnModalOpen}
        onClose={() => setIsTxnModalOpen(false)}
        editTransaction={editingTransaction}
        defaultType={defaultTxnType}
        defaultCategory={defaultTxnCategory}
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-200/80 dark:border-sky-200/10 py-6 text-center text-xs text-slate-500 bg-white/50 dark:bg-[#060E15]/60 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            {profile.appName} • Designed for{' '}
            <strong className="text-slate-700 dark:text-slate-200">{profile.name}</strong>
          </span>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>Primary: {displayCurrency}</span>
            <span>·</span>
            <span className="text-sky-600 dark:text-sky-300 font-semibold">Cloud Firestore Live</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <FinanceProvider>
        <FinanceApp />
      </FinanceProvider>
    </ThemeProvider>
  );
}

import React from 'react';
import {
  Sun,
  Moon,
  Plus,
  LayoutDashboard,
  HandCoins,
  ArrowLeftRight,
  Landmark,
  PieChart,
  PiggyBank,
  FileBarChart2,
  Settings as SettingsIcon,
  LogIn,
  LogOut,
  Target,
  Layers,
  CheckSquare,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { useTheme } from '../../context/ThemeContext';
import { CurrencyCode } from '../../types/finance';
import { CloudConnectionBadge } from '../common/CloudConnectionBadge';
import { PWAInstallButton } from '../common/PWAInstallButton';

interface HeaderProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenQuickAdd: () => void;
  onOpenAuthModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenQuickAdd,
  onOpenAuthModal,
}) => {
  const {
    profile,
    displayCurrency,
    setDisplayCurrency,
    currentUser,
    syncStatus,
    logout,
    refreshCloudSync,
  } = useFinance();

  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Daily Finance', icon: ArrowLeftRight },
    { id: 'income', label: 'Income & 1Cr Goal', icon: Target },
    { id: 'expenses', label: 'Expenses & Categories', icon: Layers },
    { id: 'loans', label: 'Loans Center', icon: HandCoins },
    { id: 'accounts', label: 'Accounts', icon: Landmark },
    { id: 'budgets', label: 'Budgets', icon: PieChart },
    { id: 'goals', label: 'Savings Goals', icon: PiggyBank },
    { id: 'habits', label: 'Habit Tracker', icon: CheckSquare },
    { id: 'reports', label: 'Reports Center', icon: FileBarChart2 },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/85 dark:bg-[#060E15]/80 backdrop-blur-2xl border-b border-slate-200/75 dark:border-sky-200/10 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Branding & Control Row */}
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
          {/* Logo & App Name */}
          <div
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2.5 sm:gap-3 min-w-0 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 via-cyan-400 to-teal-300 p-[1.5px] shadow-md shadow-sky-500/20 flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
              <div className="w-full h-full bg-[#06111A] rounded-full flex items-center justify-center text-sky-200 font-display font-bold text-sm">
                JP
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xs sm:text-base font-bold tracking-tight text-slate-900 dark:text-white uppercase truncate">
                {profile.appName || 'JOY PERSONAL FINANCE PRO'}
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                  {profile.name || 'MD JOY HOSSEN'}
                </span>
                <span>·</span>
                <span className="text-sky-600 dark:text-sky-300 font-semibold">
                  All Devices Synced
                </span>
              </div>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            <PWAInstallButton />
            <CloudConnectionBadge status={syncStatus} onClick={refreshCloudSync} />

            {/* Currency Switcher (MYR, BDT, USD) */}
            <div className="flex items-center bg-slate-100/90 dark:bg-white/[0.05] rounded-full p-0.5 border border-slate-200/80 dark:border-white/10 text-[11px] font-bold">
              {(['MYR', 'BDT', 'USD'] as CurrencyCode[]).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setDisplayCurrency(curr)}
                  className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full transition-all duration-150 ${
                    displayCurrency === curr
                      ? 'bg-white dark:bg-white text-slate-950 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Auth / Account Profile */}
            {currentUser ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectTab('settings')}
                  className="relative p-0.5 rounded-full ring-2 ring-sky-400/40 hover:ring-sky-300 transition-all flex-shrink-0"
                  title={`Logged in as ${currentUser.email || 'MD JOY HOSSEN'}`}
                >
                  <img
                    src={profile.avatarUrl || '/assets/aistudio/IMG_5379_ec369bdb.jpeg'}
                    alt="MD JOY HOSSEN"
                    className="w-8 h-8 rounded-full object-cover"
                  />
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="hidden md:flex p-2 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 dark:bg-white/10 dark:border dark:border-white/15 text-white font-bold text-xs shadow-xs hover:opacity-90 transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Owner Login</span>
              </button>
            )}

            {/* Header Primary Pill CTA */}
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="hidden sm:flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-sky-100 text-white dark:text-slate-950 font-bold text-xs shadow-md shadow-black/20 hover:-translate-y-0.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Entry</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs Glass Capsule Row */}
        <div className="pb-2.5 pt-0.5">
          <nav className="flex items-center gap-1 overflow-x-auto p-1 rounded-2xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 scrollbar-none">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 whitespace-nowrap flex-shrink-0 ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300/80 dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};

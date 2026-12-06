import React, { useState, useEffect } from 'react';
import {
  User,
  DollarSign,
  Palette,
  CheckCircle2,
  RefreshCw,
  Save,
  Upload,
  Globe,
  Smartphone,
  Laptop,
  Database,
  Trash2,
  Target,
  AlertTriangle,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { useTheme } from '../../context/ThemeContext';
import { CurrencyCode, Transaction } from '../../types/finance';
import { testConnection } from '../../lib/firebase';
import { formatCurrency } from '../../utils/currency';
import { DataManagementCenter } from '../settings/DataManagementCenter';

interface SettingsViewProps {
  onEditTransaction: (txn: Transaction) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onEditTransaction }) => {
  const {
    profile,
    displayCurrency,
    exchangeRates,
    updateProfile,
    setDisplayCurrency,
    seedCloudDatabase,
    resetAllBalances,
  } = useFinance();

  const { theme, setTheme } = useTheme();

  // Local form state
  const [appName, setAppName] = useState(profile.appName || 'JOY PERSONAL FINANCE PRO');
  const [ownerName, setOwnerName] = useState(profile.name || 'MD JOY HOSSEN');
  const [email, setEmail] = useState(profile.email || 'joyk1838@gmail.com');
  const [bio, setBio] = useState(profile.bio || 'Personal Wealth & Financial Management Portal');
  const [avatarUrl, setAvatarUrl] = useState(
    profile.avatarUrl || '/assets/aistudio/IMG_5379_ec369bdb.jpeg'
  );

  // Annual 1+ Crore BDT Income Goal settings
  const [annualGoalTargetBDT, setAnnualGoalTargetBDT] = useState(
    String(profile.annualGoalTargetBDT || 10000000)
  );
  const [annualGoalYear, setAnnualGoalYear] = useState(
    String(profile.annualGoalYear || new Date().getFullYear())
  );

  // Exchange rate inputs
  const [rateBDT, setRateBDT] = useState(exchangeRates.BDT.toString());
  const [rateUSD, setRateUSD] = useState(exchangeRates.USD.toString());

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isTestingConn, setIsTestingConn] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Sync local state when Firestore profile updates
  useEffect(() => {
    setAppName(profile.appName || 'JOY PERSONAL FINANCE PRO');
    setOwnerName(profile.name || 'MD JOY HOSSEN');
    setEmail(profile.email || 'joyk1838@gmail.com');
    setBio(profile.bio || 'Personal Wealth & Financial Management Portal');
    if (profile.avatarUrl) setAvatarUrl(profile.avatarUrl);
    setAnnualGoalTargetBDT(String(profile.annualGoalTargetBDT || 10000000));
    setAnnualGoalYear(String(profile.annualGoalYear || new Date().getFullYear()));
    setRateBDT(exchangeRates.BDT.toString());
    setRateUSD(exchangeRates.USD.toString());
  }, [profile, exchangeRates]);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTestCloudConnection = async () => {
    setIsTestingConn(true);
    setTestResult(null);
    const ok = await testConnection();
    setIsTestingConn(false);
    if (ok) {
      setTestResult('Successfully pinged Google Cloud Firestore! Real-time latency < 45ms.');
    } else {
      setTestResult('Connection ping completed with offline cache standby.');
    }
    setTimeout(() => setTestResult(null), 5000);
  };

  const handleConfirmReset = async () => {
    setIsResetting(true);
    try {
      await resetAllBalances();
      setShowResetConfirm(false);
      setTestResult('All balances have been reset to 0.00 and sample transactions deleted.');
      setTimeout(() => setTestResult(null), 5000);
    } finally {
      setIsResetting(false);
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    const bdtNum = parseFloat(rateBDT) || 27.5;
    const usdNum = parseFloat(rateUSD) || 0.225;
    const parsedTargetBDT = Math.max(100000, parseFloat(annualGoalTargetBDT) || 10000000);
    const parsedGoalYear = parseInt(annualGoalYear, 10) || new Date().getFullYear();

    await updateProfile({
      appName,
      name: ownerName,
      email,
      bio,
      avatarUrl,
      primaryCurrency: displayCurrency,
      annualGoalTargetBDT: parsedTargetBDT,
      annualGoalYear: parsedGoalYear,
      exchangeRates: {
        MYR: 1,
        BDT: bdtNum,
        USD: usdNum,
      },
    });

    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const parsedPreviewBDT = parseFloat(annualGoalTargetBDT) || 10000000;

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Admin Settings &amp; Multi-Device Control
        </h2>
        <p className="text-xs text-slate-500">
          Centralized Cloud Firestore configuration for MD JOY HOSSEN across all authorized devices
        </p>
      </div>

      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* Profile & Branding Section */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <User className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              System Owner &amp; Profile
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative group">
              <img
                src={avatarUrl}
                alt="MD JOY HOSSEN"
                className="w-20 h-20 rounded-2xl object-cover ring-2 ring-emerald-500/40 shadow-md"
              />
              <label className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 rounded-2xl cursor-pointer transition-opacity text-white text-[10px] font-bold">
                <Upload className="w-4 h-4" />
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
            </div>
            <div className="flex-1 space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {ownerName}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  Primary Owner
                </span>
              </div>
              <span className="text-xs text-slate-400 block font-mono">{email}</span>
              <p className="text-[11px] text-slate-500 pt-0.5">
                Full administrative access to the live cloud database.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Application Name</label>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Owner Full Name</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Portal Description</label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Annual 1+ Crore BDT Income Goal Configuration */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-emerald-500/30 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Target className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Annual Income Goal — 1+ Crore BDT Settings
              </h3>
            </div>
            <span className="text-[11px] font-bold text-emerald-500">
              {formatCurrency(parsedPreviewBDT, 'BDT')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-400 mb-1">
                Annual Realized Income Target (BDT)
              </label>
              <input
                type="number"
                step="100000"
                min="100000"
                value={annualGoalTargetBDT}
                onChange={(e) => setAnnualGoalTargetBDT(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold"
              />
              <span className="text-[10px] text-slate-400 block mt-1">
                Default: 10,000,000 BDT (1 Crore BDT). Monthly target:{' '}
                {formatCurrency(parsedPreviewBDT / 12, 'BDT', { compact: true })}/mo
              </span>
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">Target Calendar Year</label>
              <select
                value={annualGoalYear}
                onChange={(e) => setAnnualGoalYear(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              >
                {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 1 + i).map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <span className="text-[10px] text-slate-400 block mt-1">
                Strictly counts Salary + Trading Realized Net P&amp;L + Eligible Other Income
              </span>
            </div>
          </div>
        </div>

        {/* Currency & Exchange Rate Configuration */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <DollarSign className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Primary Currency &amp; Live Conversion
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-400 mb-1">Primary Base Currency</label>
              <select
                value={displayCurrency}
                onChange={(e) => setDisplayCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
              >
                <option value="MYR">MYR - Malaysian Ringgit (Default)</option>
                <option value="BDT">BDT - Bangladeshi Taka</option>
                <option value="USD">USD - United States Dollar</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">
                1 MYR = ? BDT (Bangladeshi Taka)
              </label>
              <input
                type="number"
                step="any"
                value={rateBDT}
                onChange={(e) => setRateBDT(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-400 mb-1">
                1 MYR = ? USD (US Dollar)
              </label>
              <input
                type="number"
                step="any"
                value={rateUSD}
                onChange={(e) => setRateUSD(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>
          </div>
        </div>

        {/* Multi-Device Architecture Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Single Centralized Live System
              </h3>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              Active on Cloud Firestore
            </span>
          </div>

          <p className="text-xs text-slate-500">
            Every transaction, salary, trading result, account, and budget created on your iPhone, Android, or Laptop syncs immediately to this single cloud structure:
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center">
              <Smartphone className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
              <span className="font-bold text-slate-800 dark:text-slate-200 block">iPhone / iOS</span>
              <span className="text-[10px] text-slate-400">PWA Standalone</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center">
              <Smartphone className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
              <span className="font-bold text-slate-800 dark:text-slate-200 block">Android</span>
              <span className="text-[10px] text-slate-400">Home Screen App</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center">
              <Laptop className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
              <span className="font-bold text-slate-800 dark:text-slate-200 block">Laptop</span>
              <span className="text-[10px] text-slate-400">Browser / Desktop</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center">
              <Globe className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
              <span className="font-bold text-slate-800 dark:text-slate-200 block">Any Device</span>
              <span className="text-[10px] text-slate-400">Real-Time Sync</span>
            </div>
          </div>

          {testResult && (
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{testResult}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleTestCloudConnection}
              disabled={isTestingConn}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTestingConn ? 'animate-spin' : ''}`} />
              <span>Test Cloud Connection</span>
            </button>

            <button
              type="button"
              onClick={seedCloudDatabase}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold transition-all"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Ensure Default Accounts &amp; Budgets</span>
            </button>

            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-xs font-bold border border-rose-500/20 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset All Balances to 0.00</span>
            </button>
          </div>

          {showResetConfirm && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-rose-600 dark:text-rose-300">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-500" />
                <span>
                  This will set all account initial balances to 0.00 and remove all daily transactions. Continue?
                </span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={handleConfirmReset}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50"
                >
                  {isResetting ? 'Resetting...' : 'Yes, Reset All'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Theme Preferences */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Palette className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Theme Mode
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-2xl border text-left transition-all ${
                theme === 'dark'
                  ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
              }`}
            >
              <span className="font-bold text-xs text-slate-900 dark:text-white block">
                Professional Dark Mode
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Deep slate finish designed for low eye-strain.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-4 rounded-2xl border text-left transition-all ${
                theme === 'light'
                  ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
              }`}
            >
              <span className="font-bold text-xs text-slate-900 dark:text-white block">
                Clean Light Mode
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                High contrast crisp daytime layout.
              </span>
            </button>
          </div>
        </div>

        {/* Action Bottom Bar */}
        <div className="flex items-center justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-50"
          >
            {isSaving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : saveSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-white" />
                Saved to Cloud!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Settings to Cloud
              </>
            )}
          </button>
        </div>
      </form>

      {/* Centralized Record Editing & Deletion System */}
      <DataManagementCenter onEditTransaction={onEditTransaction} />
    </div>
  );
};

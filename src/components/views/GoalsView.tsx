import React, { useState } from 'react';
import {
  PiggyBank,
  Plus,
  Calendar,
  Sparkles,
  Edit2,
  Trash2,
  X,
  PlusCircle,
  MinusCircle,
  Target,
  Trophy,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useFinance } from '../../context/FinanceContext';
import { CurrencyCode, SavingsGoal } from '../../types/finance';
import { convertCurrency, formatCurrency } from '../../utils/currency';

export const GoalsView: React.FC = () => {
  const {
    goals,
    displayCurrency,
    exchangeRates,
    addGoal,
    updateGoal,
    deleteGoal,
    contributeToGoal,
  } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  // Contribute / Withdraw modal
  const [actionGoal, setActionGoal] = useState<SavingsGoal | null>(null);
  const [actionType, setActionType] = useState<'deposit' | 'withdraw'>('deposit');
  const [actionAmount, setActionAmount] = useState('');

  // Form states
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentSavings, setCurrentSavings] = useState('');
  const [targetDate, setTargetDate] = useState('2027-12-31');
  const [currency, setCurrency] = useState<CurrencyCode>('MYR');
  const [category, setCategory] = useState('Savings');
  const [color, setColor] = useState('#10B981');
  const [notes, setNotes] = useState('');

  const openCreateModal = () => {
    setEditingGoal(null);
    setGoalName('');
    setTargetAmount('');
    setCurrentSavings('0');
    setTargetDate('2027-12-31');
    setCurrency(displayCurrency);
    setCategory('Wealth Growth');
    setColor('#10B981');
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (g: SavingsGoal) => {
    setEditingGoal(g);
    setGoalName(g.goalName);
    setTargetAmount(g.targetAmount.toString());
    setCurrentSavings(g.currentSavings.toString());
    setTargetDate(g.targetDate);
    setCurrency(g.currency);
    setCategory(g.category || 'Savings');
    setColor(g.color || '#10B981');
    setNotes(g.notes || '');
    setIsModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    const current = parseFloat(currentSavings) || 0;
    if (isNaN(target) || target <= 0 || !goalName.trim()) return;

    if (editingGoal) {
      await updateGoal(editingGoal.id, {
        goalName,
        targetAmount: target,
        currentSavings: current,
        targetDate,
        currency,
        category,
        color,
        notes,
      });
    } else {
      await addGoal({
        goalName,
        targetAmount: target,
        currentSavings: current,
        targetDate,
        currency,
        category,
        color,
        notes,
      });
    }

    setIsModalOpen(false);
  };

  const handleExecuteAction = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(actionAmount);
    if (!actionGoal || isNaN(amt) || amt <= 0) return;

    const delta = actionType === 'deposit' ? amt : -amt;
    const newSavings = Math.max(0, actionGoal.currentSavings + delta);

    await contributeToGoal(actionGoal.id, delta);

    // If reached 100%, trigger confetti celebration!
    if (newSavings >= actionGoal.targetAmount) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }

    setActionGoal(null);
    setActionAmount('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Savings Goals & Targets
          </h2>
          <p className="text-xs text-slate-500">
            Define financial goals, monitor progress, and celebrate milestones
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {goals.map((goal) => {
          const currentInDisplay = convertCurrency(goal.currentSavings, goal.currency, displayCurrency, exchangeRates);
          const targetInDisplay = convertCurrency(goal.targetAmount, goal.currency, displayCurrency, exchangeRates);
          const percent = Math.min(100, Math.round((goal.currentSavings / goal.targetAmount) * 100));
          const isComplete = percent >= 100;

          // Days remaining calculation
          const daysLeft = Math.ceil(
            (new Date(goal.targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
          );

          return (
            <div
              key={goal.id}
              className="relative overflow-hidden p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              {/* Top Accent Strip */}
              <div
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ backgroundColor: goal.color || '#10B981' }}
              />

              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="p-2 rounded-xl text-white shadow-xs"
                      style={{ backgroundColor: goal.color || '#10B981' }}
                    >
                      {isComplete ? <Trophy className="w-4 h-4" /> : <Target className="w-4 h-4" />}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {goal.goalName}
                      </h4>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {goal.category || 'Savings'} • Target: {goal.targetDate}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(goal)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar & Numbers */}
                <div className="space-y-2 my-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-xs text-slate-400 font-medium block">Saved</span>
                      <span className="text-xl font-black text-slate-900 dark:text-white">
                        {formatCurrency(currentInDisplay, displayCurrency)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-400 font-medium block">Target</span>
                      <span className="text-xs font-bold text-slate-500">
                        {formatCurrency(targetInDisplay, displayCurrency)}
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${percent}%`, backgroundColor: goal.color || '#10B981' }}
                      className="h-full rounded-full transition-all duration-700 shadow-xs"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="text-slate-500">
                      {daysLeft > 0 ? `${daysLeft} days remaining` : 'Target date passed'}
                    </span>
                    <span className="font-extrabold text-emerald-500">{percent}%</span>
                  </div>
                </div>

                {goal.notes && (
                  <p className="text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl mb-4">
                    {goal.notes}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActionGoal(goal);
                    setActionType('deposit');
                    setIsModalOpen(false);
                  }}
                  className="flex-1 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Deposit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActionGoal(goal);
                    setActionType('withdraw');
                    setIsModalOpen(false);
                  }}
                  className="py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium transition-colors"
                >
                  Withdraw
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Goal Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-400 mb-1">Goal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 6-Month Emergency Reserve Fund"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Target Amount</label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="e.g. 30000"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-400 mb-1">Current Savings</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="0"
                    value={currentSavings}
                    onChange={(e) => setCurrentSavings(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-400 mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
                  >
                    <option value="MYR">MYR (RM)</option>
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-400 mb-1">Target Date</label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">Category / Tag</label>
                <input
                  type="text"
                  placeholder="e.g. Safety Net / Travel / Tech"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Kept in Maybank High Yield account"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-400 mb-1">Accent Color</label>
                <div className="flex items-center gap-2">
                  {['#10B981', '#06B6D4', '#8B5CF6', '#F59E0B', '#EF4444', '#EC4899', '#3B82F6'].map(
                    (c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded-full transition-transform ${
                          color === c ? 'scale-125 ring-2 ring-white' : ''
                        }`}
                      />
                    )
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20"
                >
                  {editingGoal ? 'Save Changes' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deposit/Withdraw Action Modal */}
      {actionGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {actionType === 'deposit' ? 'Add Funds to Goal' : 'Withdraw Funds'}
              </h3>
              <button
                type="button"
                onClick={() => setActionGoal(null)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              {actionGoal.goalName} (Current: {formatCurrency(actionGoal.currentSavings, actionGoal.currency)})
            </p>

            <form onSubmit={handleExecuteAction} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-400 mb-1">
                  Amount ({actionGoal.currency})
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={actionAmount}
                  onChange={(e) => setActionAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-base font-bold font-mono"
                  autoFocus
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className={`w-full py-3 rounded-xl font-bold text-xs text-white shadow-md ${
                    actionType === 'deposit'
                      ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20'
                      : 'bg-slate-700 hover:bg-slate-600'
                  }`}
                >
                  {actionType === 'deposit' ? 'Confirm Deposit' : 'Confirm Withdrawal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

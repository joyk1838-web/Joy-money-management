import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Minus,
  MoonStar,
  Plus,
  ShieldCheck,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { HabitCategory, HabitItem } from '../../types/finance';

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CATEGORY_META: Record<
  HabitCategory,
  { label: string; sublabel: string; accentClass: string; badgeClass: string }
> = {
  prayer: {
    label: 'দৈনিক ৫ ওয়াক্ত নামাজ',
    sublabel: 'Daily 5 Obligatory Prayers',
    accentClass: 'from-emerald-500/15 via-teal-500/10 to-transparent border-emerald-500/25',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  },
  health: {
    label: 'স্বাস্থ্য ও হাইড্রেশন',
    sublabel: 'Physical Vitality & Hydration',
    accentClass: 'from-sky-500/15 via-cyan-500/10 to-transparent border-sky-500/25',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  },
  self_control: {
    label: 'আত্মনিয়ন্ত্রণ ও পবিত্রতা',
    sublabel: 'Self-Discipline & Mental Clarity',
    accentClass: 'from-indigo-500/15 via-cyan-500/10 to-transparent border-indigo-500/25',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
  },
  custom: {
    label: 'কাস্টম দৈনিক অভ্যাস',
    sublabel: 'Personal Custom Habits',
    accentClass: 'from-amber-500/15 via-teal-500/10 to-transparent border-amber-500/25',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  },
};

export const HabitTrackerView: React.FC<{ onNavigateToSettings?: () => void }> = ({
  onNavigateToSettings,
}) => {
  const { habits, habitLogs, toggleHabitForDate, updateHabitDayExtras, addHabit } = useFinance();

  const todayKey = useMemo(() => toLocalDateKey(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  // Add New Habit Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] = useState<HabitCategory>('custom');
  const [newTargetCount, setNewTargetCount] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeHabits = useMemo(
    () => habits.filter((h) => h.active !== false).sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
    [habits]
  );

  const selectedLog = habitLogs[selectedDate];
  const completedIds = selectedLog?.completedIds || [];
  const waterCount = selectedLog?.waterCount ?? 0;

  useEffect(() => {
    setNoteDraft(habitLogs[selectedDate]?.notes || '');
    setNoteSavedFeedback(false);
  }, [selectedDate, habitLogs]);

  // 7-day quick strip ending today (or centered around selectedDate if older)
  const weekStrip = useMemo(() => {
    const endAnchor = selectedDate > todayKey ? selectedDate : todayKey;
    const list: string[] = [];
    for (let i = 6; i >= 0; i--) {
      list.push(shiftDateKey(endAnchor, -i));
    }
    return list;
  }, [selectedDate, todayKey]);

  // Last 14 days for consistency dot-matrix
  const matrixDays = useMemo(() => {
    const days: string[] = [];
    for (let i = 13; i >= 0; i--) {
      days.push(shiftDateKey(todayKey, -i));
    }
    return days;
  }, [todayKey]);

  // Individual habit streak (ending today or yesterday if today not checked yet)
  const habitStreaks = useMemo(() => {
    const map: Record<string, number> = {};
    for (const habit of activeHabits) {
      let streak = 0;
      let cursor = todayKey;
      if (!(habitLogs[cursor]?.completedIds || []).includes(habit.id)) {
        cursor = shiftDateKey(todayKey, -1);
      }
      for (let i = 0; i < 365; i++) {
        const done = (habitLogs[cursor]?.completedIds || []).includes(habit.id);
        if (!done) break;
        streak += 1;
        cursor = shiftDateKey(cursor, -1);
      }
      map[habit.id] = streak;
    }
    return map;
  }, [activeHabits, habitLogs, todayKey]);

  // Overall perfect day streak & 7d / 30d consistency
  const stats = useMemo(() => {
    const totalActive = activeHabits.length;
    const completedForSelected = activeHabits.filter((h) => completedIds.includes(h.id)).length;
    const completionPercent = totalActive > 0 ? Math.round((completedForSelected / totalActive) * 100) : 0;

    const prayerHabits = activeHabits.filter((h) => h.category === 'prayer');
    const prayerDone = prayerHabits.filter((h) => completedIds.includes(h.id)).length;

    const isPerfectDay = (dateKey: string) => {
      if (totalActive === 0) return false;
      const ids = habitLogs[dateKey]?.completedIds || [];
      return activeHabits.every((h) => ids.includes(h.id));
    };

    let perfectStreak = 0;
    let cursor = isPerfectDay(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
    for (let i = 0; i < 365; i++) {
      if (!isPerfectDay(cursor)) break;
      perfectStreak += 1;
      cursor = shiftDateKey(cursor, -1);
    }

    const calcRate = (daysCount: number) => {
      if (totalActive === 0) return 0;
      let possible = totalActive * daysCount;
      let achieved = 0;
      for (let i = 0; i < daysCount; i++) {
        const dk = shiftDateKey(todayKey, -i);
        const ids = habitLogs[dk]?.completedIds || [];
        achieved += activeHabits.filter((h) => ids.includes(h.id)).length;
      }
      return possible > 0 ? Math.round((achieved / possible) * 100) : 0;
    };

    return {
      totalActive,
      completedForSelected,
      completionPercent,
      prayerTotal: prayerHabits.length,
      prayerDone,
      perfectStreak,
      rate7d: calcRate(7),
      rate30d: calcRate(30),
    };
  }, [activeHabits, completedIds, habitLogs, todayKey]);

  const handleToggleHabit = async (habit: HabitItem) => {
    const wasDone = completedIds.includes(habit.id);
    await toggleHabitForDate(selectedDate, habit.id);

    if (
      !wasDone &&
      selectedDate === todayKey &&
      stats.totalActive > 0 &&
      stats.completedForSelected + 1 === stats.totalActive
    ) {
      try {
        confetti({
          particleCount: 65,
          spread: 70,
          origin: { y: 0.7 },
        });
      } catch {
        // Ignore confetti errors in restricted environments
      }
    }
  };

  const handleWaterDelta = async (habit: HabitItem, delta: number) => {
    const nextWater = Math.max(0, Math.min(50, waterCount + delta));
    await updateHabitDayExtras(selectedDate, { waterCount: nextWater });
    const target = habit.targetCount || 8;
    const alreadyDone = completedIds.includes(habit.id);
    if (nextWater >= target && !alreadyDone) {
      await toggleHabitForDate(selectedDate, habit.id);
    } else if (nextWater < target && alreadyDone && delta < 0) {
      await toggleHabitForDate(selectedDate, habit.id);
    }
  };

  const handleSaveNote = async () => {
    await updateHabitDayExtras(selectedDate, { notes: noteDraft.trim() });
    setNoteSavedFeedback(true);
    setTimeout(() => setNoteSavedFeedback(false), 2200);
  };

  const handleAddHabitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsSubmitting(true);
    try {
      const parsedTarget = parseInt(newTargetCount, 10);
      await addHabit({
        title: newTitle.trim(),
        subtitle: newSubtitle.trim() || undefined,
        category: newCategory,
        active: true,
        targetCount: !isNaN(parsedTarget) && parsedTarget > 0 ? parsedTarget : undefined,
        unit: newUnit.trim() || undefined,
      });
      setNewTitle('');
      setNewSubtitle('');
      setNewCategory('custom');
      setNewTargetCount('');
      setNewUnit('');
      setIsAddModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Group habits cleanly
  const prayerHabits = activeHabits.filter((h) => h.category === 'prayer');
  const disciplineHabits = activeHabits.filter(
    (h) => h.category === 'health' || h.category === 'self_control'
  );
  const customHabits = activeHabits.filter((h) => h.category === 'custom');

  // SVG progress ring geometry
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (stats.completionPercent / 100) * ringCircumference;

  const renderHabitRow = (habit: HabitItem, indexNum: number) => {
    const isDone = completedIds.includes(habit.id);
    const streak = habitStreaks[habit.id] || 0;
    const isWaterHabit =
      habit.id === 'HABIT-06' || (habit.category === 'health' && (habit.targetCount ?? 0) > 0);
    const targetGlasses = habit.targetCount || 8;

    return (
      <div
        key={habit.id}
        className={`group rounded-2xl border transition-all duration-200 ${
          isDone
            ? 'bg-emerald-500/10 dark:bg-emerald-500/[0.12] border-emerald-500/35 shadow-sm shadow-emerald-500/10'
            : 'bg-white/75 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10 hover:border-sky-400/40'
        }`}
      >
        <div className="flex items-center justify-between gap-3 p-3.5 sm:p-4">
          {/* Main clickable tap area (>=44px height) */}
          <button
            type="button"
            onClick={() => handleToggleHabit(habit)}
            className="flex-1 min-h-[44px] flex items-center gap-3.5 text-left active:scale-[0.99] transition-transform"
          >
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 border ${
                isDone
                  ? 'bg-emerald-500 border-emerald-400 text-white shadow-md shadow-emerald-500/30 scale-105'
                  : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-400 group-hover:border-sky-400/60 group-hover:text-sky-400'
              }`}
            >
              {isDone ? (
                <Check className="w-5 h-5 stroke-[2.75]" />
              ) : (
                <span className="text-xs font-bold tabular-nums">{indexNum}</span>
              )}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-sm sm:text-base font-bold transition-colors ${
                    isDone
                      ? 'text-emerald-700 dark:text-emerald-200'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {habit.title}
                </span>
                {streak > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[11px] font-bold tabular-nums">
                    <Flame className="w-3 h-3" />
                    {streak}d
                  </span>
                )}
              </div>
              {habit.subtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {habit.subtitle}
                </p>
              )}
            </div>
          </button>

          {/* Right side: Water counter OR 7-day micro dots */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {isWaterHabit && (
              <div className="flex items-center gap-1 bg-sky-500/10 border border-sky-500/25 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => handleWaterDelta(habit, -1)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-sky-600 dark:text-sky-300 hover:bg-sky-500/20 active:scale-95 transition-all"
                  title="কম করুন"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="px-1.5 text-center min-w-[54px]">
                  <span className="text-xs font-black text-sky-600 dark:text-sky-200 tabular-nums block">
                    {waterCount}/{targetGlasses}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-none">
                    {habit.unit || 'গ্লাস'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleWaterDelta(habit, 1)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center bg-sky-500 text-slate-950 hover:bg-sky-400 active:scale-95 transition-all shadow-sm"
                  title="পানি যোগ করুন"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Mini 7-day completion dots (hidden on small screens to keep uncluttered) */}
            <div className="hidden md:flex items-center gap-1" title="Last 7 days">
              {weekStrip.map((dk) => {
                const doneOnDay = (habitLogs[dk]?.completedIds || []).includes(habit.id);
                return (
                  <span
                    key={dk}
                    title={`${dk}: ${doneOnDay ? 'Completed' : 'Missed'}`}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      doneOnDay
                        ? 'bg-emerald-400 shadow-xs shadow-emerald-400/50'
                        : 'bg-slate-200 dark:bg-slate-700/80'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Oceanic Habit Hero Summary */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#061018] via-[#0F2F42] to-[#071520] border border-sky-200/15 shadow-2xl text-white p-6 sm:p-8 animate-card-rise">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-[420px] h-[260px] rounded-full bg-emerald-400/15 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 w-[380px] h-[240px] rounded-full bg-sky-400/15 blur-[90px]"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Title + Progress Ring */}
          <div className="flex items-center gap-5">
            <div className="relative w-24 h-24 flex-shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  stroke="#34d399"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-black tabular-nums text-white">
                  {stats.completionPercent}%
                </span>
                <span className="text-[10px] text-sky-200/80 tabular-nums">
                  {stats.completedForSelected}/{stats.totalActive}
                </span>
              </div>
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Daily Habit &amp; Discipline Tracker</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                দৈনিক হ্যাবিট ও আত্মনিয়ন্ত্রণ
              </h2>
              <p className="text-xs sm:text-sm text-slate-300/85 mt-1">
                ৫ ওয়াক্ত নামাজ, পর্যাপ্ত পানি পান ও নিজের নফসের ওপর পূর্ণ নিয়ন্ত্রণ রাখুন।
              </p>
            </div>
          </div>

          {/* Right: 4 Compact Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 font-semibold">
                <MoonStar className="w-3.5 h-3.5" />
                <span>নামাজ</span>
              </div>
              <div className="text-xl font-black tabular-nums text-white mt-1">
                {stats.prayerDone}/{stats.prayerTotal}
              </div>
              <div className="text-[10px] text-slate-300/75">আজকের ওয়াক্ত</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-semibold">
                <Flame className="w-3.5 h-3.5" />
                <span>Streak</span>
              </div>
              <div className="text-xl font-black tabular-nums text-white mt-1">
                {stats.perfectStreak} দিন
              </div>
              <div className="text-[10px] text-slate-300/75">১০০% পূর্ণ দিন</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[11px] text-sky-300 font-semibold">
                <Award className="w-3.5 h-3.5" />
                <span>৭ দিনের হার</span>
              </div>
              <div className="text-xl font-black tabular-nums text-white mt-1">
                {stats.rate7d}%
              </div>
              <div className="text-[10px] text-slate-300/75">সাপ্তাহিক ধারাবাহিকতা</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[11px] text-cyan-300 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>৩০ দিনের হার</span>
              </div>
              <div className="text-xl font-black tabular-nums text-white mt-1">
                {stats.rate30d}%
              </div>
              <div className="text-[10px] text-slate-300/75">মাসিক শৃঙ্খলা</div>
            </div>
          </div>
        </div>

        {/* Animated Full-Width Progress Bar */}
        <div className="relative mt-6 pt-5 border-t border-white/10">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-300">
              Selected Date:{' '}
              <strong className="text-white tabular-nums">
                {selectedDate === todayKey ? `Today (${selectedDate})` : selectedDate}
              </strong>
            </span>
            <span className="font-bold text-emerald-300 tabular-nums">
              {stats.completedForSelected} / {stats.totalActive} Completed
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 transition-all duration-500"
              style={{ width: `${stats.completionPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Date Navigation & Actions Bar */}
      <div className="p-4 rounded-3xl surface-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* 7-Day Horizontal Touch Scroller */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 flex-shrink-0"
            title="Previous Day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {weekStrip.map((dk) => {
            const dObj = parseDateKey(dk);
            const dayName = SHORT_WEEKDAYS[dObj.getDay()];
            const dayNum = dObj.getDate();
            const isSelected = dk === selectedDate;
            const isToday = dk === todayKey;
            const dayDoneCount = activeHabits.filter((h) =>
              (habitLogs[dk]?.completedIds || []).includes(h.id)
            ).length;
            const isDayComplete = stats.totalActive > 0 && dayDoneCount === stats.totalActive;

            return (
              <button
                key={dk}
                type="button"
                onClick={() => setSelectedDate(dk)}
                className={`min-w-[54px] min-h-[54px] px-2.5 py-1.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all flex-shrink-0 ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-md scale-[1.03]'
                    : 'bg-slate-100/80 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-white/10'
                }`}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                  {isToday ? 'Today' : dayName}
                </span>
                <span className="text-sm font-black tabular-nums">{dayNum}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isDayComplete
                      ? 'bg-emerald-400'
                      : dayDoneCount > 0
                      ? 'bg-sky-400'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
            disabled={selectedDate >= todayKey}
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 flex items-center justify-center text-slate-600 dark:text-slate-300 flex-shrink-0"
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Date Picker + Today Reset + Add Habit CTA */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="date"
              max={todayKey}
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="pl-9 pr-3 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
            />
          </div>

          {selectedDate !== todayKey && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="min-h-[44px] px-3.5 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 text-xs font-bold transition-colors"
            >
              আজকে ফিরুন
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/25 flex items-center gap-1.5 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন হ্যাবিট যোগ করুন</span>
          </button>
        </div>
      </div>

      {/* Main 12-Column Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left/Center 7 Cols: Habit Checklists */}
        <div className="lg:col-span-7 space-y-5">
          {activeHabits.length === 0 ? (
            <div className="p-8 rounded-3xl surface-card text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                কোনো অ্যাক্টিভ হ্যাবিট নেই
              </h3>
              <p className="text-xs text-slate-500">
                নতুন হ্যাবিট যোগ করুন অথবা Settings → Data Management থেকে ডিফল্ট হ্যাবিট রিস্টোর করুন।
              </p>
            </div>
          ) : (
            <>
              {/* Section 1: 5 Daily Prayers */}
              {prayerHabits.length > 0 && (
                <div
                  className={`p-5 rounded-3xl surface-card bg-gradient-to-br ${CATEGORY_META.prayer.accentClass}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className={`p-2.5 rounded-xl ${CATEGORY_META.prayer.badgeClass}`}>
                        <MoonStar className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {CATEGORY_META.prayer.label}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {CATEGORY_META.prayer.sublabel}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-black tabular-nums px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                      {stats.prayerDone}/{stats.prayerTotal}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {prayerHabits.map((habit, idx) => renderHabitRow(habit, idx + 1))}
                  </div>
                </div>
              )}

              {/* Section 2: Health & Self-Control */}
              {disciplineHabits.length > 0 && (
                <div
                  className={`p-5 rounded-3xl surface-card bg-gradient-to-br ${CATEGORY_META.self_control.accentClass}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className={`p-2.5 rounded-xl ${CATEGORY_META.self_control.badgeClass}`}>
                        <Droplets className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          স্বাস্থ্য ও আত্মনিয়ন্ত্রণ
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Hydration, Focus &amp; Purity Habits
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-black tabular-nums px-2.5 py-1 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                      {disciplineHabits.filter((h) => completedIds.includes(h.id)).length}/
                      {disciplineHabits.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {disciplineHabits.map((habit, idx) =>
                      renderHabitRow(habit, prayerHabits.length + idx + 1)
                    )}
                  </div>
                </div>
              )}

              {/* Section 3: Custom Habits (if any) */}
              {customHabits.length > 0 && (
                <div
                  className={`p-5 rounded-3xl surface-card bg-gradient-to-br ${CATEGORY_META.custom.accentClass}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className={`p-2.5 rounded-xl ${CATEGORY_META.custom.badgeClass}`}>
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {CATEGORY_META.custom.label}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {CATEGORY_META.custom.sublabel}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {customHabits.map((habit, idx) =>
                      renderHabitRow(
                        habit,
                        prayerHabits.length + disciplineHabits.length + idx + 1
                      )
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right 5 Cols: 14-Day Matrix + Daily Note + Settings Pointer */}
        <div className="lg:col-span-5 space-y-5">
          {/* 14-Day Consistency Matrix */}
          <div className="p-5 rounded-3xl surface-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  14-Day Consistency Matrix
                </h3>
                <p className="text-[11px] text-slate-500">
                  গত ১৪ দিনের প্রতিটি অভ্যাসের ধারাবাহিকতা
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-500 tabular-nums">
                {stats.rate30d}% 30d
              </span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="min-w-[340px] space-y-2">
                {/* Date headers */}
                <div className="flex items-center gap-2 pl-[138px]">
                  {matrixDays.map((dk) => {
                    const dayNum = parseDateKey(dk).getDate();
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() => setSelectedDate(dk)}
                        className={`w-4 text-center text-[9px] font-bold tabular-nums transition-colors ${
                          dk === selectedDate
                            ? 'text-sky-400 underline'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title={dk}
                      >
                        {dayNum}
                      </button>
                    );
                  })}
                </div>

                {/* Habit Rows */}
                {activeHabits.map((habit) => (
                  <div key={habit.id} className="flex items-center gap-2">
                    <span
                      className="w-[130px] flex-shrink-0 text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate"
                      title={habit.title}
                    >
                      {habit.title}
                    </span>
                    <div className="flex items-center gap-2">
                      {matrixDays.map((dk) => {
                        const done = (habitLogs[dk]?.completedIds || []).includes(habit.id);
                        return (
                          <button
                            key={dk}
                            type="button"
                            onClick={() => setSelectedDate(dk)}
                            title={`${habit.title} (${dk}): ${done ? 'সম্পন্ন' : 'বাকি'}`}
                            className={`w-4 h-4 rounded-md transition-all ${
                              done
                                ? 'bg-emerald-500 dark:bg-emerald-400 shadow-xs shadow-emerald-500/40'
                                : 'bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
                            } ${dk === selectedDate ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-slate-900' : ''}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Daily Reflection Notes */}
          <div className="p-5 rounded-3xl surface-card space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  দৈনিক নোট / আত্মসমালোচনা
                </h3>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums">{selectedDate}</span>
            </div>

            <textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="আজকের দিনটি কেমন কাটল, কোনো শিক্ষা বা লক্ষ্য লিখে রাখুন..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-emerald-500 font-semibold">
                {noteSavedFeedback ? 'নোট সেভ হয়েছে!' : ''}
              </span>
              <button
                type="button"
                onClick={handleSaveNote}
                className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 transition-all"
              >
                Save Note
              </button>
            </div>
          </div>

          {/* Governance Pointer (Edit/Delete centralized in Settings) */}
          <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              হ্যাবিট এডিট বা ডিলিট করতে চাইলে Settings → Record Editing &amp; Deletion Center ব্যবহার করুন।
            </p>
            {onNavigateToSettings && (
              <button
                type="button"
                onClick={onNavigateToSettings}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-sky-400 flex-shrink-0"
              >
                Settings
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Add Custom Habit Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                নতুন দৈনিক হ্যাবিট যোগ করুন
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddHabitSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  হ্যাবিটের নাম *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="যেমন: কুরআন তিলাওয়াত / ব্যায়াম"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  বিবরণ (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="সংক্ষিপ্ত লক্ষ্য বা রিমাইন্ডার"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  ক্যাটাগরি
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as HabitCategory)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="prayer">নামাজ (Prayer)</option>
                  <option value="health">স্বাস্থ্য (Health)</option>
                  <option value="self_control">আত্মনিয়ন্ত্রণ (Self-Control)</option>
                  <option value="custom">কাস্টম (Custom)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    দৈনিক টার্গেট (ঐচ্ছিক)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newTargetCount}
                    onChange={(e) => setNewTargetCount(e.target.value)}
                    placeholder="যেমন: 8"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    একক / Unit (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    placeholder="যেমন: গ্লাস / মিনিট"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold shadow-lg shadow-emerald-600/25 transition-all"
              >
                {isSubmitting ? 'Saving...' : 'সেভ করুন'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

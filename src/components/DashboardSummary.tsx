import React, { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { SubjectSummary } from '../types';
import { formatHours, formatMinutesAsDuration } from '../utils/analytics';
import { formatMonthDay } from '../utils/dateUtils';

interface DashboardSummaryProps {
  weeklyMinutes: number;
  weeklyHours: number;
  targetHours: number;
  remainingHours: number;
  progressPercent: number;
  weeklySessionCount: number;
  weakestSubject: SubjectSummary | null;
  streakDays: number;
  windowStartISO: string;
  windowEndISO: string;
  onUpdateGoalHours: (hours: number) => void;
  onReviseSubject: (subject: string) => void;
}

export function DashboardSummary({
  weeklyMinutes,
  weeklyHours,
  targetHours,
  remainingHours,
  progressPercent,
  weeklySessionCount,
  weakestSubject,
  streakDays,
  windowStartISO,
  windowEndISO,
  onUpdateGoalHours,
  onReviseSubject,
}: DashboardSummaryProps) {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(targetHours));
  const [goalError, setGoalError] = useState('');

  const handleStartEdit = () => {
    setGoalInput(String(targetHours));
    setGoalError('');
    setIsEditingGoal(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput);
    if (!goalInput.trim() || Number.isNaN(parsed) || parsed <= 0 || parsed > 120) {
      setGoalError('Enter a weekly target between 0.5 and 120 hours.');
      return;
    }
    onUpdateGoalHours(Math.round(parsed * 10) / 10);
    setIsEditingGoal(false);
    setGoalError('');
  };

  const isTargetMet = remainingHours <= 0;

  return (
    <section aria-label="Study summary and weekly goal" className="space-y-4">
      {/* KPI Strip (3 columns until 2+ subjects exist, then 4 columns) */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${
          weakestSubject ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        }`}
      >
        {/* Card 1: Total hours studied in last 7 days */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Last 7 days ({formatMonthDay(windowStartISO)} – {formatMonthDay(windowEndISO)})
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {formatHours(weeklyHours)}
              </span>
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">hrs studied</span>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatMinutesAsDuration(weeklyMinutes)} across {weeklySessionCount}{' '}
            {weeklySessionCount === 1 ? 'session' : 'sessions'}
          </p>
        </div>

        {/* Card 2: Weekly study-hours target */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Weekly study goal</p>
            {!isEditingGoal && (
              <button
                type="button"
                onClick={handleStartEdit}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 px-2 py-1 -my-1 -mr-1 rounded-md hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            )}
          </div>

          {isEditingGoal ? (
            <form onSubmit={handleSaveGoal} className="mt-2 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="120"
                  aria-label="Weekly study target in hours"
                  value={goalInput}
                  onChange={(e) => {
                    setGoalInput(e.target.value);
                    setGoalError('');
                  }}
                  className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  autoFocus
                />
                <span className="text-xs text-slate-600 dark:text-slate-400">hrs/wk</span>
                <button
                  type="submit"
                  aria-label="Save weekly goal"
                  className="p-1.5 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-blue-700 dark:bg-blue-600 text-white hover:bg-blue-800 dark:hover:bg-blue-500"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Cancel editing weekly goal"
                  onClick={() => setIsEditingGoal(false)}
                  className="p-1.5 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {goalError && <p className="text-xs text-rose-700 dark:text-rose-400">{goalError}</p>}
            </form>
          ) : (
            <>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                  {formatHours(targetHours)}
                </span>
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">hrs / week</span>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {isTargetMet
                  ? 'Target achieved for this 7-day window'
                  : `${formatHours(remainingHours)} hrs remaining this week`}
              </p>
            </>
          )}
        </div>

        {/* Card 3: Weakest subject (only shown once at least 2 subjects are logged) */}
        {weakestSubject && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Weakest subject</p>
              <button
                type="button"
                onClick={() => onReviseSubject(weakestSubject.subject)}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline whitespace-nowrap"
              >
                Revise now
              </button>
            </div>

            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">
                {weakestSubject.subject}
              </span>
              <span
                className={`text-sm font-mono font-semibold tabular-nums shrink-0 ${
                  weakestSubject.lowestConfidence <= 2
                    ? 'text-rose-700 dark:text-rose-400'
                    : weakestSubject.lowestConfidence === 3
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {weakestSubject.lowestConfidence}/5 min
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Lowest recorded confidence · Avg {weakestSubject.averageConfidence}/5
            </p>
          </div>
        )}

        {/* Card 4: Study streak */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active study streak</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {streakDays}
              </span>
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {streakDays === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {streakDays > 0
              ? 'Consecutive days with a logged study block'
              : 'Log a session today to start a streak'}
          </p>
        </div>
      </div>

      {/* Weekly Target Progress Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Weekly study goal progress
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Rolling 7-day window including today and the 6 days prior
            </p>
          </div>
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatHours(weeklyHours)} / {formatHours(targetHours)} hrs
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500" aria-hidden="true">
              ·
            </span>
            <span
              className={`text-sm font-semibold ${
                isTargetMet ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-700 dark:text-blue-400'
              }`}
            >
              {progressPercent}%
            </span>
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Weekly study goal progress"
          className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden"
        >
          <div
            className={`h-full rounded-lg transition-all duration-300 ${
              isTargetMet ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-blue-700 dark:bg-blue-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}

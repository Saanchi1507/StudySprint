import { useState } from 'react';
import { DailyStudyPoint, SubjectSummary } from '../types';
import { formatMinutesAsDuration } from '../utils/analytics';

interface StudyChartsProps {
  subjectSummaries: SubjectSummary[];
  dailyPoints: DailyStudyPoint[];
  onSelectSubjectFilter?: (subject: string) => void;
}

const BAR_COLORS = [
  'bg-blue-700 dark:bg-blue-500',
  'bg-indigo-600 dark:bg-indigo-500',
  'bg-teal-600 dark:bg-teal-500',
  'bg-amber-600 dark:bg-amber-500',
  'bg-slate-700 dark:bg-slate-400',
  'bg-sky-600 dark:bg-sky-500',
];

export function StudyCharts({
  subjectSummaries,
  dailyPoints,
  onSelectSubjectFilter,
}: StudyChartsProps) {
  const [scope, setScope] = useState<'week' | 'all'>('week');

  const sortedSubjects = [...subjectSummaries]
    .map((s) => ({
      ...s,
      displayMinutes: scope === 'week' ? s.weeklyMinutes : s.totalMinutes,
    }))
    .filter((s) => (scope === 'all' ? s.totalMinutes > 0 : true))
    .sort((a, b) => b.displayMinutes - a.displayMinutes);

  const maxSubjectMinutes = Math.max(
    60,
    ...sortedSubjects.map((s) => s.displayMinutes)
  );

  const maxDailyMinutes = Math.max(60, ...dailyPoints.map((d) => d.minutes));
  const avgDailyMinutes = Math.round(
    dailyPoints.reduce((acc, d) => acc + d.minutes, 0) / Math.max(1, dailyPoints.length)
  );

  return (
    <section
      aria-label="Study analytics charts"
      className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch"
    >
      {/* Chart 1: Study time per subject */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Study time per subject
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {scope === 'week'
                  ? 'Minutes logged across the last 7 days'
                  : 'All recorded study sessions combined'}
              </p>
            </div>

            <div
              role="group"
              aria-label="Chart timeframe"
              className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setScope('week')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  scope === 'week'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  scope === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                All Time
              </button>
            </div>
          </div>

          {sortedSubjects.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No subjects logged yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Add a study session to see time distribution per subject.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedSubjects.map((item, idx) => {
                const widthPercent =
                  item.displayMinutes === 0
                    ? 0
                    : Math.max(4, Math.round((item.displayMinutes / maxSubjectMinutes) * 100));
                const barColor = BAR_COLORS[idx % BAR_COLORS.length];

                return (
                  <div key={item.subject} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <button
                        type="button"
                        onClick={() => onSelectSubjectFilter?.(item.subject)}
                        className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 text-left truncate focus-visible:outline-none focus-visible:underline"
                        title={`Filter history by ${item.subject}`}
                      >
                        {item.subject}
                      </button>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
                        <span>
                          {item.lowestConfidence}/5 min conf
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatMinutesAsDuration(item.displayMinutes)}
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-md overflow-hidden">
                      <div
                        className={`h-full rounded-md transition-all duration-300 ${barColor}`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Click any subject name to filter matching records in your study history.
        </p>
      </div>

      {/* Chart 2: Daily 7-day study minutes */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily study rhythm
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Minutes studied each day over the last 7 days
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              Avg {formatMinutesAsDuration(avgDailyMinutes)} / day
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-2 sm:gap-3 pt-6 pb-2 border-b border-slate-100 dark:border-slate-800">
            {dailyPoints.map((point, index) => {
              const isToday = index === dailyPoints.length - 1;
              const heightPercent =
                point.minutes === 0
                  ? 0
                  : Math.max(8, Math.round((point.minutes / maxDailyMinutes) * 100));

              return (
                <div
                  key={point.date}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-2 group"
                >
                  <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 font-medium">
                    {point.minutes > 0 ? `${point.minutes}m` : '0'}
                  </span>
                  <div className="w-full max-w-[40px] flex-1 flex items-end bg-slate-50 dark:bg-slate-800/60 rounded-md overflow-hidden">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        point.minutes === 0
                          ? 'bg-slate-200 dark:bg-slate-700 h-[2px]'
                          : isToday
                          ? 'bg-blue-700 dark:bg-blue-500'
                          : 'bg-slate-700 dark:bg-slate-400 group-hover:bg-blue-600 dark:group-hover:bg-blue-400'
                      }`}
                      style={
                        point.minutes === 0
                          ? undefined
                          : { height: `${heightPercent}%` }
                      }
                      title={`${point.shortDate}: ${point.minutes} minutes`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 pt-2 text-center">
            {dailyPoints.map((point, index) => {
              const isToday = index === dailyPoints.length - 1;
              return (
                <div key={point.date} className="min-w-0">
                  <div
                    className={`text-xs font-medium truncate ${
                      isToday ? 'text-blue-700 dark:text-blue-400 font-semibold' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {isToday ? 'Today' : point.dayLabel}
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums truncate">
                    {point.shortDate}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Daily bars update immediately when sessions are added, edited, or deleted.
        </p>
      </div>
    </section>
  );
}

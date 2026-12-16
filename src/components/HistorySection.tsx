import { Download, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { ConfidenceRating, HistoryFilters, StudySession } from '../types';
import { formatMinutesAsDuration } from '../utils/analytics';
import { addDaysISO, formatDisplayDate, getTodayISO } from '../utils/dateUtils';

interface HistorySectionProps {
  sessions: StudySession[];
  totalSessionCount: number;
  knownSubjects: string[];
  filters: HistoryFilters;
  onFiltersChange: (next: HistoryFilters) => void;
  onEdit: (session: StudySession) => void;
  onDelete: (id: string) => void;
  onOpenLogModal: () => void;
  onResetSampleData?: () => void;
  onClearAllData?: () => void;
  compactLimit?: number;
  onViewAllHistory?: () => void;
}

const CONFIDENCE_TEXT: Record<ConfidenceRating, { label: string; colorClass: string }> = {
  1: { label: '1/5 · Struggling', colorClass: 'text-rose-700 dark:text-rose-400' },
  2: { label: '2/5 · Shaky', colorClass: 'text-rose-700 dark:text-rose-400' },
  3: { label: '3/5 · Okay', colorClass: 'text-amber-700 dark:text-amber-400' },
  4: { label: '4/5 · Good', colorClass: 'text-emerald-700 dark:text-emerald-400' },
  5: { label: '5/5 · Strong', colorClass: 'text-emerald-700 dark:text-emerald-400' },
};

export function HistorySection({
  sessions,
  totalSessionCount,
  knownSubjects,
  filters,
  onFiltersChange,
  onEdit,
  onDelete,
  onOpenLogModal,
  onResetSampleData,
  onClearAllData,
  compactLimit,
  onViewAllHistory,
}: HistorySectionProps) {
  const today = getTodayISO();
  const last7From = addDaysISO(today, -6);
  const last30From = addDaysISO(today, -29);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.subject !== 'all' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '';

  const filteredSessions = sessions.filter((s) => {
    if (filters.subject !== 'all' && s.subject.toLowerCase() !== filters.subject.toLowerCase()) {
      return false;
    }
    if (filters.dateFrom && s.date < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && s.date > filters.dateTo) {
      return false;
    }
    if (filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      const matchesSubject = s.subject.toLowerCase().includes(q);
      const matchesTopic = (s.topic ?? '').toLowerCase().includes(q);
      const matchesDate = s.date.includes(q);
      if (!matchesSubject && !matchesTopic && !matchesDate) {
        return false;
      }
    }
    return true;
  });

  const visibleSessions =
    compactLimit && !hasActiveFilters
      ? filteredSessions.slice(0, compactLimit)
      : filteredSessions;

  const filteredTotalMinutes = filteredSessions.reduce((sum, s) => sum + s.minutes, 0);

  const handleExportCSV = () => {
    const header = ['Date', 'Subject', 'Topic', 'Minutes', 'Confidence'];
    const rows = filteredSessions.map((s) => [
      s.date,
      `"${s.subject.replace(/"/g, '""')}"`,
      `"${(s.topic ?? '').replace(/"/g, '""')}"`,
      String(s.minutes),
      String(s.confidence),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studysprint-sessions-${today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Study session history"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 transition-colors"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Saved study history
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Showing {visibleSessions.length} of {filteredSessions.length} matching{' '}
            {filteredSessions.length === 1 ? 'record' : 'records'} ·{' '}
            {formatMinutesAsDuration(filteredTotalMinutes)} total · Newest first
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filteredSessions.length > 0 && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}

          {onResetSampleData && (
            <button
              type="button"
              onClick={onResetSampleData}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80 rounded-lg transition-colors whitespace-nowrap"
              title="Restore fictional sample records"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sample data</span>
            </button>
          )}

          {onClearAllData && totalSessionCount > 0 && (
            <button
              type="button"
              onClick={onClearAllData}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-rose-700 dark:text-rose-400 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Clear all</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar (F4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
        {/* Search */}
        <div className="lg:col-span-4 relative">
          <Search
            className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search sessions by subject or topic"
            placeholder="Search subject, topic, or date..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
        </div>

        {/* Subject filter */}
        <div className="lg:col-span-3">
          <select
            aria-label="Filter by subject"
            value={filters.subject}
            onChange={(e) => onFiltersChange({ ...filters, subject: e.target.value })}
            className="w-full min-h-[42px] px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          >
            <option value="all">All subjects</option>
            {knownSubjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        {/* Date From */}
        <div className="lg:col-span-2">
          <input
            type="date"
            aria-label="Filter from date"
            value={filters.dateFrom}
            max={filters.dateTo || today}
            onChange={(e) => onFiltersChange({ ...filters, dateFrom: e.target.value })}
            className="w-full min-h-[42px] px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Date To */}
        <div className="lg:col-span-2">
          <input
            type="date"
            aria-label="Filter to date"
            value={filters.dateTo}
            min={filters.dateFrom || undefined}
            max={today}
            onChange={(e) => onFiltersChange({ ...filters, dateTo: e.target.value })}
            className="w-full min-h-[42px] px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Clear filters */}
        <div className="lg:col-span-1 flex items-center">
          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={() =>
              onFiltersChange({ search: '', subject: 'all', dateFrom: '', dateTo: '' })
            }
            className="w-full min-h-[42px] px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none inline-flex items-center justify-center gap-1 whitespace-nowrap"
            title="Reset all filters"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="lg:hidden">Clear</span>
          </button>
        </div>
      </div>

      {/* Quick Date Range Presets */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">Quick range:</span>
        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, dateFrom: '', dateTo: '' })}
          className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
            filters.dateFrom === '' && filters.dateTo === ''
              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          All time
        </button>
        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, dateFrom: last7From, dateTo: today })}
          className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
            filters.dateFrom === last7From && filters.dateTo === today
              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          Last 7 days
        </button>
        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, dateFrom: last30From, dateTo: today })}
          className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
            filters.dateFrom === last30From && filters.dateTo === today
              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          Last 30 days
        </button>
      </div>

      {/* Empty States */}
      {totalSessionCount === 0 ? (
        <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No study sessions logged yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Add your first study record to start tracking weekly hours, subject distribution, and revision alerts.
          </p>
          <button
            type="button"
            onClick={onOpenLogModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Log First Session</span>
          </button>
        </div>
      ) : visibleSessions.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No matching sessions found
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Try clearing your search query, subject filter, or date range.
          </p>
          <button
            type="button"
            onClick={() =>
              onFiltersChange({ search: '', subject: 'all', dateFrom: '', dateTo: '' })
            }
            className="mt-3 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 px-4">Subject &amp; topic</th>
                  <th className="py-2.5 px-4 text-right">Duration</th>
                  <th className="py-2.5 px-4 text-right">Confidence</th>
                  <th className="py-2.5 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {visibleSessions.map((session) => {
                  const conf = CONFIDENCE_TEXT[session.confidence];
                  return (
                    <tr
                      key={session.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {formatDisplayDate(session.date)}
                        </div>
                        <div className="text-xs text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                          {session.date}
                        </div>
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {session.subject}
                        </div>
                        {session.topic && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-md">
                            {session.topic}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {session.minutes} min
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${conf.colorClass}`}
                      >
                        {conf.label}
                      </td>
                      <td className="py-3 pl-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(session)}
                            aria-label={`Edit ${session.subject} session on ${session.date}`}
                            className="min-h-[36px] min-w-[36px] px-2.5 inline-flex items-center justify-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-md transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(session.id)}
                            aria-label={`Delete ${session.subject} session on ${session.date}`}
                            className="min-h-[36px] min-w-[36px] px-2.5 inline-flex items-center justify-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Touch List */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {visibleSessions.map((session) => {
              const conf = CONFIDENCE_TEXT[session.confidence];
              return (
                <div key={session.id} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {session.subject}
                      </div>
                      {session.topic && (
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {session.topic}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {session.minutes}m
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                        {formatDisplayDate(session.date)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className={`text-xs font-mono font-semibold tabular-nums ${conf.colorClass}`}>
                      {conf.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(session)}
                        className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(session.id)}
                        className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {compactLimit &&
        !hasActiveFilters &&
        filteredSessions.length > compactLimit &&
        onViewAllHistory && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-center">
            <button
              type="button"
              onClick={onViewAllHistory}
              className="px-4 py-2 min-h-[42px] text-xs font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors"
            >
              View all {filteredSessions.length} sessions in History
            </button>
          </div>
        )}
    </section>
  );
}

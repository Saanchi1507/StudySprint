import React, { useState } from 'react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { ConfidenceRating, ExamItem, SubjectSummary } from '../types';
import { diffDaysISO, formatMonthDay, getTodayISO, isValidISODate } from '../utils/dateUtils';

interface ExamCountdownProps {
  exams: ExamItem[];
  subjectSummaries: SubjectSummary[];
  knownSubjects: string[];
  onAddExam: (exam: Omit<ExamItem, 'id'>) => void;
  onDeleteExam: (id: string) => void;
  onQuickLogSubject: (subject: string) => void;
}

export function ExamCountdown({
  exams,
  subjectSummaries,
  knownSubjects,
  onAddExam,
  onDeleteExam,
  onQuickLogSubject,
}: ExamCountdownProps) {
  const today = getTodayISO();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [targetConfidence, setTargetConfidence] = useState<ConfidenceRating>(4);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter an exam or test name.');
      return;
    }
    if (!subject.trim()) {
      setError('Enter the subject for this exam.');
      return;
    }
    if (!examDate || !isValidISODate(examDate)) {
      setError('Enter a valid exam date.');
      return;
    }
    if (examDate < today) {
      setError('Exam date must be today or in the future.');
      return;
    }

    onAddExam({
      title: title.trim(),
      subject: subject.trim(),
      examDate,
      targetConfidence,
    });
    setTitle('');
    setSubject('');
    setExamDate('');
    setTargetConfidence(4);
    setError('');
  };

  const sortedExams = [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate));

  return (
    <section aria-label="Exam countdown planner" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Add Exam Form */}
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 self-start transition-colors">
        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Add upcoming exam
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Exams within 14 days automatically trigger smart daily revision alerts on your dashboard.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="exam-title"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
            >
              Exam title
            </label>
            <input
              id="exam-title"
              type="text"
              placeholder="e.g. Biology Final"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="exam-subject"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
            >
              Subject
            </label>
            <input
              id="exam-subject"
              type="text"
              list="exam-subject-list"
              placeholder="e.g. Science"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setError('');
              }}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <datalist id="exam-subject-list">
              {knownSubjects.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="exam-date"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
              >
                Exam date
              </label>
              <input
                id="exam-date"
                type="date"
                min={today}
                value={examDate}
                onChange={(e) => {
                  setExamDate(e.target.value);
                  setError('');
                }}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="exam-target-confidence"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
              >
                Target confidence
              </label>
              <select
                id="exam-target-confidence"
                value={targetConfidence}
                onChange={(e) => setTargetConfidence(Number(e.target.value) as ConfidenceRating)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value={3}>3 / 5 (Okay)</option>
                <option value={4}>4 / 5 (Good)</option>
                <option value={5}>5 / 5 (Strong)</option>
              </select>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-700 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add exam countdown</span>
          </button>
        </form>
      </div>

      {/* Exam Countdown List */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 transition-colors">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Upcoming exam schedule
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track days remaining alongside your current confidence in each subject
          </p>
        </div>

        {sortedExams.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <CalendarClock
              className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No upcoming exams added
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Add your next test or exam date to track countdowns and readiness.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sortedExams.map((exam) => {
              const daysLeft = diffDaysISO(today, exam.examDate);
              const subjectInfo = subjectSummaries.find(
                (s) => s.subject.toLowerCase() === exam.subject.toLowerCase()
              );
              const readinessMet =
                subjectInfo && subjectInfo.averageConfidence >= exam.targetConfidence;

              let daysText = `${daysLeft} days left`;
              if (daysLeft === 0) daysText = 'Exam today';
              else if (daysLeft === 1) daysText = '1 day left';
              else if (daysLeft < 0) daysText = `${Math.abs(daysLeft)} days ago`;

              return (
                <div
                  key={exam.id}
                  className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {exam.title}
                      </h3>
                      <span className="text-xs text-slate-400 dark:text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {exam.subject}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                      {formatMonthDay(exam.examDate)} ({exam.examDate}) ·{' '}
                      {subjectInfo
                        ? `Avg confidence ${subjectInfo.averageConfidence}/5 (target ${exam.targetConfidence}/5)`
                        : `No ${exam.subject} sessions yet`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums ${
                        daysLeft <= 3 && daysLeft >= 0
                          ? 'text-rose-700 dark:text-rose-400'
                          : readinessMet
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {daysText}
                    </span>

                    <button
                      type="button"
                      onClick={() => onQuickLogSubject(exam.subject)}
                      className="min-h-[38px] px-3 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Log revision
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      aria-label={`Delete ${exam.title}`}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

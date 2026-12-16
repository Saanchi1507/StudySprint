import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ConfidenceRating, StudySession } from '../types';
import { getTodayISO, isValidISODate } from '../utils/dateUtils';

interface SessionFormModalProps {
  isOpen: boolean;
  editingSession: StudySession | null;
  defaultSubject?: string;
  defaultMinutes?: number;
  knownSubjects: string[];
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    date: string;
    subject: string;
    topic?: string;
    minutes: number;
    confidence: ConfidenceRating;
  }) => void;
}

const CONFIDENCE_OPTIONS: { value: ConfidenceRating; label: string }[] = [
  { value: 1, label: 'Struggling' },
  { value: 2, label: 'Shaky' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Strong' },
];

const MINUTE_PRESETS = [25, 45, 60, 90];

export function SessionFormModal({
  isOpen,
  editingSession,
  defaultSubject,
  defaultMinutes,
  knownSubjects,
  onClose,
  onSave,
}: SessionFormModalProps) {
  const today = getTodayISO();

  const [date, setDate] = useState(today);
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [minutesInput, setMinutesInput] = useState('45');
  const [confidence, setConfidence] = useState<ConfidenceRating>(3);
  const [errors, setErrors] = useState<{
    date?: string;
    subject?: string;
    minutes?: string;
    confidence?: string;
  }>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingSession) {
      setDate(editingSession.date);
      setSubject(editingSession.subject);
      setTopic(editingSession.topic ?? '');
      setMinutesInput(String(editingSession.minutes));
      setConfidence(editingSession.confidence);
    } else {
      setDate(getTodayISO());
      setSubject(defaultSubject ?? '');
      setTopic('');
      setMinutesInput(defaultMinutes ? String(defaultMinutes) : '45');
      setConfidence(3);
    }
    setErrors({});
  }, [isOpen, editingSession, defaultSubject, defaultMinutes]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const suggestedSubjects = Array.from(
    new Set([...knownSubjects, 'Maths', 'Science', 'English', 'History', 'Physics'])
  ).slice(0, 6);

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    const currentToday = getTodayISO();

    const trimmedDate = date.trim();
    if (!trimmedDate) {
      nextErrors.date = 'Date is required.';
    } else if (!isValidISODate(trimmedDate)) {
      nextErrors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
    } else if (trimmedDate > currentToday) {
      nextErrors.date = 'Study sessions cannot be logged for a future date.';
    }

    const trimmedSubject = subject.trim();
    if (!trimmedSubject) {
      nextErrors.subject = 'Subject is required.';
    } else if (trimmedSubject.length > 50) {
      nextErrors.subject = 'Subject name must be 50 characters or fewer.';
    }

    const parsedMinutes = Number(minutesInput);
    if (!minutesInput.trim()) {
      nextErrors.minutes = 'Minutes studied is required.';
    } else if (Number.isNaN(parsedMinutes) || !Number.isFinite(parsedMinutes)) {
      nextErrors.minutes = 'Enter a valid number of minutes.';
    } else if (parsedMinutes <= 0) {
      nextErrors.minutes = 'Minutes studied must be greater than 0.';
    } else if (parsedMinutes > 1440) {
      nextErrors.minutes = 'Single session cannot exceed 1,440 minutes (24 hours).';
    }

    if (![1, 2, 3, 4, 5].includes(confidence)) {
      nextErrors.confidence = 'Select a confidence rating from 1 to 5.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      id: editingSession?.id,
      date: trimmedDate,
      subject: trimmedSubject,
      topic: topic.trim() || undefined,
      minutes: Math.round(parsedMinutes),
      confidence,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-h-[92vh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 id="session-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {editingSession ? 'Edit study session' : 'Log study session'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dashboard totals, charts, and alerts update immediately on save.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={validateAndSubmit} noValidate className="p-5 space-y-5">
          {/* Date */}
          <div>
            <label
              htmlFor="session-date"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
            >
              Date
            </label>
            <input
              id="session-date"
              type="date"
              max={today}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              className={`w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                errors.date ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'
              }`}
              required
            />
            {errors.date && (
              <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
                {errors.date}
              </p>
            )}
          </div>

          {/* Subject */}
          <div>
            <label
              htmlFor="session-subject"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
            >
              Subject
            </label>
            <input
              id="session-subject"
              type="text"
              placeholder="e.g. Maths, Science, History"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setErrors((prev) => ({ ...prev, subject: undefined }));
              }}
              className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                errors.subject ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'
              }`}
              required
            />
            {errors.subject && (
              <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
                {errors.subject}
              </p>
            )}

            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestedSubjects.map((subj) => {
                const isSelected = subject.trim().toLowerCase() === subj.toLowerCase();
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => {
                      setSubject(subj);
                      setErrors((prev) => ({ ...prev, subject: undefined }));
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Topic */}
          <div>
            <label
              htmlFor="session-topic"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
            >
              Topic or notes <span className="text-slate-400 dark:text-slate-500 font-normal">(optional)</span>
            </label>
            <input
              id="session-topic"
              type="text"
              placeholder="e.g. Algebra · Quadratic equations"
              maxLength={100}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Minutes studied */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="session-minutes"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Minutes studied
              </label>
              <div className="flex items-center gap-1">
                {MINUTE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setMinutesInput(String(preset));
                      setErrors((prev) => ({ ...prev, minutes: undefined }));
                    }}
                    className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                      Number(minutesInput) === preset
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-300 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset}m
                  </button>
                ))}
              </div>
            </div>
            <input
              id="session-minutes"
              type="number"
              min="1"
              max="1440"
              step="1"
              placeholder="e.g. 45"
              value={minutesInput}
              onChange={(e) => {
                setMinutesInput(e.target.value);
                setErrors((prev) => ({ ...prev, minutes: undefined }));
              }}
              className={`w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                errors.minutes ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'
              }`}
              required
            />
            {errors.minutes && (
              <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
                {errors.minutes}
              </p>
            )}
          </div>

          {/* Confidence rating 1-5 */}
          <div>
            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
              Confidence rating (1 to 5)
            </span>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Confidence rating">
              {CONFIDENCE_OPTIONS.map((opt) => {
                const isSelected = confidence === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setConfidence(opt.value)}
                    className={`min-h-[48px] px-1.5 py-2 rounded-lg border text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isSelected
                        ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700/80'
                    }`}
                  >
                    <div className="text-sm font-mono font-semibold tabular-nums">
                      {opt.value}
                    </div>
                    <div
                      className={`text-[10px] leading-tight mt-0.5 truncate ${
                        isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </div>
                  </button>
                );
              })}
            </div>
            {errors.confidence && (
              <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
                {errors.confidence}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
            >
              {editingSession ? 'Save changes' : 'Add session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

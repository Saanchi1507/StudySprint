import { useEffect, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react';

interface FocusTimerProps {
  knownSubjects: string[];
  defaultSubject?: string;
  onLogCompletedTimer: (subject: string, minutes: number) => void;
}

const PRESET_DURATIONS = [
  { label: '15 min Sprint', minutes: 15 },
  { label: '25 min Pomodoro', minutes: 25 },
  { label: '45 min Deep Work', minutes: 45 },
  { label: '60 min Block', minutes: 60 },
];

export function FocusTimer({
  knownSubjects,
  defaultSubject,
  onLogCompletedTimer,
}: FocusTimerProps) {
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [subject, setSubject] = useState(defaultSubject ?? knownSubjects[0] ?? 'Maths');
  const [completedBanner, setCompletedBanner] = useState(false);

  useEffect(() => {
    if (defaultSubject) {
      setSubject(defaultSubject);
    }
  }, [defaultSubject]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setCompletedBanner(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const totalSeconds = selectedMinutes * 60;
  const rawElapsedMinutes = Math.round((totalSeconds - secondsLeft) / 60);
  const logMinutes =
    secondsLeft === 0
      ? selectedMinutes
      : rawElapsedMinutes > 0
      ? rawElapsedMinutes
      : 45;
  const progressFraction = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  const handleSelectDuration = (mins: number) => {
    setIsRunning(false);
    setSelectedMinutes(mins);
    setSecondsLeft(mins * 60);
    setCompletedBanner(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(selectedMinutes * 60);
    setCompletedBanner(false);
  };

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressFraction);

  const subjectChoices = Array.from(
    new Set([...knownSubjects, 'Maths', 'Science', 'English', 'History'])
  );

  return (
    <section aria-label="Focus study timer" className="max-w-3xl mx-auto space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 transition-colors">
        <div className="text-center max-w-md mx-auto">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Focus study timer
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Run a timed study block and log your completed minutes directly to your planner.
          </p>
        </div>

        {/* Preset durations */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {PRESET_DURATIONS.map((preset) => {
            const isSelected = selectedMinutes === preset.minutes;
            return (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => handleSelectDuration(preset.minutes)}
                className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Circular SVG countdown */}
        <div className="mt-8 flex flex-col items-center">
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 216 216" aria-hidden="true">
              <circle
                cx="108"
                cy="108"
                r={radius}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="108"
                cy="108"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className={`transition-all duration-500 ${
                  secondsLeft === 0
                    ? 'stroke-emerald-600 dark:stroke-emerald-500'
                    : 'stroke-blue-700 dark:stroke-blue-500'
                }`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums tracking-tight"
                aria-live="off"
              >
                {minsDisplay}:{secsDisplay}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1.5 max-w-[160px] px-2 truncate text-center">
                {subject.trim() || 'Study block'}
              </span>
            </div>
          </div>

          {completedBanner && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Focus block complete! Log your session and confidence rating below.</span>
            </div>
          )}

          {/* Subject input */}
          <div className="mt-6 w-full max-w-sm">
            <label
              htmlFor="timer-subject"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 text-center"
            >
              Subject for this focus block
            </label>
            <input
              id="timer-subject"
              type="text"
              maxLength={50}
              placeholder="e.g. Organic Chemistry, Maths, History"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm text-center bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              {subjectChoices.map((subj) => {
                const isSelected = subject.trim().toLowerCase() === subj.toLowerCase();
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSubject(subj)}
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

          {/* Primary controls */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCompletedBanner(false);
                if (secondsLeft === 0) {
                  setSecondsLeft(selectedMinutes * 60);
                }
                setIsRunning((prev) => !prev);
              }}
              className="min-h-[44px] px-6 py-2.5 inline-flex items-center gap-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{secondsLeft < totalSeconds && secondsLeft > 0 ? 'Resume' : 'Start'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-4 py-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80 rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => onLogCompletedTimer(subject.trim(), logMinutes)}
              className="min-h-[44px] px-4 py-2.5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Log {logMinutes}m session</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { MessageSquareText, Undo2 } from 'lucide-react';
import { DashboardSummary } from './components/DashboardSummary';
import { ExamCountdown } from './components/ExamCountdown';
import { FocusTimer } from './components/FocusTimer';
import { Header } from './components/Header';
import { HistorySection } from './components/HistorySection';
import { MobileNav } from './components/MobileNav';
import { SessionFormModal } from './components/SessionFormModal';
import { SmartAlertsPanel } from './components/SmartAlertsPanel';
import { StudyCharts } from './components/StudyCharts';
import { StudyCoachPanel } from './components/StudyCoachPanel';
import { useStudyChat } from './hooks/useStudyChat';
import {
  AppView,
  ConfidenceRating,
  ExamItem,
  HistoryFilters,
  StudyContextPayload,
  StudySession,
  StudySettings,
  ThemeMode,
} from './types';
import {
  computeDashboardMetrics,
  sortSessionsNewestFirst,
} from './utils/analytics';
import { diffDaysISO, getTodayISO } from './utils/dateUtils';
import {
  loadInitialData,
  loadTheme,
  resetSampleWorkspace,
  saveExams,
  saveSessions,
  saveSettings,
  saveTheme,
} from './utils/storage';

export default function App() {
  const initialData = useMemo(() => loadInitialData(), []);

  const [sessions, setSessions] = useState<StudySession[]>(initialData.sessions);
  const [settings, setSettings] = useState<StudySettings>(initialData.settings);
  const [exams, setExams] = useState<ExamItem[]>(initialData.exams);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());

  const [filters, setFilters] = useState<HistoryFilters>({
    search: '',
    subject: 'all',
    dateFrom: '',
    dateTo: '',
  });

  // Modal state for Add / Edit Session
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [modalDefaultSubject, setModalDefaultSubject] = useState<string | undefined>(undefined);
  const [modalDefaultMinutes, setModalDefaultMinutes] = useState<number | undefined>(undefined);
  const [timerDefaultSubject, setTimerDefaultSubject] = useState<string | undefined>(undefined);

  // Undo delete toast state
  const [deletedBackup, setDeletedBackup] = useState<StudySession | null>(null);

  // Study Coach chat state & floating drawer
  const [isCoachDrawerOpen, setIsCoachDrawerOpen] = useState(false);
  const {
    messages: chatMessages,
    isStreaming: isChatStreaming,
    sendMessage: sendChatMessage,
    stopStreaming: stopChatStreaming,
    clearMessages: clearChatMessages,
  } = useStudyChat();

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!deletedBackup) return;
    const timeout = window.setTimeout(() => setDeletedBackup(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [deletedBackup]);

  useEffect(() => {
    if (!isCoachDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCoachDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCoachDrawerOpen]);

  const sortedSessions = useMemo(() => sortSessionsNewestFirst(sessions), [sessions]);

  const metrics = useMemo(
    () => computeDashboardMetrics(sessions, settings, exams),
    [sessions, settings, exams]
  );

  const knownSubjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sortedSessions) {
      const clean = s.subject.trim();
      if (clean && !map.has(clean.toLowerCase())) {
        map.set(clean.toLowerCase(), clean);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [sortedSessions]);

  const openNewSessionModal = (subject?: string, minutes?: number) => {
    setEditingSession(null);
    setModalDefaultSubject(subject);
    setModalDefaultMinutes(minutes);
    setIsModalOpen(true);
  };

  const openEditSessionModal = (session: StudySession) => {
    setEditingSession(session);
    setModalDefaultSubject(undefined);
    setModalDefaultMinutes(undefined);
    setIsModalOpen(true);
  };

  const studyContext: StudyContextPayload = useMemo(() => {
    const todayISO = getTodayISO();
    return {
      todayISO,
      weeklyHours: metrics.weeklyHours,
      weeklyGoalHours: metrics.targetHours,
      remainingHours: metrics.remainingHours,
      progressPercent: metrics.progressPercent,
      streakDays: metrics.streakDays,
      weakestSubject: metrics.weakestSubject?.subject ?? null,
      subjects: metrics.subjectSummaries.map((s) => ({
        subject: s.subject,
        weeklyMinutes: s.weeklyMinutes,
        totalMinutes: s.totalMinutes,
        sessionCount: s.sessionCount,
        lowestConfidence: s.lowestConfidence,
        averageConfidence: s.averageConfidence,
        daysSinceLastStudied: s.daysSinceLastStudied,
      })),
      exams: exams.map((exam) => ({
        title: exam.title,
        subject: exam.subject,
        examDate: exam.examDate,
        targetConfidence: exam.targetConfidence,
        daysUntil: diffDaysISO(todayISO, exam.examDate),
      })),
      alerts: metrics.alerts.map((a) => a.message),
      recentSessions: sortedSessions.slice(0, 8).map((s) => ({
        date: s.date,
        subject: s.subject,
        topic: s.topic,
        minutes: s.minutes,
        confidence: s.confidence,
      })),
    };
  }, [metrics, exams, sortedSessions]);

  const handleNavigate = (view: AppView) => {
    setTimerDefaultSubject(undefined);
    if (view === 'coach') {
      setIsCoachDrawerOpen(false);
    }
    setActiveView(view);
  };

  const handleReviseInFocusTimer = (subject: string) => {
    setTimerDefaultSubject(subject);
    setIsCoachDrawerOpen(false);
    setActiveView('timer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSession = (payload: {
    id?: string;
    date: string;
    subject: string;
    topic?: string;
    minutes: number;
    confidence: ConfidenceRating;
  }) => {
    if (payload.id) {
      setSessions((prev) =>
        prev.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                date: payload.date,
                subject: payload.subject,
                topic: payload.topic,
                minutes: payload.minutes,
                confidence: payload.confidence,
              }
            : item
        )
      );
    } else {
      const newSession: StudySession = {
        id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: payload.date,
        subject: payload.subject,
        topic: payload.topic,
        minutes: payload.minutes,
        confidence: payload.confidence,
        createdAt: Date.now(),
      };
      setSessions((prev) => [newSession, ...prev]);
    }
  };

  const handleDeleteSession = (id: string) => {
    const target = sessions.find((s) => s.id === id);
    if (target) {
      setDeletedBackup(target);
    }
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleUndoDelete = () => {
    if (!deletedBackup) return;
    setSessions((prev) => [deletedBackup, ...prev]);
    setDeletedBackup(null);
  };

  const handleUpdateGoalHours = (hours: number) => {
    setSettings({ weeklyGoalHours: hours });
  };

  const handleAddExam = (exam: Omit<ExamItem, 'id'>) => {
    const nextExam: ExamItem = {
      ...exam,
      id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setExams((prev) => [...prev, nextExam]);
  };

  const handleDeleteExam = (id: string) => {
    setExams((prev) => prev.filter((e) => e.id !== id));
  };

  const handleResetSampleData = () => {
    const reset = resetSampleWorkspace();
    setSessions(reset.sessions);
    setSettings(reset.settings);
    setExams(reset.exams);
    setFilters({ search: '', subject: 'all', dateFrom: '', dateTo: '' });
    setDeletedBackup(null);
  };

  const handleClearAllData = () => {
    setSessions([]);
    setDeletedBackup(null);
  };

  const handleSelectSubjectFromChart = (subject: string) => {
    setFilters((prev) => ({
      ...prev,
      subject: prev.subject.toLowerCase() === subject.toLowerCase() ? 'all' : subject,
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 md:pb-12 transition-colors">
      <Header
        activeView={activeView}
        theme={theme}
        onThemeChange={setTheme}
        onNavigate={handleNavigate}
        onOpenLogModal={() => openNewSessionModal()}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {activeView === 'dashboard' && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Study overview
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Track your rolling 7-day study hours, spot weaker subjects, and act on revision reminders.
                </p>
              </div>
            </div>

            <DashboardSummary
              weeklyMinutes={metrics.weeklyMinutes}
              weeklyHours={metrics.weeklyHours}
              targetHours={metrics.targetHours}
              remainingHours={metrics.remainingHours}
              progressPercent={metrics.progressPercent}
              weeklySessionCount={metrics.weeklySessions.length}
              weakestSubject={metrics.weakestSubject}
              streakDays={metrics.streakDays}
              windowStartISO={metrics.windowStartISO}
              windowEndISO={metrics.windowEndISO}
              onUpdateGoalHours={handleUpdateGoalHours}
              onReviseSubject={handleReviseInFocusTimer}
            />

            <SmartAlertsPanel
              alerts={metrics.alerts}
              onQuickLogSubject={(subj) => openNewSessionModal(subj)}
            />

            <StudyCharts
              subjectSummaries={metrics.subjectSummaries}
              dailyPoints={metrics.dailyPoints}
              onSelectSubjectFilter={handleSelectSubjectFromChart}
            />

            <HistorySection
              sessions={sortedSessions}
              totalSessionCount={sessions.length}
              knownSubjects={knownSubjects}
              filters={filters}
              onFiltersChange={setFilters}
              onEdit={openEditSessionModal}
              onDelete={handleDeleteSession}
              onOpenLogModal={() => openNewSessionModal()}
              onResetSampleData={handleResetSampleData}
              onClearAllData={handleClearAllData}
              compactLimit={6}
              onViewAllHistory={() => setActiveView('history')}
            />
          </>
        )}

        {activeView === 'history' && (
          <>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Study history
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Search, filter by subject or date range, edit entries, and export your study log.
              </p>
            </div>

            <HistorySection
              sessions={sortedSessions}
              totalSessionCount={sessions.length}
              knownSubjects={knownSubjects}
              filters={filters}
              onFiltersChange={setFilters}
              onEdit={openEditSessionModal}
              onDelete={handleDeleteSession}
              onOpenLogModal={() => openNewSessionModal()}
              onResetSampleData={handleResetSampleData}
              onClearAllData={handleClearAllData}
            />
          </>
        )}

        {activeView === 'timer' && (
          <FocusTimer
            knownSubjects={knownSubjects}
            defaultSubject={timerDefaultSubject}
            onLogCompletedTimer={(subj, mins) => openNewSessionModal(subj, mins)}
          />
        )}

        {activeView === 'exams' && (
          <>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Exam countdown
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Monitor upcoming test dates alongside your subject confidence levels.
              </p>
            </div>
            <ExamCountdown
              exams={exams}
              subjectSummaries={metrics.subjectSummaries}
              knownSubjects={knownSubjects}
              onAddExam={handleAddExam}
              onDeleteExam={handleDeleteExam}
              onQuickLogSubject={(subj) => openNewSessionModal(subj)}
            />
          </>
        )}

        {activeView === 'coach' && (
          <>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Study coach
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Get tailored revision plans, topic explanations, and active recall quizzes grounded in your study log.
              </p>
            </div>
            <StudyCoachPanel
              variant="page"
              messages={chatMessages}
              isStreaming={isChatStreaming}
              studyContext={studyContext}
              onSendMessage={sendChatMessage}
              onStopStreaming={stopChatStreaming}
              onClearChat={clearChatMessages}
              onStartTimerSubject={handleReviseInFocusTimer}
              onQuickLogSubject={(subj) => openNewSessionModal(subj)}
            />
          </>
        )}
      </main>

      <MobileNav activeView={activeView} onNavigate={handleNavigate} />

      <SessionFormModal
        isOpen={isModalOpen}
        editingSession={editingSession}
        defaultSubject={modalDefaultSubject}
        defaultMinutes={modalDefaultMinutes}
        knownSubjects={knownSubjects}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveSession}
      />

      {/* Floating Study Coach Drawer & Trigger (hidden on dedicated Coach view) */}
      {activeView !== 'coach' && !isCoachDrawerOpen && (
        <button
          type="button"
          onClick={() => setIsCoachDrawerOpen(true)}
          aria-label="Open Study Coach chat"
          className="fixed bottom-18 md:bottom-6 right-4 md:right-6 z-30 inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold shadow-lg transition-all active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Ask Coach</span>
        </button>
      )}

      {activeView !== 'coach' && isCoachDrawerOpen && (
        <div
          role="dialog"
          aria-label="Study Coach chat drawer"
          className="fixed inset-x-3 bottom-18 md:inset-x-auto md:bottom-6 md:right-6 md:w-[420px] h-[68vh] md:h-[min(600px,calc(100vh-5.5rem))] z-40"
        >
          <StudyCoachPanel
            variant="drawer"
            messages={chatMessages}
            isStreaming={isChatStreaming}
            studyContext={studyContext}
            onSendMessage={sendChatMessage}
            onStopStreaming={stopChatStreaming}
            onClearChat={clearChatMessages}
            onCloseDrawer={() => setIsCoachDrawerOpen(false)}
            onExpandToPage={() => {
              setIsCoachDrawerOpen(false);
              setActiveView('coach');
            }}
          />
        </div>
      )}

      {deletedBackup && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 md:bottom-6 left-4 z-50 bg-slate-900 dark:bg-slate-800 border border-slate-800 dark:border-slate-700 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-sm"
        >
          <span>
            Removed {deletedBackup.subject} ({deletedBackup.minutes}m)
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 font-semibold text-blue-300 hover:text-blue-200 whitespace-nowrap"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
        </div>
      )}
    </div>
  );
}

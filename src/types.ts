export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD local calendar date
  subject: string;
  topic?: string;
  minutes: number;
  confidence: ConfidenceRating;
  createdAt: number;
}

export interface ExamItem {
  id: string;
  title: string;
  subject: string;
  examDate: string; // YYYY-MM-DD
  targetConfidence: ConfidenceRating;
}

export interface StudySettings {
  weeklyGoalHours: number;
}

export type AlertSeverity = 'warning' | 'attention' | 'positive' | 'info';

export interface SmartAlert {
  id: string;
  severity: AlertSeverity;
  label: string;
  message: string;
  detail: string;
  actionSubject?: string;
}

export interface SubjectSummary {
  subject: string;
  totalMinutes: number;
  weeklyMinutes: number;
  sessionCount: number;
  lowestConfidence: number;
  averageConfidence: number;
  lastStudiedDate: string;
  daysSinceLastStudied: number;
}

export interface DailyStudyPoint {
  date: string;
  dayLabel: string;
  shortDate: string;
  minutes: number;
}

export interface HistoryFilters {
  search: string;
  subject: string;
  dateFrom: string;
  dateTo: string;
}

export type AppView = 'dashboard' | 'history' | 'timer' | 'exams' | 'coach';

export type ThemeMode = 'light' | 'dark';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  isError?: boolean;
}

export interface StudyContextPayload {
  todayISO: string;
  weeklyHours: number;
  weeklyGoalHours: number;
  remainingHours: number;
  progressPercent: number;
  streakDays: number;
  weakestSubject: string | null;
  subjects: {
    subject: string;
    weeklyMinutes: number;
    totalMinutes: number;
    sessionCount: number;
    lowestConfidence: number;
    averageConfidence: number;
    daysSinceLastStudied: number;
  }[];
  exams: {
    title: string;
    subject: string;
    examDate: string;
    targetConfidence: number;
    daysUntil: number;
  }[];
  alerts: string[];
  recentSessions: {
    date: string;
    subject: string;
    topic?: string;
    minutes: number;
    confidence: number;
  }[];
}


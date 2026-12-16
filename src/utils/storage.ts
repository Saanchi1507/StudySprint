import { ChatMessage, ExamItem, StudySession, StudySettings, ThemeMode } from '../types';
import { addDaysISO, getTodayISO } from './dateUtils';

const SESSIONS_KEY = 'studysprint.sessions.v2';
const SETTINGS_KEY = 'studysprint.settings.v2';
const EXAMS_KEY = 'studysprint.exams.v2';
const INITIALIZED_KEY = 'studysprint.initialized.v2';
const THEME_KEY = 'studysprint.theme.v1';
const CHAT_KEY = 'studysprint.chat.v1';

export function buildSampleSessions(): StudySession[] {
  const today = getTodayISO();
  const now = Date.now();

  return [
    {
      id: 'sample-1',
      date: today,
      subject: 'Maths',
      topic: 'Algebra · Quadratic equations',
      minutes: 45,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 2,
    },
    {
      id: 'sample-2',
      date: addDaysISO(today, -1),
      subject: 'English',
      topic: 'Argumentative essay structure',
      minutes: 45,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 26,
    },
    {
      id: 'sample-3',
      date: addDaysISO(today, -2),
      subject: 'History',
      topic: 'Industrial Revolution timeline',
      minutes: 45,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 50,
    },
    {
      id: 'sample-4',
      date: addDaysISO(today, -3),
      subject: 'Science',
      topic: 'Chemical bonding & valency',
      minutes: 45,
      confidence: 2,
      createdAt: now - 1000 * 60 * 60 * 74,
    },
    {
      id: 'sample-5',
      date: addDaysISO(today, -9),
      subject: 'Maths',
      topic: 'Coordinate geometry practice',
      minutes: 55,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 218,
    },
    {
      id: 'sample-6',
      date: addDaysISO(today, -11),
      subject: 'Science',
      topic: 'Newton laws & force diagrams',
      minutes: 40,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 266,
    },
  ];
}

export function buildSampleExams(): ExamItem[] {
  const today = getTodayISO();
  return [
    {
      id: 'exam-sample-1',
      title: 'Science Unit Test',
      subject: 'Science',
      examDate: addDaysISO(today, 9),
      targetConfidence: 4,
    },
    {
      id: 'exam-sample-2',
      title: 'Maths Midterm',
      subject: 'Maths',
      examDate: addDaysISO(today, 16),
      targetConfidence: 5,
    },
  ];
}

export const DEFAULT_SETTINGS: StudySettings = {
  weeklyGoalHours: 10,
};

export function loadInitialData(): {
  sessions: StudySession[];
  settings: StudySettings;
  exams: ExamItem[];
} {
  try {
    const initialized = localStorage.getItem(INITIALIZED_KEY);
    if (!initialized) {
      const emptySessions: StudySession[] = [];
      const emptyExams: ExamItem[] = [];
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(emptySessions));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
      localStorage.setItem(EXAMS_KEY, JSON.stringify(emptyExams));
      localStorage.setItem(INITIALIZED_KEY, 'true');
      return {
        sessions: emptySessions,
        settings: DEFAULT_SETTINGS,
        exams: emptyExams,
      };
    }

    const rawSessions = localStorage.getItem(SESSIONS_KEY);
    const rawSettings = localStorage.getItem(SETTINGS_KEY);
    const rawExams = localStorage.getItem(EXAMS_KEY);

    const sessions: StudySession[] = rawSessions ? JSON.parse(rawSessions) : [];
    const parsedSettings: Partial<StudySettings> = rawSettings ? JSON.parse(rawSettings) : {};
    const settings: StudySettings = {
      weeklyGoalHours:
        typeof parsedSettings.weeklyGoalHours === 'number' && parsedSettings.weeklyGoalHours > 0
          ? parsedSettings.weeklyGoalHours
          : DEFAULT_SETTINGS.weeklyGoalHours,
    };
    const exams: ExamItem[] = rawExams ? JSON.parse(rawExams) : [];

    return { sessions, settings, exams };
  } catch {
    return {
      sessions: [],
      settings: DEFAULT_SETTINGS,
      exams: [],
    };
  }
}

export function saveSessions(sessions: StudySession[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveSettings(settings: StudySettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveExams(exams: ExamItem[]): void {
  try {
    localStorage.setItem(EXAMS_KEY, JSON.stringify(exams));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSampleWorkspace(): {
  sessions: StudySession[];
  settings: StudySettings;
  exams: ExamItem[];
} {
  const sessions = buildSampleSessions();
  const settings = { ...DEFAULT_SETTINGS };
  const exams = buildSampleExams();
  saveSessions(sessions);
  saveSettings(settings);
  saveExams(exams);
  return { sessions, settings, exams };
}

export function loadTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function loadChatMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ChatMessage =>
        item &&
        typeof item.id === 'string' &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string' &&
        typeof item.timestamp === 'number'
    );
  } catch {
    return [];
  }
}

export function saveChatMessages(messages: ChatMessage[]): void {
  try {
    const trimmed = messages.filter((m) => !m.isError).slice(-50);
    localStorage.setItem(CHAT_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors
  }
}


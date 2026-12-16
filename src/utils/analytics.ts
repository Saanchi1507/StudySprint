import {
  DailyStudyPoint,
  ExamItem,
  SmartAlert,
  StudySession,
  StudySettings,
  SubjectSummary,
} from '../types';
import {
  diffDaysISO,
  formatMonthDay,
  formatWeekdayShort,
  getLast7DaysWindow,
  getTodayISO,
} from './dateUtils';

export function formatHours(hours: number): string {
  if (Number.isInteger(hours)) return String(hours);
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatMinutesAsDuration(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date < b.date ? 1 : -1;
    }
    return b.createdAt - a.createdAt;
  });
}

export function computeDashboardMetrics(
  sessions: StudySession[],
  settings: StudySettings,
  exams: ExamItem[],
  todayISO: string = getTodayISO()
) {
  const { startISO, endISO, dates } = getLast7DaysWindow(todayISO);

  const weeklySessions = sessions.filter(
    (s) => s.date >= startISO && s.date <= endISO
  );

  const weeklyMinutes = weeklySessions.reduce((sum, s) => sum + s.minutes, 0);
  const weeklyHours = weeklyMinutes / 60;
  const targetHours = Math.max(0.5, settings.weeklyGoalHours);
  const targetMinutes = targetHours * 60;
  const remainingMinutes = Math.max(0, targetMinutes - weeklyMinutes);
  const remainingHours = remainingMinutes / 60;
  const progressPercent = Math.min(100, Math.round((weeklyMinutes / targetMinutes) * 100));

  // Aggregate by subject (normalized key to prevent case duplicates, preserving display casing)
  const subjectMap = new Map<
    string,
    {
      displayName: string;
      totalMinutes: number;
      weeklyMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      lowestConfidence: number;
      lastStudiedDate: string;
    }
  >();

  for (const session of sessions) {
    const cleanName = session.subject.trim();
    const key = cleanName.toLowerCase();
    const inWeek = session.date >= startISO && session.date <= endISO;
    const existing = subjectMap.get(key);

    if (!existing) {
      subjectMap.set(key, {
        displayName: cleanName,
        totalMinutes: session.minutes,
        weeklyMinutes: inWeek ? session.minutes : 0,
        sessionCount: 1,
        confidenceSum: session.confidence,
        lowestConfidence: session.confidence,
        lastStudiedDate: session.date,
      });
    } else {
      existing.totalMinutes += session.minutes;
      if (inWeek) existing.weeklyMinutes += session.minutes;
      existing.sessionCount += 1;
      existing.confidenceSum += session.confidence;
      existing.lowestConfidence = Math.min(existing.lowestConfidence, session.confidence);
      if (session.date > existing.lastStudiedDate) {
        existing.lastStudiedDate = session.date;
        existing.displayName = cleanName;
      }
    }
  }

  const subjectSummaries: SubjectSummary[] = Array.from(subjectMap.values()).map((entry) => ({
    subject: entry.displayName,
    totalMinutes: entry.totalMinutes,
    weeklyMinutes: entry.weeklyMinutes,
    sessionCount: entry.sessionCount,
    lowestConfidence: entry.lowestConfidence,
    averageConfidence: Math.round((entry.confidenceSum / entry.sessionCount) * 10) / 10,
    lastStudiedDate: entry.lastStudiedDate,
    daysSinceLastStudied: Math.max(0, diffDaysISO(entry.lastStudiedDate, todayISO)),
  }));

  // Weakest subject: requires at least 2 distinct subjects; based on lowest recorded confidence (tie-break by lowest average confidence, then least recent)
  let weakestSubject: SubjectSummary | null = null;
  if (subjectSummaries.length >= 2) {
    weakestSubject = [...subjectSummaries].sort((a, b) => {
      if (a.lowestConfidence !== b.lowestConfidence) {
        return a.lowestConfidence - b.lowestConfidence;
      }
      if (a.averageConfidence !== b.averageConfidence) {
        return a.averageConfidence - b.averageConfidence;
      }
      return b.daysSinceLastStudied - a.daysSinceLastStudied;
    })[0];
  }

  // Daily breakdown for last 7 days
  const dailyMap = new Map<string, number>();
  for (const d of dates) {
    dailyMap.set(d, 0);
  }
  for (const s of weeklySessions) {
    dailyMap.set(s.date, (dailyMap.get(s.date) ?? 0) + s.minutes);
  }
  const dailyPoints: DailyStudyPoint[] = dates.map((d) => ({
    date: d,
    dayLabel: formatWeekdayShort(d),
    shortDate: formatMonthDay(d),
    minutes: dailyMap.get(d) ?? 0,
  }));

  // Study streak (consecutive days with >= 1 session ending today or yesterday)
  const activeDates = new Set(sessions.map((s) => s.date));
  let streakDays = 0;
  let cursor = todayISO;
  if (!activeDates.has(cursor)) {
    // Allow streak to stay alive if studied yesterday
    const yesterday = dates[dates.length - 2];
    if (yesterday && activeDates.has(yesterday)) {
      cursor = yesterday;
    }
  }
  while (activeDates.has(cursor)) {
    streakDays += 1;
    const prevDate = new Date(
      Number(cursor.slice(0, 4)),
      Number(cursor.slice(5, 7)) - 1,
      Number(cursor.slice(8, 10)) - 1
    );
    const y = prevDate.getFullYear();
    const m = String(prevDate.getMonth() + 1).padStart(2, '0');
    const day = String(prevDate.getDate()).padStart(2, '0');
    cursor = `${y}-${m}-${day}`;
  }

  // Smart Alerts (F6)
  const alerts: SmartAlert[] = [];

  // 1. Inactive subject alerts using dates (>= 3 days since last studied)
  const neglectedSubjects = subjectSummaries
    .filter((s) => s.daysSinceLastStudied >= 3)
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied);

  if (neglectedSubjects.length > 0) {
    for (const neglected of neglectedSubjects.slice(0, 2)) {
      alerts.push({
        id: `inactive-${neglected.subject.toLowerCase()}`,
        severity: neglected.daysSinceLastStudied >= 5 ? 'attention' : 'warning',
        label: 'Neglected subject',
        message: `You haven't studied ${neglected.subject} for ${neglected.daysSinceLastStudied} days. Time to revise it!`,
        detail: `Last session was on ${formatMonthDay(neglected.lastStudiedDate)} · Lowest confidence ${neglected.lowestConfidence}/5.`,
        actionSubject: neglected.subject,
      });
    }
  } else if (subjectSummaries.length > 0) {
    alerts.push({
      id: 'all-subjects-active',
      severity: 'positive',
      label: 'Consistent coverage',
      message: 'All your tracked subjects were revised within the last 2 days.',
      detail: 'No subject has been neglected for 3 or more days.',
    });
  }

  // 2. Weekly target shortfall / completion alert
  if (remainingMinutes > 0) {
    const shortHoursText = formatHours(remainingHours);
    const unit = remainingHours === 1 ? 'hour' : 'hours';
    const dailyPaceMinutes = Math.ceil(remainingMinutes / 3); // Suggested pace over next few days
    alerts.push({
      id: 'weekly-shortfall',
      severity: 'info',
      label: 'Weekly goal gap',
      message: `You're ${shortHoursText} ${unit} short of this week's target.`,
      detail: `${formatHours(weeklyHours)} of ${formatHours(targetHours)} hours logged in the last 7 days · ~${formatMinutesAsDuration(dailyPaceMinutes)}/day over 3 days closes the gap.`,
    });
  } else {
    alerts.push({
      id: 'weekly-target-met',
      severity: 'positive',
      label: 'Weekly goal reached',
      message: `You've hit your ${formatHours(targetHours)}-hour weekly target with ${formatHours(weeklyHours)} hours studied!`,
      detail: 'Keep logging sessions to maintain your momentum across weaker subjects.',
    });
  }

  // 3. Upcoming exam or lowest confidence alert
  const upcomingExams = exams
    .map((exam) => ({
      ...exam,
      daysUntil: diffDaysISO(todayISO, exam.examDate),
    }))
    .filter((exam) => exam.daysUntil >= 0 && exam.daysUntil <= 14)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  if (upcomingExams.length > 0) {
    const nextExam = upcomingExams[0];
    const examSubjectInfo = subjectSummaries.find(
      (s) => s.subject.toLowerCase() === nextExam.subject.toLowerCase()
    );
    const confidenceGap = examSubjectInfo
      ? Math.max(0, nextExam.targetConfidence - examSubjectInfo.averageConfidence)
      : nextExam.targetConfidence;

    const daysPhrase =
      nextExam.daysUntil === 0
        ? 'today'
        : nextExam.daysUntil === 1
        ? 'tomorrow'
        : `in ${nextExam.daysUntil} days`;

    const suggestedDaily = nextExam.daysUntil > 0 && confidenceGap > 0 ? 45 : 30;
    alerts.push({
      id: `exam-${nextExam.id}`,
      severity: nextExam.daysUntil <= 3 ? 'attention' : 'warning',
      label: 'Exam countdown',
      message: `${nextExam.title} (${nextExam.subject}) is ${daysPhrase} — aim for ${suggestedDaily}m/day.`,
      detail: examSubjectInfo
        ? `Current ${nextExam.subject} avg confidence is ${examSubjectInfo.averageConfidence}/5 (target ${nextExam.targetConfidence}/5).`
        : `No ${nextExam.subject} sessions logged yet — schedule your first revision block today.`,
      actionSubject: nextExam.subject,
    });
  } else if (weakestSubject && weakestSubject.lowestConfidence <= 2) {
    alerts.push({
      id: `weakest-${weakestSubject.subject.toLowerCase()}`,
      severity: 'attention',
      label: 'Low confidence focus',
      message: `${weakestSubject.subject} has your lowest recorded confidence (${weakestSubject.lowestConfidence}/5).`,
      detail: `Try scheduling a focused 30–45 minute review session to build confidence.`,
      actionSubject: weakestSubject.subject,
    });
  }

  if (sessions.length === 0) {
    alerts.unshift({
      id: 'empty-start',
      severity: 'info',
      label: 'Get started',
      message: 'Log your first study session to unlock subject insights and revision reminders.',
      detail: `Your weekly goal is currently set to ${formatHours(targetHours)} hours.`,
    });
  }

  return {
    windowStartISO: startISO,
    windowEndISO: endISO,
    weeklySessions,
    weeklyMinutes,
    weeklyHours,
    targetHours,
    remainingMinutes,
    remainingHours,
    progressPercent,
    subjectSummaries,
    weakestSubject,
    dailyPoints,
    streakDays,
    alerts,
  };
}

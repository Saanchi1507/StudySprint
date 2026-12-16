export function getTodayISO(): string {
  const now = new Date();
  return toLocalISODate(now);
}

export function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

export function parseLocalDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDaysISO(isoDate: string, deltaDays: number): string {
  const d = parseLocalDate(isoDate);
  d.setDate(d.getDate() + deltaDays);
  return toLocalISODate(d);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const from = parseLocalDate(fromISO);
  const to = parseLocalDate(toISO);
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / (1000 * 60 * 60 * 24));
}

export function getLast7DaysWindow(referenceISO: string = getTodayISO()): {
  startISO: string;
  endISO: string;
  dates: string[];
} {
  const endISO = referenceISO;
  const startISO = addDaysISO(endISO, -6);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(addDaysISO(startISO, i));
  }
  return { startISO, endISO, dates };
}

export function formatDisplayDate(isoDate: string): string {
  if (!isValidISODate(isoDate)) return isoDate;
  const today = getTodayISO();
  const diff = diffDaysISO(isoDate, today);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  const d = parseLocalDate(isoDate);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== parseLocalDate(today).getFullYear() ? 'numeric' : undefined,
  });
}

export function formatWeekdayShort(isoDate: string): string {
  const d = parseLocalDate(isoDate);
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatMonthDay(isoDate: string): string {
  const d = parseLocalDate(isoDate);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

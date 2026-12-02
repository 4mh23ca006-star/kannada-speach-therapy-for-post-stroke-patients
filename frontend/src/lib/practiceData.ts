export const PRACTICE_PAGE_SIZE = 500;

export async function fetchAllPages<T, E>(
  fetchPage: (start: number, end: number) => PromiseLike<{
    data: T[] | null;
    error: E | null;
  }>
): Promise<{ data: T[] | null; error: E | null }> {
  const rows: T[] = [];

  for (let start = 0; ; start += PRACTICE_PAGE_SIZE) {
    const { data, error } = await fetchPage(start, start + PRACTICE_PAGE_SIZE - 1);
    if (error) return { data: null, error };

    const page = data ?? [];
    rows.push(...page);
    if (page.length < PRACTICE_PAGE_SIZE) return { data: rows, error: null };
  }
}

export function parsePracticeDate(value: string): Date {
  const sqliteUtcTimestamp = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/;
  return new Date(sqliteUtcTimestamp.test(value) ? `${value.replace(" ", "T")}Z` : value);
}

export function localDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function practiceDayKey(timestamp: string): string {
  const date = parsePracticeDate(timestamp);
  return Number.isFinite(date.getTime()) ? localDayKey(date) : "";
}

export function startOfLocalDay(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

export function localDayAtOffset(date: Date, offset: number): Date {
  const day = startOfLocalDay(date);
  day.setDate(day.getDate() + offset);
  return day;
}

export function getPracticeStreak(timestamps: readonly string[], today = new Date()): number {
  const practicedDays = new Set(
    timestamps
      .map((timestamp) => parsePracticeDate(timestamp))
      .filter((date) => Number.isFinite(date.getTime()))
      .map(localDayKey)
  );
  let day = startOfLocalDay(today);
  if (!practicedDays.has(localDayKey(day))) day = localDayAtOffset(day, -1);

  let streak = 0;
  while (practicedDays.has(localDayKey(day))) {
    streak += 1;
    day = localDayAtOffset(day, -1);
  }
  return streak;
}

export function hasAccuracyResult<T extends {
  category: string | null;
  accuracy_score: number | null;
  is_correct: boolean | null;
}>(attempt: T): attempt is T & { accuracy_score: number; is_correct: boolean } {
  return (
    attempt.category !== "breathing" &&
    attempt.category !== "oral_motor" &&
    attempt.accuracy_score !== null &&
    attempt.is_correct !== null
  );
}

export function isPracticeEvent(attempt: { category: string | null }): boolean {
  return attempt.category !== "picture_selection";
}

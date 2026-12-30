import type { CalendarDate } from "@flexicredit/shared-types";

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseCalendarDateUTC(date: CalendarDate): Date {
  const match = DATE_RE.exec(date);
  if (!match) {
    throw new Error(`Invalid CalendarDate format (expected YYYY-MM-DD): ${date}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month, day));
}

export function formatCalendarDateUTC(d: Date): CalendarDate {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysCalendar(date: CalendarDate, days: number): CalendarDate {
  const d = parseCalendarDateUTC(date);
  d.setUTCDate(d.getUTCDate() + days);
  return formatCalendarDateUTC(d);
}

export function diffDaysCalendar(start: CalendarDate, end: CalendarDate): number {
  const a = parseCalendarDateUTC(start).getTime();
  const b = parseCalendarDateUTC(end).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function getTodayIST(referenceDate: Date = new Date()): CalendarDate {
  // Format explicitly in Asia/Kolkata regardless of host OS timezone
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(referenceDate);
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getMonthKey(date: CalendarDate): string {
  return date.slice(0, 7);
}

export function getDayOfWeekUTC(date: CalendarDate): number {
  return parseCalendarDateUTC(date).getUTCDay(); // 0 = Sun ... 6 = Sat
}

export function listCalendarRange(start: CalendarDate, end: CalendarDate): CalendarDate[] {
  const totalDays = diffDaysCalendar(start, end);
  if (totalDays < 0) return [];
  const result: CalendarDate[] = [];
  for (let i = 0; i <= totalDays; i++) {
    result.push(addDaysCalendar(start, i));
  }
  return result;
}

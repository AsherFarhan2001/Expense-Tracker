// Calendar helpers. Months are "YYYY-MM" keys and days are "YYYY-MM-DD" keys,
// always interpreted in Asia/Qatar (UTC+3, no DST). Servers run in UTC, so
// never derive "today" or "this month" from Date getters directly.
//
// A month starts on the 30th, not on the 1st: "2027-01" is 30 Dec – 29 Jan.

export type MonthKey = string;
export type DateKey = string;

/** The next month starts on this day, once the salary is in. */
export const MONTH_START_DAY = 30;

export const QATAR_TIME_ZONE = "Asia/Qatar";

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DATE_RE = /^(\d{4})-(0[1-9]|1[0-2])-(\d{2})$/;

const pad2 = (n: number) => String(n).padStart(2, "0");

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function parseMonth(key: MonthKey): { year: number; month: number } {
  const match = MONTH_RE.exec(key);
  if (!match) throw new Error(`Invalid month key: ${key}`);
  return { year: Number(match[1]), month: Number(match[2]) };
}

export function isMonthKey(value: unknown): value is MonthKey {
  return typeof value === "string" && MONTH_RE.test(value);
}

export function isDateKey(value: unknown): value is DateKey {
  if (typeof value !== "string") return false;
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const day = Number(match[3]);
  return day >= 1 && day <= daysInMonth(Number(match[1]), Number(match[2]));
}

export function addMonths(key: MonthKey, delta: number): MonthKey {
  const { year, month } = parseMonth(key);
  const index = year * 12 + (month - 1) + delta;
  return `${Math.floor(index / 12)}-${pad2((index % 12) + 1)}`;
}

/** The start day in the month before, or the 1st when that month is too short (February). */
function firstDayOfMonth(key: MonthKey): DateKey {
  const before = addMonths(key, -1);
  const { year, month } = parseMonth(before);
  return daysInMonth(year, month) >= MONTH_START_DAY
    ? `${before}-${pad2(MONTH_START_DAY)}`
    : `${key}-01`;
}

/** Half-open range [start, end) of the days in the month: 30th to 29th. */
export function monthBounds(key: MonthKey): { start: DateKey; end: DateKey } {
  return {
    start: firstDayOfMonth(key),
    end: firstDayOfMonth(addMonths(key, 1)),
  };
}

export function lastDayOfMonth(key: MonthKey): DateKey {
  const { year, month } = parseMonth(key);
  return `${key}-${pad2(Math.min(MONTH_START_DAY - 1, daysInMonth(year, month)))}`;
}

/** The month a day counts in: from the start day on, it's the next one. */
export function payMonthOf(date: DateKey): MonthKey {
  const month = calendarMonthOf(date);
  return Number(date.slice(8)) >= MONTH_START_DAY ? addMonths(month, 1) : month;
}

/** The month printed on the calendar. For expenses use `payMonthOf`. */
export function calendarMonthOf(date: DateKey): MonthKey {
  return date.slice(0, 7);
}

/** Inclusive list of months from `from` to `to` (empty if from > to). */
export function monthsBetween(from: MonthKey, to: MonthKey): MonthKey[] {
  const months: MonthKey[] = [];
  for (let key = from; key <= to; key = addMonths(key, 1)) months.push(key);
  return months;
}

export function clampMonth(
  key: MonthKey,
  range: { min: MonthKey; max: MonthKey },
): MonthKey {
  if (key < range.min) return range.min;
  if (key > range.max) return range.max;
  return key;
}

const qatarDayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: QATAR_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInQatar(now: Date = new Date()): DateKey {
  const parts = qatarDayFormat.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function currentMonthKey(now: Date = new Date()): MonthKey {
  return payMonthOf(todayInQatar(now));
}

/** Qatar is UTC+3 all year (no daylight saving). */
const QATAR_UTC_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Milliseconds until the date changes in Qatar (midnight there, 21:00 UTC). */
export function msUntilNextQatarDay(now: Date = new Date()): number {
  const intoDay = (now.getTime() + QATAR_UTC_OFFSET_MS) % DAY_MS;
  return DAY_MS - intoDay;
}

/** Today if it falls in the month, else the month's first (future) or last (past) day. */
export function defaultEntryDate(month: MonthKey, today: DateKey): DateKey {
  const todayMonth = payMonthOf(today);
  if (todayMonth === month) return today;
  return todayMonth < month ? monthBounds(month).start : lastDayOfMonth(month);
}

function utcDate(key: DateKey): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!));
}

export function formatMonthLabel(
  key: MonthKey,
  style: "long" | "short" = "long",
): string {
  return new Intl.DateTimeFormat("en-US", {
    month: style,
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate(`${key}-01`));
}

/** "2026-12-05" → "5 Dec" */
export function formatShortDate(date: DateKey): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(utcDate(date));
}

/** "2027-01" → "30 Dec – 29 Jan" */
export function formatMonthDays(key: MonthKey): string {
  return `${formatShortDate(monthBounds(key).start)} – ${formatShortDate(lastDayOfMonth(key))}`;
}

/** "2026-12-05" → "Sat" */
export function formatWeekday(date: DateKey): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(utcDate(date));
}

/** Column headings for `calendarWeeks`: the week starts on Sunday, as the Qatari work week does. */
export const WEEKDAY_LABELS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(date: DateKey): number {
  return utcDate(date).getUTCDay();
}

function nextDay(date: DateKey): DateKey {
  const next = utcDate(date);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

/** The month as Sunday-first weeks of 7 cells; days outside the month are null. */
export function calendarWeeks(month: MonthKey): (DateKey | null)[][] {
  const { start, end } = monthBounds(month);
  const cells: (DateKey | null)[] = Array.from(
    { length: weekdayOf(start) },
    () => null,
  );
  for (let day = start; day < end; day = nextDay(day)) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (DateKey | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

const longWeekday = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  timeZone: "UTC",
});
const longMonth = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  timeZone: "UTC",
});

/** "2026-11-21" → "Saturday, 21 November 2026" */
export function formatLongDate(date: DateKey): string {
  const value = utcDate(date);
  return `${longWeekday.format(value)}, ${value.getUTCDate()} ${longMonth.format(value)} ${value.getUTCFullYear()}`;
}

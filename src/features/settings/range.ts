import {
  formatMonthLabel,
  lastDayOfMonth,
  monthBounds,
  payMonthOf,
  type DateKey,
  type MonthKey,
} from "@/lib/dates";

export type MonthRange = { min: MonthKey; max: MonthKey };

/** Months the app lets you open: the start month up to this month, which opens on the 30th (or the start month if it's still ahead). */
export function navigableRange(
  startMonth: MonthKey,
  today: DateKey,
): MonthRange {
  const current = payMonthOf(today);
  return { min: startMonth, max: current > startMonth ? current : startMonth };
}

export function isSpendDateAllowed(date: DateKey, range: MonthRange): boolean {
  return (
    date >= monthBounds(range.min).start && date <= lastDayOfMonth(range.max)
  );
}

export function describeRange(range: MonthRange): string {
  return range.min === range.max
    ? formatMonthLabel(range.min)
    : `${formatMonthLabel(range.min)} – ${formatMonthLabel(range.max)}`;
}

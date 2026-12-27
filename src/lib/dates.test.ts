import { describe, expect, it } from "vitest";
import {
  addMonths,
  calendarMonthOf,
  calendarWeeks,
  clampMonth,
  currentMonthKey,
  defaultEntryDate,
  formatLongDate,
  formatMonthDays,
  formatMonthLabel,
  formatShortDate,
  isDateKey,
  isMonthKey,
  lastDayOfMonth,
  monthBounds,
  msUntilNextQatarDay,
  monthsBetween,
  payMonthOf,
  todayInQatar,
  weekdayOf,
  WEEKDAY_LABELS,
} from "./dates";

describe("month keys", () => {
  it("validates YYYY-MM", () => {
    expect(isMonthKey("2026-12")).toBe(true);
    expect(isMonthKey("2026-13")).toBe(false);
    expect(isMonthKey("2026-1")).toBe(false);
    expect(isMonthKey("abcd-12")).toBe(false);
  });

  it("validates YYYY-MM-DD including real calendar days", () => {
    expect(isDateKey("2026-12-31")).toBe(true);
    expect(isDateKey("2027-02-29")).toBe(false);
    expect(isDateKey("2028-02-29")).toBe(true);
    expect(isDateKey("2026-12-1")).toBe(false);
  });

  it("adds and subtracts months across years", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(addMonths("2026-12", 13)).toBe("2028-01");
  });

  it.each([
    ["2026-12", "2026-11-30", "2026-12-30"],
    ["2027-01", "2026-12-30", "2027-01-30"],
    // February has no 30th, so March starts on the 1st, in leap years too.
    ["2027-02", "2027-01-30", "2027-03-01"],
    ["2027-03", "2027-03-01", "2027-03-30"],
    ["2028-02", "2028-01-30", "2028-03-01"],
  ])("%s runs from %s up to (not including) %s", (month, start, end) => {
    expect(monthBounds(month)).toEqual({ start, end });
  });

  it("knows the last day of a month", () => {
    expect(lastDayOfMonth("2026-12")).toBe("2026-12-29");
    expect(lastDayOfMonth("2027-02")).toBe("2027-02-28");
    expect(lastDayOfMonth("2028-02")).toBe("2028-02-29");
  });

  it.each([
    ["2026-12-29", "2026-12"],
    ["2026-12-30", "2027-01"],
    ["2026-12-31", "2027-01"],
    ["2027-01-01", "2027-01"],
    ["2027-01-29", "2027-01"],
    ["2027-01-30", "2027-02"],
    ["2027-02-28", "2027-02"],
    ["2027-03-01", "2027-03"],
    ["2028-02-29", "2028-02"],
  ])("counts %s in %s", (date, month) => {
    expect(payMonthOf(date)).toBe(month);
    const { start, end } = monthBounds(month);
    expect(date >= start && date < end).toBe(true);
  });

  it("keeps the printed calendar month for trips", () => {
    expect(calendarMonthOf("2026-12-31")).toBe("2026-12");
  });

  it("lists months inclusively", () => {
    expect(monthsBetween("2026-12", "2027-02")).toEqual([
      "2026-12",
      "2027-01",
      "2027-02",
    ]);
    expect(monthsBetween("2027-02", "2026-12")).toEqual([]);
  });

  it("clamps to a range", () => {
    const range = { min: "2026-12", max: "2027-03" };
    expect(clampMonth("2026-10", range)).toBe("2026-12");
    expect(clampMonth("2027-05", range)).toBe("2027-03");
    expect(clampMonth("2027-01", range)).toBe("2027-01");
  });
});

describe("Asia/Qatar clock", () => {
  it("is already the next day at 21:30 UTC", () => {
    const now = new Date("2026-11-30T21:30:00Z");
    expect(todayInQatar(now)).toBe("2026-12-01");
    expect(currentMonthKey(now)).toBe("2026-12");
  });

  it("opens the new month at midnight on the 30th in Qatar", () => {
    expect(currentMonthKey(new Date("2026-12-29T20:59:00Z"))).toBe("2026-12");
    expect(currentMonthKey(new Date("2026-12-29T21:00:00Z"))).toBe("2027-01");
  });

  it("is still the same day at 20:59 UTC", () => {
    expect(todayInQatar(new Date("2026-11-30T20:59:00Z"))).toBe("2026-11-30");
  });
});

describe("defaultEntryDate", () => {
  it("uses today when today is in the month", () => {
    expect(defaultEntryDate("2026-12", "2026-12-14")).toBe("2026-12-14");
    expect(defaultEntryDate("2027-01", "2026-12-30")).toBe("2026-12-30");
  });

  it("uses the first day for a future month", () => {
    expect(defaultEntryDate("2026-12", "2026-11-21")).toBe("2026-11-30");
  });

  it("uses the last day for a past month", () => {
    expect(defaultEntryDate("2026-12", "2027-01-05")).toBe("2026-12-29");
  });
});

describe("labels", () => {
  it("formats month labels", () => {
    expect(formatMonthLabel("2026-12")).toBe("December 2026");
    expect(formatMonthLabel("2026-12", "short")).toBe("Dec 2026");
  });

  it("formats the days a month covers", () => {
    expect(formatMonthDays("2027-01")).toBe("30 Dec – 29 Jan");
    expect(formatMonthDays("2027-03")).toBe("1 Mar – 29 Mar");
  });

  it("formats short dates", () => {
    expect(formatShortDate("2026-12-05")).toBe("5 Dec");
  });
});

describe("calendarWeeks", () => {
  it("lays January 2027 out from 30 December in Sunday-first weeks", () => {
    const weeks = calendarWeeks("2027-01");
    // 30 Dec 2026 is a Wednesday: Sun to Tue of the first week are blank.
    expect(weeks[0]).toEqual([
      null,
      null,
      null,
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(weeks).toHaveLength(5);
    expect(weeks.at(-1)).toEqual([
      "2027-01-24",
      "2027-01-25",
      "2027-01-26",
      "2027-01-27",
      "2027-01-28",
      "2027-01-29",
      null,
    ]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });

  it("covers 1 to 29 March, because February has no 30th", () => {
    const days = calendarWeeks("2027-03").flat().filter(Boolean);
    expect(days).toHaveLength(29);
    expect(days[0]).toBe("2027-03-01");
    expect(days.at(-1)).toBe("2027-03-29");
  });
});

describe("weekdays and long dates", () => {
  it("numbers weekdays from Sunday", () => {
    expect(weekdayOf("2026-12-06")).toBe(0);
    expect(weekdayOf("2026-12-04")).toBe(5);
    expect(WEEKDAY_LABELS).toEqual([
      "Sun",
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
    ]);
  });

  it("formats a long date", () => {
    expect(formatLongDate("2026-11-21")).toBe("Saturday, 21 November 2026");
  });
});

describe("msUntilNextQatarDay", () => {
  it("counts down to midnight in Qatar (21:00 UTC)", () => {
    expect(msUntilNextQatarDay(new Date("2026-12-15T20:59:00Z"))).toBe(60_000);
    expect(msUntilNextQatarDay(new Date("2026-12-15T21:00:00Z"))).toBe(
      24 * 60 * 60 * 1000,
    );
  });
});

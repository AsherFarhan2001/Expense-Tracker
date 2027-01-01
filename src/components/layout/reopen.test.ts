import { describe, expect, it } from "vitest";
import { REOPEN_AFTER_MS, reopenedOnPastMonth } from "./reopen";

const now = Date.parse("2027-01-01T09:00:00Z");
const longAgo = now - REOPEN_AFTER_MS;

describe("reopenedOnPastMonth", () => {
  it("is true when a past month is still open after a break", () => {
    expect(
      reopenedOnPastMonth({
        pathname: "/months/2026-12",
        hiddenAt: longAgo,
        now,
      }),
    ).toBe(true);
  });

  it("follows the month that starts on the 30th in Qatar", () => {
    const check = (time: string) => {
      const at = Date.parse(time);
      return reopenedOnPastMonth({
        pathname: "/months/2026-12",
        hiddenAt: at - REOPEN_AFTER_MS,
        now: at,
      });
    };
    expect(check("2026-12-29T20:59:00Z")).toBe(false);
    expect(check("2026-12-29T21:00:00Z")).toBe(true);
  });

  it("is false after a quick switch to another app, or when the time is unknown", () => {
    for (const hiddenAt of [longAgo + 1, null]) {
      expect(
        reopenedOnPastMonth({ pathname: "/months/2026-12", hiddenAt, now }),
      ).toBe(false);
    }
  });

  it.each(["/months/2027-01", "/", "/history", "/shopping/2026-12"])(
    "leaves %s alone",
    (pathname) => {
      expect(reopenedOnPastMonth({ pathname, hiddenAt: longAgo, now })).toBe(
        false,
      );
    },
  );
});

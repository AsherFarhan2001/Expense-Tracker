import { currentMonthKey } from "@/lib/dates";

/** Away for at least this long counts as opening the app again; less is a quick look at another app. */
export const REOPEN_AFTER_MS = 5 * 60 * 1000;

/** Whether the app was just reopened on a month that is over, so it should show the current one instead. */
export function reopenedOnPastMonth({
  pathname,
  hiddenAt,
  now,
}: {
  pathname: string;
  /** When the app was last put away (epoch ms), or null if unknown. */
  hiddenAt: number | null;
  now: number;
}): boolean {
  if (hiddenAt === null || now - hiddenAt < REOPEN_AFTER_MS) return false;
  const month = /^\/months\/(\d{4}-\d{2})\/?$/.exec(pathname)?.[1];
  return month !== undefined && month < currentMonthKey(new Date(now));
}

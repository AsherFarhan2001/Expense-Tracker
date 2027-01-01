"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { reopenedOnPastMonth } from "./reopen";

const HIDDEN_AT_KEY = "expense-tracker:hidden-at";

/** Running from the home screen rather than in a browser tab. */
function isInstalledApp(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iPhone's own flag.
    ("standalone" in navigator && navigator.standalone === true)
  );
}

function saveHiddenAt() {
  try {
    localStorage.setItem(HIDDEN_AT_KEY, String(Date.now()));
  } catch {
    // Storage unavailable: the app reopens where it was left.
  }
}

/** Reads the time once, so moving to a past month later isn't taken for a reopen. */
function takeHiddenAt(): number | null {
  try {
    const value = Number(localStorage.getItem(HIDDEN_AT_KEY));
    localStorage.removeItem(HIDDEN_AT_KEY);
    return value > 0 ? value : null;
  } catch {
    return null;
  }
}

/** An open form: leaving the page would lose what was typed. */
function isFormOpen(): boolean {
  return (
    document.querySelector('[role="dialog"], [role="alertdialog"]') !== null ||
    document.activeElement instanceof HTMLInputElement
  );
}

/**
 * Phones bring an installed app back on the page it was left on, often a past
 * month. Opening it again after a while shows the current month instead.
 * Browser tabs are left alone: there, the address says which month is wanted.
 */
export function OpenOnCurrentMonth() {
  const router = useRouter();

  useEffect(() => {
    if (!isInstalledApp()) return;

    const onOpen = () => {
      // A phone may wake before its connection does; navigating then would show an error page.
      if (!navigator.onLine || document.visibilityState !== "visible") return;
      const hiddenAt = takeHiddenAt();
      const { pathname } = window.location;
      if (
        reopenedOnPastMonth({ pathname, hiddenAt, now: Date.now() }) &&
        !isFormOpen()
      ) {
        router.replace("/");
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") saveHiddenAt();
      else onOpen();
    };

    // The phone may have closed the app meanwhile, so loading counts as opening too.
    onOpen();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("online", onOpen);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("online", onOpen);
    };
  }, [router]);

  return null;
}

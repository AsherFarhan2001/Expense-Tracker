import { expect, test, type Page } from "@playwright/test";
import { dialog } from "./helpers";

// December 2026 is the first tracked month, so it is always in the past here.
const PAST = "/months/2026-12";

/** Pretends the page runs from an iPhone home screen. */
async function installApp(page: Page) {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
}

async function setVisibility(page: Page, state: "hidden" | "visible") {
  await page.evaluate((value) => {
    Object.defineProperty(document, "visibilityState", {
      value,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
}

const HIDDEN_AT_KEY = "expense-tracker:hidden-at";

/** Puts the app away and brings it back `minutes` later. */
async function reopenAfter(page: Page, minutes: number) {
  // Repeats until the time is stored: the page may still be starting up.
  await expect(async () => {
    await setVisibility(page, "hidden");
    const stored = await page.evaluate(
      (key) => localStorage.getItem(key),
      HIDDEN_AT_KEY,
    );
    expect(stored).not.toBeNull();
  }).toPass();
  await page.evaluate(
    ([key, ms]) =>
      localStorage.setItem(key, String(Number(localStorage.getItem(key)) - ms)),
    [HIDDEN_AT_KEY, minutes * 60_000] as const,
  );
  await setVisibility(page, "visible");
}

async function openDecember(page: Page) {
  await page.goto(PAST);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    /December\s*2026/,
  );
}

test("the installed app reopens on the current month", async ({ page }) => {
  await installApp(page);
  await openDecember(page);
  await reopenAfter(page, 10);

  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { level: 1 }).filter({ visible: true }),
  ).not.toContainText(/December\s*2026/);

  // The arrow still goes back, and that isn't undone.
  await page
    .getByRole("link", { name: /^Previous month/ })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/\/months\//);
  await reopenAfter(page, 1);
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/months\//);
});

test("the installed app starts on the current month after the phone closed it", async ({
  page,
}) => {
  await installApp(page);
  // An image on the same site: sets the stored time without the app running.
  await page.goto("/icon/192");
  await page.evaluate(
    (key) => localStorage.setItem(key, String(Date.now() - 10 * 60_000)),
    HIDDEN_AT_KEY,
  );
  await page.goto(PAST);
  await expect(page).toHaveURL("/");
});

test("reopening without a connection waits for it", async ({
  page,
  context,
}) => {
  await installApp(page);
  await openDecember(page);
  await context.setOffline(true);
  await reopenAfter(page, 10);
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(PAST);

  await context.setOffline(false);
  await expect(page).toHaveURL("/");
});

test("reopening keeps an expense that is being typed", async ({ page }) => {
  await installApp(page);
  await openDecember(page);
  await page.getByRole("button", { name: "Add Tea expense" }).click();
  await dialog(page).getByLabel("Amount", { exact: true }).fill("12");
  await reopenAfter(page, 10);
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(PAST);
  await expect(dialog(page).getByLabel("Amount", { exact: true })).toHaveValue(
    "12",
  );
});

test("a browser tab stays on the month it was left on", async ({ page }) => {
  await openDecember(page);
  // Opening a form proves the page is running before it is put away.
  await page.getByRole("button", { name: "Add Tea expense" }).click();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();

  await page.evaluate(
    (key) => localStorage.setItem(key, String(Date.now() - 10 * 60_000)),
    HIDDEN_AT_KEY,
  );
  await setVisibility(page, "visible");
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(PAST);
});

import { expect, test } from "@playwright/test";

test("pages do not scroll horizontally", async ({ page }) => {
  for (const path of [
    "/",
    "/history",
    "/search",
    "/search?q=a",
    "/shopping",
    "/analysis",
    "/settings",
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow, `${path} overflows horizontally`).toBe(false);
  }
});

test("unknown months show the not-found page", async ({ page }) => {
  await page.goto("/months/not-a-month");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});

test("the app opens without a PIN, and stays out of search results", async ({
  page,
}) => {
  // Old bookmarks and open tabs on the removed PIN screen land on the home page.
  await page.goto("/unlock");
  await expect(page).toHaveURL("/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
});

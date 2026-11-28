import { expect, test } from "@playwright/test";
import { dialog } from "./helpers";

// The e2e server uses a fixed rate of 76.50 PKR per QAR. Desktop and mobile runs
// share one database, so each run makes its own uniquely named trip.

test("a trip records shopping in PKR or QAR, separate from monthly expenses", async ({
  page,
}, testInfo) => {
  const tripName = `Pakistan ${testInfo.project.name} ${Date.now()}`;

  await page.goto("/shopping");
  await page.getByLabel("Trip", { exact: true }).fill(tripName);
  await page.getByLabel("Month of the visit").fill("2027-03");
  await page.getByRole("button", { name: "Create trip" }).click();

  await expect(page).toHaveURL(/\/shopping\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(tripName);
  await expect(page.getByText(/^March 2027 ·/)).toBeVisible();

  // PKR 4,500 at 76.50 = QAR 58.82.
  await page.getByLabel("What did you buy?").fill("Lawn suit");
  await page.getByLabel("Price", { exact: true }).fill("4,500");
  await page
    .getByRole("radiogroup", { name: "Currency of this price" })
    .getByRole("radio", { name: "PKR" })
    .click();
  await page.getByLabel(/^Note/).fill("blue one");
  await page.getByRole("button", { name: "Add item" }).click();

  const items = page.getByRole("region", { name: "Items bought" });
  const lawnSuit = items.getByRole("listitem").filter({ hasText: "Lawn suit" });
  await expect(lawnSuit).toContainText("blue one");
  await expect(lawnSuit).toContainText("4,500");
  const totals = page.locator("dl").first();
  await expect(totals).toContainText("58.82");
  await expect(totals).toContainText("4,500");

  // The form is ready for the next item and stays in PKR.
  await expect(page.getByLabel("What did you buy?")).toHaveValue("");
  await expect(
    page
      .getByRole("radiogroup", { name: "Currency of this price" })
      .getByRole("radio", { name: "PKR" }),
  ).toHaveAttribute("aria-checked", "true");

  // Edit the price.
  await page.getByRole("button", { name: "Edit Lawn suit, PKR 4,500" }).click();
  await dialog(page).getByLabel("Price", { exact: true }).fill("5000");
  await dialog(page).getByRole("button", { name: "Save changes" }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(lawnSuit).toContainText("5,000");
  await expect(totals).toContainText("65.36"); // 5,000 / 76.50

  // Delete, then Undo.
  await page
    .getByRole("button", { name: "Delete Lawn suit, PKR 5,000" })
    .click();
  await expect(lawnSuit).toBeHidden();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(lawnSuit).toBeVisible();

  // Delete the whole trip: it asks first and says what goes with it.
  await page.getByRole("button", { name: "Trip options" }).click();
  await page.getByRole("menuitem", { name: "Delete trip…" }).click();
  const confirm = page.getByRole("alertdialog");
  await expect(confirm).toContainText("1 item");
  await confirm.getByRole("button", { name: "Delete trip" }).click();
  await expect(page).toHaveURL(/\/shopping$/);
  await expect(
    page.getByRole("list", { name: "Trips" }).getByText(tripName),
  ).toHaveCount(0);
});

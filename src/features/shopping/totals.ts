import type { Currency } from "@/lib/money";
import type { PurchaseView } from "./types";

export type TripTotals = { count: number; qarMinor: number; pkrMinor: number };

type Amounts = Pick<PurchaseView, "amountQarMinor" | "amountPkrMinor">;

/** Item count and total in both currencies (plain sums of the stored amounts). */
export function tripTotals(purchases: readonly Amounts[]): TripTotals {
  return purchases.reduce<TripTotals>(
    (sum, p) => ({
      count: sum.count + 1,
      qarMinor: sum.qarMinor + p.amountQarMinor,
      pkrMinor: sum.pkrMinor + p.amountPkrMinor,
    }),
    { count: 0, qarMinor: 0, pkrMinor: 0 },
  );
}

/** The add form starts in the currency of the last item added; PKR on a new trip. */
export function nextPurchaseCurrency(
  purchases: readonly Pick<PurchaseView, "currency" | "createdAt">[],
): Currency {
  let latest: (typeof purchases)[number] | undefined;
  for (const p of purchases) {
    if (!latest || p.createdAt > latest.createdAt) latest = p;
  }
  return latest?.currency ?? "PKR";
}

import { convertMinor, normalizeRate, parseAmountToMinor } from "@/lib/money";
import type { PurchaseFormInput } from "./schemas";

export type PreparedPurchase = {
  name: string;
  amountMinor: number;
  currency: PurchaseFormInput["currency"];
  pkrPerQar: string;
  rateSource: "auto" | "manual";
  amountQarMinor: number;
  amountPkrMinor: number;
  note: string | null;
};

/**
 * Turns validated form input into the stored row: the price in minor units plus
 * both converted amounts, locked to `pkrPerQar`. Pure, so the client can build
 * optimistic rows that match what the server will save.
 */
export function preparePurchase(
  input: Pick<PurchaseFormInput, "name" | "amount" | "currency" | "note">,
  pkrPerQar: string,
  rateSource: "auto" | "manual",
): PreparedPurchase {
  const amountMinor = parseAmountToMinor(input.amount);
  const rate = normalizeRate(pkrPerQar);
  if (amountMinor === null) throw new Error("Invalid amount");
  if (rate === null) throw new Error("Invalid exchange rate");
  return {
    name: input.name.trim(),
    amountMinor,
    currency: input.currency,
    pkrPerQar: rate,
    rateSource,
    amountQarMinor: convertMinor(amountMinor, input.currency, "QAR", rate),
    amountPkrMinor: convertMinor(amountMinor, input.currency, "PKR", rate),
    note: input.note?.trim() ? input.note.trim() : null,
  };
}

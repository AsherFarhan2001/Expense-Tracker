import { formatMinorForInput, type Currency } from "@/lib/money";
import { purchaseFormSchema } from "./schemas";
import type { PurchaseView } from "./types";

/** What the purchase form holds while typing (all strings, like the inputs). */
export type PurchaseDraft = {
  name: string;
  amount: string;
  currency: Currency;
  note: string;
  /** Only used when today's rate isn't available. */
  pkrPerQar: string;
};

export type PurchaseErrors = Partial<Record<keyof PurchaseDraft, string>>;

export function blankPurchaseDraft(currency: Currency): PurchaseDraft {
  return { name: "", amount: "", currency, note: "", pkrPerQar: "" };
}

export function draftFromPurchase(purchase: PurchaseView): PurchaseDraft {
  return {
    name: purchase.name,
    amount: formatMinorForInput(purchase.amountMinor),
    currency: purchase.currency,
    note: purchase.note ?? "",
    pkrPerQar: "",
  };
}

const draftSchema = purchaseFormSchema.omit({ tripId: true });

/** Field errors for the form, using the same rules as the Server Action. */
export function purchaseDraftErrors(
  draft: PurchaseDraft,
  { needsRate }: { needsRate: boolean },
): PurchaseErrors {
  const errors: PurchaseErrors = {};
  const parsed = draftSchema.safeParse({
    ...draft,
    pkrPerQar: draft.pkrPerQar || undefined,
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof PurchaseDraft | undefined;
      if (field && !errors[field]) errors[field] = issue.message;
    }
  }
  if (needsRate && !draft.pkrPerQar.trim()) {
    errors.pkrPerQar ??= "Enter the exchange rate for this item";
  }
  return errors;
}

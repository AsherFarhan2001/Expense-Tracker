"use client";

import { Plus } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { Currency } from "@/lib/money";
import {
  blankPurchaseDraft,
  purchaseDraftErrors,
  type PurchaseDraft,
  type PurchaseErrors,
} from "../draft";
import { PurchaseFields } from "./purchase-fields";

type AddPurchaseFormProps = {
  /** Currency the form starts in (the last item's, PKR for a new trip). */
  currency: Currency;
  /** Today's rate isn't available, so the form asks for one. */
  needsRate: boolean;
  /**
   * Saves the item. The form clears straight away for the next item;
   * `onFailed` puts the entry back with the server's message.
   */
  onAdd: (
    draft: PurchaseDraft,
    onFailed: (error: string, field?: string) => void,
  ) => void;
};

/** Always-open form at the top of a trip, built for adding several items in a row. */
export function AddPurchaseForm({
  currency,
  needsRate,
  onAdd,
}: AddPurchaseFormProps) {
  const idPrefix = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(() => blankPurchaseDraft(currency));
  const [errors, setErrors] = useState<PurchaseErrors>({});

  const change = <K extends keyof PurchaseDraft>(
    field: K,
    value: PurchaseDraft[K],
  ) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = purchaseDraftErrors(draft, { needsRate });
    if (Object.keys(found).length > 0) {
      setErrors(found);
      const first = (["name", "amount", "pkrPerQar", "note"] as const).find(
        (field) => found[field],
      );
      document
        .getElementById(`${idPrefix}-${first === "pkrPerQar" ? "rate" : first}`)
        ?.focus();
      return;
    }
    const submitted = draft;
    // Keep the currency (and a typed rate) for the next item.
    setDraft({
      ...blankPurchaseDraft(submitted.currency),
      pkrPerQar: submitted.pkrPerQar,
    });
    setErrors({});
    nameRef.current?.focus();
    onAdd(submitted, (error, field) => {
      setDraft(submitted);
      if (field && field in submitted) setErrors({ [field]: error });
    });
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={`${idPrefix}-title`}
      className="grid gap-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/[0.06]"
    >
      <h2 id={`${idPrefix}-title`} className="font-semibold tracking-tight">
        Add what you bought
      </h2>
      <PurchaseFields
        idPrefix={idPrefix}
        draft={draft}
        errors={errors}
        onChange={change}
        showRate={needsRate}
        nameRef={nameRef}
      />
      <Button type="submit" size="lg" className="justify-self-start">
        <Plus /> Add item
      </Button>
    </form>
  );
}

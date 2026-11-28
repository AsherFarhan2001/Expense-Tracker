"use client";

import type { Ref } from "react";
import { CurrencyToggle } from "@/components/currency-toggle";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PurchaseDraft, PurchaseErrors } from "../draft";

type PurchaseFieldsProps = {
  idPrefix: string;
  draft: PurchaseDraft;
  errors: PurchaseErrors;
  onChange: <K extends keyof PurchaseDraft>(
    field: K,
    value: PurchaseDraft[K],
  ) => void;
  /** Today's rate couldn't be loaded: ask for one. */
  showRate: boolean;
  nameRef?: Ref<HTMLInputElement>;
};

/** What was bought, its price (PKR or QAR) and an optional note. */
export function PurchaseFields({
  idPrefix,
  draft,
  errors,
  onChange,
  showRate,
  nameRef,
}: PurchaseFieldsProps) {
  const describedBy = (field: keyof PurchaseDraft) =>
    errors[field] ? `${idPrefix}-${field}-error` : undefined;

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={`${idPrefix}-name`}>What did you buy?</Label>
        <Input
          ref={nameRef}
          id={`${idPrefix}-name`}
          autoComplete="off"
          placeholder="e.g. Lawn suit"
          value={draft.name}
          maxLength={80}
          onChange={(e) => onChange("name", e.target.value)}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={describedBy("name")}
          className="h-9"
        />
        <FieldError id={describedBy("name")} message={errors.name} />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={`${idPrefix}-amount`}>Price</Label>
        <div className="flex gap-2">
          <Input
            id={`${idPrefix}-amount`}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={draft.amount}
            onChange={(e) => onChange("amount", e.target.value)}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={describedBy("amount")}
            className="h-9 min-w-0 flex-1 text-base tabular-nums"
          />
          <CurrencyToggle
            value={draft.currency}
            onChange={(currency) => onChange("currency", currency)}
            label="Currency of this price"
            size="default"
          />
        </div>
        <FieldError id={describedBy("amount")} message={errors.amount} />
      </div>

      {showRate && (
        <div className="grid gap-1.5">
          <Label htmlFor={`${idPrefix}-rate`}>Exchange rate</Label>
          <Input
            id={`${idPrefix}-rate`}
            inputMode="decimal"
            autoComplete="off"
            placeholder="PKR per 1 QAR, e.g. 76.50"
            value={draft.pkrPerQar}
            onChange={(e) => onChange("pkrPerQar", e.target.value)}
            aria-invalid={Boolean(errors.pkrPerQar)}
            aria-describedby={
              describedBy("pkrPerQar") ?? `${idPrefix}-rate-hint`
            }
            className="h-9 tabular-nums"
          />
          <p
            id={`${idPrefix}-rate-hint`}
            className="text-xs text-muted-foreground"
          >
            Today&apos;s rate isn&apos;t available, so enter the one you used.
          </p>
          <FieldError
            id={describedBy("pkrPerQar")}
            message={errors.pkrPerQar}
          />
        </div>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor={`${idPrefix}-note`}>
          Note{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id={`${idPrefix}-note`}
          autoComplete="off"
          placeholder="e.g. for Ammi, from Liberty Market"
          value={draft.note}
          maxLength={200}
          onChange={(e) => onChange("note", e.target.value)}
          aria-invalid={Boolean(errors.note)}
          aria-describedby={describedBy("note")}
          className="h-9"
        />
        <FieldError id={describedBy("note")} message={errors.note} />
      </div>
    </>
  );
}

export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

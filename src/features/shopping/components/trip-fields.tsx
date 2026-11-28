"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tripFormSchema, type TripFormInput } from "../schemas";
import { FieldError } from "./purchase-fields";

export type TripErrors = Partial<Record<keyof TripFormInput, string>>;

/** Field errors for a trip form, using the same rules as the Server Action. */
export function tripErrors(draft: TripFormInput): TripErrors {
  const parsed = tripFormSchema.safeParse(draft);
  const errors: TripErrors = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof TripFormInput | undefined;
      if (field && !errors[field]) errors[field] = issue.message;
    }
  }
  return errors;
}

type TripFieldsProps = {
  idPrefix: string;
  draft: TripFormInput;
  errors: TripErrors;
  onChange: (field: keyof TripFormInput, value: string) => void;
};

/** Trip name and the month of the visit. */
export function TripFields({
  idPrefix,
  draft,
  errors,
  onChange,
}: TripFieldsProps) {
  const errorId = (field: keyof TripFormInput) =>
    errors[field] ? `${idPrefix}-${field}-error` : undefined;
  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={`${idPrefix}-name`}>Trip</Label>
        <Input
          id={`${idPrefix}-name`}
          autoComplete="off"
          placeholder="e.g. Pakistan"
          value={draft.name}
          maxLength={60}
          onChange={(e) => onChange("name", e.target.value)}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errorId("name")}
          className="h-9"
        />
        <FieldError id={errorId("name")} message={errors.name} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${idPrefix}-month`}>Month of the visit</Label>
        <Input
          id={`${idPrefix}-month`}
          type="month"
          placeholder="YYYY-MM"
          value={draft.month}
          onChange={(e) => onChange("month", e.target.value)}
          aria-invalid={Boolean(errors.month)}
          aria-describedby={errorId("month")}
          className="h-9 tabular-nums"
        />
        <FieldError id={errorId("month")} message={errors.month} />
      </div>
    </>
  );
}

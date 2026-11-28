"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createTrip } from "../actions";
import type { TripFormInput } from "../schemas";
import { TripFields, tripErrors, type TripErrors } from "./trip-fields";

/** Starts a new trip (default "Pakistan", this month) and opens it. */
export function NewTripForm({ defaultMonth }: { defaultMonth: string }) {
  const idPrefix = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<TripFormInput>({
    name: "Pakistan",
    month: defaultMonth,
  });
  const [errors, setErrors] = useState<TripErrors>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = tripErrors(draft);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    startTransition(async () => {
      const result = await createTrip(draft);
      if (!result.ok) {
        if (result.field === "name" || result.field === "month") {
          setErrors({ [result.field]: result.error });
        } else {
          toast.error(result.error);
        }
        return;
      }
      router.push(`/shopping/${result.data.id}`);
    });
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={`${idPrefix}-title`}
      className="grid gap-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/[0.06] sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-start"
    >
      <h2
        id={`${idPrefix}-title`}
        className="font-semibold tracking-tight sm:col-span-3"
      >
        New trip
      </h2>
      <TripFields
        idPrefix={idPrefix}
        draft={draft}
        errors={errors}
        onChange={(field, value) => {
          setDraft((current) => ({ ...current, [field]: value }));
          setErrors((current) => ({ ...current, [field]: undefined }));
        }}
      />
      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className="justify-self-start sm:mt-[1.375rem]"
      >
        <Plus /> {pending ? "Creating…" : "Create trip"}
      </Button>
    </form>
  );
}

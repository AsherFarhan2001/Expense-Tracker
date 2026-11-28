"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatMonthLabel } from "@/lib/dates";
import { formatMoney, type Currency } from "@/lib/money";
import { deleteTrip, updateTrip } from "../actions";
import type { TripFormInput } from "../schemas";
import type { TripTotals } from "../totals";
import { TripFields, tripErrors, type TripErrors } from "./trip-fields";

type TripMenuProps = {
  trip: { id: string; name: string; month: string };
  totals: TripTotals;
  currency: Currency;
};

/** ⋯ menu on a trip: rename/move it, or delete it with all its items. */
export function TripMenu({ trip, totals, currency }: TripMenuProps) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label="Trip options"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onSelect={() => setOpen("edit")}>
            <Pencil /> Edit trip
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setOpen("delete")}
          >
            <Trash2 /> Delete trip…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={open === "edit"}
        onOpenChange={(next) => !next && setOpen(null)}
      >
        <DialogContent className="gap-5 sm:max-w-sm">
          {open === "edit" && (
            <EditTripForm trip={trip} onDone={() => setOpen(null)} />
          )}
        </DialogContent>
      </Dialog>

      <DeleteTripDialog
        open={open === "delete"}
        onOpenChange={(next) => !next && setOpen(null)}
        trip={trip}
        totals={totals}
        currency={currency}
      />
    </>
  );
}

function EditTripForm({
  trip,
  onDone,
}: {
  trip: TripMenuProps["trip"];
  onDone: () => void;
}) {
  const idPrefix = useId();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<TripFormInput>({
    name: trip.name,
    month: trip.month,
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
      const result = await updateTrip({ id: trip.id, ...draft });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onDone();
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg">Edit trip</DialogTitle>
        <DialogDescription>
          Rename the trip or change its month.
        </DialogDescription>
      </DialogHeader>
      <form id={idPrefix} onSubmit={submit} noValidate className="grid gap-4">
        <TripFields
          idPrefix={idPrefix}
          draft={draft}
          errors={errors}
          onChange={(field, value) => {
            setDraft((current) => ({ ...current, [field]: value }));
            setErrors((current) => ({ ...current, [field]: undefined }));
          }}
        />
      </form>
      <DialogFooter>
        <Button
          type="submit"
          form={idPrefix}
          size="lg"
          disabled={pending}
          className="min-w-32"
        >
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </DialogFooter>
    </>
  );
}

function DeleteTripDialog({
  open,
  onOpenChange,
  trip,
  totals,
  currency,
}: TripMenuProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const title = `${trip.name} · ${formatMonthLabel(trip.month)}`;
  const total = currency === "QAR" ? totals.qarMinor : totals.pkrMinor;
  const body =
    totals.count === 0
      ? "This permanently removes the trip. It has no items."
      : `This permanently removes the trip and its ${totals.count} ${
          totals.count === 1 ? "item" : "items"
        } (${formatMoney(total, currency)} in total). This can't be undone.`;

  const confirm = () => {
    startTransition(async () => {
      const result = await deleteTrip({ id: trip.id });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast(`Deleted ${title}`);
      router.push("/shopping");
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {title}?</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={confirm} disabled={pending}>
            {pending ? "Deleting…" : "Delete trip"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

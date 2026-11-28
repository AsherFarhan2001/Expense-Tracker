"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatRate } from "@/lib/money";
import {
  draftFromPurchase,
  purchaseDraftErrors,
  type PurchaseDraft,
  type PurchaseErrors,
} from "../draft";
import type { PurchaseView } from "../types";
import { PurchaseFields } from "./purchase-fields";

type EditPurchaseDialogProps = {
  /** The item being edited; the dialog is open while this is set. */
  purchase: PurchaseView | null;
  onClose: () => void;
  onSave: (purchase: PurchaseView, draft: PurchaseDraft) => void;
};

export function EditPurchaseDialog({
  purchase,
  onClose,
  onSave,
}: EditPurchaseDialogProps) {
  return (
    <Dialog
      open={purchase !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="gap-5 max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-md">
        {purchase && (
          // Keyed so the form starts fresh for each item.
          <EditPurchaseForm
            key={purchase.id}
            purchase={purchase}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditPurchaseForm({
  purchase,
  onSave,
}: {
  purchase: PurchaseView;
  onSave: EditPurchaseDialogProps["onSave"];
}) {
  const idPrefix = useId();
  const [draft, setDraft] = useState(() => draftFromPurchase(purchase));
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
    const found = purchaseDraftErrors(draft, { needsRate: false });
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    onSave(purchase, draft);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg">Edit item</DialogTitle>
        <DialogDescription>
          {`The trip total updates straight away. The price keeps its saved rate (${formatRate(purchase.pkrPerQar)} PKR per QAR).`}
        </DialogDescription>
      </DialogHeader>
      <form id={idPrefix} onSubmit={submit} noValidate className="grid gap-4">
        <PurchaseFields
          idPrefix={idPrefix}
          draft={draft}
          errors={errors}
          onChange={change}
          showRate={false}
        />
      </form>
      <DialogFooter>
        <Button type="submit" form={idPrefix} size="lg" className="min-w-32">
          Save changes
        </Button>
      </DialogFooter>
    </>
  );
}

"use client";

import { ChevronLeft, Pencil, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  startTransition,
  useOptimistic,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import type { RateInfo } from "@/features/currency/types";
import { formatMonthLabel } from "@/lib/dates";
import { formatMoney, type Currency } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  addPurchase,
  deletePurchase,
  restorePurchase,
  updatePurchase,
} from "../actions";
import type { PurchaseDraft } from "../draft";
import { preparePurchase, type PreparedPurchase } from "../prepare";
import { nextPurchaseCurrency, tripTotals } from "../totals";
import type { PurchaseView, TripDetail } from "../types";
import { AddPurchaseForm } from "./add-purchase-form";
import { EditPurchaseDialog } from "./edit-purchase-dialog";
import { TripMenu } from "./trip-menu";

type TripBoardProps = {
  trip: TripDetail;
  /** Totals currency (the same QAR/PKR switch as other pages). */
  currency: Currency;
  todayRate: RateInfo | null;
  /** The display-currency switch, rendered by the route. */
  currencyToggle: ReactNode;
};

type Change =
  | { type: "add"; purchase: PurchaseView }
  | { type: "update"; purchase: PurchaseView }
  | { type: "remove"; id: string };

const newestFirst = (a: PurchaseView, b: PurchaseView) =>
  b.createdAt.localeCompare(a.createdAt);

function applyChange(list: PurchaseView[], change: Change): PurchaseView[] {
  switch (change.type) {
    case "add":
      return [
        change.purchase,
        ...list.filter((p) => p.id !== change.purchase.id),
      ].sort(newestFirst);
    case "update":
      return list.map((p) =>
        p.id === change.purchase.id ? change.purchase : p,
      );
    case "remove":
      return list.filter((p) => p.id !== change.id);
  }
}

const PENDING = "pending-";
const isPending = (purchase: PurchaseView) => purchase.id.startsWith(PENDING);

function amountsOf(prepared: PreparedPurchase) {
  return {
    name: prepared.name,
    amountMinor: prepared.amountMinor,
    currency: prepared.currency,
    pkrPerQar: prepared.pkrPerQar,
    amountQarMinor: prepared.amountQarMinor,
    amountPkrMinor: prepared.amountPkrMinor,
    note: prepared.note,
  };
}

const inCurrency = (purchase: PurchaseView, currency: Currency) =>
  currency === "QAR" ? purchase.amountQarMinor : purchase.amountPkrMinor;

/** One trip's shopping: totals, the add form and everything bought so far. */
export function TripBoard({
  trip,
  currency,
  todayRate,
  currencyToggle,
}: TripBoardProps) {
  const [purchases, applyOptimistic] = useOptimistic(
    trip.purchases,
    applyChange,
  );
  const [editing, setEditing] = useState<PurchaseView | null>(null);
  const totals = tripTotals(purchases);
  const other: Currency = currency === "QAR" ? "PKR" : "QAR";

  const add = (
    draft: PurchaseDraft,
    onFailed: (error: string, field?: string) => void,
  ) => {
    const manualRate = draft.pkrPerQar.trim();
    const rate = manualRate || todayRate?.pkrPerQar;
    if (!rate) {
      onFailed("Enter the exchange rate for this item", "pkrPerQar");
      return;
    }
    const optimistic: PurchaseView = {
      id: `${PENDING}${crypto.randomUUID()}`,
      tripId: trip.id,
      ...amountsOf(
        preparePurchase(draft, rate, manualRate ? "manual" : "auto"),
      ),
      createdAt: new Date().toISOString(),
    };
    startTransition(async () => {
      applyOptimistic({ type: "add", purchase: optimistic });
      const result = await addPurchase({
        tripId: trip.id,
        name: draft.name,
        amount: draft.amount,
        currency: draft.currency,
        note: draft.note,
        pkrPerQar: manualRate || undefined,
      });
      if (!result.ok) {
        toast.error(result.error);
        onFailed(result.error, result.field);
      }
    });
  };

  const save = (purchase: PurchaseView, draft: PurchaseDraft) => {
    setEditing(null);
    const updated: PurchaseView = {
      ...purchase,
      // The rate stays the one saved with the item.
      ...amountsOf(preparePurchase(draft, purchase.pkrPerQar, "auto")),
    };
    startTransition(async () => {
      applyOptimistic({ type: "update", purchase: updated });
      const result = await updatePurchase({
        id: purchase.id,
        name: draft.name,
        amount: draft.amount,
        currency: draft.currency,
        note: draft.note,
      });
      if (!result.ok) toast.error(result.error);
    });
  };

  const remove = (purchase: PurchaseView) => {
    startTransition(async () => {
      applyOptimistic({ type: "remove", id: purchase.id });
      const result = await deletePurchase({ id: purchase.id });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast(`Deleted ${purchase.name}`, {
        description: formatMoney(purchase.amountMinor, purchase.currency),
        duration: 6000,
        action: { label: "Undo", onClick: () => undo(purchase) },
      });
    });
  };

  const undo = (purchase: PurchaseView) => {
    startTransition(async () => {
      applyOptimistic({ type: "add", purchase });
      const result = await restorePurchase({ id: purchase.id });
      if (!result.ok) toast.error(result.error);
    });
  };

  return (
    <div className="grid gap-8">
      <div className="grid gap-4">
        <Link
          href="/shopping"
          className="-ml-1 inline-flex items-center gap-0.5 justify-self-start rounded-md px-1 py-0.5 text-sm text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ChevronLeft className="size-4" aria-hidden="true" /> All trips
        </Link>
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid min-w-0 gap-2">
            <h1 className="text-4xl font-semibold tracking-[-0.03em] break-words sm:text-5xl">
              {trip.name}
            </h1>
            <p className="text-muted-foreground">
              {formatMonthLabel(trip.month)} · trip shopping, kept apart from
              your monthly expenses
            </p>
          </div>
          <div className="flex items-center gap-2">
            {currencyToggle}
            <TripMenu trip={trip} totals={totals} currency={currency} />
          </div>
        </header>
      </div>

      <dl className="flex flex-wrap gap-x-12 gap-y-4">
        <div className="grid gap-1">
          <dt className="text-sm text-muted-foreground">Spent on this trip</dt>
          <dd className="grid">
            <Money
              minor={currency === "QAR" ? totals.qarMinor : totals.pkrMinor}
              currency={currency}
              className="text-3xl font-semibold tracking-tight"
            />
            <span
              className="text-sm text-muted-foreground tabular-nums"
              data-testid="trip-total-other"
            >
              {formatMoney(
                other === "QAR" ? totals.qarMinor : totals.pkrMinor,
                other,
              )}
            </span>
          </dd>
        </div>
        <div className="grid gap-1">
          <dt className="text-sm text-muted-foreground">Items</dt>
          <dd className="text-3xl font-semibold tracking-tight tabular-nums">
            {totals.count}
          </dd>
        </div>
      </dl>

      <div className="grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
        <AddPurchaseForm
          currency={nextPurchaseCurrency(trip.purchases)}
          needsRate={!todayRate}
          onAdd={add}
        />

        <section aria-label="Items bought" className="grid gap-3">
          {purchases.length === 0 ? (
            <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed px-6 py-12 text-center">
              <ShoppingBag
                className="size-6 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="font-medium">Nothing bought yet</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                Add each thing you buy with its price. The trip total adds
                itself up.
              </p>
            </div>
          ) : (
            <ul className="divide-y overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.06]">
              {purchases.map((purchase) => {
                const pending = isPending(purchase);
                const price = formatMoney(
                  purchase.amountMinor,
                  purchase.currency,
                );
                return (
                  <li
                    key={purchase.id}
                    className={cn(
                      "flex items-start gap-3 py-3 pr-3 pl-5",
                      pending && "opacity-60",
                    )}
                  >
                    <div className="grid min-w-0 flex-1 gap-0.5 pt-0.5">
                      <span className="font-medium break-words">
                        {purchase.name}
                      </span>
                      {purchase.note && (
                        <span className="text-sm break-words text-muted-foreground">
                          {purchase.note}
                        </span>
                      )}
                    </div>
                    <div className="grid justify-items-end pt-0.5 text-right">
                      <Money
                        minor={purchase.amountMinor}
                        currency={purchase.currency}
                        className="font-semibold"
                      />
                      {purchase.currency !== currency && (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatMoney(
                            inCurrency(purchase, currency),
                            currency,
                          )}
                        </span>
                      )}
                    </div>
                    <span className="flex shrink-0">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={pending}
                        onClick={() => setEditing(purchase)}
                        aria-label={`Edit ${purchase.name}, ${price}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={pending}
                        onClick={() => remove(purchase)}
                        aria-label={`Delete ${purchase.name}, ${price}`}
                        className="hover:text-destructive"
                      >
                        <Trash2 />
                      </Button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <EditPurchaseDialog
        purchase={editing}
        onClose={() => setEditing(null)}
        onSave={save}
      />
    </div>
  );
}

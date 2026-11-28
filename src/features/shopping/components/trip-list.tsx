import { ChevronRight, Luggage } from "lucide-react";
import Link from "next/link";
import { Money } from "@/components/money";
import { formatMonthLabel } from "@/lib/dates";
import type { Currency } from "@/lib/money";
import type { TripSummary } from "../types";

/** Every trip, newest month first, with its item count and total. */
export function TripList({
  trips,
  currency,
}: {
  trips: TripSummary[];
  currency: Currency;
}) {
  if (trips.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed px-6 py-12 text-center">
        <Luggage className="size-6 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">No trips yet</p>
        <p className="max-w-xs text-sm text-muted-foreground">
          Create one above for your next visit, then add what you buy there.
        </p>
      </div>
    );
  }

  return (
    <ol
      aria-label="Trips"
      className="divide-y overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.06]"
    >
      {trips.map((trip) => (
        <li key={trip.id}>
          <Link
            href={`/shopping/${trip.id}`}
            className="group grid grid-cols-[minmax(0,1fr)_auto_1rem] items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
          >
            <span className="grid min-w-0">
              <span className="truncate font-medium">{trip.name}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {formatMonthLabel(trip.month)} ·{" "}
                {trip.count === 0
                  ? "nothing bought yet"
                  : `${trip.count} ${trip.count === 1 ? "item" : "items"}`}
              </span>
            </span>
            <Money
              minor={currency === "QAR" ? trip.qarMinor : trip.pkrMinor}
              currency={currency}
              className="font-semibold"
            />
            <ChevronRight
              className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ol>
  );
}

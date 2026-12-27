import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/db/client";
import { DisplayCurrencyToggle } from "@/features/settings/components/display-currency-toggle";
import { getSettings } from "@/features/settings/queries";
import { NewTripForm } from "@/features/shopping/components/new-trip-form";
import { TripList } from "@/features/shopping/components/trip-list";
import { listTrips } from "@/features/shopping/queries";
import { calendarMonthOf, todayInQatar } from "@/lib/dates";

export const metadata: Metadata = { title: "Shopping" };

export default function ShoppingPage() {
  return (
    <Suspense fallback={<ShoppingSkeleton />}>
      <ShoppingContent />
    </Suspense>
  );
}

async function ShoppingContent() {
  await connection();
  const db = await getDb();
  const [settings, trips] = await Promise.all([getSettings(db), listTrips(db)]);
  const currency = settings.displayCurrency;

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
            Shopping
          </h1>
          <p className="max-w-xl text-muted-foreground">
            A shopping record for each trip, such as a visit to Pakistan. It
            stays separate from your monthly expenses.
          </p>
        </div>
        <DisplayCurrencyToggle value={currency} />
      </header>

      <NewTripForm defaultMonth={calendarMonthOf(todayInQatar())} />

      <section aria-labelledby="trips-heading" className="grid gap-3">
        <h2 id="trips-heading" className="font-semibold tracking-tight">
          Your trips
        </h2>
        <TripList trips={trips} currency={currency} />
      </section>
    </div>
  );
}

function ShoppingSkeleton() {
  return (
    <div className="grid gap-8" aria-busy="true" aria-label="Loading trips">
      <Skeleton className="h-12 w-48" />
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-48 w-full rounded-2xl" />
    </div>
  );
}

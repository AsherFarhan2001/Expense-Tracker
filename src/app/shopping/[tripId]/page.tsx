import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/db/client";
import { getRateForDay } from "@/features/currency/rates";
import type { RateInfo } from "@/features/currency/types";
import { DisplayCurrencyToggle } from "@/features/settings/components/display-currency-toggle";
import { getSettings } from "@/features/settings/queries";
import { TripBoard } from "@/features/shopping/components/trip-board";
import { getTrip } from "@/features/shopping/queries";
import { tripIdSchema } from "@/features/shopping/schemas";
import { todayInQatar } from "@/lib/dates";

export const metadata: Metadata = { title: "Trip shopping" };

export default function TripPage({ params }: PageProps<"/shopping/[tripId]">) {
  return (
    <Suspense fallback={<TripSkeleton />}>
      <TripContent params={params} />
    </Suspense>
  );
}

async function TripContent({
  params,
}: Pick<PageProps<"/shopping/[tripId]">, "params">) {
  const { tripId } = await params;
  if (!tripIdSchema.safeParse({ id: tripId }).success) notFound();
  await connection();
  const db = await getDb();
  const [trip, settings, rate] = await Promise.all([
    getTrip(db, tripId),
    getSettings(db),
    getRateForDay(db, todayInQatar()),
  ]);
  if (!trip) notFound();
  const todayRate: RateInfo | null = rate
    ? { pkrPerQar: rate.pkrPerQar, rateDate: rate.rateDate, stale: rate.stale }
    : null;

  return (
    <TripBoard
      key={trip.id}
      trip={trip}
      currency={settings.displayCurrency}
      todayRate={todayRate}
      currencyToggle={
        <DisplayCurrencyToggle value={settings.displayCurrency} />
      }
    />
  );
}

function TripSkeleton() {
  return (
    <div className="grid gap-8" aria-busy="true" aria-label="Loading trip">
      <Skeleton className="h-12 w-56" />
      <Skeleton className="h-16 w-72" />
      <div className="grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );
}

import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { purchases, trips } from "@/db/schema";
import type { PurchaseView, TripDetail, TripSummary } from "./types";

export const purchaseColumns = {
  id: purchases.id,
  tripId: purchases.tripId,
  name: purchases.name,
  amountMinor: purchases.amountMinor,
  currency: purchases.currency,
  pkrPerQar: purchases.pkrPerQar,
  amountQarMinor: purchases.amountQarMinor,
  amountPkrMinor: purchases.amountPkrMinor,
  note: purchases.note,
  createdAt: purchases.createdAt,
};

type PurchaseRow = Omit<PurchaseView, "createdAt"> & { createdAt: Date };

export function toPurchaseView(row: PurchaseRow): PurchaseView {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

/** Every trip, newest month first, with its live item count and totals. */
export async function listTrips(db: Database): Promise<TripSummary[]> {
  const rows = await db
    .select({
      id: trips.id,
      name: trips.name,
      month: trips.month,
      count: sql<number>`count(${purchases.id})::int`,
      qarMinor: sql<string>`coalesce(sum(${purchases.amountQarMinor}), 0)`,
      pkrMinor: sql<string>`coalesce(sum(${purchases.amountPkrMinor}), 0)`,
    })
    .from(trips)
    .leftJoin(
      purchases,
      and(eq(purchases.tripId, trips.id), isNull(purchases.deletedAt)),
    )
    .groupBy(trips.id)
    .orderBy(desc(trips.month), desc(trips.createdAt));
  return rows.map((row) => ({
    ...row,
    count: Number(row.count),
    qarMinor: Number(row.qarMinor),
    pkrMinor: Number(row.pkrMinor),
  }));
}

/** One trip with its live purchases, newest first; null if it doesn't exist. */
export async function getTrip(
  db: Database,
  id: string,
): Promise<TripDetail | null> {
  const [trip] = await db
    .select({ id: trips.id, name: trips.name, month: trips.month })
    .from(trips)
    .where(eq(trips.id, id))
    .limit(1);
  if (!trip) return null;
  const rows = await db
    .select(purchaseColumns)
    .from(purchases)
    .where(and(eq(purchases.tripId, id), isNull(purchases.deletedAt)))
    .orderBy(desc(purchases.createdAt), desc(purchases.id));
  return { ...trip, purchases: rows.map(toPurchaseView) };
}

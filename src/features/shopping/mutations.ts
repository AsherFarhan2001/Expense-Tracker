import "server-only";
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import type { Database } from "@/db/client";
import { purchases, trips } from "@/db/schema";
import type { PreparedPurchase } from "./prepare";
import { purchaseColumns, toPurchaseView } from "./queries";
import type { TripFormInput } from "./schemas";
import type { PurchaseView, TripSummary } from "./types";

export async function insertTrip(
  db: Database,
  input: TripFormInput,
): Promise<Pick<TripSummary, "id" | "name" | "month">> {
  const [row] = await db
    .insert(trips)
    .values(input)
    .returning({ id: trips.id, name: trips.name, month: trips.month });
  if (!row) throw new Error("Insert returned no row");
  return row;
}

export async function updateTrip(
  db: Database,
  id: string,
  input: TripFormInput,
): Promise<boolean> {
  const rows = await db
    .update(trips)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(trips.id, id))
    .returning({ id: trips.id });
  return rows.length > 0;
}

/** Permanently deletes the trip; its purchases go with it (`on delete cascade`). */
export async function deleteTrip(db: Database, id: string): Promise<boolean> {
  const rows = await db
    .delete(trips)
    .where(eq(trips.id, id))
    .returning({ id: trips.id });
  return rows.length > 0;
}

export async function tripExists(db: Database, id: string): Promise<boolean> {
  const [row] = await db
    .select({ id: trips.id })
    .from(trips)
    .where(eq(trips.id, id))
    .limit(1);
  return Boolean(row);
}

export async function insertPurchase(
  db: Database,
  tripId: string,
  purchase: PreparedPurchase,
): Promise<PurchaseView> {
  const [row] = await db
    .insert(purchases)
    .values({ ...purchase, tripId })
    .returning(purchaseColumns);
  if (!row) throw new Error("Insert returned no row");
  return toPurchaseView(row);
}

/** The live (not deleted) purchase, or null. */
export async function findPurchase(db: Database, id: string) {
  const [row] = await db
    .select()
    .from(purchases)
    .where(and(eq(purchases.id, id), isNull(purchases.deletedAt)))
    .limit(1);
  return row ?? null;
}

export async function updatePurchase(
  db: Database,
  id: string,
  purchase: PreparedPurchase,
): Promise<PurchaseView | null> {
  const [row] = await db
    .update(purchases)
    .set({ ...purchase, updatedAt: new Date() })
    .where(and(eq(purchases.id, id), isNull(purchases.deletedAt)))
    .returning(purchaseColumns);
  return row ? toPurchaseView(row) : null;
}

export async function softDeletePurchase(
  db: Database,
  id: string,
): Promise<boolean> {
  const rows = await db
    .update(purchases)
    .set({ deletedAt: new Date() })
    .where(and(eq(purchases.id, id), isNull(purchases.deletedAt)))
    .returning({ id: purchases.id });
  return rows.length > 0;
}

export async function restorePurchase(
  db: Database,
  id: string,
): Promise<boolean> {
  const rows = await db
    .update(purchases)
    .set({ deletedAt: null })
    .where(and(eq(purchases.id, id), isNotNull(purchases.deletedAt)))
    .returning({ id: purchases.id });
  return rows.length > 0;
}

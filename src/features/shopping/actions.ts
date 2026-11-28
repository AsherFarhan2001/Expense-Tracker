"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db/client";
import { getRateForDay } from "@/features/currency/rates";
import { requireUnlocked } from "@/features/pin-lock/guard";
import { fail, failFromZod, ok, type ActionResult } from "@/lib/action-result";
import { todayInQatar } from "@/lib/dates";
import { normalizeRate } from "@/lib/money";
import {
  deleteTrip as deleteTripRow,
  findPurchase,
  insertPurchase,
  insertTrip,
  restorePurchase as restorePurchaseRow,
  softDeletePurchase,
  tripExists,
  updatePurchase as updatePurchaseRow,
  updateTrip as updateTripRow,
} from "./mutations";
import { preparePurchase } from "./prepare";
import {
  purchaseFormSchema,
  purchaseIdSchema,
  tripFormSchema,
  tripIdSchema,
  updatePurchaseSchema,
  updateTripSchema,
} from "./schemas";
import type { PurchaseView } from "./types";

const TRIP_GONE =
  "This trip was deleted. Go back to Shopping to see your trips.";
const PURCHASE_GONE = "This item was deleted. Refresh to see the latest list.";
const RATE_UNAVAILABLE =
  "Today's exchange rate isn't available. Enter the rate to save this item.";

export async function createTrip(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  await requireUnlocked();
  const parsed = tripFormSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const trip = await insertTrip(await getDb(), parsed.data);
  refresh();
  return ok({ id: trip.id });
}

export async function updateTrip(input: unknown): Promise<ActionResult> {
  await requireUnlocked();
  const parsed = updateTripSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, ...data } = parsed.data;
  if (!(await updateTripRow(await getDb(), id, data))) return fail(TRIP_GONE);
  refresh();
  return ok(null);
}

export async function deleteTrip(input: unknown): Promise<ActionResult> {
  await requireUnlocked();
  const parsed = tripIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  if (!(await deleteTripRow(await getDb(), parsed.data.id))) {
    return fail(TRIP_GONE);
  }
  refresh();
  return ok(null);
}

export async function addPurchase(
  input: unknown,
): Promise<ActionResult<PurchaseView>> {
  await requireUnlocked();
  const parsed = purchaseFormSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { tripId, ...data } = parsed.data;
  const db = await getDb();
  if (!(await tripExists(db, tripId))) return fail(TRIP_GONE);

  const manualRate = data.pkrPerQar ? normalizeRate(data.pkrPerQar) : null;
  const rate =
    manualRate ?? (await getRateForDay(db, todayInQatar()))?.pkrPerQar;
  if (!rate) return fail(RATE_UNAVAILABLE, "pkrPerQar");

  const purchase = await insertPurchase(
    db,
    tripId,
    preparePurchase(data, rate, manualRate ? "manual" : "auto"),
  );
  refresh();
  return ok(purchase);
}

export async function updatePurchase(
  input: unknown,
): Promise<ActionResult<PurchaseView>> {
  await requireUnlocked();
  const parsed = updatePurchaseSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, ...data } = parsed.data;
  const db = await getDb();

  const existing = await findPurchase(db, id);
  if (!existing) return fail(PURCHASE_GONE);
  // The rate stays locked to the original unless the user enters a new one.
  const manualRate = data.pkrPerQar ? normalizeRate(data.pkrPerQar) : null;
  const rateChanged = manualRate !== null && manualRate !== existing.pkrPerQar;

  const purchase = await updatePurchaseRow(
    db,
    id,
    preparePurchase(
      data,
      rateChanged ? manualRate : existing.pkrPerQar,
      rateChanged ? "manual" : existing.rateSource,
    ),
  );
  if (!purchase) return fail(PURCHASE_GONE);
  refresh();
  return ok(purchase);
}

export async function deletePurchase(input: unknown): Promise<ActionResult> {
  await requireUnlocked();
  const parsed = purchaseIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  await softDeletePurchase(await getDb(), parsed.data.id);
  refresh();
  return ok(null);
}

export async function restorePurchase(input: unknown): Promise<ActionResult> {
  await requireUnlocked();
  const parsed = purchaseIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  if (!(await restorePurchaseRow(await getDb(), parsed.data.id))) {
    return fail("That item can't be restored any more.");
  }
  refresh();
  return ok(null);
}

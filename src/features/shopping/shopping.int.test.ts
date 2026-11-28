import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { purchases } from "@/db/schema";
import { getMonthlyTotals } from "@/features/analysis/queries";
import { createTestDb, type TestDb } from "@/test/db";
import {
  deleteTrip,
  findPurchase,
  insertPurchase,
  insertTrip,
  restorePurchase,
  softDeletePurchase,
  tripExists,
  updatePurchase,
  updateTrip,
} from "./mutations";
import { preparePurchase } from "./prepare";
import { getTrip, listTrips } from "./queries";

let testDb: TestDb;

beforeEach(async () => {
  testDb = await createTestDb();
});
afterEach(async () => {
  await testDb.close();
});

const buy = (
  tripId: string,
  name: string,
  amount: string,
  currency: "QAR" | "PKR" = "PKR",
  note?: string,
) =>
  insertPurchase(
    testDb.db,
    tripId,
    preparePurchase({ name, amount, currency, note }, "76.5", "auto"),
  );

describe("trips", () => {
  it("lists trips newest month first with their item count and totals", async () => {
    const march = await insertTrip(testDb.db, {
      name: "Pakistan",
      month: "2027-03",
    });
    const july = await insertTrip(testDb.db, {
      name: "Pakistan",
      month: "2027-07",
    });
    await buy(march.id, "Lawn suit", "4500");
    await buy(march.id, "Dates box", "35", "QAR");

    expect(await listTrips(testDb.db)).toEqual([
      { ...july, count: 0, qarMinor: 0, pkrMinor: 0 },
      {
        ...march,
        count: 2,
        qarMinor: 5_882 + 3_500,
        pkrMinor: 450_000 + 267_750,
      },
    ]);
  });

  it("renames or moves a trip, and deleting it removes its items too", async () => {
    const trip = await insertTrip(testDb.db, {
      name: "Pakistan",
      month: "2027-03",
    });
    await buy(trip.id, "Shoes", "2500");

    expect(
      await updateTrip(testDb.db, trip.id, {
        name: "Lahore",
        month: "2027-04",
      }),
    ).toBe(true);
    expect(await getTrip(testDb.db, trip.id)).toMatchObject({
      name: "Lahore",
      month: "2027-04",
    });

    expect(await deleteTrip(testDb.db, trip.id)).toBe(true);
    expect(await tripExists(testDb.db, trip.id)).toBe(false);
    expect(await testDb.db.select().from(purchases)).toEqual([]);
    expect(await deleteTrip(testDb.db, trip.id)).toBe(false);
  });

  it("rejects a malformed month at the database too", async () => {
    await expect(
      insertTrip(testDb.db, { name: "Pakistan", month: "2027-3" }),
    ).rejects.toThrow();
  });
});

describe("purchases", () => {
  it("shows a trip's items newest first with both currencies", async () => {
    const trip = await insertTrip(testDb.db, {
      name: "Pakistan",
      month: "2027-03",
    });
    const first = await buy(trip.id, "Lawn suit", "4500", "PKR", "blue one");
    const second = await buy(trip.id, "Dates box", "35", "QAR");

    const detail = await getTrip(testDb.db, trip.id);
    expect(detail?.purchases.map((p) => p.name)).toEqual([
      "Dates box",
      "Lawn suit",
    ]);
    expect(first).toMatchObject({
      tripId: trip.id,
      amountMinor: 450_000,
      currency: "PKR",
      amountQarMinor: 5_882,
      note: "blue one",
    });
    expect(typeof second.createdAt).toBe("string");
  });

  it("edits an item", async () => {
    const trip = await insertTrip(testDb.db, {
      name: "Pakistan",
      month: "2027-03",
    });
    const shoes = await buy(trip.id, "Shoes", "2500");
    const updated = await updatePurchase(
      testDb.db,
      shoes.id,
      preparePurchase(
        { name: "Sandals", amount: "3000", currency: "PKR", note: "Peshawari" },
        shoes.pkrPerQar,
        "auto",
      ),
    );
    expect(updated).toMatchObject({
      name: "Sandals",
      amountMinor: 300_000,
      note: "Peshawari",
    });
  });

  it("hides a deleted item from the trip and its totals until it is restored", async () => {
    const trip = await insertTrip(testDb.db, {
      name: "Pakistan",
      month: "2027-03",
    });
    const shoes = await buy(trip.id, "Shoes", "2500");

    expect(await softDeletePurchase(testDb.db, shoes.id)).toBe(true);
    expect(await findPurchase(testDb.db, shoes.id)).toBeNull();
    expect((await getTrip(testDb.db, trip.id))?.purchases).toEqual([]);
    expect((await listTrips(testDb.db))[0]).toMatchObject({
      count: 0,
      pkrMinor: 0,
    });
    expect(
      await updatePurchase(
        testDb.db,
        shoes.id,
        preparePurchase(
          { name: "x", amount: "1", currency: "PKR" },
          "76.5",
          "auto",
        ),
      ),
    ).toBeNull();

    expect(await restorePurchase(testDb.db, shoes.id)).toBe(true);
    expect((await getTrip(testDb.db, trip.id))?.purchases).toHaveLength(1);
  });

  it("never changes monthly expense totals", async () => {
    const before = await getMonthlyTotals(testDb.db, "2026-12", "2027-03");
    const trip = await insertTrip(testDb.db, {
      name: "Pakistan",
      month: "2027-03",
    });
    await buy(trip.id, "Lawn suit", "4500");
    expect(await getMonthlyTotals(testDb.db, "2026-12", "2027-03")).toEqual(
      before,
    );
  });

  it("returns null for a trip that doesn't exist", async () => {
    expect(
      await getTrip(testDb.db, "6f1f8d0e-3d5b-4c2a-9a51-0c6a3b5f2e11"),
    ).toBeNull();
  });
});

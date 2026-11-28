import { describe, expect, it } from "vitest";
import { preparePurchase } from "./prepare";
import { purchaseFormSchema, tripFormSchema } from "./schemas";

const TRIP_ID = "6f1f8d0e-3d5b-4c2a-9a51-0c6a3b5f2e11";

describe("preparePurchase", () => {
  it("stores the price as entered plus both currencies at the given rate", () => {
    expect(
      preparePurchase(
        { name: "Lawn suit", amount: "4,500", currency: "PKR", note: "" },
        "76.5",
        "auto",
      ),
    ).toEqual({
      name: "Lawn suit",
      amountMinor: 450_000,
      currency: "PKR",
      pkrPerQar: "76.500000",
      rateSource: "auto",
      amountQarMinor: 5_882, // 4,500 / 76.5 = 58.8235… → 58.82
      amountPkrMinor: 450_000,
      note: null,
    });
  });

  it("converts QAR prices to PKR and keeps a note", () => {
    const prepared = preparePurchase(
      { name: "Dates box", amount: "35", currency: "QAR", note: "for Ammi" },
      "76.5",
      "manual",
    );
    expect(prepared).toMatchObject({
      amountMinor: 3_500,
      amountQarMinor: 3_500,
      amountPkrMinor: 267_750,
      note: "for Ammi",
      rateSource: "manual",
    });
  });

  it("rejects an invalid amount or rate", () => {
    const input = { name: "x", amount: "0", currency: "PKR" as const };
    expect(() => preparePurchase(input, "76.5", "auto")).toThrow();
    expect(() =>
      preparePurchase({ ...input, amount: "10" }, "abc", "auto"),
    ).toThrow();
  });
});

describe("shopping schemas", () => {
  it("needs a trip name and a real month", () => {
    expect(
      tripFormSchema.safeParse({ name: " ", month: "2027-03" }).success,
    ).toBe(false);
    expect(
      tripFormSchema.safeParse({ name: "Pakistan", month: "2027-13" }).success,
    ).toBe(false);
    expect(
      tripFormSchema.parse({ name: "  Pakistan ", month: "2027-03" }),
    ).toEqual({
      name: "Pakistan",
      month: "2027-03",
    });
  });

  it("needs what was bought and a price above 0", () => {
    const base = {
      tripId: TRIP_ID,
      name: "Shoes",
      amount: "2500",
      currency: "PKR",
    };
    expect(purchaseFormSchema.safeParse(base).success).toBe(true);
    expect(purchaseFormSchema.safeParse({ ...base, name: "" }).success).toBe(
      false,
    );
    expect(
      purchaseFormSchema.safeParse({ ...base, amount: "-5" }).success,
    ).toBe(false);
    expect(
      purchaseFormSchema.safeParse({ ...base, currency: "USD" }).success,
    ).toBe(false);
    expect(
      purchaseFormSchema.safeParse({ ...base, note: "x".repeat(201) }).success,
    ).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { nextPurchaseCurrency, tripTotals } from "./totals";

const purchase = (
  currency: "QAR" | "PKR",
  amountQarMinor: number,
  amountPkrMinor: number,
  createdAt: string,
) => ({ currency, amountQarMinor, amountPkrMinor, createdAt });

describe("tripTotals", () => {
  it("adds up both currencies and counts the items", () => {
    expect(
      tripTotals([
        purchase("PKR", 5_882, 450_000, "2027-03-02T10:00:00.000Z"),
        purchase("QAR", 3_500, 267_750, "2027-03-03T10:00:00.000Z"),
      ]),
    ).toEqual({ count: 2, qarMinor: 9_382, pkrMinor: 717_750 });
  });

  it("is zero for an empty trip", () => {
    expect(tripTotals([])).toEqual({ count: 0, qarMinor: 0, pkrMinor: 0 });
  });
});

describe("nextPurchaseCurrency", () => {
  it("starts with PKR on a new trip", () => {
    expect(nextPurchaseCurrency([])).toBe("PKR");
  });

  it("reuses the currency of the most recently added item", () => {
    expect(
      nextPurchaseCurrency([
        purchase("PKR", 1, 1, "2027-03-01T10:00:00.000Z"),
        purchase("QAR", 1, 1, "2027-03-04T10:00:00.000Z"),
        purchase("PKR", 1, 1, "2027-03-02T10:00:00.000Z"),
      ]),
    ).toBe("QAR");
  });
});

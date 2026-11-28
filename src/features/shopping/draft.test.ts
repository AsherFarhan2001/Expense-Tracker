import { describe, expect, it } from "vitest";
import {
  blankPurchaseDraft,
  draftFromPurchase,
  purchaseDraftErrors,
} from "./draft";

describe("purchaseDraftErrors", () => {
  const valid = {
    ...blankPurchaseDraft("PKR"),
    name: "Shoes",
    amount: "2,500",
  };

  it("accepts a filled-in item", () => {
    expect(purchaseDraftErrors(valid, { needsRate: false })).toEqual({});
  });

  it("explains what's missing, one message per field", () => {
    expect(
      purchaseDraftErrors(blankPurchaseDraft("PKR"), { needsRate: false }),
    ).toEqual({
      name: "Say what you bought",
      amount: "Enter a price above 0 with up to 2 decimals",
    });
  });

  it("asks for a rate only when today's rate isn't available", () => {
    expect(purchaseDraftErrors(valid, { needsRate: true })).toEqual({
      pkrPerQar: "Enter the exchange rate for this item",
    });
    expect(
      purchaseDraftErrors({ ...valid, pkrPerQar: "76.5" }, { needsRate: true }),
    ).toEqual({});
  });
});

describe("draftFromPurchase", () => {
  it("fills the edit form from a saved item", () => {
    expect(
      draftFromPurchase({
        id: "p1",
        tripId: "t1",
        name: "Lawn suit",
        amountMinor: 450_000,
        currency: "PKR",
        pkrPerQar: "76.500000",
        amountQarMinor: 5_882,
        amountPkrMinor: 450_000,
        note: null,
        createdAt: "2027-03-02T10:00:00.000Z",
      }),
    ).toEqual({
      name: "Lawn suit",
      amount: "4500.00",
      currency: "PKR",
      note: "",
      pkrPerQar: "",
    });
  });
});

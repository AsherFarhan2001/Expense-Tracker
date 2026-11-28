import type { Currency } from "@/lib/money";

/** One purchase as sent to the client: integer minor units, ISO timestamp. */
export type PurchaseView = {
  id: string;
  tripId: string;
  name: string;
  amountMinor: number;
  currency: Currency;
  pkrPerQar: string;
  amountQarMinor: number;
  amountPkrMinor: number;
  note: string | null;
  createdAt: string;
};

/** A trip in the Shopping list, with its live totals. */
export type TripSummary = {
  id: string;
  name: string;
  /** "YYYY-MM" */
  month: string;
  count: number;
  qarMinor: number;
  pkrMinor: number;
};

export type TripDetail = {
  id: string;
  name: string;
  month: string;
  /** Newest first. */
  purchases: PurchaseView[];
};

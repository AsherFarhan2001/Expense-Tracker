import { z } from "zod";
import { isMonthKey } from "@/lib/dates";
import { CURRENCIES, normalizeRate, parseAmountToMinor } from "@/lib/money";

/** Shared by the trip forms (client) and the Server Actions. */
export const tripFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give the trip a name")
    .max(60, "Keep the name under 60 characters"),
  month: z.string().refine(isMonthKey, "Choose the month of the trip"),
});
export type TripFormInput = z.infer<typeof tripFormSchema>;

export const updateTripSchema = tripFormSchema.extend({ id: z.uuid() });
export const tripIdSchema = z.object({ id: z.uuid() });

/** Shared by the purchase form (client) and the Server Actions. */
export const purchaseFormSchema = z.object({
  tripId: z.uuid(),
  name: z
    .string()
    .trim()
    .min(1, "Say what you bought")
    .max(80, "Keep it under 80 characters"),
  amount: z
    .string()
    .refine(
      (value) => parseAmountToMinor(value) !== null,
      "Enter a price above 0 with up to 2 decimals",
    ),
  currency: z.enum(CURRENCIES),
  /** Only sent when today's rate isn't available and the user typed one. */
  pkrPerQar: z
    .string()
    .optional()
    .refine(
      (value) => !value || normalizeRate(value) !== null,
      "Enter a rate above 0 with up to 6 decimals",
    ),
  note: z
    .string()
    .trim()
    .max(200, "Keep the note under 200 characters")
    .optional(),
});
export type PurchaseFormInput = z.infer<typeof purchaseFormSchema>;

export const updatePurchaseSchema = purchaseFormSchema
  .omit({ tripId: true })
  .extend({ id: z.uuid() });
export const purchaseIdSchema = z.object({ id: z.uuid() });

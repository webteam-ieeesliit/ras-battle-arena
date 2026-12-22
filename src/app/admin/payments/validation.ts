import { z } from "zod";

export const PAYMENT_STATUSES = ["pending", "verified", "rejected"] as const;
export type PaymentFilter = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_NOTE_MAX = 500;

export const slipIdSchema = z.string().uuid("Invalid payment slip.");

export const paymentDecisionSchema = z
  .object({
    slipId: slipIdSchema,
    status: z.enum(["verified", "rejected"], { message: "Choose verify or reject." }),
    note: z
      .string()
      .trim()
      .max(PAYMENT_NOTE_MAX, `The note must be ${PAYMENT_NOTE_MAX} characters or fewer.`),
  })
  .refine((value) => value.status !== "rejected" || value.note.length >= 3, {
    path: ["note"],
    message: "Say why the slip is rejected. The team is shown this reason.",
  });

export function parsePaymentFilter(value: string | undefined): PaymentFilter | null {
  return (PAYMENT_STATUSES as readonly string[]).includes(value ?? "") ? (value as PaymentFilter) : null;
}

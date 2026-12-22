"use server";

import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { replaceSlip } from "@/lib/db/payments";
import { isBot } from "@/lib/security/honeypot";
import { allowAttempt } from "@/lib/security/rate-limit";
import { readPaymentSlip } from "@/lib/validation/payment-slip";
import { REPLACEMENT_TOKEN } from "@/lib/validation/replacement-token";
import { registrationAttemptLimit, slowDown } from "../../submission";

const tokenSchema = z.string().regex(REPLACEMENT_TOKEN);
const invalidLink: FormState = { message: "This link is not valid any more. Write to the organizers if you need help." };

/**
 * Takes the one replacement slip of a rejected team. The private link is the only
 * way in: there is no other upload address. The picture goes through the same checks
 * and re-save as at registration.
 */
export async function replaceSlipAction(_state: FormState, form: FormData): Promise<FormState> {
  if (isBot(form)) return invalidLink;
  try {
    if (!(await allowAttempt("replace-slip", registrationAttemptLimit))) return slowDown;
  } catch {
    return { message: "We couldn't save your slip. Please try again." };
  }

  const token = tokenSchema.safeParse(form.get("token"));
  if (!token.success) return invalidLink;

  const slip = await readPaymentSlip(form.get("paymentSlip"));
  if (!slip.ok) return { message: "Check the photo and try again.", errors: { paymentSlip: [slip.message] } };

  try {
    if (!(await replaceSlip(token.data, slip.slip))) return invalidLink;
  } catch {
    return { message: "We couldn't save your slip. Please try again." };
  }
  return { ok: true, message: "Thank you. Your new payment slip was received and the finance team will check it." };
}

"use server";

import { getRegistrationWindow } from "@/lib/db/registration-school";
import { saveUniversityTeam } from "@/lib/db/registration-university";
import { readPaymentSlip } from "@/lib/validation/payment-slip";
import { isBot } from "@/lib/security/honeypot";
import { allowAttempt } from "@/lib/security/rate-limit";
import {
  closedRegistration, invalidEntry, registrationAttemptLimit, slowDown, submitEntry, unavailable,
  type RegistrationFormState,
} from "../submission";
import { readUniversityFields, universityTeamEntry } from "./validation";

export async function registerUniversity(
  _state: RegistrationFormState,
  form: FormData
): Promise<RegistrationFormState> {
  if (isBot(form)) return unavailable;
  try {
    const window = await getRegistrationWindow("university");
    if (window?.status !== "open") return closedRegistration;
    if (!(await allowAttempt("register-university", registrationAttemptLimit))) return slowDown;
  } catch {
    return unavailable;
  }

  const entry = universityTeamEntry.safeParse(readUniversityFields(form));
  // The slip is checked here, on the server, whatever the browser already checked.
  const slip = await readPaymentSlip(form.get("paymentSlip"));
  if (!entry.success || !slip.ok) {
    return invalidEntry(entry.success ? null : entry.error, slip.ok ? {} : { paymentSlip: [slip.message] });
  }

  return submitEntry(() => saveUniversityTeam(entry.data, slip.slip));
}

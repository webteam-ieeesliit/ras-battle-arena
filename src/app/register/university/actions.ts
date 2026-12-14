"use server";

import { getRegistrationWindow } from "@/lib/db/registration-school";
import { saveUniversityTeam } from "@/lib/db/registration-university";
import { isBot } from "@/lib/security/honeypot";
import { allowAttempt } from "@/lib/security/rate-limit";
import { readTeamFields } from "../fields";
import {
  closedRegistration, invalidEntry, registrationAttemptLimit, slowDown, submitEntry, unavailable,
  type RegistrationFormState,
} from "../submission";
import { universityTeamEntry } from "./validation";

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

  const entry = universityTeamEntry.safeParse({
    ...readTeamFields(form),
    category: "university",
    university: form.get("university"),
    faculty: form.get("faculty"),
  });
  if (!entry.success) return invalidEntry(entry.error);

  return submitEntry(() => saveUniversityTeam(entry.data));
}

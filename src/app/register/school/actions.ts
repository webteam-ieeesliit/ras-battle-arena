"use server";

import { getSchoolRegistrationWindow, saveSchoolTeam } from "@/lib/db/registration-school";
import { isBot } from "@/lib/security/honeypot";
import { allowAttempt } from "@/lib/security/rate-limit";
import { readTeamFields, schoolEntry } from "../fields";
import {
  closedRegistration, invalidEntry, registrationAttemptLimit, slowDown, submitEntry, unavailable,
  type RegistrationFormState,
} from "../submission";

export async function registerSchool(
  _state: RegistrationFormState,
  form: FormData
): Promise<RegistrationFormState> {
  if (isBot(form)) return unavailable;
  try {
    const window = await getSchoolRegistrationWindow();
    if (window?.status !== "open") return closedRegistration;
    if (!(await allowAttempt("register-school", registrationAttemptLimit))) return slowDown;
  } catch {
    return unavailable;
  }

  const entry = schoolEntry.safeParse({
    ...readTeamFields(form),
    category: "school",
    schoolName: form.get("schoolName"),
    supervisorName: form.get("supervisorName"),
    supervisorPhone: form.get("supervisorPhone"),
    supervisorEmail: form.get("supervisorEmail"),
    consentConfirmed: form.get("consentConfirmed") === "on",
  });
  if (!entry.success) return invalidEntry(entry.error);

  return submitEntry(() => saveSchoolTeam(entry.data));
}

"use server";

import type { FormState } from "@/components/ui/form";
import { saveSchoolTeam } from "@/lib/db/registration-school";
import { isBot } from "@/lib/security/honeypot";
import { allowAttempt } from "@/lib/security/rate-limit";
import { registrationIsOpen } from "@/lib/validation/registration";
import { readTeamFields, schoolEntry } from "../fields";
import { closedRegistration, invalidEntry, slowDown, submitEntry, unavailable } from "../submission";

export async function registerSchool(_state: FormState, form: FormData): Promise<FormState> {
  if (!registrationIsOpen()) return closedRegistration;
  if (isBot(form)) return unavailable;
  try {
    if (!(await allowAttempt("register", { max: 10, minutes: 15 }))) return slowDown;
  } catch {
    return unavailable;
  }

  const entry = schoolEntry.safeParse({
    ...readTeamFields(form),
    category: "school",
    schoolName: form.get("schoolName"),
    supervisorName: form.get("supervisorName"),
    supervisorPhone: form.get("supervisorPhone"),
    consentConfirmed: form.get("consentConfirmed") === "on",
  });
  if (!entry.success) return invalidEntry(entry.error);

  return submitEntry(() => saveSchoolTeam(entry.data));
}

import type { ZodError } from "zod";
import type { FormState } from "@/components/ui/form";
import { isDuplicate, isRegistrationClosed } from "@/lib/db/errors";
import { notifyTeam } from "@/lib/email/notify";
import { getWhatsAppGroupUrl } from "@/lib/validation/whatsapp";

export type RegistrationFormState = FormState & {
  closed?: boolean;
  whatsappUrl?: string;
};

export const closedRegistration: RegistrationFormState = {
  closed: true,
  message: "Registration is currently closed.",
};
export const registrationAttemptLimit = { max: 10, minutes: 10 };
export const slowDown = {
  message: `Too many attempts. Please try again in ${registrationAttemptLimit.minutes} minutes.`,
};
export const unavailable = { message: "We couldn't submit your registration. Please try again." };

/** Field errors from the zod check, plus any the form adds itself (e.g. the payment slip). */
export function invalidEntry(
  error: ZodError | null,
  extra: Record<string, string[]> = {}
): FormState {
  const errors: NonNullable<FormState["errors"]> = {};
  for (const issue of error?.issues ?? []) {
    const field = issue.path.join(".");
    (errors[field] ??= []).push(issue.message);
  }
  for (const [field, messages] of Object.entries(extra)) (errors[field] ??= []).push(...messages);
  return { message: "Check the highlighted fields and submit again.", errors };
}

const duplicateName: FormState = {
  message: "A team with this name is already registered in this category.",
  errors: { teamName: ["Choose a different team name."] },
};

export async function submitEntry(save: () => Promise<string | null>): Promise<RegistrationFormState> {
  let teamId: string | null;
  try {
    teamId = await save();
  } catch (error) {
    if (isDuplicate(error, "teams_name_unique_per_category")) {
      return duplicateName;
    }
    return isRegistrationClosed(error) ? closedRegistration : unavailable;
  }

  if (!teamId) return duplicateName;

  try {
    await notifyTeam(teamId, "registration_received");
  } catch {
    console.warn("Could not queue a registration confirmation.");
  }
  const whatsappUrl = getWhatsAppGroupUrl();
  return {
    ok: true,
    message: "Your team registration was received and is awaiting organizer review.",
    ...(whatsappUrl ? { whatsappUrl } : {}),
  };
}

import type { ZodError } from "zod";
import type { FormState } from "@/components/ui/form";
import { isDuplicate, isRegistrationClosed } from "@/lib/db/errors";
import { notifyTeam } from "@/lib/email/notify";

export const closedRegistration = { message: "Registration is currently closed." };
export const slowDown = { message: "Too many attempts. Please try again in 15 minutes." };
export const unavailable = { message: "We couldn't submit your registration. Please try again." };

export function invalidEntry(error: ZodError): FormState {
  const errors: NonNullable<FormState["errors"]> = {};
  for (const issue of error.issues) {
    const field = issue.path.join(".");
    (errors[field] ??= []).push(issue.message);
  }
  return { message: "Check the highlighted fields and submit again.", errors };
}

export async function submitEntry(save: () => Promise<string>): Promise<FormState> {
  let teamId: string;
  try {
    teamId = await save();
  } catch (error) {
    if (isDuplicate(error, "teams_name_unique_per_category")) {
      return {
        message: "A team with this name is already registered in this category.",
        errors: { teamName: ["Choose a different team name."] },
      };
    }
    return isRegistrationClosed(error) ? closedRegistration : unavailable;
  }

  try {
    await notifyTeam(teamId, "registration_received");
  } catch {
    console.warn("Could not queue a registration confirmation.");
  }
  return { ok: true, message: "Your team registration was received and is awaiting organizer review." };
}

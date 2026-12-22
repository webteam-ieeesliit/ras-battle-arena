"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth/middleware";
import { reviewTeam } from "@/lib/db/admin-teams";
import { notifyTeam } from "@/lib/email/notify";
import { reviewTeamSchema } from "./validation";

export async function reviewTeamAction(
  _state: FormState,
  form: FormData
): Promise<FormState> {
  const session = await requireAdmin("admin");

  const parsed = reviewTeamSchema.safeParse({
    teamId: String(form.get("teamId") ?? ""),
    status: String(form.get("status") ?? ""),
    note: String(form.get("note") ?? ""),
  });

  if (!parsed.success) {
    return {
      message: "Please check your review input and try again.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const { teamId, status, note } = parsed.data;

  try {
    const result = await reviewTeam({
      teamId,
      status,
      note: note.length > 0 ? note : null,
      reviewerEmail: session.email,
    });

    if (!result.ok) {
      if (result.reason === "not_found") {
        return { message: "That team could not be found." };
      }
      if (result.reason === "payment_missing") {
        return { message: "This team has no payment slip, so it cannot be approved yet." };
      }
      if (result.reason === "payment_unverified") {
        return {
          message: "The payment is not verified yet. Finance must verify the payment slip before this team can be approved.",
        };
      }
      if (result.reason === "in_match") {
        return {
          message: "Cannot reject this team because it is already scheduled in a match.",
        };
      }
      return {
        message: "Another active team in this category already uses that name.",
      };
    }

    // Rule R12 (Availability): a failed email must never fail approval or rejection.
    // Only queue a status email when the team's status actually changed.
    if (result.statusChanged) {
      try {
        await notifyTeam(teamId, status === "approved" ? "team_approved" : "team_rejected");
      } catch {
        // Email failure is intentionally swallowed here; BA-03 handles retries in email_log.
      }
    }

    revalidatePath("/admin/teams");
    revalidatePath(`/admin/teams/${teamId}`);

    return {
      ok: true,
      message: result.statusChanged
        ? status === "approved"
          ? `Approved "${result.teamName}".`
          : `Rejected "${result.teamName}".`
        : `Updated review note for "${result.teamName}".`,
    };
  } catch {
    return { message: "Could not save your decision. Please try again." };
  }
}

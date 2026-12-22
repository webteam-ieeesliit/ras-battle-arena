"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/form";
import { PAYMENT_ROLES, requireAdmin } from "@/lib/auth/middleware";
import { setPaymentStatus } from "@/lib/db/payments";
import { notifyTeam } from "@/lib/email/notify";
import { paymentDecisionSchema } from "./validation";

export async function setPaymentStatusAction(_state: FormState, form: FormData): Promise<FormState> {
  // Finance and owner only. An admin or editor is refused here, whatever the page showed.
  const session = await requireAdmin(PAYMENT_ROLES);

  const parsed = paymentDecisionSchema.safeParse({
    slipId: String(form.get("slipId") ?? ""),
    status: String(form.get("status") ?? ""),
    note: String(form.get("note") ?? ""),
  });
  if (!parsed.success) {
    return {
      message: "Please check the payment decision and try again.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const { slipId, status, note } = parsed.data;
  try {
    const result = await setPaymentStatus({
      slipId,
      status,
      note: note.length > 0 ? note : null,
      actorEmail: session.email,
    });
    if (!result.ok) return { message: "That payment slip could not be found." };

    // A failed email must never undo the decision; it can be sent again from /admin/emails.
    // Only the first rejection invites a replacement: the team gets one new upload.
    if (status === "rejected" && result.statusChanged && result.replacements < 1) {
      try {
        await notifyTeam(result.teamId, "payment_rejected");
      } catch {
        // Recorded in the email log by notifyTeam; nothing more to do here.
      }
    }

    revalidatePath("/admin/payments");
    revalidatePath("/admin/teams");
    return {
      ok: true,
      message:
        status === "verified"
          ? `Verified the payment of "${result.teamName}".`
          : `Rejected the payment of "${result.teamName}".`,
    };
  } catch {
    return { message: "Could not save the decision. Please try again." };
  }
}

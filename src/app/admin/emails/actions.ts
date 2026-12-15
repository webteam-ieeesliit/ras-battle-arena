"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth/middleware";
import { audit } from "@/lib/db/audit";
import { deliverEmail, type Delivery } from "@/lib/email/deliver";

const resendSchema = z.object({ emailId: z.string().uuid() });

const MESSAGES: Record<Delivery, string> = {
  sent: "Sent.",
  failed: "Sending failed again. See the error.",
  already_sent: "Already sent, so it was not sent twice.",
  outdated: "Not sent: the team's status has changed since this email was queued.",
  not_found: "That email could not be found.",
};

export async function resendEmailAction(_state: FormState, form: FormData): Promise<FormState> {
  const session = await requireAdmin("admin");

  const parsed = resendSchema.safeParse({ emailId: form.get("emailId") });
  if (!parsed.success) return { message: MESSAGES.not_found };

  try {
    const outcome = await deliverEmail(parsed.data.emailId);
    await audit(session.email, "email.resend", "email_log", parsed.data.emailId, { outcome });
    revalidatePath("/admin/emails");
    return { ok: outcome === "sent", message: MESSAGES[outcome] };
  } catch {
    return { message: "Could not resend. Please try again." };
  }
}

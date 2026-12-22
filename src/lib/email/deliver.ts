/** Sends one email_log row and records what happened. SERVER CODE ONLY. */
import { countSentLastHour, getOutgoingEmail, markFailed, markSent } from "@/lib/db/email-log";
import { issueReplacementToken } from "@/lib/db/payments";
import { hourlyLimit, LIMIT_REASON } from "./limit";
import { sendEmail } from "./send";
import { buildEmail } from "./templates";

export type Delivery = "sent" | "failed" | "already_sent" | "outdated" | "not_found";

export async function deliverEmail(id: string): Promise<Delivery> {
  const email = await getOutgoingEmail(id);
  if (!email) return "not_found";
  if (email.alreadySent) return "already_sent";
  // Never tell a team about a decision that has since been changed.
  const decisionChanged =
    (email.kind === "team_approved" && email.team_status !== "approved") ||
    (email.kind === "team_rejected" && email.team_status !== "rejected");
  if (decisionChanged || !email.contact_email) return "outdated";

  const limit = hourlyLimit();
  if ((await countSentLastHour()) >= limit) {
    await markFailed(email.id, LIMIT_REASON(limit));
    return "failed";
  }

  let paymentNote: string | null = null;
  let replaceUrl: string | undefined;
  if (email.kind === "payment_rejected") {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
    if (!siteUrl) {
      await markFailed(email.id, "NEXT_PUBLIC_SITE_URL is not set, so the upload link cannot be made.");
      return "failed";
    }
    // A fresh private link each time, so a resent email cancels the one sent before.
    const link = await issueReplacementToken(email.team_id);
    // No link when the slip is no longer rejected or its one replacement is already used.
    if (!link) return "outdated";
    paymentNote = link.note;
    replaceUrl = `${siteUrl}/register/payment/${link.token}`;
  }

  const result = await sendEmail({
    to: email.contact_email,
    // Per team and type, so the provider also drops a repeat sent at the same moment.
    idempotencyKey: `${email.team_id}/${email.kind}`,
    ...buildEmail(email.kind, {
      teamName: email.team_name,
      category: email.category_name,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
      paymentNote,
      replaceUrl,
    }),
  });

  if (result.sent) {
    await markSent(email.id, result.id);
    return "sent";
  }
  await markFailed(email.id, result.reason);
  return "failed";
}

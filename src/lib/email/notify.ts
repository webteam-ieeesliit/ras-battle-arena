/**
 * The one call other features use to email a team (SRS FR-5).
 *
 * Registration and approval code call this and never talk to the email provider.
 * The email is recorded first, so a failed send can be retried from /admin/emails.
 */
import { queueEmail } from "@/lib/db/email-log";
import { deliverEmail } from "./deliver";

export type TeamEmail = "registration_received" | "team_approved" | "team_rejected" | "payment_rejected";

export async function notifyTeam(teamId: string, kind: TeamEmail): Promise<void> {
  const id = await queueEmail(teamId, kind);
  if (id) await deliverEmail(id);
}

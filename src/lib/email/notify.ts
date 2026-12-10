/**
 * The one call other features use to email a team (SRS FR-5).
 *
 * Registration and approval code call this and never talk to the email provider.
 * Task BA-03 owns this file: until then it only records the email as queued.
 */
import { query } from "@/lib/db/client";

export type TeamEmail = "registration_received" | "team_approved" | "team_rejected";

export async function notifyTeam(teamId: string, kind: TeamEmail): Promise<void> {
  await query("insert into email_log (team_id, kind) values ($1, $2)", [teamId, kind]);
}

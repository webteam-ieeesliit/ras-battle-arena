import type { Query } from "../../../lib/db/client";
import type { ReviewDecision, TeamStatus } from "./validation";

export type ReviewTeamResult =
  | { ok: true; teamName: string; status: ReviewDecision; statusChanged: boolean }
  | {
      ok: false;
      reason: "not_found" | "duplicate_name" | "in_match" | "payment_missing" | "payment_unverified";
    };

export type AuditWriter = (
  actorEmail: string,
  action: string,
  entity: string,
  entityId: string,
  detail: Record<string, unknown>,
  q: Query
) => Promise<void>;

/**
 * A University team may be approved only after finance has verified its payment
 * slip. School teams do not pay. Set REQUIRE_VERIFIED_PAYMENT=off to switch the
 * rule off (for example if payments are checked outside the system).
 */
export const paymentCheckRequired = () => process.env.REQUIRE_VERIFIED_PAYMENT !== "off";

export async function reviewTeamInTransaction(
  q: Query,
  writeAudit: AuditWriter,
  input: {
    teamId: string;
    status: ReviewDecision;
    note: string | null;
    reviewerEmail: string;
  }
): Promise<ReviewTeamResult> {
  const [existing] = await q<{
    id: string;
    team_name: string;
    status: TeamStatus;
    form_type?: "school" | "university";
    payment_status?: string | null;
  }>(
    `select t.id, t.team_name, t.status, cat.form_type, ps.status as payment_status
       from teams t
       join categories cat on cat.id = t.category_id
       left join payment_slips ps on ps.team_id = t.id
      where t.id = $1
        for update of t`,
    [input.teamId]
  );

  if (!existing) {
    return { ok: false, reason: "not_found" };
  }

  // Enforced here, not only on the screen: the action calls this for every approval.
  // A team that is already approved can still have its note edited.
  if (
    input.status === "approved" &&
    existing.status !== "approved" &&
    existing.form_type === "university" &&
    paymentCheckRequired()
  ) {
    if (!existing.payment_status) return { ok: false, reason: "payment_missing" };
    if (existing.payment_status !== "verified") return { ok: false, reason: "payment_unverified" };
  }

  if (input.status === "rejected") {
    const inMatch = await q<{ id: string }>(
      `select id
         from matches
        where team_a_id = $1 or team_b_id = $1
        limit 1`,
      [input.teamId]
    );
    if (inMatch.length > 0) {
      return { ok: false, reason: "in_match" };
    }
  }

  const [updated] = await q<{ id: string; team_name: string; status: ReviewDecision }>(
    `update teams
        set status = $2,
            review_note = $3,
            reviewed_by = $4,
            reviewed_at = now()
      where id = $1
      returning id, team_name, status`,
    [input.teamId, input.status, input.note, input.reviewerEmail]
  );

  if (!updated) {
    return { ok: false, reason: "not_found" };
  }

  const action = input.status === "approved" ? "team.approve" : "team.reject";
  await writeAudit(
    input.reviewerEmail,
    action,
    "team",
    updated.id,
    {
      team_name: updated.team_name,
      previous_status: existing.status,
      status: input.status,
      note: input.note,
    },
    q
  );

  return {
    ok: true,
    teamName: updated.team_name,
    status: updated.status,
    statusChanged: existing.status !== updated.status,
  };
}

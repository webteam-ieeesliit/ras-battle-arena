import type { Query } from "../../../lib/db/client";
import type { ReviewDecision, TeamStatus } from "./validation";

export type ReviewTeamResult =
  | { ok: true; teamName: string; status: ReviewDecision; statusChanged: boolean }
  | { ok: false; reason: "not_found" | "duplicate_name" | "in_match" };

export type AuditWriter = (
  actorEmail: string,
  action: string,
  entity: string,
  entityId: string,
  detail: Record<string, unknown>,
  q: Query
) => Promise<void>;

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
  const [existing] = await q<{ id: string; team_name: string; status: TeamStatus }>(
    `select id, team_name, status
       from teams
      where id = $1
        for update`,
    [input.teamId]
  );

  if (!existing) {
    return { ok: false, reason: "not_found" };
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

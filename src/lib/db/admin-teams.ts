/**
 * Database queries and mutations for the admin team approval queue (BA-04, FR-7).
 * SERVER CODE ONLY.
 */
import { audit } from "@/lib/db/audit";
import { query, transaction } from "@/lib/db/client";
import { isDuplicate } from "@/lib/db/errors";
import type { ReviewDecision, TeamStatus } from "@/app/admin/teams/validation";

export type CategoryOption = {
  id: string;
  slug: string;
  name: string;
  form_type: "school" | "university";
};

export type TeamQueueItem = {
  id: string;
  team_name: string;
  status: TeamStatus;
  contact_email: string;
  school_name: string | null;
  university: string | null;
  category_slug: string;
  category_name: string;
  form_type: "school" | "university";
  member_count: number;
  created_at: Date;
  reviewed_at: Date | null;
  reviewed_by: string | null;
};

export type TeamCounts = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

export type TeamMemberRow = {
  id: string;
  full_name: string;
  age: number | null;
  student_id: string | null;
};

export type TeamDetail = {
  id: string;
  team_name: string;
  status: TeamStatus;
  contact_email: string;
  school_name: string | null;
  supervisor_name: string | null;
  supervisor_phone: string | null;
  consent_confirmed: boolean | null;
  consent_confirmed_at: Date | null;
  university: string | null;
  faculty: string | null;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  created_at: Date;
  category_slug: string;
  category_name: string;
  form_type: "school" | "university";
  members: TeamMemberRow[];
};

export type ReviewTeamResult =
  | { ok: true; teamName: string; status: ReviewDecision }
  | { ok: false; reason: "not_found" | "duplicate_name" };

export async function listCategories(): Promise<CategoryOption[]> {
  return query<CategoryOption>(
    `select id, slug, name, form_type
       from categories
      where active = true
      order by sort_order asc, name asc`
  );
}

export async function listTeams(filter: {
  categorySlug: string | null;
  status: TeamStatus | null;
}): Promise<TeamQueueItem[]> {
  return query<TeamQueueItem>(
    `select t.id,
            t.team_name,
            t.status,
            t.contact_email,
            t.school_name,
            t.university,
            cat.slug as category_slug,
            cat.name as category_name,
            cat.form_type,
            count(tm.id)::int as member_count,
            t.created_at,
            t.reviewed_at,
            t.reviewed_by
       from teams t
       join categories cat on cat.id = t.category_id
       left join team_members tm on tm.team_id = t.id
      where ($1::text is null or cat.slug = $1)
        and ($2::team_status is null or t.status = $2)
      group by t.id, cat.slug, cat.name, cat.form_type
      order by case t.status
                 when 'pending' then 0
                 when 'approved' then 1
                 else 2
               end,
               t.created_at desc`,
    [filter.categorySlug, filter.status]
  );
}

export async function getTeamCounts(categorySlug: string | null): Promise<TeamCounts> {
  const [row] = await query<TeamCounts>(
    `select count(*)::int as total,
            count(*) filter (where t.status = 'pending')::int as pending,
            count(*) filter (where t.status = 'approved')::int as approved,
            count(*) filter (where t.status = 'rejected')::int as rejected
       from teams t
       join categories cat on cat.id = t.category_id
      where ($1::text is null or cat.slug = $1)`,
    [categorySlug]
  );
  return row ?? { total: 0, pending: 0, approved: 0, rejected: 0 };
}

export async function getTeamDetail(teamId: string): Promise<TeamDetail | null> {
  const [team] = await query<Omit<TeamDetail, "members">>(
    `select t.id,
            t.team_name,
            t.status,
            t.contact_email,
            t.school_name,
            t.supervisor_name,
            t.supervisor_phone,
            t.consent_confirmed,
            t.consent_confirmed_at,
            t.university,
            t.faculty,
            t.review_note,
            t.reviewed_by,
            t.reviewed_at,
            t.created_at,
            cat.slug as category_slug,
            cat.name as category_name,
            cat.form_type
       from teams t
       join categories cat on cat.id = t.category_id
      where t.id = $1`,
    [teamId]
  );

  if (!team) return null;

  const members = await query<TeamMemberRow>(
    `select id, full_name, age, student_id
       from team_members
      where team_id = $1
      order by created_at asc, full_name asc`,
    [teamId]
  );

  return { ...team, members };
}

export async function reviewTeam(input: {
  teamId: string;
  status: ReviewDecision;
  note: string | null;
  reviewerEmail: string;
}): Promise<ReviewTeamResult> {
  try {
    return await transaction(async (q) => {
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
        return { ok: false, reason: "not_found" } as const;
      }

      const action = input.status === "approved" ? "team.approve" : "team.reject";
      await audit(
        input.reviewerEmail,
        action,
        "team",
        updated.id,
        {
          team_name: updated.team_name,
          status: input.status,
          note: input.note,
        },
        q
      );

      return { ok: true, teamName: updated.team_name, status: updated.status } as const;
    });
  } catch (error) {
    if (isDuplicate(error, "teams_name_unique_per_category")) {
      return { ok: false, reason: "duplicate_name" };
    }
    throw error;
  }
}

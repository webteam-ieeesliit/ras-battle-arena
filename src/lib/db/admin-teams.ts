/**
 * Database queries and mutations for the admin team approval queue (BA-04, FR-7).
 * SERVER CODE ONLY.
 */
import { audit } from "@/lib/db/audit";
import { query, transaction } from "@/lib/db/client";
import { isDuplicate } from "@/lib/db/errors";
import { reviewTeamInTransaction, type ReviewTeamResult } from "@/app/admin/teams/review";
import type { ReviewDecision, TeamStatus } from "@/app/admin/teams/validation";

export type { ReviewTeamResult };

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
  /** Null when the team has no slip (School teams do not pay). The status only, never the picture. */
  payment_status: "pending" | "verified" | "rejected" | null;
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
  phone: string | null;
  email: string | null;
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
  supervisor_email: string | null;
  consent_confirmed: boolean | null;
  consent_confirmed_at: Date | null;
  university: string | null;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  created_at: Date;
  category_slug: string;
  category_name: string;
  form_type: "school" | "university";
  payment_status: "pending" | "verified" | "rejected" | null;
  members: TeamMemberRow[];
};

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
            t.reviewed_by,
            ps.status as payment_status
       from teams t
       join categories cat on cat.id = t.category_id
       left join team_members tm on tm.team_id = t.id
       left join payment_slips ps on ps.team_id = t.id
      where ($1::text is null or cat.slug = $1)
        and ($2::team_status is null or t.status = $2)
      group by t.id, cat.slug, cat.name, cat.form_type, ps.status
      order by t.created_at desc, t.id desc`,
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
            t.supervisor_email,
            t.consent_confirmed,
            t.consent_confirmed_at,
            t.university,
            t.review_note,
            t.reviewed_by,
            t.reviewed_at,
            t.created_at,
            cat.slug as category_slug,
            cat.name as category_name,
            cat.form_type,
            ps.status as payment_status
       from teams t
       join categories cat on cat.id = t.category_id
       left join payment_slips ps on ps.team_id = t.id
      where t.id = $1`,
    [teamId]
  );

  if (!team) return null;

  const members = await query<TeamMemberRow>(
    `select id, full_name, phone, email, age, student_id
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
    return await transaction((q) => reviewTeamInTransaction(q, audit, input));
  } catch (error) {
    if (isDuplicate(error, "teams_name_unique_per_category")) {
      return { ok: false, reason: "duplicate_name" };
    }
    throw error;
  }
}

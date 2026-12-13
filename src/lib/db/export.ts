/**
 * Database queries for registration CSV export (BA-05, FR-7).
 * SERVER CODE ONLY.
 */
import { query } from "@/lib/db/client";

export type ExportStatus = "pending" | "approved" | "rejected";

export type ExportCategoryOption = {
  id: string;
  slug: string;
  name: string;
  form_type: "school" | "university";
};

export type ExportMember = {
  full_name: string;
  age: number | null;
  student_id: string | null;
};

export type ExportTeamRow = {
  id: string;
  team_name: string;
  category_name: string;
  category_slug: string;
  form_type: "school" | "university";
  status: ExportStatus;
  contact_email: string;
  school_name: string | null;
  supervisor_name: string | null;
  supervisor_phone: string | null;
  consent_confirmed: boolean | null;
  university: string | null;
  faculty: string | null;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  created_at: Date;
  members: ExportMember[];
};

export type ExportSummary = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

export async function listExportCategories(): Promise<ExportCategoryOption[]> {
  return query<ExportCategoryOption>(
    `select id, slug, name, form_type
       from categories
      where active = true
      order by sort_order asc, name asc`
  );
}

export async function getExportSummary(): Promise<ExportSummary> {
  const [row] = await query<ExportSummary>(
    `select count(*)::int as total,
            count(*) filter (where status = 'pending')::int as pending,
            count(*) filter (where status = 'approved')::int as approved,
            count(*) filter (where status = 'rejected')::int as rejected
       from teams`
  );
  return row ?? { total: 0, pending: 0, approved: 0, rejected: 0 };
}

export async function getExportTeams(filter: {
  categorySlug: string | null;
  status: ExportStatus | null;
}): Promise<ExportTeamRow[]> {
  return query<ExportTeamRow>(
    `select t.id,
            t.team_name,
            cat.name as category_name,
            cat.slug as category_slug,
            cat.form_type,
            t.status,
            t.contact_email,
            t.school_name,
            t.supervisor_name,
            t.supervisor_phone,
            t.consent_confirmed,
            t.university,
            t.faculty,
            t.review_note,
            t.reviewed_by,
            t.reviewed_at,
            t.created_at,
            coalesce(
              json_agg(
                json_build_object(
                  'full_name', tm.full_name,
                  'age', tm.age,
                  'student_id', tm.student_id
                )
                order by tm.created_at asc, tm.full_name asc
              ) filter (where tm.id is not null),
              '[]'::json
            ) as members
       from teams t
       join categories cat on cat.id = t.category_id
       left join team_members tm on tm.team_id = t.id
      where ($1::text is null or cat.slug = $1)
        and ($2::team_status is null or t.status = $2)
      group by t.id, cat.name, cat.slug, cat.form_type, cat.sort_order
      order by cat.sort_order asc, t.created_at asc`,
    [filter.categorySlug, filter.status]
  );
}

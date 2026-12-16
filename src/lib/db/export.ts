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

export type ExportMemberRow = {
  team_id: string;
  team_name: string;
  category_name: string;
  category_slug: string;
  form_type: "school" | "university";
  status: ExportStatus;
  contact_email: string;
  school_name: string | null;
  supervisor_name: string | null;
  supervisor_phone: string | null;
  supervisor_email: string | null;
  consent_confirmed: boolean | null;
  university: string | null;
  member_name: string | null;
  member_phone: string | null;
  member_email: string | null;
  member_age: number | null;
  member_student_id: string | null;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  created_at: Date;
};

export type ExportCountBucket = {
  category_slug: string;
  status: ExportStatus;
  count: number;
};

export async function listExportCategories(): Promise<ExportCategoryOption[]> {
  return query<ExportCategoryOption>(
    `select id, slug, name, form_type
       from categories
      where active = true
      order by sort_order asc, name asc`
  );
}

export async function getExportCountBuckets(): Promise<ExportCountBucket[]> {
  return query<ExportCountBucket>(
    `select cat.slug as category_slug,
            t.status,
            count(*)::int as count
       from teams t
       join categories cat on cat.id = t.category_id
      group by cat.slug, t.status`
  );
}

/**
 * Returns one row per team member, repeating the team's details on each row.
 * Teams with no members still appear once with null member columns.
 */
export async function getExportMemberRows(filter: {
  categorySlug: string | null;
  status: ExportStatus | null;
}): Promise<ExportMemberRow[]> {
  return query<ExportMemberRow>(
    `select t.id as team_id,
            t.team_name,
            cat.name as category_name,
            cat.slug as category_slug,
            cat.form_type,
            t.status,
            t.contact_email,
            t.school_name,
            t.supervisor_name,
            t.supervisor_phone,
            t.supervisor_email,
            t.consent_confirmed,
            t.university,
            tm.full_name as member_name,
            tm.phone as member_phone,
            tm.email as member_email,
            tm.age as member_age,
            tm.student_id as member_student_id,
            t.review_note,
            t.reviewed_by,
            t.reviewed_at,
            t.created_at
       from teams t
       join categories cat on cat.id = t.category_id
       left join team_members tm on tm.team_id = t.id
      where ($1::text is null or cat.slug = $1)
        and ($2::team_status is null or t.status = $2)
      order by cat.sort_order asc,
               t.created_at asc,
               t.id asc,
               tm.created_at asc,
               tm.full_name asc`,
    [filter.categorySlug, filter.status]
  );
}

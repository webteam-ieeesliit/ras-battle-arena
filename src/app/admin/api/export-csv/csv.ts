import { z } from "zod";
import type { ExportMember, ExportTeamRow } from "@/lib/db/export";

export const EXPORT_STATUSES = ["pending", "approved", "rejected"] as const;

export const exportFilterSchema = z.object({
  category: z
    .string()
    .trim()
    .max(64)
    .refine((v) => v === "" || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v), "Invalid category filter.")
    .transform((v) => (v === "" ? null : v)),
  status: z
    .string()
    .trim()
    .max(20)
    .refine(
      (v) => v === "" || (EXPORT_STATUSES as readonly string[]).includes(v),
      "Invalid status filter."
    )
    .transform((v) => (v === "" ? null : (v as (typeof EXPORT_STATUSES)[number]))),
});

/**
 * Neutralize spreadsheet formula injection (Rule R6) and quote per RFC 4180.
 * Cells starting with =, +, -, @ (or leading tab/CR/whitespace followed by one)
 * are prefixed with a single quote so Excel / Sheets treat them as plain text.
 */
export function escapeCsvCell(value: string | number | boolean | Date | null | undefined): string {
  if (value === null || value === undefined) return "";

  let text = value instanceof Date ? value.toISOString() : String(value);

  // Guard against formula triggers at start of cell (including after leading tabs/spaces/CR).
  if (/^[\t\r ]*[=+\-@]/.test(text) || /^[\t\r]/.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

export function formatMembersList(members: ExportMember[]): string {
  return members
    .map((m) => {
      const parts = [m.full_name];
      if (m.age !== null && m.age !== undefined) parts.push(`age ${m.age}`);
      if (m.student_id) parts.push(m.student_id);
      return parts.join(" | ");
    })
    .join("; ");
}

export const CSV_HEADERS = [
  "Team Name",
  "Category",
  "Status",
  "Contact Email",
  "School",
  "Supervisor Name",
  "Supervisor Phone",
  "Under-18 Consent",
  "University",
  "Faculty",
  "Member Count",
  "Members",
  "Registered At",
  "Reviewed By",
  "Reviewed At",
  "Review Note",
] as const;

export function buildRegistrationsCsv(rows: ExportTeamRow[]): string {
  const lines: string[] = [CSV_HEADERS.map((h) => escapeCsvCell(h)).join(",")];

  for (const row of rows) {
    const members = Array.isArray(row.members) ? row.members : [];
    const values = [
      row.team_name,
      row.category_name,
      row.status,
      row.contact_email,
      row.school_name,
      row.supervisor_name,
      row.supervisor_phone,
      row.consent_confirmed === null ? "" : row.consent_confirmed ? "Yes" : "No",
      row.university,
      row.faculty,
      members.length,
      formatMembersList(members),
      row.created_at ? new Date(row.created_at) : null,
      row.reviewed_by,
      row.reviewed_at ? new Date(row.reviewed_at) : null,
      row.review_note,
    ];
    lines.push(values.map((v) => escapeCsvCell(v)).join(","));
  }

  // UTF-8 BOM helps Excel open non-ASCII names cleanly.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function buildExportFilename(
  category: string | null,
  status: string | null,
  now: Date = new Date()
): string {
  const date = now.toISOString().slice(0, 10);
  const parts = ["battle-arena-registrations"];
  if (category) parts.push(category);
  if (status) parts.push(status);
  parts.push(date);
  return `${parts.join("-")}.csv`;
}

import { z } from "zod";
import type { ExportMemberRow } from "@/lib/db/export";

export const EXPORT_STATUSES = ["pending", "approved", "rejected"] as const;
export const SRI_LANKA_TIME_ZONE = "Asia/Colombo";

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

const datePartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: SRI_LANKA_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function getSriLankaParts(date: Date): Record<string, string> {
  const parts: Record<string, string> = {};
  for (const part of datePartsFormatter.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  return parts;
}

/** Format a Date as YYYY-MM-DD in Sri Lanka time (Asia/Colombo, UTC+05:30). */
export function formatSriLankaDate(date: Date): string {
  const p = getSriLankaParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Format a Date as YYYY-MM-DD HH:mm:ss in Sri Lanka time (Asia/Colombo, UTC+05:30). */
export function formatSriLankaDateTime(date: Date): string {
  const p = getSriLankaParts(date);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/**
 * Neutralize spreadsheet formula injection (Rule R6) and quote EVERY cell per RFC 4180.
 * Cells starting with =, +, -, @ (or leading tab/CR/spaces followed by one)
 * are prefixed with a single quote so Excel / Sheets treat them as plain text.
 */
export function escapeCsvCell(value: string | number | boolean | Date | null | undefined): string {
  if (value === null || value === undefined) return '""';

  let text = value instanceof Date ? formatSriLankaDateTime(value) : String(value);

  if (/^[\t\r ]*[=+\-@]/.test(text) || /^[\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * Format phone numbers so Excel and Google Sheets open them as text verbatim
 * (preserving leading zeros like 0700000000 and preventing 7E+08 scientific notation).
 * Only wraps validated phone-character strings in ="..."; any unexpected text falls
 * back to escapeCsvCell so untrusted input can never become an executable formula.
 */
export function formatPhoneCsvCell(phone: string | null | undefined): string {
  if (phone === null || phone === undefined) return '""';
  const trimmed = phone.trim();
  if (trimmed === "") return '""';

  if (/^[0-9+\-().\s]+$/.test(trimmed)) {
    return `"=""${trimmed}"""`;
  }

  return escapeCsvCell(phone);
}

export const CSV_HEADERS = [
  "Team Name",
  "Category",
  "Status",
  "Contact Email",
  "School",
  "Supervisor Name",
  "Supervisor Phone",
  "Supervisor Email",
  "Under-18 Consent",
  "University",
  "Member Name",
  "Member Phone",
  "Member Email",
  "Member Age",
  "Student ID",
  "Registered At (SLST)",
  "Reviewed By",
  "Reviewed At (SLST)",
  "Review Note",
] as const;

export function buildRegistrationsCsv(rows: ExportMemberRow[]): string {
  const lines: string[] = [CSV_HEADERS.map((h) => escapeCsvCell(h)).join(",")];

  for (const row of rows) {
    const cells = [
      escapeCsvCell(row.team_name),
      escapeCsvCell(row.category_name),
      escapeCsvCell(row.status),
      escapeCsvCell(row.contact_email),
      escapeCsvCell(row.school_name),
      escapeCsvCell(row.supervisor_name),
      formatPhoneCsvCell(row.supervisor_phone),
      escapeCsvCell(row.supervisor_email),
      escapeCsvCell(
        row.consent_confirmed === null ? "" : row.consent_confirmed ? "Yes" : "No"
      ),
      escapeCsvCell(row.university),
      escapeCsvCell(row.member_name),
      formatPhoneCsvCell(row.member_phone),
      escapeCsvCell(row.member_email),
      escapeCsvCell(row.member_age),
      escapeCsvCell(row.member_student_id),
      escapeCsvCell(row.created_at ? new Date(row.created_at) : null),
      escapeCsvCell(row.reviewed_by),
      escapeCsvCell(row.reviewed_at ? new Date(row.reviewed_at) : null),
      escapeCsvCell(row.review_note),
    ];
    lines.push(cells.join(","));
  }

  // UTF-8 BOM helps Excel open non-ASCII names cleanly.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function buildExportFilename(
  category: string | null,
  status: string | null,
  now: Date = new Date()
): string {
  const date = formatSriLankaDate(now);
  const parts = ["battle-arena-registrations"];
  if (category) parts.push(category);
  if (status) parts.push(status);
  parts.push(date);
  return `${parts.join("-")}.csv`;
}

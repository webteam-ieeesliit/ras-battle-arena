import { describe, expect, it } from "vitest";
import {
  buildExportFilename,
  buildRegistrationsCsv,
  escapeCsvCell,
  exportFilterSchema,
  formatPhoneCsvCell,
  formatSriLankaDate,
  formatSriLankaDateTime,
} from "../src/app/admin/api/export-csv/csv";
import type { ExportMemberRow } from "../src/lib/db/export";

describe("CSV export escaping, per-member rows, phone text, and SLST dates (BA-05)", () => {
  it("quotes every cell and neutralizes formula triggers (=, +, -, @)", () => {
    expect(escapeCsvCell("Plain Team")).toBe('"Plain Team"');
    expect(escapeCsvCell(null)).toBe('""');
    expect(escapeCsvCell(undefined)).toBe('""');
    expect(escapeCsvCell('Alpha, "Beta"')).toBe('"Alpha, ""Beta"""');
    expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');

    expect(escapeCsvCell("=SUM(A1:A10)")).toBe('"\'=SUM(A1:A10)"');
    expect(escapeCsvCell("+cmd|' /C calc'!A0")).toBe('"\'+cmd|\' /C calc\'!A0"');
    expect(escapeCsvCell("-2+3")).toBe('"\'-2+3"');
    expect(escapeCsvCell("@SUM(1+1)")).toBe('"\'@SUM(1+1)"');
    expect(escapeCsvCell('  =HYPERLINK("https://evil.example")')).toBe(
      '"\'  =HYPERLINK(""https://evil.example"")"'
    );
    expect(escapeCsvCell("\t=1+1")).toBe('"\'\t=1+1"');
  });

  it("formats phone numbers as Excel text preserving leading zeros (fix #2)", () => {
    expect(formatPhoneCsvCell("0700000000")).toBe('"=""0700000000"""');
    expect(formatPhoneCsvCell("+94 77 123 4567")).toBe('"=""+94 77 123 4567"""');
    expect(formatPhoneCsvCell("071-1234567")).toBe('"=""071-1234567"""');
    expect(formatPhoneCsvCell(null)).toBe('""');
    expect(formatPhoneCsvCell("   ")).toBe('""');
    // Untrusted formula injection in phone column is neutralized rather than wrapped in ="..."
    expect(formatPhoneCsvCell("=CMD|' /C calc'!A0")).toBe('"\'=CMD|\' /C calc\'!A0"');
  });

  it("outputs one row per member with team details repeated on each row (fix #1)", () => {
    const baseTeam = {
      team_id: "11111111-2222-4333-8444-555555555555",
      team_name: "Iron Wolves",
      category_name: "School",
      category_slug: "school",
      form_type: "school" as const,
      status: "approved" as const,
      contact_email: "coach@school.lk",
      school_name: "Royal, College",
      supervisor_name: "A. Perera",
      supervisor_phone: "0700000000",
      supervisor_email: "teacher@school.lk",
      consent_confirmed: true,
      university: null,
      review_note: 'Verified "OK"',
      reviewed_by: "admin@example.com",
      reviewed_at: new Date("2026-12-13T05:00:00.000Z"),
      created_at: new Date("2026-12-12T19:00:00.000Z"), // 2026-12-13 00:30:00 SLST
    };

    const rows: ExportMemberRow[] = [
      { ...baseTeam, member_name: "Nimal Perera", member_phone: "0711111111", member_email: "nimal@school.lk", member_age: 16, member_student_id: null },
      { ...baseTeam, member_name: "Kasun Silva", member_phone: "0722222222", member_email: "kasun@school.lk", member_age: 17, member_student_id: null },
    ];

    const csv = buildRegistrationsCsv(rows);
    const lines = csv.replace(/^\uFEFF/, "").trimEnd().split("\r\n");

    expect(lines).toHaveLength(3); // 1 header + 2 member rows
    expect(lines[0]).toContain('"Team Name","Category","Status"');
    expect(lines[0]).toContain('"Member Name","Member Phone","Member Email","Member Age","Student ID"');

    // Both member rows carry the team details, Excel-safe phone text, and SLST timestamps
    expect(lines[1]).toContain('"Iron Wolves","School","approved","coach@school.lk"');
    expect(lines[1]).toContain('"=""0700000000"""');
    expect(lines[1]).toContain('"Nimal Perera","=""0711111111""","nimal@school.lk","16",""');
    expect(lines[1]).toContain('"2026-12-13 00:30:00"');
    expect(lines[1]).toContain('"2026-12-13 10:30:00"');

    expect(lines[2]).toContain('"Iron Wolves","School","approved","coach@school.lk"');
    expect(lines[2]).toContain('"Kasun Silva","=""0722222222""","kasun@school.lk","17",""');
  });

  it("formats dates and filenames in Sri Lanka time (UTC+05:30, fix #6)", () => {
    // 2026-12-12 20:15:30 UTC is already 2026-12-13 01:45:30 in Asia/Colombo
    const lateUtc = new Date("2026-12-12T20:15:30.000Z");
    expect(formatSriLankaDate(lateUtc)).toBe("2026-12-13");
    expect(formatSriLankaDateTime(lateUtc)).toBe("2026-12-13 01:45:30");
    expect(buildExportFilename(null, null, lateUtc)).toBe(
      "battle-arena-registrations-2026-12-13.csv"
    );
    expect(buildExportFilename("school", "approved", lateUtc)).toBe(
      "battle-arena-registrations-school-approved-2026-12-13.csv"
    );
  });

  it("validates export query parameters", () => {
    expect(exportFilterSchema.safeParse({ category: "", status: "" })).toEqual({
      success: true,
      data: { category: null, status: null },
    });
    expect(exportFilterSchema.safeParse({ category: "school", status: "approved" })).toEqual({
      success: true,
      data: { category: "school", status: "approved" },
    });
    expect(exportFilterSchema.safeParse({ category: "bad slug!", status: "" }).success).toBe(
      false
    );
    expect(exportFilterSchema.safeParse({ category: "", status: "invalid" }).success).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import {
  buildExportFilename,
  buildRegistrationsCsv,
  escapeCsvCell,
  exportFilterSchema,
  formatMembersList,
} from "../src/app/admin/api/export-csv/csv";
import type { ExportTeamRow } from "../src/lib/db/export";

describe("CSV export escaping and formula protection (BA-05)", () => {
  it("neutralizes cells starting with =, +, -, @ (spreadsheet formula injection)", () => {
    expect(escapeCsvCell("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(escapeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(escapeCsvCell("-2+3")).toBe("'-2+3");
    expect(escapeCsvCell("@SUM(1+1)")).toBe("'@SUM(1+1)");
    expect(escapeCsvCell("  =HYPERLINK(\"https://evil.example\")")).toBe(
      "\"'  =HYPERLINK(\"\"https://evil.example\"\")\""
    );
    expect(escapeCsvCell("\t=1+1")).toBe("'\t=1+1");
  });

  it("quotes cells containing commas, quotes, or newlines per RFC 4180", () => {
    expect(escapeCsvCell('Alpha, "Beta"')).toBe('"Alpha, ""Beta"""');
    expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
    expect(escapeCsvCell("Plain Team")).toBe("Plain Team");
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
  });

  it("formats member rosters cleanly for school and university teams", () => {
    expect(
      formatMembersList([
        { full_name: "Nimal Perera", age: 16, student_id: null },
        { full_name: "Kasun Silva", age: 21, student_id: "IT21000001" },
      ])
    ).toBe("Nimal Perera | age 16; Kasun Silva | age 21 | IT21000001");
  });

  it("builds a complete CSV with UTF-8 BOM, headers, and escaped rows", () => {
    const sampleRow: ExportTeamRow = {
      id: "11111111-2222-4333-8444-555555555555",
      team_name: "=Evil Bot",
      category_name: "School",
      category_slug: "school",
      form_type: "school",
      status: "approved",
      contact_email: "coach@school.lk",
      school_name: "Royal, College",
      supervisor_name: "A. Perera",
      supervisor_phone: "+94771234567",
      consent_confirmed: true,
      university: null,
      faculty: null,
      review_note: 'Verified "OK"',
      reviewed_by: "admin@example.com",
      reviewed_at: new Date("2026-12-13T05:00:00.000Z"),
      created_at: new Date("2026-12-12T10:00:00.000Z"),
      members: [{ full_name: "Nimal", age: 16, student_id: null }],
    };

    const csv = buildRegistrationsCsv([sampleRow]);
    expect(csv.startsWith("\uFEFFTeam Name,Category,Status,")).toBe(true);
    expect(csv).toContain("'=Evil Bot,School,approved,coach@school.lk,\"Royal, College\"");
    expect(csv).toContain("'+94771234567,Yes");
    expect(csv).toContain('"Verified ""OK"""');
  });

  it("builds clean download filenames", () => {
    const date = new Date("2026-12-13T10:00:00.000Z");
    expect(buildExportFilename(null, null, date)).toBe(
      "battle-arena-registrations-2026-12-13.csv"
    );
    expect(buildExportFilename("school", "approved", date)).toBe(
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

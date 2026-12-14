import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/middleware";
import { audit } from "@/lib/db/audit";
import { getExportMemberRows } from "@/lib/db/export";
import { buildExportFilename, buildRegistrationsCsv, exportFilterSchema } from "./csv";

export const dynamic = "force-dynamic";

/** Registration export (SRS FR-7). Admin only — contains personal data. */
export async function GET(request: NextRequest) {
  let session;
  try {
    session = await requireAdmin("admin");
  } catch {
    return NextResponse.json(
      { error: "Not authorised." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const parsed = exportFilterSchema.safeParse({
    category: request.nextUrl.searchParams.get("category") ?? "",
    status: request.nextUrl.searchParams.get("status") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid export filter." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { category, status } = parsed.data;

  try {
    const rows = await getExportMemberRows({ categorySlug: category, status });
    const teamCount = new Set(rows.map((r) => r.team_id)).size;
    const csv = buildRegistrationsCsv(rows);
    const filename = buildExportFilename(category, status);

    await audit(session.email, "registrations.export", "teams", undefined, {
      category: category ?? "all",
      status: status ?? "all",
      team_count: teamCount,
      row_count: rows.length,
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        Pragma: "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not export registrations. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

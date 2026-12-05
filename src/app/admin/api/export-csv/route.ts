import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/middleware";

/** Registration export (SRS FR-7). Admin only — this is personal data. */
export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }
  // TODO: stream approved registrations as text/csv once the DB is connected.
  return NextResponse.json({ error: "Not implemented." }, { status: 501 });
}

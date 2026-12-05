import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/middleware";

/** Approve, reject and list teams (SRS FR-7). Admin only. */

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }
  // TODO: return teams, filterable by category and status.
  return NextResponse.json({ error: "Not implemented." }, { status: 501 });
}

export async function PATCH() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }
  // TODO: set a team's status to approved or rejected.
  return NextResponse.json({ error: "Not implemented." }, { status: 501 });
}

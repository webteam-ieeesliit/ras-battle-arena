import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/middleware";

/** Record and publish match results (SRS FR-9). Admin only. */
export async function POST() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }
  // TODO: write the match result, then flip `published` to reveal it publicly.
  return NextResponse.json({ error: "Not implemented." }, { status: 501 });
}

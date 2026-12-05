import { NextResponse } from "next/server";
import {
  registrationSchema,
  registrationIsOpen,
} from "@/lib/validation/registration";

/**
 * POST /register/api — Mini Battle entry (SRS FR-2 … FR-6).
 *
 * Validation and the closing date are enforced here today. Persistence and the
 * confirmation email are stubbed until the database and mail provider exist,
 * so the route reports 501 rather than silently dropping an entry.
 */
export async function POST(request: Request) {
  if (!registrationIsOpen()) {
    return NextResponse.json(
      { error: "Registration is closed." },
      { status: 403 }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = registrationSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten() },
      { status: 422 }
    );
  }

  // TODO: insert the team (rejecting duplicate names per category, FR-5),
  // then send the confirmation email via lib/email/send-confirmation.
  return NextResponse.json(
    { error: "Registration storage is not wired up yet." },
    { status: 501 }
  );
}

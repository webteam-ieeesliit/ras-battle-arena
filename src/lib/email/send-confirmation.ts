import type { Registration } from "@/lib/validation/registration";

/**
 * Registration confirmation email (SRS FR-5).
 * No provider is wired up yet, so this logs and reports that it did not send
 * rather than pretending the mail went out.
 */

export type SendResult = { sent: boolean; reason?: string };

export async function sendConfirmation(entry: Registration): Promise<SendResult> {
  const apiKey = process.env.EMAIL_API_KEY;
  if (!apiKey) {
    console.warn(
      `[email] EMAIL_API_KEY missing — no confirmation sent to ${entry.contactEmail}`
    );
    return { sent: false, reason: "EMAIL_API_KEY not configured" };
  }

  // TODO: call the transactional email provider once one is chosen.
  return { sent: false, reason: "Email provider not implemented" };
}

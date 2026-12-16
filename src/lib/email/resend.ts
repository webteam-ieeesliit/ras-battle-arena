/** The only place that talks to the email provider (Resend, over plain HTTPS). SERVER CODE ONLY. */
import { EVENT } from "../content";

export type SendResult = { sent: true; id: string } | { sent: false; reason: string };

type Message = { to: string; subject: string; html: string; text: string; idempotencyKey: string };

const TIMEOUT_MS = 8000;

export async function sendEmail({ idempotencyKey, to, ...content }: Message): Promise<SendResult> {
  const apiKey = process.env.EMAIL_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return { sent: false, reason: "Email is not set up: EMAIL_API_KEY or EMAIL_FROM is missing." };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from, to: [to], reply_to: [...EVENT.emails], ...content }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
    if (response.ok && body?.id) return { sent: true, id: body.id };
    return { sent: false, reason: `Resend ${response.status}: ${body?.message ?? "no details"}`.slice(0, 200) };
  } catch {
    return { sent: false, reason: "Could not reach the email service." };
  }
}

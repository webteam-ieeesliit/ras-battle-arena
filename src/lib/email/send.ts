/**
 * The one function that sends a team email. SERVER CODE ONLY.
 *
 * EMAIL_PROVIDER=gmail sends through the Gmail API with a send-only login
 * (./gmail.ts). Anything else uses Resend (./resend.ts), which needs a verified
 * domain. Callers never know which one is behind this.
 */
import { sendWithGmail } from "./gmail";
import { sendWithResend } from "./resend";
import type { Message, SendResult } from "./types";

export type { Message, SendResult } from "./types";

export function sendEmail(message: Message): Promise<SendResult> {
  return process.env.EMAIL_PROVIDER === "gmail" ? sendWithGmail(message) : sendWithResend(message);
}

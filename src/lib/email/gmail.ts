/**
 * Sends through the Gmail API with a send-only login. SERVER CODE ONLY.
 *
 * Why this and not the mailbox password: the login stored here (an OAuth refresh
 * token) is limited to the single permission "send email". It cannot read the
 * inbox, list contacts or change the account, and the account owner can cancel it
 * at any time from their Google account. A leaked app password would give all of
 * that away. No password is stored anywhere in this project.
 *
 * Uses plain fetch, so there is no package to keep up to date. Chosen in ./send.ts.
 */
import { randomUUID } from "node:crypto";
import { EVENT } from "../content";
import type { Message, SendResult } from "./types";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
const TIMEOUT_MS = 8000;

/** Kept in memory only, until a minute before it expires. */
let cached: { token: string; expiresAt: number } | null = null;

/** One plain address. No names, quotes, commas or brackets: a recipient can never add a second one. */
const ADDRESS = /^[^\s@<>",;:\\()[\]]+@[^\s@<>",;:\\()[\]]+\.[^\s@<>",;:\\()[\]]+$/;

const ascii = /^[\x20-\x7e]*$/;
const base64 = (value: string) => Buffer.from(value, "utf8").toString("base64");
const wrap76 = (value: string) => value.match(/.{1,76}/g)?.join("\r\n") ?? "";

/** A header value must be one line. A line break here is how header injection works. */
function oneLine(value: string): string {
  if (/[\r\n\0]/.test(value)) throw new Error("Line break in an email header");
  return value;
}

const headerText = (value: string) =>
  ascii.test(oneLine(value)) ? value : `=?UTF-8?B?${base64(value)}?=`;

/** "Battle Arena <me@gmail.com>" or "me@gmail.com" into a safe header and the bare address. */
export function parseSender(from: string): { header: string; address: string } | null {
  const match = /^\s*(?:(.*?)\s*<([^<>]+)>|([^<>\s]+))\s*$/.exec(from);
  const address = (match?.[2] ?? match?.[3] ?? "").trim();
  if (!match || !ADDRESS.test(address)) return null;
  const name = oneLine((match[1] ?? "").replace(/^"|"$/g, "").trim());
  // A plain name stays readable; anything with punctuation is encoded so it cannot break the header.
  const shown = /^[A-Za-z0-9 ._-]+$/.test(name) ? name : `=?UTF-8?B?${base64(name)}?=`;
  return { address, header: name ? `${shown} <${address}>` : address };
}

/** The finished message in the form Gmail expects, before it is encoded for transport. */
export function buildRawMessage(
  { to, subject, html, text }: Pick<Message, "to" | "subject" | "html" | "text">,
  from: { header: string },
  replyTo: readonly string[],
  boundary = `battle-arena-${randomUUID()}`
): string {
  if (!ADDRESS.test(to)) throw new Error("Not a plain email address");
  const replies = replyTo.filter((address) => ADDRESS.test(address));
  const part = (type: string, body: string) =>
    [`--${boundary}`, `Content-Type: ${type}; charset=UTF-8`, "Content-Transfer-Encoding: base64", "", wrap76(base64(body))].join("\r\n");

  return [
    `From: ${from.header}`,
    `To: ${to}`,
    ...(replies.length ? [`Reply-To: ${replies.join(", ")}`] : []),
    `Subject: ${headerText(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    part("text/plain", text),
    part("text/html", html),
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

type Settings = { clientId: string; clientSecret: string; refreshToken: string; from: string };

function readSettings(): Settings | { missing: string[] } {
  const env = {
    GMAIL_CLIENT_ID: process.env.GMAIL_CLIENT_ID,
    GMAIL_CLIENT_SECRET: process.env.GMAIL_CLIENT_SECRET,
    GMAIL_REFRESH_TOKEN: process.env.GMAIL_REFRESH_TOKEN,
    EMAIL_FROM: process.env.EMAIL_FROM,
  };
  const missing = Object.entries(env).filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) return { missing };
  return {
    clientId: env.GMAIL_CLIENT_ID!,
    clientSecret: env.GMAIL_CLIENT_SECRET!,
    refreshToken: env.GMAIL_REFRESH_TOKEN!,
    from: env.EMAIL_FROM!,
  };
}

type TokenResult = { ok: true; token: string } | { ok: false; reason: string };

async function accessToken(settings: Settings): Promise<TokenResult> {
  if (cached && cached.expiresAt > Date.now()) return { ok: true, token: cached.token };

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: settings.clientId,
      client_secret: settings.clientSecret,
      refresh_token: settings.refreshToken,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => null)) as
    | { access_token?: string; expires_in?: number; error?: string }
    | null;

  if (response.ok && body?.access_token) {
    cached = { token: body.access_token, expiresAt: Date.now() + Math.max(0, (body.expires_in ?? 3600) - 60) * 1000 };
    return { ok: true, token: body.access_token };
  }
  const reason =
    body?.error === "invalid_grant"
      ? "Gmail login was cancelled or expired. Connect the account again."
      : `Gmail login failed (${body?.error ?? response.status}).`;
  return { ok: false, reason };
}

export async function sendWithGmail(message: Message): Promise<SendResult> {
  const settings = readSettings();
  if ("missing" in settings) {
    return { sent: false, reason: `Email is not set up: ${settings.missing.join(", ")} missing.` };
  }
  const sender = parseSender(settings.from);
  if (!sender) return { sent: false, reason: "Email is not set up: EMAIL_FROM is not a valid sender." };

  let raw: string;
  try {
    raw = Buffer.from(buildRawMessage(message, sender, EVENT.emails), "utf8").toString("base64url");
  } catch {
    return { sent: false, reason: "The recipient address is not valid." };
  }

  try {
    // One retry covers a token that expired a moment before it was used.
    for (const attempt of [1, 2]) {
      const token = await accessToken(settings);
      if (!token.ok) return { sent: false, reason: token.reason };

      const response = await fetch(SEND_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${token.token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ raw }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.status === 401 && attempt === 1) {
        cached = null;
        continue;
      }
      const body = (await response.json().catch(() => null)) as
        | { id?: string; error?: { message?: string } }
        | null;
      if (response.ok && body?.id) return { sent: true, id: body.id };
      return { sent: false, reason: `Gmail ${response.status}: ${body?.error?.message ?? "no details"}`.slice(0, 200) };
    }
    return { sent: false, reason: "Gmail refused the login." };
  } catch {
    return { sent: false, reason: "Could not reach the email service." };
  }
}

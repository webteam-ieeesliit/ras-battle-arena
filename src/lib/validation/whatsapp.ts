/**
 * Validates the participants' WhatsApp group invite URL (BA-24, FR-2).
 *
 * Read from process.env.WHATSAPP_GROUP_URL on the server only — never put the
 * real link in code, tests, logs, page HTML, or a NEXT_PUBLIC_ variable.
 */
const MAX_URL_LENGTH = 256;
const INVITE_PATH = /^\/[A-Za-z0-9_-]{8,128}\/?$/;

export function parseWhatsAppGroupUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_URL_LENGTH) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;
  if (parsed.hostname !== "chat.whatsapp.com") return null;
  if (parsed.username !== "" || parsed.password !== "" || parsed.port !== "") return null;
  if (parsed.hash !== "") return null;
  if (!INVITE_PATH.test(parsed.pathname)) return null;

  return parsed.toString();
}

/** Server-only lookup; returns null silently if unset or invalid. */
export function getWhatsAppGroupUrl(): string | null {
  return parseWhatsAppGroupUrl(process.env.WHATSAPP_GROUP_URL);
}

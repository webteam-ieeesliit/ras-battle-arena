/** Signed, expiring session tokens (HMAC-SHA256). No framework code here. */
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_HOURS = 8;

function secret(): string | null {
  const value = process.env.ADMIN_SESSION_SECRET;
  // Fail closed: without a strong secret nobody can be signed in.
  return value && value.length >= 32 ? value : null;
}

const sign = (data: string, key: string) =>
  createHmac("sha256", key).update(data).digest("base64url");

export function createToken(email: string, now = Date.now()): string {
  const key = secret();
  if (!key) throw new Error("ADMIN_SESSION_SECRET is missing or shorter than 32 characters");
  const body = Buffer.from(
    JSON.stringify({ email, exp: now + SESSION_HOURS * 3_600_000 })
  ).toString("base64url");
  return `${body}.${sign(body, key)}`;
}

/** The signed-in email, or null for anything forged, altered or expired. */
export function readToken(token: string | undefined, now = Date.now()): string | null {
  const key = secret();
  if (!key || !token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body, key));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { email, exp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return typeof email === "string" && typeof exp === "number" && exp > now ? email : null;
  } catch {
    return null;
  }
}

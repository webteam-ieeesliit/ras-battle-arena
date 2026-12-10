/** Abuse protection shared by sign-in and the public forms. SERVER CODE ONLY. */
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { query } from "@/lib/db/client";

/**
 * True while this visitor is under the limit. Counts the attempt.
 * `scope` keeps limits separate, e.g. "login" or "register".
 */
export async function allowAttempt(
  scope: string,
  { max, minutes, key = "" }: { max: number; minutes: number; key?: string }
): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const bucket = createHash("sha256").update(`${scope}|${ip}|${key}`).digest("hex");

  await query("delete from rate_limit_hits where created_at < now() - interval '1 day'");
  await query("insert into rate_limit_hits (bucket) values ($1)", [bucket]);
  const [{ hits }] = await query<{ hits: number }>(
    `select count(*)::int as hits from rate_limit_hits
      where bucket = $1 and created_at > now() - make_interval(mins => $2)`,
    [bucket, minutes]
  );
  return hits <= max;
}

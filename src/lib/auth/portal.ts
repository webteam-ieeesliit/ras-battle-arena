/**
 * Which portal this deployment is, and the Cloudflare Access gate in front of
 * the admin one. Used by `src/middleware.ts` AND by the server code, so it must
 * stay free of Node-only imports. See ADMIN_PORTAL.md.
 */
import { createRemoteJWKSet, jwtVerify } from "jose";

export const ACCESS_HEADER = "cf-access-jwt-assertion";

export type Portal = "public" | "admin" | "both";

/**
 * PORTAL=admin or PORTAL=public. When it is not set, a production deployment is
 * public (no admin area), and local development has both.
 */
export function portal(): Portal {
  const value = process.env.PORTAL;
  if (value === "admin" || value === "public") return value;
  return process.env.NODE_ENV === "production" ? "public" : "both";
}

export const adminEnabled = () => portal() !== "public";

export type AccessResult = { allowed: boolean; email: string | null };

type Keys = Parameters<typeof jwtVerify>[1];
const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function cloudflareKeys(issuer: string) {
  let keys = keySets.get(issuer);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    keySets.set(issuer, keys);
  }
  return keys;
}

/**
 * Checks Cloudflare's signature on the request, so that reaching the deployment
 * directly (its *.vercel.app address) gets nothing. In production the gate is
 * required unless ADMIN_ACCESS_GATE=off is set on purpose.
 */
export async function checkAccess(token: string | null, testKeys?: Keys): Promise<AccessResult> {
  const denied = { allowed: false, email: null };
  const team = process.env.CF_ACCESS_TEAM_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const audience = process.env.CF_ACCESS_AUD;

  if (!team || !audience) {
    const open = process.env.NODE_ENV !== "production" || process.env.ADMIN_ACCESS_GATE === "off";
    // Half configured is a mistake, not a request to switch the gate off.
    const halfSet = Boolean(team) !== Boolean(audience);
    return open && !halfSet ? { allowed: true, email: null } : denied;
  }
  if (!token) return denied;
  try {
    const issuer = `https://${team}`;
    const { payload } = await jwtVerify(token, testKeys ?? cloudflareKeys(issuer), {
      issuer,
      audience,
    });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : null;
    return email ? { allowed: true, email } : denied;
  } catch {
    return denied;
  }
}

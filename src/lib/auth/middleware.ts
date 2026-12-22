/**
 * Admin session guard (SRS FR-7, FR-9, FR-10). SERVER CODE ONLY.
 *
 * Every admin page AND every server action / route handler must call one of the
 * require functions: actions are public endpoints, so hiding a button protects
 * nothing.
 */
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { query } from "@/lib/db/client";
import { ACCESS_HEADER, adminEnabled, checkAccess } from "@/lib/auth/portal";
import { meets, type AdminRole, type Requirement } from "@/lib/auth/roles";
import { readToken } from "@/lib/auth/token";

export const SESSION_COOKIE = "ba_admin";

export { PAYMENT_ROLES, type AdminRole, type Requirement } from "@/lib/auth/roles";
export type AdminSession = { email: string; role: AdminRole };

export async function getAdminSession(): Promise<AdminSession | null> {
  // Read the request before any check. This marks admin pages as per-request;
  // returning earlier lets the build save them as permanent "not found" pages.
  const [requestHeaders, jar] = await Promise.all([headers(), cookies()]);
  // Checked here as well as in src/middleware.ts: a server action can be called
  // through any address of the site.
  if (!adminEnabled()) return null;
  const access = await checkAccess(requestHeaders.get(ACCESS_HEADER));
  if (!access.allowed) return null;

  const email = readToken(jar.get(SESSION_COOKIE)?.value);
  if (!email) return null;
  // The person through the Cloudflare gate must be the person signed in.
  if (access.email && access.email !== email) return null;
  // Looked up every time, so deactivating someone takes effect at once.
  const [user] = await query<{ email: string; role: AdminRole }>(
    "select email, role from admin_users where email = $1 and active",
    [email]
  );
  return user ?? null;
}

/** For server actions and route handlers: throws when not allowed. */
export async function requireAdmin(minimum: Requirement = "editor"): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session || !meets(session.role, minimum)) {
    throw new Error("Not authorised");
  }
  return session;
}

/**
 * For pages. On the admin portal a signed-out organizer goes to the sign-in
 * page; the website has no admin area, and a role too low gets a 404.
 */
export async function requireAdminPage(minimum: Requirement = "editor"): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session && adminEnabled()) redirect("/admin/login");
  if (!session || !meets(session.role, minimum)) notFound();
  return session;
}

export const hasRole = (session: AdminSession, minimum: Requirement) => meets(session.role, minimum);

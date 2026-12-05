/**
 * Admin session guard (SRS FR-7, FR-9, FR-10).
 *
 * The auth provider has not been chosen yet, so this fails closed: every admin
 * route is denied until a real session check replaces it. Failing closed means
 * a half-finished deploy cannot expose the admin area.
 */

export type AdminSession = { email: string };

export async function getAdminSession(): Promise<AdminSession | null> {
  // TODO: verify the signed session cookie once the auth provider is picked.
  return null;
}

export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Not authorised");
  }
  return session;
}

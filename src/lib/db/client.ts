/**
 * Database access point.
 *
 * The host and driver are still undecided (SRS §2, "Hosting, domain and tech
 * stack are to be decided"), so nothing connects yet. Everything that needs
 * the database goes through here, which keeps the swap to a single file.
 */

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set — see .env.example");
  }
  return url;
}

export async function query<T = unknown>(_sql: string, _params?: unknown[]): Promise<T[]> {
  throw new Error(
    "Database client not implemented yet. Pick a driver, then wire it up here."
  );
}

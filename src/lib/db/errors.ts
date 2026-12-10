/** Recognise the database errors that should become friendly messages. */

type PgError = { code?: string; constraint?: string; message?: string };

const asPg = (error: unknown) => (error ?? {}) as PgError;

/** A unique rule was broken, e.g. isDuplicate(e, "teams_name_unique_per_category"). */
export function isDuplicate(error: unknown, constraint?: string): boolean {
  const e = asPg(error);
  return e.code === "23505" && (constraint === undefined || e.constraint === constraint);
}

/** The database refused an entry outside the registration window (FR-6). */
export function isRegistrationClosed(error: unknown): boolean {
  return asPg(error).message === "REGISTRATION_CLOSED";
}

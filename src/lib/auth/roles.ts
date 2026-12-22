/**
 * Organizer roles and who passes which check. No imports, so it can be used anywhere
 * and tested on its own. The checks themselves live in ./middleware.
 */
export type AdminRole = "finance" | "editor" | "admin" | "owner";

/**
 * editor: site content. admin: also registrations and results. owner: everything.
 *
 * finance does not fit this order. It ranks lowest, so it passes no "at least X"
 * check, and gets in only where a page or action names it in a list of roles.
 * Payment slips are such a place: finance and owner see them, admin does not.
 */
export const RANK: Record<AdminRole, number> = { finance: 0, editor: 1, admin: 2, owner: 3 };

/** What a page or action asks for: a lowest rank, or an exact list of roles. */
export type Requirement = AdminRole | readonly AdminRole[];

/** Who may open payment slips and change a payment's status. */
export const PAYMENT_ROLES: readonly AdminRole[] = ["finance", "owner"];

export const meets = (role: AdminRole, need: Requirement) =>
  typeof need === "string" ? RANK[role] >= RANK[need] : need.includes(role);

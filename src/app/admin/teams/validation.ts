import { z } from "zod";

export const TEAM_STATUSES = ["pending", "approved", "rejected"] as const;
export type TeamStatus = (typeof TEAM_STATUSES)[number];

export const REVIEW_DECISIONS = ["approved", "rejected"] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export const REVIEW_NOTE_MAX = 500;

export const teamIdSchema = z.string().uuid("Invalid team ID.");

export const reviewTeamSchema = z.object({
  teamId: teamIdSchema,
  status: z.enum(REVIEW_DECISIONS, {
    message: "Choose approve or reject.",
  }),
  note: z
    .string()
    .trim()
    .max(REVIEW_NOTE_MAX, `Review note must be ${REVIEW_NOTE_MAX} characters or fewer.`),
});

export function parseStatusFilter(value: string | undefined): TeamStatus | null {
  if (!value) return null;
  return (TEAM_STATUSES as readonly string[]).includes(value) ? (value as TeamStatus) : null;
}

export function parseCategoryFilter(
  value: string | undefined,
  validSlugs: readonly string[]
): string | null {
  if (!value) return null;
  return validSlugs.includes(value) ? value : null;
}

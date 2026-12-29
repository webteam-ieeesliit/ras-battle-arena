/**
 * Public bracket queries (BA-30, SRS FR-8). SERVER CODE ONLY.
 *
 * Reads ONLY the `public_bracket` view so personal data and unpublished match
 * outcomes can never be exposed.
 */
import { query } from "@/lib/db/client";

export type BracketMatchStatus = "scheduled" | "in_progress" | "completed";
export type BracketOutcome = "win" | "forfeit" | "no_contest";

export type BracketMatch = {
  category_slug: string;
  round: number;
  slot: number;
  status: BracketMatchStatus;
  scheduled_at: string | null;
  team_a: string | null;
  team_b: string | null;
  winner: string | null;
  outcome: BracketOutcome | null;
};

type RawBracketRow = Omit<BracketMatch, "scheduled_at"> & {
  scheduled_at: Date | string | null;
};

export type PublicBracketsResult =
  | { ok: true; brackets: Record<string, BracketMatch[]> }
  | { ok: false };

export async function getPublicBracket(categorySlug: string): Promise<BracketMatch[]> {
  const rows = await query<RawBracketRow>(
    `select category_slug,
            round,
            slot,
            status,
            scheduled_at,
            team_a,
            team_b,
            winner,
            outcome
       from public_bracket
      where category_slug = $1
      order by round asc, slot asc`,
    [categorySlug]
  );

  return rows.map((row) => ({
    ...row,
    scheduled_at:
      row.scheduled_at instanceof Date
        ? row.scheduled_at.toISOString()
        : row.scheduled_at ?? null,
  }));
}

export async function getPublicBrackets(
  categorySlugs: readonly string[]
): Promise<PublicBracketsResult> {
  try {
    const entries = await Promise.all(
      categorySlugs.map(async (slug) => [slug, await getPublicBracket(slug)] as const)
    );
    return {
      ok: true,
      brackets: Object.fromEntries(entries),
    };
  } catch {
    return { ok: false };
  }
}

import type { BracketMatch } from "../../lib/db/public-bracket";

export type RoundGroup = {
  round: number;
  label: string;
  matches: BracketMatch[];
};

/** Pure helper: human-readable label for a round number within a bracket stage. */
export function getRoundLabel(round: number, totalRounds: number): string {
  if (totalRounds <= 1) return `Round ${round}`;
  if (round === totalRounds) return "Final";
  if (round === totalRounds - 1) return "Semi-final";
  if (round === totalRounds - 2) return "Quarter-final";
  return `Round ${round}`;
}

/** Pure helper: detects a bye (only one team present and already advancing as published winner). */
export function isByeMatch(match: BracketMatch): boolean {
  return (
    Boolean(match.winner) &&
    ((match.team_a !== null && match.team_b === null) ||
      (match.team_a === null && match.team_b !== null))
  );
}

/** Pure helper: groups flat matches into sorted rounds with sorted match slots. */
export function groupByRound(matches: readonly BracketMatch[]): RoundGroup[] {
  const byRound = new Map<number, BracketMatch[]>();
  for (const match of matches) {
    const list = byRound.get(match.round) ?? [];
    list.push(match);
    byRound.set(match.round, list);
  }
  const sortedRounds = Array.from(byRound.entries()).sort(([a], [b]) => a - b);
  const totalRounds = sortedRounds.length;

  return sortedRounds.map(([round, list]) => ({
    round,
    label: getRoundLabel(round, totalRounds),
    matches: [...list].sort((a, b) => a.slot - b.slot),
  }));
}

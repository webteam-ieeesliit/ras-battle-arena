/**
 * Pure tournament standings and placings calculations (BA-54, SRS FR-8).
 *
 * No database dependency — callers pass plain match objects.
 * Only published results count.
 */

export type BracketType = "round_robin" | "winners" | "losers" | "grand_final";
export type MatchOutcome = "win" | "forfeit" | "no_contest";

export type StandingsMatch = {
  id: string;
  bracket: BracketType;
  round: number;
  slot: number;
  teamAId: string | null;
  teamBId: string | null;
  /** Best-of-three rounds won by team A (0–2). */
  teamARounds: number | null;
  /** Best-of-three rounds won by team B (0–2). */
  teamBRounds: number | null;
  winnerId: string | null;
  outcome?: MatchOutcome | null;
  published: boolean;
  publishedAt: string | Date | null;
};

export type RoundRobinRow = {
  rank: number;
  teamId: string;
  played: number;
  wins: number;
  losses: number;
  roundsWon: number;
  roundsLost: number;
  roundDifference: number;
  needsPlayoff: boolean;
};

export type PlayoffTie = {
  rank: number;
  teamIds: string[];
};

export type RoundRobinResult = {
  standings: RoundRobinRow[];
  needsPlayoff: boolean;
  playoffs: PlayoffTie[];
};

export type Placing = {
  place: 1 | 2 | 3 | 4;
  teamId: string;
};

export type DoubleEliminationOptions = {
  /**
   * When true, if the losers' bracket winner beats the winners' bracket winner
   * in the first grand final (giving them only their 1st loss), a reset final
   * must be played and published before placings are finalised.
   * Defaults to false per BA-54 until organisers decide.
   */
  grandFinalReset?: boolean;
};

export type DoubleEliminationResult = {
  complete: boolean;
  needsResetFinal: boolean;
  placings: Placing[];
  first: string | null;
  second: string | null;
  third: string | null;
  fourth: string | null;
  /** Teams still alive (fewer than 2 losses before the decisive final). */
  remaining: string[];
};

type PublishedMatch = StandingsMatch & {
  teamAId: string;
  teamBId: string;
  winnerId: string;
};

function isPublishedDecidedMatch(match: StandingsMatch): match is PublishedMatch {
  if (!match.published) return false;
  if (match.outcome === "no_contest") return false;
  if (!match.teamAId || !match.teamBId || !match.winnerId) return false;
  return match.winnerId === match.teamAId || match.winnerId === match.teamBId;
}

function loserOf(match: PublishedMatch): string {
  return match.winnerId === match.teamAId ? match.teamBId : match.teamAId;
}

function toTimestamp(value: string | Date | null): number {
  if (!value) return Number.POSITIVE_INFINITY;
  const ms = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

function compareByPublishedOrder(a: StandingsMatch, b: StandingsMatch): number {
  const timeDiff = toTimestamp(a.publishedAt) - toTimestamp(b.publishedAt);
  if (timeDiff !== 0) return timeDiff;
  if (a.round !== b.round) return a.round - b.round;
  if (a.slot !== b.slot) return a.slot - b.slot;
  return a.id.localeCompare(b.id);
}

function groupByDescendingNumber<T>(items: T[], scoreOf: (item: T) => number): T[][] {
  const sorted = [...items].sort((a, b) => scoreOf(b) - scoreOf(a));
  const groups: T[][] = [];
  for (const item of sorted) {
    const score = scoreOf(item);
    const last = groups[groups.length - 1];
    if (last && scoreOf(last[0]) === score) {
      last.push(item);
    } else {
      groups.push([item]);
    }
  }
  return groups;
}

type MutableStats = {
  teamId: string;
  played: number;
  wins: number;
  losses: number;
  roundsWon: number;
  roundsLost: number;
};

/**
 * Computes round-robin standings using only published results.
 *
 * Tiebreak order (Mini Battle rulebook sections 8 & 9):
 * 1. Match wins (descending)
 * 2. Round difference: roundsWon - roundsLost (descending)
 * 3. Rounds won among the tied teams only (descending, recursively if a multi-way tie splits)
 * 4. Any remaining tie is never broken silently — flagged with `needsPlayoff: true`.
 */
export function roundRobinStandings(matches: readonly StandingsMatch[]): RoundRobinResult {
  const statsMap = new Map<string, MutableStats>();

  const ensureTeam = (teamId: string): MutableStats => {
    let entry = statsMap.get(teamId);
    if (!entry) {
      entry = {
        teamId,
        played: 0,
        wins: 0,
        losses: 0,
        roundsWon: 0,
        roundsLost: 0,
      };
      statsMap.set(teamId, entry);
    }
    return entry;
  };

  const publishedMatches: PublishedMatch[] = [];

  for (const match of matches) {
    if (match.teamAId) ensureTeam(match.teamAId);
    if (match.teamBId) ensureTeam(match.teamBId);
    if (!isPublishedDecidedMatch(match)) continue;

    publishedMatches.push(match);
    const teamA = ensureTeam(match.teamAId);
    const teamB = ensureTeam(match.teamBId);

    const aRounds = match.teamARounds ?? (match.winnerId === match.teamAId ? 2 : 0);
    const bRounds = match.teamBRounds ?? (match.winnerId === match.teamBId ? 2 : 0);

    teamA.played += 1;
    teamB.played += 1;
    teamA.roundsWon += aRounds;
    teamA.roundsLost += bRounds;
    teamB.roundsWon += bRounds;
    teamB.roundsLost += aRounds;

    if (match.winnerId === match.teamAId) {
      teamA.wins += 1;
      teamB.losses += 1;
    } else {
      teamB.wins += 1;
      teamA.losses += 1;
    }
  }

  const allStats = Array.from(statsMap.values());
  if (allStats.length === 0) {
    return { standings: [], needsPlayoff: false, playoffs: [] };
  }

  const breakByHeadToHeadRoundsWon = (group: MutableStats[]): MutableStats[][] => {
    if (group.length <= 1) return [group];

    const tiedIds = new Set(group.map((t) => t.teamId));
    const h2hRoundsWon = new Map<string, number>();
    for (const id of tiedIds) h2hRoundsWon.set(id, 0);

    for (const match of publishedMatches) {
      if (!tiedIds.has(match.teamAId) || !tiedIds.has(match.teamBId)) continue;
      const aRounds = match.teamARounds ?? (match.winnerId === match.teamAId ? 2 : 0);
      const bRounds = match.teamBRounds ?? (match.winnerId === match.teamBId ? 2 : 0);
      h2hRoundsWon.set(match.teamAId, (h2hRoundsWon.get(match.teamAId) ?? 0) + aRounds);
      h2hRoundsWon.set(match.teamBId, (h2hRoundsWon.get(match.teamBId) ?? 0) + bRounds);
    }

    const split = groupByDescendingNumber(group, (t) => h2hRoundsWon.get(t.teamId) ?? 0);
    // If nothing split, the tie cannot be broken further.
    if (split.length === 1) return split;

    // If a 3+ way tie partially split (e.g., 1st separated from a 2-way tie),
    // re-apply head-to-head rounds won among the smaller remaining tied subgroup.
    return split.flatMap((sub) => (sub.length > 1 ? breakByHeadToHeadRoundsWon(sub) : [sub]));
  };

  // Step 1: Match wins -> Step 2: Round difference -> Step 3: Head-to-head rounds won.
  const rankedGroups: MutableStats[][] = [];
  for (const winGroup of groupByDescendingNumber(allStats, (t) => t.wins)) {
    if (winGroup.length === 1) {
      rankedGroups.push(winGroup);
      continue;
    }
    for (const diffGroup of groupByDescendingNumber(
      winGroup,
      (t) => t.roundsWon - t.roundsLost
    )) {
      if (diffGroup.length === 1) {
        rankedGroups.push(diffGroup);
        continue;
      }
      rankedGroups.push(...breakByHeadToHeadRoundsWon(diffGroup));
    }
  }

  const standings: RoundRobinRow[] = [];
  const playoffs: PlayoffTie[] = [];
  let nextRank = 1;

  for (const group of rankedGroups) {
    // Stable deterministic display order inside an unresolved tie (never treated as broken).
    const ordered = [...group].sort((a, b) => a.teamId.localeCompare(b.teamId));
    const hasPlayedMatches = ordered.some((t) => t.played > 0);
    const isPlayoffTie = ordered.length > 1 && hasPlayedMatches;
    const rank = nextRank;

    if (isPlayoffTie) {
      playoffs.push({ rank, teamIds: ordered.map((t) => t.teamId) });
    }

    for (const t of ordered) {
      standings.push({
        rank,
        teamId: t.teamId,
        played: t.played,
        wins: t.wins,
        losses: t.losses,
        roundsWon: t.roundsWon,
        roundsLost: t.roundsLost,
        roundDifference: t.roundsWon - t.roundsLost,
        needsPlayoff: isPlayoffTie,
      });
    }

    nextRank += ordered.length;
  }

  return {
    standings,
    needsPlayoff: playoffs.length > 0,
    playoffs,
  };
}

/**
 * Computes final placings (1st–4th) for a double-elimination category from published results.
 *
 * Rules (Mini Battle rulebook sections 8 & 9):
 * - A team is eliminated after its 2nd match loss.
 * - 1st and 2nd come from the decisive grand final.
 * - 3rd is the last team eliminated from the losers' bracket (by publishedAt order),
 *   and 4th is the team eliminated immediately before 3rd.
 * - Nobody is placed before the decisive grand final is played and published.
 */
export function doubleEliminationPlacings(
  matches: readonly StandingsMatch[],
  options: DoubleEliminationOptions = {}
): DoubleEliminationResult {
  const grandFinalReset = options.grandFinalReset ?? false;

  const allTeams = new Set<string>();
  const publishedMatches: PublishedMatch[] = [];

  for (const match of matches) {
    if (match.teamAId) allTeams.add(match.teamAId);
    if (match.teamBId) allTeams.add(match.teamBId);
    if (isPublishedDecidedMatch(match)) {
      publishedMatches.push(match);
    }
  }

  const orderedPublished = [...publishedMatches].sort(compareByPublishedOrder);
  const lossCount = new Map<string, number>();
  for (const id of allTeams) lossCount.set(id, 0);

  for (const match of orderedPublished) {
    const loser = loserOf(match);
    lossCount.set(loser, (lossCount.get(loser) ?? 0) + 1);
  }

  const publishedFinals = orderedPublished.filter((m) => m.bracket === "grand_final");

  // No published grand final yet -> nobody is placed.
  if (publishedFinals.length === 0) {
    const remaining = Array.from(allTeams)
      .filter((id) => (lossCount.get(id) ?? 0) < 2)
      .sort((a, b) => a.localeCompare(b));

    return {
      complete: false,
      needsResetFinal: false,
      placings: [],
      first: null,
      second: null,
      third: null,
      fourth: null,
      remaining,
    };
  }

  const firstFinal = publishedFinals[0];
  let decisiveFinal: PublishedMatch = firstFinal;

  if (grandFinalReset) {
    // Count losses of firstFinal's loser up to and including firstFinal.
    const firstFinalLoser = loserOf(firstFinal);
    let lossesAfterFirstFinal = 0;
    for (const match of orderedPublished) {
      if (loserOf(match) === firstFinalLoser) lossesAfterFirstFinal += 1;
      if (match.id === firstFinal.id) break;
    }

    if (lossesAfterFirstFinal < 2) {
      // Winners' bracket champion suffered their first loss -> bracket reset required.
      if (publishedFinals.length < 2) {
        const remaining = [firstFinal.teamAId, firstFinal.teamBId].sort((a, b) =>
          a.localeCompare(b)
        );
        return {
          complete: false,
          needsResetFinal: true,
          placings: [],
          first: null,
          second: null,
          third: null,
          fourth: null,
          remaining,
        };
      }
      decisiveFinal = publishedFinals[1];
    }
  }

  const first = decisiveFinal.winnerId;
  const second = loserOf(decisiveFinal);

  // Losers' bracket eliminations in chronological order of publishedAt.
  const losersEliminations: string[] = [];
  const seenEliminated = new Set<string>([first, second]);

  for (const match of orderedPublished) {
    if (match.bracket !== "losers") continue;
    const loser = loserOf(match);
    if (seenEliminated.has(loser)) continue;
    seenEliminated.add(loser);
    losersEliminations.push(loser);
  }

  const third =
    losersEliminations.length >= 1
      ? losersEliminations[losersEliminations.length - 1]
      : null;
  const fourth =
    losersEliminations.length >= 2
      ? losersEliminations[losersEliminations.length - 2]
      : null;

  const placings: Placing[] = [
    { place: 1, teamId: first },
    { place: 2, teamId: second },
  ];
  if (third) placings.push({ place: 3, teamId: third });
  if (fourth) placings.push({ place: 4, teamId: fourth });

  return {
    complete: true,
    needsResetFinal: false,
    placings,
    first,
    second,
    third,
    fourth,
    remaining: [],
  };
}

/**
 * Pure round-robin schedule generator (BA-53, SRS FR-8).
 *
 * Uses the circle method so every pair of teams meets exactly once and no team
 * plays twice in the same round. No database and no Math.random — callers pass
 * their own random source so schedules are deterministic and testable.
 */

export const MIN_ROUND_ROBIN_TEAMS = 2;
export const MAX_ROUND_ROBIN_TEAMS = 8;

export type RandomSource = () => number;

export type RoundRobinMatch = {
  bracket: "round_robin";
  round: number;
  slot: number;
  teamAId: string;
  teamBId: string;
};

function shuffleInPlace<T>(items: T[], random: RandomSource): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const raw = random();
    const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999999) : 0;
    const j = Math.floor(clamped * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Builds a single round-robin schedule for 2 to 8 teams using the circle method.
 *
 * - Every pair of teams plays exactly once (`n * (n - 1) / 2` matches).
 * - No team plays twice in the same round; with an odd number of teams, one
 *   team rests in each round.
 * - Rounds are shuffled using `random`, so the same random sequence always
 *   produces the same schedule.
 */
export function buildRoundRobin(
  teamIds: readonly string[],
  random: RandomSource
): RoundRobinMatch[] {
  if (teamIds.length < MIN_ROUND_ROBIN_TEAMS) {
    throw new Error(`Round-robin requires at least ${MIN_ROUND_ROBIN_TEAMS} teams.`);
  }
  if (teamIds.length > MAX_ROUND_ROBIN_TEAMS) {
    throw new Error(`Round-robin supports at most ${MAX_ROUND_ROBIN_TEAMS} teams.`);
  }

  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const rawId of teamIds) {
    const id = rawId.trim();
    if (!id) {
      throw new Error("Team IDs must be non-empty.");
    }
    if (seen.has(id)) {
      throw new Error(`Duplicate team ID: ${id}`);
    }
    seen.add(id);
    cleaned.push(id);
  }

  // Shuffle initial seeding before building the circle, then shuffle round order.
  const seeded = shuffleInPlace([...cleaned], random);
  const ring: (string | null)[] = seeded.length % 2 === 0 ? [...seeded] : [...seeded, null];
  const ringSize = ring.length;
  const totalRounds = ringSize - 1;
  const half = ringSize / 2;

  const rawRounds: { teamAId: string; teamBId: string }[][] = [];

  for (let r = 0; r < totalRounds; r += 1) {
    const pairs: { teamAId: string; teamBId: string }[] = [];
    for (let i = 0; i < half; i += 1) {
      const a = ring[i];
      const b = ring[ringSize - 1 - i];
      if (a !== null && b !== null) {
        pairs.push({ teamAId: a, teamBId: b });
      }
    }
    rawRounds.push(pairs);

    // Circle method rotation: keep ring[0] fixed, rotate the remaining slots.
    const last = ring[ringSize - 1];
    for (let i = ringSize - 1; i > 1; i -= 1) {
      ring[i] = ring[i - 1];
    }
    ring[1] = last;
  }

  shuffleInPlace(rawRounds, random);

  const matches: RoundRobinMatch[] = [];
  rawRounds.forEach((pairs, roundIndex) => {
    pairs.forEach((pair, slotIndex) => {
      matches.push({
        bracket: "round_robin",
        round: roundIndex + 1,
        slot: slotIndex + 1,
        teamAId: pair.teamAId,
        teamBId: pair.teamBId,
      });
    });
  });

  return matches;
}

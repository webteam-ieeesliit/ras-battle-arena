import { describe, expect, it } from "vitest";
import { buildRoundRobin, type RandomSource } from "../src/lib/bracket/round-robin";

/** Deterministic PRNG (Mulberry32) so tests never depend on Math.random. */
function seededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("buildRoundRobin (BA-53)", () => {
  it.each([2, 3, 4, 5, 6, 7, 8])(
    "schedules every pair once with no team playing twice in a round for %i teams",
    (count) => {
      const teams = Array.from({ length: count }, (_, i) => `T${i + 1}`);
      const matches = buildRoundRobin(teams, seededRandom(100 + count));

      // Total matches = n * (n - 1) / 2
      expect(matches).toHaveLength((count * (count - 1)) / 2);

      // Every match is labelled round_robin with no routing fields
      const seenPairs = new Set<string>();
      const teamsByRound = new Map<number, Set<string>>();

      for (const m of matches) {
        expect(m.bracket).toBe("round_robin");
        expect(m.round).toBeGreaterThanOrEqual(1);
        expect(m.slot).toBeGreaterThanOrEqual(1);
        expect(m.teamAId).not.toBe(m.teamBId);
        expect(teams).toContain(m.teamAId);
        expect(teams).toContain(m.teamBId);
        expect("winnerTo" in m).toBe(false);
        expect("loserTo" in m).toBe(false);

        const pairKey = [m.teamAId, m.teamBId].sort().join("::");
        expect(seenPairs.has(pairKey)).toBe(false);
        seenPairs.add(pairKey);

        const roundTeams = teamsByRound.get(m.round) ?? new Set<string>();
        expect(roundTeams.has(m.teamAId)).toBe(false);
        expect(roundTeams.has(m.teamBId)).toBe(false);
        roundTeams.add(m.teamAId);
        roundTeams.add(m.teamBId);
        teamsByRound.set(m.round, roundTeams);
      }

      // Round count: n - 1 for even n, n for odd n (one team rests each round)
      const expectedRounds = count % 2 === 0 ? count - 1 : count;
      expect(teamsByRound.size).toBe(expectedRounds);

      for (const roundTeams of teamsByRound.values()) {
        if (count % 2 === 0) {
          expect(roundTeams.size).toBe(count);
        } else {
          expect(roundTeams.size).toBe(count - 1);
        }
      }
    }
  );

  it("produces the exact same schedule for the same random source", () => {
    const teams = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon"];
    const first = buildRoundRobin(teams, seededRandom(42));
    const second = buildRoundRobin(teams, seededRandom(42));
    expect(second).toEqual(first);
  });

  it("changes the schedule order when given a different random source", () => {
    const teams = ["T1", "T2", "T3", "T4", "T5", "T6"];
    const a = buildRoundRobin(teams, seededRandom(1));
    const b = buildRoundRobin(teams, seededRandom(999));
    expect(a).not.toEqual(b);
  });

  it("refuses fewer than 2 teams, more than 8 teams, blank IDs, and duplicates", () => {
    const rng = seededRandom(7);
    expect(() => buildRoundRobin([], rng)).toThrow();
    expect(() => buildRoundRobin(["Solo"], rng)).toThrow();
    expect(() =>
      buildRoundRobin(["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9"], rng)
    ).toThrow();
    expect(() => buildRoundRobin(["T1", "T1"], rng)).toThrow();
    expect(() => buildRoundRobin(["T1", "   "], rng)).toThrow();
  });
});

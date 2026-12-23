import { describe, expect, it } from "vitest";
import { buildDraw, type DrawMatch, type RandomSource } from "../src/lib/bracket/draw";

function constantRandom(value: number): RandomSource {
  return () => value;
}

function teamIds(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `team-${index + 1}`);
}

function seededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function initialEntrants(matches: DrawMatch[]): string[] {
  return matches.flatMap(({ round, teamA, teamB }) =>
    round <= 2 ? [teamA, teamB].filter((team): team is string => team !== null) : [],
  );
}

describe("buildDraw", () => {
  it("refuses fewer than two teams with a clear error", () => {
    expect(() => buildDraw([], constantRandom(0))).toThrow("at least two teams");
    expect(() => buildDraw(["team-1"], constantRandom(0))).toThrow("at least two teams");
  });

  it("does not mutate the approved team list", () => {
    const teams = teamIds(5);
    const original = [...teams];

    buildDraw(teams, constantRandom(0.5));

    expect(teams).toEqual(original);
  });

  it("produces the same draw for the same input and random sequence", () => {
    const first = buildDraw(teamIds(13), seededRandom(2026));
    const second = buildDraw(teamIds(13), seededRandom(2026));

    expect(first).toEqual(second);
  });

  it("uses the standard winner-to-next-round slot convention", () => {
    const draw = buildDraw(teamIds(8), constantRandom(0));
    const roundOne = draw.filter((match) => match.round === 1);
    const roundTwo = draw.filter((match) => match.round === 2);

    expect(roundOne).toHaveLength(4);
    expect(roundTwo).toHaveLength(2);
    expect(roundTwo.map(({ slot }) => slot)).toEqual([1, 2]);
    // Winners of round-one slots 1 and 2 feed round-two slot 1 (A and B);
    // winners of slots 3 and 4 feed round-two slot 2 (A and B).
  });

  it("places non-power-of-two bye teams directly into round two", () => {
    const draw = buildDraw(teamIds(5), constantRandom(0));
    const roundOne = draw.filter((match) => match.round === 1);
    const roundTwo = draw.filter((match) => match.round === 2);

    expect(roundOne).toHaveLength(1);
    expect(roundTwo).toHaveLength(2);
    expect(initialEntrants(draw)).toHaveLength(5);
    expect(roundTwo.flatMap(({ teamA, teamB }) => [teamA, teamB]).filter(Boolean)).toHaveLength(3);
  });

  it.each([
    { count: 5, expectedEmptySides: [[true, false], [false, false]] },
    { count: 6, expectedEmptySides: [[true, true], [false, false]] },
    { count: 7, expectedEmptySides: [[true, true], [true, false]] },
  ])("reserves round-two feeder sides for preliminary winners with $count teams", ({ count, expectedEmptySides }) => {
    const roundTwo = buildDraw(teamIds(count), constantRandom(0))
      .filter((match) => match.round === 2);

    expect(roundTwo.map(({ teamA, teamB }) => [teamA === null, teamB === null])).toEqual(expectedEmptySides);
  });

  it.each(Array.from({ length: 31 }, (_, index) => index + 2))(
    "creates a valid bracket for %i teams",
    (count) => {
      const teams = teamIds(count);
      const draw = buildDraw(teams, seededRandom(count));
      const entrants = initialEntrants(draw);
      const roundNumbers = [...new Set(draw.map(({ round }) => round))];
      const finalRound = Math.ceil(Math.log2(count));
      const finalMatches = draw.filter(({ round }) => round === finalRound);

      expect(entrants).toHaveLength(count);
      expect(new Set(entrants).size).toBe(count);
      expect([...entrants].sort()).toEqual([...teams].sort());
      expect(draw.every(({ teamA, teamB }) => teamA === null || teamB === null || teamA !== teamB)).toBe(true);
      expect(roundNumbers).toEqual(Array.from({ length: finalRound }, (_, index) => index + 1));
      expect(finalMatches).toHaveLength(1);
      expect(draw.map(({ round, slot }) => `${round}:${slot}`).length).toBe(
        new Set(draw.map(({ round, slot }) => `${round}:${slot}`)).size,
      );
    },
  );

  it("rejects duplicate team IDs", () => {
    expect(() => buildDraw(["same", "same"], constantRandom(0))).toThrow("unique");
  });

  it("rejects a random source outside the [0, 1) range", () => {
    expect(() => buildDraw(teamIds(3), constantRandom(1))).toThrow(RangeError);
  });
});

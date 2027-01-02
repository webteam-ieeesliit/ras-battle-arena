import { describe, expect, it } from "vitest";
import {
  doubleEliminationPlacings,
  roundRobinStandings,
  type BracketType,
  type StandingsMatch,
} from "../src/lib/bracket/standings";

let seq = 0;

function match(
  bracket: BracketType,
  round: number,
  slot: number,
  teamAId: string | null,
  teamBId: string | null,
  teamARounds: number | null,
  teamBRounds: number | null,
  publishedAt: string | null,
  opts: { published?: boolean; winnerId?: string | null; outcome?: StandingsMatch["outcome"] } = {}
): StandingsMatch {
  seq += 1;
  const published = opts.published ?? publishedAt !== null;
  const inferredWinner =
    teamARounds !== null && teamBRounds !== null && teamARounds !== teamBRounds
      ? teamARounds > teamBRounds
        ? teamAId
        : teamBId
      : null;

  return {
    id: `m-${seq}`,
    bracket,
    round,
    slot,
    teamAId,
    teamBId,
    teamARounds,
    teamBRounds,
    winnerId: opts.winnerId !== undefined ? opts.winnerId : inferredWinner,
    outcome: opts.outcome ?? "win",
    published,
    publishedAt,
  };
}

const t = (minute: number) =>
  `2027-02-08T${String(9 + Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}:00+05:30`;

describe("roundRobinStandings (BA-54)", () => {
  it("ranks teams by match wins first (step 1)", () => {
    const matches = [
      match("round_robin", 1, 1, "Alpha", "Beta", 2, 0, t(10)),
      match("round_robin", 1, 2, "Alpha", "Gamma", 2, 1, t(20)),
      match("round_robin", 1, 3, "Beta", "Gamma", 2, 0, t(30)),
    ];

    const res = roundRobinStandings(matches);
    expect(res.needsPlayoff).toBe(false);
    expect(res.playoffs).toEqual([]);
    expect(res.standings.map((r) => [r.rank, r.teamId, r.wins, r.losses, r.roundDifference])).toEqual([
      [1, "Alpha", 2, 0, 3],
      [2, "Beta", 1, 1, 0],
      [3, "Gamma", 0, 2, -3],
    ]);
  });

  it("breaks a tie on match wins using overall round difference (step 2)", () => {
    // 3 teams each with 1 win, 1 loss (A > B, B > C, C > A), but different round differences:
    // A: beat B 2-0, lost to C 1-2 -> +1
    // B: lost to A 0-2, beat C 2-0 -> 0
    // C: lost to B 0-2, beat A 2-1 -> -1
    const matches = [
      match("round_robin", 1, 1, "A", "B", 2, 0, t(10)),
      match("round_robin", 1, 2, "B", "C", 2, 0, t(20)),
      match("round_robin", 1, 3, "C", "A", 2, 1, t(30)),
    ];

    const res = roundRobinStandings(matches);
    expect(res.needsPlayoff).toBe(false);
    expect(res.standings.map((r) => [r.rank, r.teamId, r.wins, r.roundDifference])).toEqual([
      [1, "A", 1, 1],
      [2, "B", 1, 0],
      [3, "C", 1, -1],
    ]);
  });

  it("breaks a tie on wins and round difference using rounds won among the tied teams only (step 3)", () => {
    // 3-team round robin where A and B are tied on wins (1) and overall round diff (0),
    // while C is 1-1 with round diff 0 too — wait, make a 4-team mini-example so non-tied
    // matches don't interfere with the 2-way tie between A and B:
    // Leader D beats everyone: D > A (2-0), D > B (2-1), D > C (2-0) -> D has 3 wins
    // A beats B (2-1), B beats C (2-0), C beats A (2-1)? Let's keep A & B tied at 1 win, diff 0:
    // A: beat B 2-1, lost to D 0-1? (matches are Bo3: winner always gets 2).
    // With Bo3:
    // A: beat B (2-1), lost to D (0-2) -> wins=1, roundsWon=2, roundsLost=3, diff=-1
    // B: lost to A (1-2), beat C (2-0), lost to D (0-2)... wait:
    // Simpler exact Bo3 scores:
    // A vs B: A wins 2-1 (h2h rounds won: A=2, B=1)
    // A vs C: C wins 2-0 (A total: 1W 1L, 2-3, diff -1)
    // B vs C: B wins 2-0 (B total: 1W 1L, 3-2, diff +1) -> diff breaks it.
    // To have EQUAL overall wins AND EQUAL overall round diff while DIFFERING on h2h rounds won:
    // 4 teams: A, B, C, D (all play each other):
    // D beats A 2-0, D beats B 2-1, D beats C 2-0 -> D: 3W 0L (rank 1)
    // C loses to everyone: A beats C 2-0, B beats C 2-1 -> C: 0W 3L (rank 4)
    // A vs B: B beats A 2-1 ->
    //   A: 1W (2-0 vs C), 2L (0-2 vs D, 1-2 vs B) -> 1W 2L, rounds 3-4, diff = -1
    //   B: 2W... wait make C beat B 2-1 and A beat C 2-1:
    //   Check:
    //   A vs B: A wins 2-1 (h2h rounds won: A=2, B=1)
    //   A vs C: C wins 2-0
    //   A vs D: D wins 2-1  -> A total: 1W 2L, roundsWon=3, roundsLost=5, diff=-2
    //   B vs C: B wins 2-1
    //   B vs D: D wins 2-0  -> B total: 1W 2L, roundsWon=3, roundsLost=5, diff=-2
    //   C vs D: D wins 2-0  -> C total: 1W 2L, roundsWon=3, roundsLost=4, diff=-1 (rank 2!)
    //   D total: 3W 0L (rank 1!)
    // Now A and B are tied on wins (1) AND overall round diff (-2) AND overall roundsWon (3)!
    // Among tied teams {A, B} ONLY, A won 2 rounds and B won 1 round -> A ranks above B!
    const matches = [
      match("round_robin", 1, 1, "A", "B", 2, 1, t(10)),
      match("round_robin", 1, 2, "A", "C", 0, 2, t(20)),
      match("round_robin", 1, 3, "A", "D", 1, 2, t(30)),
      match("round_robin", 2, 1, "B", "C", 2, 1, t(40)),
      match("round_robin", 2, 2, "B", "D", 0, 2, t(50)),
      match("round_robin", 2, 3, "C", "D", 0, 2, t(60)),
    ];

    const res = roundRobinStandings(matches);
    expect(res.needsPlayoff).toBe(false);
    expect(res.standings.map((r) => [r.rank, r.teamId, r.wins, r.roundDifference])).toEqual([
      [1, "D", 3, 5],
      [2, "C", 1, -1],
      [3, "A", 1, -2],
      [4, "B", 1, -2],
    ]);
  });

  it("handles a 3-way tie that partially splits and resolves the remaining 2-way tie", () => {
    // Three teams A, B, C all finish 1W-1L, diff 0:
    // A beats B 2-1, B beats C 2-1, C beats A 2-0? No, that changes diff.
    // With a 4th team D (beats A 2-1, beats B 2-0, beats C 2-0 -> D is 3-0):
    // Among {A, B, C}:
    // A beats B 2-0, B beats C 2-1, C beats A 2-1 ->
    //   A: vs B (2-0), vs C (1-2), vs D (1-2) -> 1W 2L, rounds 4-4 (diff 0) -- wait vs D 0-2 makes diff -1:
    //   Check exact diffs with D:
    //   A: beat B 2-1, lost C 1-2, lost D 1-2 -> 1W 2L, rounds 4-5, diff -1 (h2h among ABC: 3)
    //   B: lost A 1-2, beat C 2-0, lost D 0-2 -> 1W 2L, rounds 3-4, diff -1 (h2h among ABC: 3)
    //   C: beat A 2-1, lost B 0-2, lost D 1-2 -> 1W 2L, rounds 3-5, diff -2 -> C is 4th by diff.
    // Let's make A, B, C ALL have 1W-2L and diff -1, with h2h rounds won among {A, B, C} = A:4, B:3, C:3!
    //   A vs B: A wins 2-1 (A+2, B+1)
    //   A vs C: C wins 2-1? (A+1, C+2 -> A=3) -> If A beats B 2-0 and loses C 1-2 (A=3), B beats C 2-0 (B=2, C=2)...
    //   Wait: in a 3-team cycle where each is 1-1 among themselves, sum of rounds won = 2+2+2 + losers' rounds.
    //   A beats B 2-1, B beats C 2-0, C beats A 2-1:
    //     h2h rounds won among {A, B, C}: A = 2+1 = 3, B = 1+2 = 3, C = 0+2 = 2!
    //     Now make overall round diffs equal (-1) using matches vs D (who beats everyone):
    //     A: h2h 3-3 (0), vs D 1-2 (-1) -> overall diff -1
    //     B: h2h 3-2 (+1), vs D 0-2 (-2) -> overall diff -1
    //     C: h2h 2-3 (-1), vs D 2-2? (no draw) -> D beats everyone so vs D is -1 or -2.
    //     Instead have D lose to C 1-2? Then C has 2 wins.
    //     Even better: 5 teams, D beats everyone and E loses to everyone!
    //     A: h2h 3-3 (0), vs D 1-2 (-1), vs E 2-1 (+1) -> 2W 2L, diff 0
    //     B: h2h 3-2 (+1), vs D 0-2 (-2), vs E 2-1 (+1) -> 2W 2L, diff 0
    //     C: h2h 2-3 (-1), vs D 1-2 (-1), vs E 2-0 (+2) -> 2W 2L, diff 0
    //     Now A, B, C are in a 3-way tie at 2W-2L, diff 0!
    //     Step 3 among {A, B, C}: rounds won = A:3, B:3, C:2 -> C drops to 4th!
    //     Remaining 2-way tie {A, B}: Step 3 recursively among {A, B} ONLY -> A beat B 2-1 (A=2, B=1) -> A is 2nd, B is 3rd!
    const matches = [
      // Cycle among A, B, C
      match("round_robin", 1, 1, "A", "B", 2, 1, t(10)),
      match("round_robin", 1, 2, "B", "C", 2, 0, t(20)),
      match("round_robin", 1, 3, "C", "A", 2, 1, t(30)),
      // D beats everyone (4-0)
      match("round_robin", 2, 1, "D", "A", 2, 1, t(40)),
      match("round_robin", 2, 2, "D", "B", 2, 0, t(50)),
      match("round_robin", 2, 3, "D", "C", 2, 1, t(60)),
      match("round_robin", 2, 4, "D", "E", 2, 0, t(70)),
      // E loses to everyone (0-4)
      match("round_robin", 3, 1, "A", "E", 2, 1, t(80)),
      match("round_robin", 3, 2, "B", "E", 2, 1, t(90)),
      match("round_robin", 3, 3, "C", "E", 2, 0, t(100)),
    ];

    const res = roundRobinStandings(matches);
    expect(res.needsPlayoff).toBe(false);
    expect(res.standings.map((r) => [r.rank, r.teamId, r.wins, r.roundDifference])).toEqual([
      [1, "D", 4, 6],
      [2, "A", 2, 0],
      [3, "B", 2, 0],
      [4, "C", 2, 0],
      [5, "E", 0, -6],
    ]);
  });

  it("flags an unbreakable 3-way tie with needsPlayoff and never breaks it silently", () => {
    // Symmetric 3-way cycle: every team wins 2-1 once and loses 1-2 once.
    const matches = [
      match("round_robin", 1, 1, "Alpha", "Beta", 2, 1, t(10)),
      match("round_robin", 1, 2, "Beta", "Gamma", 2, 1, t(20)),
      match("round_robin", 1, 3, "Gamma", "Alpha", 2, 1, t(30)),
    ];

    const res = roundRobinStandings(matches);
    expect(res.needsPlayoff).toBe(true);
    expect(res.playoffs).toEqual([{ rank: 1, teamIds: ["Alpha", "Beta", "Gamma"] }]);
    expect(res.standings.every((r) => r.rank === 1 && r.needsPlayoff)).toBe(true);
  });

  it("ignores unpublished results and does not flag unplayed teams as needing a playoff", () => {
    const matches = [
      match("round_robin", 1, 1, "Alpha", "Beta", 2, 0, null, { published: false }),
      match("round_robin", 1, 2, "Beta", "Gamma", 2, 0, null, { published: false }),
    ];

    const res = roundRobinStandings(matches);
    expect(res.needsPlayoff).toBe(false);
    expect(res.playoffs).toEqual([]);
    expect(res.standings.every((r) => r.played === 0 && r.rank === 1)).toBe(true);
  });
});

describe("doubleEliminationPlacings (BA-54)", () => {
  it("computes 1st to 4th for a 4-team double elimination", () => {
    const matches = [
      // WB R1
      match("winners", 1, 1, "A", "B", 2, 0, t(10)),
      match("winners", 1, 2, "C", "D", 2, 1, t(20)),
      // WB Final
      match("winners", 2, 1, "A", "C", 2, 0, t(30)),
      // LB R1: D eliminated -> 4th
      match("losers", 1, 1, "B", "D", 2, 1, t(40)),
      // LB Final: B eliminated -> 3rd
      match("losers", 2, 1, "C", "B", 2, 0, t(50)),
      // Grand Final: A beats C -> 1st A, 2nd C
      match("grand_final", 1, 1, "A", "C", 2, 1, t(60)),
    ];

    const res = doubleEliminationPlacings(matches);
    expect(res.complete).toBe(true);
    expect(res.needsResetFinal).toBe(false);
    expect(res.placings).toEqual([
      { place: 1, teamId: "A" },
      { place: 2, teamId: "C" },
      { place: 3, teamId: "B" },
      { place: 4, teamId: "D" },
    ]);
    expect(res.remaining).toEqual([]);
  });

  it("computes 1st to 4th for a 5-team double elimination (with byes)", () => {
    const matches = [
      // WB R1 (only 1 play-in match; A, B, C have byes)
      match("winners", 1, 1, "D", "E", 2, 0, t(10)),
      // WB R2 (Semis)
      match("winners", 2, 1, "A", "D", 2, 0, t(20)),
      match("winners", 2, 2, "B", "C", 2, 1, t(30)),
      // LB R1: E eliminated (5th)
      match("losers", 1, 1, "D", "E", 2, 1, t(40)),
      // LB R2: D eliminated (4th)
      match("losers", 2, 1, "C", "D", 2, 0, t(50)),
      // WB Final: B drops to LB Final
      match("winners", 3, 1, "A", "B", 2, 1, t(60)),
      // LB Final: C eliminated (3rd)
      match("losers", 3, 1, "B", "C", 2, 0, t(70)),
      // Grand Final: A beats B
      match("grand_final", 1, 1, "A", "B", 2, 0, t(80)),
    ];

    const res = doubleEliminationPlacings(matches);
    expect(res.complete).toBe(true);
    expect(res.placings).toEqual([
      { place: 1, teamId: "A" },
      { place: 2, teamId: "B" },
      { place: 3, teamId: "C" },
      { place: 4, teamId: "D" },
    ]);
  });

  it("computes 1st to 4th for an 8-team double elimination", () => {
    const matches = [
      // WB R1
      match("winners", 1, 1, "T1", "T8", 2, 0, t(10)),
      match("winners", 1, 2, "T4", "T5", 2, 1, t(15)),
      match("winners", 1, 3, "T2", "T7", 2, 0, t(20)),
      match("winners", 1, 4, "T3", "T6", 2, 1, t(25)),
      // LB R1: T8 and T7 eliminated (7th–8th)
      match("losers", 1, 1, "T5", "T8", 2, 0, t(30)),
      match("losers", 1, 2, "T6", "T7", 2, 1, t(35)),
      // WB Semis: T4 and T3 drop to LB R2
      match("winners", 2, 1, "T1", "T4", 2, 0, t(40)),
      match("winners", 2, 2, "T2", "T3", 2, 1, t(45)),
      // LB R2: T5 and T6 eliminated (5th–6th)
      match("losers", 2, 1, "T4", "T5", 2, 0, t(50)),
      match("losers", 2, 2, "T3", "T6", 2, 0, t(55)),
      // LB Semi: T4 eliminated (4th)
      match("losers", 3, 1, "T3", "T4", 2, 1, t(60)),
      // WB Final: T2 drops to LB Final
      match("winners", 3, 1, "T1", "T2", 2, 1, t(65)),
      // LB Final: T3 eliminated (3rd)
      match("losers", 4, 1, "T2", "T3", 2, 0, t(70)),
      // Grand Final: T1 beats T2 -> 1st T1, 2nd T2
      match("grand_final", 1, 1, "T1", "T2", 2, 1, t(80)),
    ];

    const res = doubleEliminationPlacings(matches);
    expect(res.complete).toBe(true);
    expect(res.placings).toEqual([
      { place: 1, teamId: "T1" },
      { place: 2, teamId: "T2" },
      { place: 3, teamId: "T3" },
      { place: 4, teamId: "T4" },
    ]);
  });

  it("places nobody before the grand final is published and lists remaining teams", () => {
    const matches = [
      match("winners", 1, 1, "A", "B", 2, 0, t(10)),
      match("winners", 1, 2, "C", "D", 2, 0, t(20)),
      match("winners", 2, 1, "A", "C", 2, 0, t(30)),
      match("losers", 1, 1, "B", "D", 2, 0, t(40)), // D out (2 losses)
      match("losers", 2, 1, "C", "B", 2, 0, t(50)), // B out (2 losses)
      // Grand final played but NOT published yet
      match("grand_final", 1, 1, "A", "C", 2, 0, null, { published: false }),
    ];

    const res = doubleEliminationPlacings(matches);
    expect(res.complete).toBe(false);
    expect(res.placings).toEqual([]);
    expect(res.first).toBeNull();
    expect(res.remaining).toEqual(["A", "C"]);
  });

  it("supports the grandFinalReset option (off by default, requires reset when on)", () => {
    const baseMatches = [
      match("winners", 1, 1, "A", "B", 2, 0, t(10)),
      match("winners", 1, 2, "C", "D", 2, 0, t(20)),
      match("winners", 2, 1, "A", "C", 2, 0, t(30)),
      match("losers", 1, 1, "B", "D", 2, 0, t(40)),
      match("losers", 2, 1, "C", "B", 2, 0, t(50)),
      // Losers' bracket winner C beats undefeated winners' bracket finalist A in GF1
      match("grand_final", 1, 1, "A", "C", 1, 2, t(60)),
    ];

    // Default (grandFinalReset = false): single final decides 1st = C, 2nd = A
    const noReset = doubleEliminationPlacings(baseMatches);
    expect(noReset.complete).toBe(true);
    expect(noReset.first).toBe("C");
    expect(noReset.second).toBe("A");

    // With grandFinalReset = true: A only has 1 loss -> reset final needed, nobody placed yet
    const waitingForReset = doubleEliminationPlacings(baseMatches, { grandFinalReset: true });
    expect(waitingForReset.complete).toBe(false);
    expect(waitingForReset.needsResetFinal).toBe(true);
    expect(waitingForReset.placings).toEqual([]);
    expect(waitingForReset.remaining).toEqual(["A", "C"]);

    // After reset final (GF2) is published: A wins -> 1st = A, 2nd = C
    const afterReset = doubleEliminationPlacings(
      [...baseMatches, match("grand_final", 2, 1, "A", "C", 2, 1, t(70))],
      { grandFinalReset: true }
    );
    expect(afterReset.complete).toBe(true);
    expect(afterReset.needsResetFinal).toBe(false);
    expect(afterReset.placings).toEqual([
      { place: 1, teamId: "A" },
      { place: 2, teamId: "C" },
      { place: 3, teamId: "B" },
      { place: 4, teamId: "D" },
    ]);
  });
});

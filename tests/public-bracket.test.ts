import { describe, expect, it } from "vitest";
import { getRoundLabel, groupByRound, isByeMatch } from "../src/app/bracket/bracket-helpers";
import type { BracketMatch } from "../src/lib/db/public-bracket";

function makeMatch(overrides: Partial<BracketMatch> = {}): BracketMatch {
  return {
    category_slug: "school",
    round: 1,
    slot: 1,
    status: "scheduled",
    scheduled_at: null,
    team_a: "Iron Wolves",
    team_b: "Steel Hawks",
    winner: null,
    outcome: null,
    ...overrides,
  };
}

describe("public bracket helpers (BA-30)", () => {
  it("labels single-round and multi-round knockout stages cleanly", () => {
    expect(getRoundLabel(1, 1)).toBe("Round 1");

    expect(getRoundLabel(1, 2)).toBe("Semi-final");
    expect(getRoundLabel(2, 2)).toBe("Final");

    expect(getRoundLabel(1, 3)).toBe("Quarter-final");
    expect(getRoundLabel(2, 3)).toBe("Semi-final");
    expect(getRoundLabel(3, 3)).toBe("Final");

    expect(getRoundLabel(1, 4)).toBe("Round 1");
    expect(getRoundLabel(2, 4)).toBe("Quarter-final");
    expect(getRoundLabel(3, 4)).toBe("Semi-final");
    expect(getRoundLabel(4, 4)).toBe("Final");
  });

  it("groups matches by round and sorts both rounds and match slots ascending", () => {
    const input: BracketMatch[] = [
      makeMatch({ round: 3, slot: 1, team_a: null, team_b: null }),
      makeMatch({ round: 1, slot: 2, team_a: "Copper Foxes", team_b: "Tin Titans" }),
      makeMatch({ round: 2, slot: 1, team_a: "Iron Wolves", team_b: null }),
      makeMatch({ round: 1, slot: 1, team_a: "Iron Wolves", team_b: "Steel Hawks" }),
    ];

    const grouped = groupByRound(input);
    expect(grouped.map((r) => ({ round: r.round, label: r.label }))).toEqual([
      { round: 1, label: "Quarter-final" },
      { round: 2, label: "Semi-final" },
      { round: 3, label: "Final" },
    ]);
    expect(grouped[0].matches.map((m) => m.slot)).toEqual([1, 2]);
    expect(groupByRound([])).toEqual([]);
  });

  it("detects bye matches accurately", () => {
    expect(
      isByeMatch(
        makeMatch({
          team_a: "Iron Wolves",
          team_b: null,
          winner: "Iron Wolves",
          status: "completed",
          outcome: "win",
        })
      )
    ).toBe(true);

    expect(
      isByeMatch(
        makeMatch({
          team_a: null,
          team_b: "Steel Hawks",
          winner: "Steel Hawks",
          status: "completed",
          outcome: "win",
        })
      )
    ).toBe(true);

    // Normal match with both teams is not a bye
    expect(
      isByeMatch(
        makeMatch({
          team_a: "Iron Wolves",
          team_b: "Steel Hawks",
          winner: "Iron Wolves",
          status: "completed",
          outcome: "win",
        })
      )
    ).toBe(false);

    // Waiting for an opponent from an earlier round (no published winner yet) is not a bye
    expect(
      isByeMatch(makeMatch({ team_a: "Iron Wolves", team_b: null, winner: null }))
    ).toBe(false);

    // Empty TBD match is not a bye
    expect(isByeMatch(makeMatch({ team_a: null, team_b: null, winner: null }))).toBe(false);
  });
});

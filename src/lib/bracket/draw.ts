/** A scheduled bracket match. Null sides are waiting for a previous-round winner. */
export type DrawMatch = {
  round: number;
  slot: number;
  teamA: string | null;
  teamB: string | null;
};

/** A source of values in the [0, 1) range, injected to make draws reproducible. */
export type RandomSource = () => number;

/**
 * Build a single-elimination draw for one category.
 *
 * The first round contains the preliminary matches. When the entry count is
 * not a power of two, the remaining teams receive byes and are placed directly
 * into the open sides of round two. Later-round sides stay null until their
 * preceding matches have winners. A winner from round r / slot s advances to
 * round r + 1 / slot ceil(s / 2), on side A for odd s and side B for even s.
 */
export function buildDraw(teamIds: readonly string[], random: RandomSource): DrawMatch[] {
  if (teamIds.length < 2) {
    throw new Error("A draw requires at least two teams.");
  }

  if (new Set(teamIds).size !== teamIds.length) {
    throw new Error("Team IDs must be unique.");
  }

  // Fisher-Yates: shuffle a copy so callers' approved-team list is untouched.
  const shuffled = [...teamIds];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new RangeError("The random source must return values in the range [0, 1).");
    }
    const j = Math.floor(value * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const bracketSize = 2 ** Math.ceil(Math.log2(shuffled.length));
  const firstRoundMatchCount = bracketSize === shuffled.length
    ? bracketSize / 2
    : shuffled.length - bracketSize / 2;

  const matches: DrawMatch[] = [];

  // Power-of-two draws start with a full first round. Otherwise only the
  // preliminary matches are played in round one; all other teams get byes.
  for (let slot = 1; slot <= firstRoundMatchCount; slot += 1) {
    matches.push({
      round: 1,
      slot,
      teamA: shuffled[(slot - 1) * 2],
      teamB: shuffled[(slot - 1) * 2 + 1],
    });
  }

  if (bracketSize !== shuffled.length) {
    const roundTwoMatchCount = bracketSize / 4;
    const roundTwo: DrawMatch[] = Array.from({ length: roundTwoMatchCount }, (_, index) => ({
      round: 2,
      slot: index + 1,
      teamA: null,
      teamB: null,
    }));

    // Reserve the conventional feeder sides for preliminary-round winners.
    const hasRoundOneFeeder = roundTwo.map(() => ({ teamA: false, teamB: false }));
    for (let slot = 1; slot <= firstRoundMatchCount; slot += 1) {
      const targetIndex = Math.ceil(slot / 2) - 1;
      if (slot % 2 === 1) {
        hasRoundOneFeeder[targetIndex].teamA = true;
      } else {
        hasRoundOneFeeder[targetIndex].teamB = true;
      }
    }

    // The unpaired entrants are byes. Fill every side not fed by a round-one
    // match, in bracket order, so each approved team is placed exactly once.
    const byeTeams = shuffled.slice(firstRoundMatchCount * 2);
    let byeIndex = 0;
    for (let index = 0; index < roundTwo.length; index += 1) {
      const match = roundTwo[index];
      const reserved = hasRoundOneFeeder[index];
      if (!reserved.teamA && byeIndex < byeTeams.length) {
        match.teamA = byeTeams[byeIndex++];
      }
      if (!reserved.teamB && byeIndex < byeTeams.length) {
        match.teamB = byeTeams[byeIndex++];
      }
    }

    matches.push(...roundTwo);
  }

  const hasByes = bracketSize !== shuffled.length;
  let roundMatchCount = bracketSize / (hasByes ? 8 : 4);
  let round = hasByes ? 3 : 2;
  while (roundMatchCount >= 1) {
    for (let slot = 1; slot <= roundMatchCount; slot += 1) {
      matches.push({ round, slot, teamA: null, teamB: null });
    }
    roundMatchCount /= 2;
    round += 1;
  }

  return matches;
}

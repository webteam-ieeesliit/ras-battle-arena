"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { BracketMatch, BracketMatchStatus } from "@/lib/db/public-bracket";

export type BracketCategoryTab = {
  id: string;
  label: string;
};

type RoundGroup = {
  round: number;
  label: string;
  matches: BracketMatch[];
};

const STATUS_LABEL: Record<BracketMatchStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "Live",
  completed: "Final",
};

const STATUS_TEXT_STYLE: Record<BracketMatchStatus, string> = {
  scheduled: "text-light-grey",
  in_progress: "text-amber",
  completed: "text-emerald-300",
};

const sriLankaTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function formatMatchTime(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${sriLankaTime.format(date)} SLST`;
}

function getRoundLabel(round: number, totalRounds: number): string {
  if (totalRounds <= 1) return `Round ${round}`;
  if (round === totalRounds) return "Final";
  if (round === totalRounds - 1) return "Semi-final";
  if (round === totalRounds - 2) return "Quarter-final";
  return `Round ${round}`;
}

function groupByRound(matches: BracketMatch[]): RoundGroup[] {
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
    matches: list.sort((a, b) => a.slot - b.slot),
  }));
}

function outcomeTag(outcome: BracketMatch["outcome"]): string {
  if (outcome === "forfeit") return "W · FFT";
  return "WIN";
}

/** Mobile card: matches the dark playoff-card aesthetic (status header, 2 team rows, left winner bar). */
function MobileMatchCard({ match }: { match: BracketMatch }) {
  const timeLabel = formatMatchTime(match.scheduled_at);
  const hasWinner = Boolean(match.winner);
  const winnerIsA = Boolean(match.winner && match.team_a && match.winner === match.team_a);
  const winnerIsB = Boolean(match.winner && match.team_b && match.winner === match.team_b);

  // Single-team bye card (when only one team is assigned and already marked as winner)
  const isBye =
    Boolean(match.winner) &&
    ((match.team_a !== null && match.team_b === null) ||
      (match.team_a === null && match.team_b !== null));

  if (isBye) {
    const byeTeam = match.team_a ?? match.team_b ?? "To be decided";
    return (
      <li className="overflow-hidden rounded-xl border border-orange/40 bg-orange/[0.08]">
        <div className="flex items-center justify-between gap-2 border-b border-orange/25 px-3.5 py-2 text-[0.65rem] font-bold uppercase tracking-widest text-orange">
          <span>Round {match.round} Bye</span>
          <span className="text-light-grey/80">Match {match.slot}</span>
        </div>
        <div className="flex items-center justify-between gap-3 px-3.5 py-3.5 text-sm">
          <div className="flex min-w-0 items-center gap-3">
            <span className="w-4 shrink-0 text-center font-mono text-xs text-muted-grey">
              {match.slot}
            </span>
            <span className="min-w-0 break-words font-bold text-off-white">{byeTeam}</span>
          </div>
          <span className="shrink-0 font-display text-xs tracking-wider text-amber">ADVANCES</span>
        </div>
      </li>
    );
  }

  const rows = [
    { key: "a", pos: 1, name: match.team_a, isWinner: winnerIsA, isLoser: hasWinner && !winnerIsA },
    { key: "b", pos: 2, name: match.team_b, isWinner: winnerIsB, isLoser: hasWinner && !winnerIsB },
  ];

  return (
    <li className="overflow-hidden rounded-xl border border-white/10 bg-[#141720]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.02] px-3.5 py-2 text-[0.65rem] font-bold uppercase tracking-widest">
        <span className={STATUS_TEXT_STYLE[match.status]}>
          {STATUS_LABEL[match.status]}
          {match.outcome === "no_contest" ? " · No contest" : ""}
        </span>
        <span className="text-muted-grey">
          Match {match.slot}
          {timeLabel ? ` · ${timeLabel}` : ""}
        </span>
      </div>

      <div className="divide-y divide-white/[0.07]">
        {rows.map((row) => {
          const isTbd = row.name === null;
          return (
            <div
              key={row.key}
              className={`relative flex min-w-0 items-center justify-between gap-3 px-3.5 py-3 text-sm ${
                row.isWinner ? "bg-amber/[0.06]" : ""
              }`}
            >
              {row.isWinner && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 left-1 w-1 rounded-full bg-amber"
                />
              )}
              <div className="flex min-w-0 items-center gap-3 pl-1">
                <span className="w-4 shrink-0 text-center font-mono text-xs text-muted-grey">
                  {row.pos}
                </span>
                <span
                  className={`min-w-0 break-words ${
                    row.isWinner
                      ? "font-bold text-off-white"
                      : isTbd
                        ? "italic text-muted-grey"
                        : row.isLoser
                          ? "text-light-grey/60"
                          : "font-medium text-off-white"
                  }`}
                >
                  {row.name ?? "To be decided"}
                </span>
              </div>
              {row.isWinner && (
                <span className="shrink-0 font-display text-sm tracking-wider text-amber">
                  {outcomeTag(match.outcome)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </li>
  );
}

/** Desktop bracket tree match node with right-edge win/loss indicator bars. */
function DesktopMatchNode({ match }: { match: BracketMatch }) {
  const timeLabel = formatMatchTime(match.scheduled_at);
  const hasWinner = Boolean(match.winner);
  const winnerIsA = Boolean(match.winner && match.team_a && match.winner === match.team_a);
  const winnerIsB = Boolean(match.winner && match.team_b && match.winner === match.team_b);

  const rows = [
    { key: "a", name: match.team_a, isWinner: winnerIsA, isLoser: hasWinner && !winnerIsA },
    { key: "b", name: match.team_b, isWinner: winnerIsB, isLoser: hasWinner && !winnerIsB },
  ];

  return (
    <div className="w-56 shrink-0">
      <div className="mb-1 flex items-center justify-between px-0.5 text-[0.65rem] font-semibold uppercase tracking-wider">
        <span className="text-muted-grey">Match {match.slot}</span>
        <span className={STATUS_TEXT_STYLE[match.status]}>
          {timeLabel ?? STATUS_LABEL[match.status]}
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-white/10 bg-[#141720] shadow-md">
        <div className="divide-y divide-white/10">
          {rows.map((row) => {
            const isTbd = row.name === null;
            const barClass = row.isWinner
              ? "bg-emerald-400"
              : row.isLoser
                ? "bg-orange/60"
                : "bg-white/15";

            return (
              <div
                key={row.key}
                className={`relative flex min-w-0 items-center justify-between gap-2 py-2.5 pl-3 pr-4 text-xs ${
                  row.isWinner ? "bg-white/[0.05]" : ""
                }`}
              >
                <span
                  className={`truncate ${
                    row.isWinner
                      ? "font-bold text-off-white"
                      : isTbd
                        ? "italic text-muted-grey"
                        : row.isLoser
                          ? "text-light-grey/65"
                          : "font-medium text-off-white"
                  }`}
                  title={row.name ?? "To be decided"}
                >
                  {row.name ?? "To be decided"}
                </span>

                {row.isWinner && (
                  <span className="shrink-0 text-[0.6rem] font-bold uppercase tracking-wider text-emerald-300">
                    {match.outcome === "forfeit" ? "FFT" : "WIN"}
                  </span>
                )}

                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 right-0 w-1 ${barClass}`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {match.outcome === "no_contest" && (
        <p className="mt-1 px-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-amber">
          No contest
        </p>
      )}
    </div>
  );
}

export default function Bracket({
  categories,
  brackets,
}: {
  categories: BracketCategoryTab[];
  brackets: Record<string, BracketMatch[]>;
}) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>(categories[0]?.id ?? "school");
  const [selectedRoundByCategory, setSelectedRoundByCategory] = useState<Record<string, number>>(
    {}
  );

  const categoryTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const roundTabRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const activeCategory = categories.find((c) => c.id === activeCategoryId) ?? categories[0];
  const activeMatches = activeCategory ? brackets[activeCategory.id] ?? [] : [];
  const rounds = groupByRound(activeMatches);

  const activeRoundNumber =
    activeCategory && selectedRoundByCategory[activeCategory.id] !== undefined
      ? selectedRoundByCategory[activeCategory.id]
      : rounds[0]?.round ?? 1;

  const activeRound = rounds.find((r) => r.round === activeRoundNumber) ?? rounds[0];

  // Show a Champion card on desktop when the final round has a single match with a published winner.
  const lastRound = rounds[rounds.length - 1];
  const championName =
    rounds.length >= 2 && lastRound?.matches.length === 1 ? lastRound.matches[0].winner : null;

  function handleCategoryKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % categories.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + categories.length) % categories.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = categories.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    const nextCat = categories[nextIndex];
    setActiveCategoryId(nextCat.id);
    categoryTabRefs.current[nextCat.id]?.focus();
  }

  function handleRoundKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % rounds.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + rounds.length) % rounds.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = rounds.length - 1;

    if (nextIndex === null || !activeCategory) return;
    event.preventDefault();
    const nextRound = rounds[nextIndex].round;
    setSelectedRoundByCategory((prev) => ({ ...prev, [activeCategory.id]: nextRound }));
    roundTabRefs.current[nextRound]?.focus();
  }

  return (
    <div className="mt-8">
      {/* Category selector: 2 equal-width dark tiles on mobile (AFC/NFC style), compact on desktop */}
      <div
        role="tablist"
        aria-label="Bracket categories"
        className="grid w-full grid-cols-2 gap-2.5 sm:inline-grid sm:w-auto sm:min-w-[20rem]"
      >
        {categories.map((cat, index) => {
          const selected = cat.id === activeCategory?.id;
          return (
            <button
              key={cat.id}
              ref={(el) => {
                categoryTabRefs.current[cat.id] = el;
              }}
              type="button"
              role="tab"
              id={`bracket-tab-${cat.id}`}
              aria-selected={selected}
              aria-controls="bracket-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveCategoryId(cat.id)}
              onKeyDown={(e) => handleCategoryKeyDown(e, index)}
              className={`rounded-lg border px-4 py-2.5 text-xs font-bold uppercase tracking-widest transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange ${
                selected
                  ? "border-orange/70 bg-orange/15 text-off-white"
                  : "border-white/15 bg-[#141720] text-light-grey hover:border-white/30 hover:text-off-white"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Active category panel */}
      <div
        id="bracket-panel"
        role="tabpanel"
        aria-labelledby={activeCategory ? `bracket-tab-${activeCategory.id}` : undefined}
        className="mt-6"
      >
        {rounds.length === 0 ? (
          <section className="card-bento p-6 sm:p-8">
            <h2 className="font-display text-xl uppercase text-off-white">
              {activeCategory?.label} category
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-light-grey">
              No draw yet for the {activeCategory?.label} category. Matches will appear here once
              the bracket is drawn from approved teams.
            </p>
          </section>
        ) : (
          <>
            {/* MOBILE VIEW (< lg): Equal-width round pills + section divider + sleek match cards */}
            <div className="lg:hidden">
              <div
                role="tablist"
                aria-label={`${activeCategory?.label ?? ""} rounds`}
                className={
                  rounds.length <= 4
                    ? "grid auto-cols-fr grid-flow-col gap-2"
                    : "flex flex-wrap gap-2"
                }
              >
                {rounds.map((r, index) => {
                  const selected = r.round === activeRound?.round;
                  return (
                    <button
                      key={r.round}
                      ref={(el) => {
                        roundTabRefs.current[r.round] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`mobile-round-tab-${r.round}`}
                      aria-selected={selected}
                      aria-controls="mobile-round-panel"
                      tabIndex={selected ? 0 : -1}
                      onClick={() => {
                        if (!activeCategory) return;
                        setSelectedRoundByCategory((prev) => ({
                          ...prev,
                          [activeCategory.id]: r.round,
                        }));
                      }}
                      onKeyDown={(e) => handleRoundKeyDown(e, index)}
                      className={`rounded-lg border px-2.5 py-2 text-center text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange ${
                        selected
                          ? "border-amber/80 bg-amber/15 text-amber"
                          : "border-white/10 bg-[#141720] text-light-grey hover:border-white/25 hover:text-off-white"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>

              {activeRound && (
                <div
                  id="mobile-round-panel"
                  role="tabpanel"
                  aria-labelledby={`mobile-round-tab-${activeRound.round}`}
                  className="mt-5"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5 text-[0.7rem] font-bold uppercase tracking-widest text-off-white">
                    <span>
                      {activeCategory?.label} · {activeRound.label}
                    </span>
                    <span className="text-muted-grey">
                      {activeRound.matches.length}{" "}
                      {activeRound.matches.length === 1 ? "match" : "matches"}
                    </span>
                  </div>

                  {championName && activeRound.round === lastRound?.round && (
                    <div className="mb-4 rounded-xl border border-amber/50 bg-amber/15 px-4 py-3">
                      <span className="block text-[0.65rem] font-bold uppercase tracking-wider text-amber">
                        1st Place · Champion
                      </span>
                      <span className="mt-0.5 block font-display text-lg text-off-white">
                        {championName}
                      </span>
                    </div>
                  )}

                  <ol className="space-y-3">
                    {activeRound.matches.map((match) => (
                      <MobileMatchCard key={`${match.round}-${match.slot}`} match={match} />
                    ))}
                  </ol>
                </div>
              )}
            </div>

            {/* DESKTOP VIEW (>= lg): Left-to-right knockout bracket tree with connector lines */}
            <div className="hidden lg:block">
              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0d1017] p-6 xl:p-8">
                <div className="flex min-w-max items-stretch">
                  {rounds.map((r, colIndex) => {
                    const hasNextColumn =
                      colIndex < rounds.length - 1 ||
                      (colIndex === rounds.length - 1 && Boolean(championName));
                    const hasPrevColumn = colIndex > 0;
                    const connectsToNextRound = colIndex < rounds.length - 1;

                    return (
                      <div key={r.round} className="flex flex-col">
                        {/* Round column header */}
                        <div
                          className={`mb-6 flex w-56 items-center justify-between rounded-md border border-white/10 bg-[#171b26] px-3 py-2 text-xs ${
                            hasPrevColumn ? "ml-6" : ""
                          }`}
                        >
                          <span className="font-bold uppercase tracking-wider text-off-white">
                            {r.label}
                          </span>
                          <span className="text-[0.65rem] text-light-grey">
                            {r.matches.length} {r.matches.length === 1 ? "match" : "matches"}
                          </span>
                        </div>

                        {/* Vertically distributed matches with bracket connectors */}
                        <div className="flex flex-1 flex-col">
                          {r.matches.map((match, matchIndex) => {
                            const isTopOfPair = matchIndex % 2 === 0;
                            const hasPairPartner =
                              connectsToNextRound &&
                              (isTopOfPair
                                ? matchIndex + 1 < r.matches.length
                                : matchIndex - 1 >= 0);

                            return (
                              <div
                                key={`${match.round}-${match.slot}`}
                                className="relative flex flex-1 items-center py-3"
                              >
                                {/* Incoming horizontal connector from previous round */}
                                {hasPrevColumn && (
                                  <span
                                    aria-hidden="true"
                                    className="h-px w-6 shrink-0 bg-white/20"
                                  />
                                )}

                                <DesktopMatchNode match={match} />

                                {/* Outgoing connector to next round or Champion card */}
                                {hasNextColumn && (
                                  <span
                                    aria-hidden="true"
                                    className="relative h-full w-6 shrink-0"
                                  >
                                    {/* Horizontal stub from match center */}
                                    <span className="absolute left-0 top-1/2 h-px w-full bg-white/20" />
                                    {/* Vertical bracket joiner between top & bottom of pair */}
                                    {hasPairPartner && (
                                      <span
                                        className={`absolute right-0 w-px bg-white/20 ${
                                          isTopOfPair ? "bottom-0 top-1/2" : "bottom-1/2 top-0"
                                        }`}
                                      />
                                    )}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* Champion node to the right of the Final when a winner is published */}
                  {championName && (
                    <div className="flex flex-col">
                      <div className="mb-6 ml-6 flex w-52 items-center justify-between rounded-md border border-amber/30 bg-amber/10 px-3 py-2 text-xs">
                        <span className="font-bold uppercase tracking-wider text-amber">
                          Champion
                        </span>
                        <span className="text-[0.65rem] text-amber/80">1st place</span>
                      </div>

                      <div className="flex flex-1 items-center py-3">
                        <span aria-hidden="true" className="h-px w-6 shrink-0 bg-white/20" />
                        <div className="w-52 rounded-lg border border-amber/60 bg-amber px-4 py-3 text-charcoal shadow-lg">
                          <span className="block text-[0.65rem] font-bold uppercase tracking-wider text-charcoal/70">
                            1st Place
                          </span>
                          <span className="mt-0.5 block truncate font-display text-base font-black text-charcoal">
                            {championName}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

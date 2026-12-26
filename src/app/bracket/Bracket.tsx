"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { BracketMatch, BracketMatchStatus } from "@/lib/db/public-bracket";
import { groupByRound, isByeMatch, type RoundGroup } from "./bracket-helpers";

export type BracketCategoryTab = {
  id: string;
  label: string;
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

function outcomeTag(outcome: BracketMatch["outcome"]): string {
  if (outcome === "forfeit") return "W · FFT";
  return "WIN";
}

/** Mobile card: cut-corner steel panel matching the landing page language. */
function MobileMatchCard({ match }: { match: BracketMatch }) {
  const timeLabel = formatMatchTime(match.scheduled_at);
  const hasWinner = Boolean(match.winner);
  const winnerIsA = Boolean(match.winner && match.team_a && match.winner === match.team_a);
  const winnerIsB = Boolean(match.winner && match.team_b && match.winner === match.team_b);

  if (isByeMatch(match)) {
    const byeTeam = match.team_a ?? match.team_b ?? "To be decided";
    return (
      <li className="panel panel--hot [--cut:12px]">
        <div className="flex items-center justify-between gap-2 border-b border-orange/25 px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-orange">
          <span>Round {match.round} Bye</span>
          <span className="text-light-grey/80">Match {match.slot}</span>
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm">
          <div className="flex min-w-0 items-center gap-3">
            <span className="w-4 shrink-0 text-center font-mono text-xs text-muted-grey">
              {match.slot}
            </span>
            <span className="min-w-0 break-words font-title font-extrabold italic text-off-white">
              {byeTeam}
            </span>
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
    <li className="panel panel--hover [--cut:12px]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.18em]">
        <span className={STATUS_TEXT_STYLE[match.status]}>
          {STATUS_LABEL[match.status]}
          {match.outcome === "no_contest" ? " · No contest" : ""}
        </span>
        <span className="text-muted-grey">
          Match {match.slot}
          {timeLabel ? ` · ${timeLabel}` : ""}
        </span>
      </div>

      <div className="divide-y divide-white/[0.08]">
        {rows.map((row) => {
          const isTbd = row.name === null;
          return (
            <div
              key={row.key}
              className={`relative flex min-w-0 items-center justify-between gap-3 px-4 py-3 text-sm ${
                row.isWinner ? "bg-orange/[0.08]" : ""
              }`}
            >
              {row.isWinner && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 left-1 w-1 bg-orange"
                />
              )}
              <div className="flex min-w-0 items-center gap-3 pl-1">
                <span className="w-4 shrink-0 text-center font-mono text-xs text-muted-grey">
                  {row.pos}
                </span>
                <span
                  className={`min-w-0 break-words ${
                    row.isWinner
                      ? "font-title font-extrabold italic text-off-white"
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
                <span className="shrink-0 font-display text-xs tracking-wider text-orange">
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

/** Desktop bracket tree match node using cut-corner steel panels. */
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
      <div className="mb-1.5 flex items-center justify-between px-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em]">
        <span className="text-muted-grey">
          {isByeMatch(match) ? `Match ${match.slot} · Bye` : `Match ${match.slot}`}
        </span>
        <span className={STATUS_TEXT_STYLE[match.status]}>
          {timeLabel ?? STATUS_LABEL[match.status]}
        </span>
      </div>

      <div className={`panel ${hasWinner ? "panel--hover" : ""} [--cut:10px]`}>
        <div className="divide-y divide-white/10">
          {rows.map((row) => {
            const isTbd = row.name === null;
            const barClass = row.isWinner
              ? "bg-orange"
              : row.isLoser
                ? "bg-white/10"
                : "bg-white/20";

            return (
              <div
                key={row.key}
                className={`relative flex min-w-0 items-center justify-between gap-2 py-2.5 pl-3.5 pr-4 text-xs ${
                  row.isWinner ? "bg-orange/[0.08]" : ""
                }`}
              >
                <span
                  className={`truncate ${
                    row.isWinner
                      ? "font-title font-extrabold italic text-off-white"
                      : isTbd
                        ? "italic text-muted-grey"
                        : row.isLoser
                          ? "text-light-grey/60"
                          : "font-medium text-off-white"
                  }`}
                  title={row.name ?? "To be decided"}
                >
                  {row.name ?? "To be decided"}
                </span>

                {row.isWinner && (
                  <span className="shrink-0 font-display text-[0.65rem] tracking-wider text-orange">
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

/**
 * Reusable bracket stage renderer (supports a single-elimination tree today,
 * and can render a separate Winners' / Losers' bracket stage for double elimination).
 */
function BracketStage({
  stageLabel,
  categoryLabel,
  rounds,
  selectedRound,
  onSelectRound,
}: {
  stageLabel?: string;
  categoryLabel: string;
  rounds: RoundGroup[];
  selectedRound: number;
  onSelectRound: (round: number) => void;
}) {
  const roundTabRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const activeRound = rounds.find((r) => r.round === selectedRound) ?? rounds[0];

  const lastRound = rounds[rounds.length - 1];
  const championName =
    rounds.length >= 2 && lastRound?.matches.length === 1 ? lastRound.matches[0].winner : null;

  function handleRoundKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % rounds.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + rounds.length) % rounds.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = rounds.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    const nextRound = rounds[nextIndex].round;
    onSelectRound(nextRound);
    roundTabRefs.current[nextRound]?.focus();
  }

  return (
    <div>
      {stageLabel && (
        <h2 className="sec-title sec-title--sm mb-6">{stageLabel}</h2>
      )}

      {/* MOBILE VIEW (< lg): Angular round switch + stacked cut-corner match cards */}
      <div className="lg:hidden">
        <div
          role="tablist"
          aria-label={`${categoryLabel} rounds`}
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
                onClick={() => onSelectRound(r.round)}
                onKeyDown={(e) => handleRoundKeyDown(e, index)}
                className={`panel px-2.5 py-2 text-center text-xs font-bold uppercase tracking-[0.14em] transition [--cut:8px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange ${
                  selected
                    ? "panel--hot text-off-white"
                    : "text-light-grey hover:text-off-white"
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
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="label !text-off-white">
                {categoryLabel} · {activeRound.label}
              </span>
              <span className="label">
                {activeRound.matches.length}{" "}
                {activeRound.matches.length === 1 ? "match" : "matches"}
              </span>
            </div>

            {championName && activeRound.round === lastRound?.round && (
              <div className="panel panel--hot mb-4 p-4 [--cut:12px]">
                <span className="label block !text-orange">1st Place · Champion</span>
                <span className="mt-1 block font-title text-lg font-black uppercase italic text-off-white">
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

      {/* DESKTOP VIEW (>= lg): Left-to-right knockout bracket tree inside a cut-corner panel */}
      <div className="hidden lg:block">
        <div className="panel p-6 xl:p-8 [--cut:20px]">
          <div className="overflow-x-auto pb-2">
            <div className="mx-auto flex w-fit min-w-max items-stretch">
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
                      className={`panel mb-6 flex w-56 items-center justify-between px-3.5 py-2.5 text-xs [--cut:8px] ${
                        hasPrevColumn ? "ml-6" : ""
                      }`}
                    >
                      <span className="font-title font-black uppercase italic tracking-[0.06em] text-off-white">
                        {r.label}
                      </span>
                      <span className="label !text-[0.65rem]">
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
                            {hasPrevColumn && (
                              <span
                                aria-hidden="true"
                                className="h-px w-6 shrink-0 bg-white/20"
                              />
                            )}

                            <DesktopMatchNode match={match} />

                            {hasNextColumn && (
                              <span
                                aria-hidden="true"
                                className="relative h-full w-6 shrink-0"
                              >
                                <span className="absolute left-0 top-1/2 h-px w-full bg-white/20" />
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

              {/* Champion card to the right of the Final when published */}
              {championName && (
                <div className="flex flex-col">
                  <div className="panel panel--hot mb-6 ml-6 flex w-52 items-center justify-between px-3.5 py-2.5 text-xs [--cut:8px]">
                    <span className="font-title font-black uppercase italic tracking-[0.06em] text-orange">
                      Champion
                    </span>
                    <span className="label !text-[0.65rem] !text-amber">1st place</span>
                  </div>

                  <div className="flex flex-1 items-center py-3">
                    <span aria-hidden="true" className="h-px w-6 shrink-0 bg-white/20" />
                    <div className="panel panel--hot w-52 px-4 py-3.5 [--cut:10px]">
                      <span className="label block !text-orange">1st Place</span>
                      <span className="mt-1 block truncate font-title text-base font-black uppercase italic text-off-white">
                        {championName}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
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

  const activeCategory = categories.find((c) => c.id === activeCategoryId) ?? categories[0];
  const activeMatches = activeCategory ? brackets[activeCategory.id] ?? [] : [];
  const rounds = groupByRound(activeMatches);

  const activeRoundNumber =
    activeCategory && selectedRoundByCategory[activeCategory.id] !== undefined
      ? selectedRoundByCategory[activeCategory.id]
      : rounds[0]?.round ?? 1;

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

  return (
    <div className="mt-10">
      {/* Category switch: uses the landing page's own .switch / .switch__btn */}
      <div className="flex justify-center">
        <div role="tablist" aria-label="Bracket categories" className="switch">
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
                className="switch__btn focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active category bracket panel */}
      <div
        id="bracket-panel"
        role="tabpanel"
        aria-labelledby={activeCategory ? `bracket-tab-${activeCategory.id}` : undefined}
        className="mt-10"
      >
        {rounds.length === 0 ? (
          <section className="panel mx-auto max-w-2xl p-6 text-center sm:p-10">
            <span className="tag">Draw pending</span>
            <h2 className="sec-title sec-title--sm mt-5">
              {activeCategory?.label} <em>bracket</em>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-light-grey">
              No draw yet for the {activeCategory?.label} category. Matches will appear here once
              the bracket is drawn from approved teams.
            </p>
          </section>
        ) : (
          <BracketStage
            categoryLabel={activeCategory?.label ?? ""}
            rounds={rounds}
            selectedRound={activeRoundNumber}
            onSelectRound={(round) => {
              if (!activeCategory) return;
              setSelectedRoundByCategory((prev) => ({ ...prev, [activeCategory.id]: round }));
            }}
          />
        )}
      </div>
    </div>
  );
}

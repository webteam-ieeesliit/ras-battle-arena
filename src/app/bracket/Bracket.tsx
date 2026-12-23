"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { BracketMatch, BracketMatchStatus } from "@/lib/db/public-bracket";

export type BracketCategoryTab = {
  id: string;
  label: string;
};

const STATUS_LABEL: Record<BracketMatchStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  completed: "Completed",
};

const STATUS_STYLE: Record<BracketMatchStatus, string> = {
  scheduled: "border-white/15 bg-white/5 text-light-grey",
  in_progress: "border-amber/40 bg-amber/15 text-amber",
  completed: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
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

function groupByRound(matches: BracketMatch[]): { round: number; matches: BracketMatch[] }[] {
  const byRound = new Map<number, BracketMatch[]>();
  for (const match of matches) {
    const list = byRound.get(match.round) ?? [];
    list.push(match);
    byRound.set(match.round, list);
  }
  return Array.from(byRound.entries())
    .sort(([a], [b]) => a - b)
    .map(([round, list]) => ({
      round,
      matches: list.sort((a, b) => a.slot - b.slot),
    }));
}

function TeamSlot({
  name,
  isWinner,
  outcome,
}: {
  name: string | null;
  isWinner: boolean;
  outcome: BracketMatch["outcome"];
}) {
  const label = name ?? "To be decided";
  const isTbd = name === null;

  return (
    <div
      className={`flex min-w-0 items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
        isWinner
          ? "border-orange/60 bg-orange/15 text-off-white"
          : "border-white/10 bg-white/[0.03] text-light-grey"
      }`}
    >
      <span
        className={`min-w-0 break-words ${
          isWinner
            ? "font-bold text-off-white"
            : isTbd
              ? "italic text-muted-grey"
              : "font-medium text-off-white"
        }`}
      >
        {label}
      </span>

      {isWinner && (
        <span className="shrink-0 rounded-full border border-orange/50 bg-orange/20 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-orange">
          {outcome === "forfeit" ? "Winner (Forfeit)" : "Winner"}
        </span>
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
  const [activeId, setActiveId] = useState<string>(categories[0]?.id ?? "school");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeCategory = categories.find((c) => c.id === activeId) ?? categories[0];
  const activeMatches = activeCategory ? brackets[activeCategory.id] ?? [] : [];
  const rounds = groupByRound(activeMatches);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % categories.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + categories.length) % categories.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = categories.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    const nextCat = categories[nextIndex];
    setActiveId(nextCat.id);
    tabRefs.current[nextCat.id]?.focus();
  }

  return (
    <div className="mt-10">
      {/* Category tabs */}
      <div className="flex flex-wrap justify-start">
        <div role="tablist" aria-label="Bracket categories" className="switch">
          {categories.map((cat, index) => {
            const selected = cat.id === activeCategory?.id;
            return (
              <button
                key={cat.id}
                ref={(el) => {
                  tabRefs.current[cat.id] = el;
                }}
                type="button"
                role="tab"
                id={`bracket-tab-${cat.id}`}
                aria-selected={selected}
                aria-controls="bracket-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveId(cat.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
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
        className="mt-8"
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
          <div className="space-y-8">
            {rounds.map(({ round, matches }) => (
              <section key={round} aria-labelledby={`round-heading-${round}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <h2
                    id={`round-heading-${round}`}
                    className="font-display text-xl uppercase text-off-white sm:text-2xl"
                  >
                    Round {round}
                  </h2>
                  <span className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                    {matches.length} {matches.length === 1 ? "match" : "matches"}
                  </span>
                </div>

                <ol className="mt-4 grid gap-4 md:grid-cols-2">
                  {matches.map((match) => {
                    const timeLabel = formatMatchTime(match.scheduled_at);
                    const winnerIsA = Boolean(match.winner && match.team_a && match.winner === match.team_a);
                    const winnerIsB = Boolean(match.winner && match.team_b && match.winner === match.team_b);

                    return (
                      <li
                        key={`${match.round}-${match.slot}`}
                        className="card-bento min-w-0 space-y-3 p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                            Match {match.slot}
                            {timeLabel ? ` · ${timeLabel}` : ""}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${STATUS_STYLE[match.status]}`}
                          >
                            {STATUS_LABEL[match.status]}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <TeamSlot
                            name={match.team_a}
                            isWinner={winnerIsA}
                            outcome={match.outcome}
                          />
                          <TeamSlot
                            name={match.team_b}
                            isWinner={winnerIsB}
                            outcome={match.outcome}
                          />
                        </div>

                        {match.outcome === "no_contest" && (
                          <p className="text-xs font-semibold uppercase tracking-wider text-amber">
                            Result: No contest
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

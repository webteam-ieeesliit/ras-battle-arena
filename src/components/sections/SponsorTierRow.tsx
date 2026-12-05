"use client";

import type { SponsorTier } from "@/lib/content";

/** Metal treatment per tier — label colour and the rule beside it. */
const METAL: Record<SponsorTier["metal"], { text: string; rule: string }> = {
  exclusive: { text: "text-amber", rule: "from-amber/70" },
  platinum: { text: "text-off-white", rule: "from-off-white/60" },
  gold: { text: "text-[#E8C14A]", rule: "from-[#E8C14A]/60" },
  silver: { text: "text-light-grey", rule: "from-light-grey/50" },
  bronze: { text: "text-[#C97B4A]", rule: "from-[#C97B4A]/60" },
};

export default function SponsorTierRow({ tier }: { tier: SponsorTier }) {
  const metal = METAL[tier.metal];

  return (
    <div className="tier-row">
      <div className="flex items-center gap-4">
        <h3
          className={`font-display text-lg uppercase tracking-[0.14em] sm:text-xl ${metal.text}`}
        >
          {tier.label}
        </h3>
        <span
          aria-hidden
          className={`h-px flex-1 bg-gradient-to-r to-transparent ${metal.rule}`}
        />
        <span className="shrink-0 text-xs uppercase tracking-[0.16em] text-muted-grey">
          {tier.slots} {tier.slots === 1 ? "slot" : "slots"}
        </span>
      </div>

      <p className="mt-2.5 max-w-2xl text-sm text-muted-grey">{tier.blurb}</p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: tier.slots }).map((_, i) => (
          // TODO: swap these placeholders for real sponsor logos once signed.
          <div
            key={i}
            className="grid h-20 place-items-center rounded-xl border border-dashed border-white/15 bg-white/[0.02] text-[0.68rem] uppercase tracking-[0.14em] text-muted-grey transition-colors hover:border-orange/40 hover:text-light-grey"
          >
            Sponsor logo
          </div>
        ))}
      </div>
    </div>
  );
}

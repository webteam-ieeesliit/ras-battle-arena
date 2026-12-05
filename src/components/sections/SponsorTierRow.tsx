"use client";

import type { SponsorTier } from "@/lib/content";

/** Metal colour per tier, used on the tier name. */
const METAL: Record<SponsorTier["metal"], string> = {
  exclusive: "text-orange",
  platinum: "text-off-white",
  gold: "text-[#E8C14A]",
  silver: "text-light-grey",
  bronze: "text-[#C97B4A]",
};

export default function SponsorTierRow({ tier }: { tier: SponsorTier }) {
  return (
    <div className="tier-row">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3
          className={`font-title text-xl font-black uppercase italic tracking-[0.06em] sm:text-2xl ${METAL[tier.metal]}`}
        >
          {tier.label}
        </h3>
        <span className="label">
          {tier.slots} {tier.slots === 1 ? "slot" : "slots"}
        </span>
      </div>

      <p className="mt-2 max-w-2xl text-sm text-muted-grey">{tier.blurb}</p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: tier.slots }).map((_, i) => (
          // TODO: swap these placeholders for real sponsor logos once signed.
          <div key={i} className="panel panel--hover slot">
            Sponsor logo
          </div>
        ))}
      </div>
    </div>
  );
}

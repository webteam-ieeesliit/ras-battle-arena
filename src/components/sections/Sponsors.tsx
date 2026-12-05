"use client";

import { useRef } from "react";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
import FrameBorder from "@/components/ui/FrameBorder";
import SponsorTierRow from "@/components/sections/SponsorTierRow";
import { SPONSOR_TIERS, EVENT } from "@/lib/content";
import StarButton from "@/components/ui/StarButton";

export default function Sponsors() {
  const root = useRef<HTMLElement>(null);
  const marquee = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      reveal(".sp-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 78%" },
      });

      reveal(".tier-row", {
        y: 40,
        duration: 0.7,
        stagger: 0.12,
        scrollTrigger: { trigger: ".tier-stack", start: "top 80%" },
      });

      // Endless logo belt. Two identical halves, so resetting at -50% is seamless.
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const loop = gsap.to(marquee.current, {
          xPercent: -50,
          duration: 32,
          ease: "none",
          repeat: -1,
        });
        const el = marquee.current;
        const slow = () => gsap.to(loop, { timeScale: 0.25, duration: 0.4 });
        const resume = () => gsap.to(loop, { timeScale: 1, duration: 0.4 });
        el?.addEventListener("pointerenter", slow);
        el?.addEventListener("pointerleave", resume);
        return () => {
          el?.removeEventListener("pointerenter", slow);
          el?.removeEventListener("pointerleave", resume);
        };
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="sponsors" className="relative py-24 sm:py-32">
      <div className="shell">
        <div className="text-center">
          <h2 className="sp-reveal font-display text-[clamp(2rem,5.2vw,3.6rem)] leading-[1.02] text-chrome">
            OUR SPONSORS
          </h2>
          <p className="sp-reveal mx-auto mt-5 max-w-xl text-light-grey">
            Battle Arena puts your brand on the arena floor, on the broadcast and in front of
            Sri Lanka&apos;s sharpest young engineers.
          </p>
        </div>

        {/* Spotlight — the top-tier slot promised to the headline partner (FR-12) */}
        <FrameBorder className="sp-reveal mt-14">
        <div className="card-bento border-transparent">
          <div className="grid items-center gap-8 p-8 sm:p-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber/40 bg-amber/10 px-3 py-1 text-[0.66rem] font-bold uppercase tracking-[0.18em] text-amber">
                Sponsor Spotlight
              </span>
              <h3 className="mt-5 font-display text-2xl leading-tight text-off-white sm:text-3xl">
                The Exclusive Partner slot is open.
              </h3>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-light-grey">
                One brand takes top billing: headline placement on the ring, the broadcast
                and the top of this page, for the whole Battle Arena season.
              </p>
              <a href="#partnership" className="btn btn-primary mt-7">
                Claim the Slot
                <span aria-hidden>→</span>
              </a>
            </div>

            {/* TODO: replace with the headline partner's logo once confirmed. */}
            <div className="grid h-48 place-items-center rounded-2xl border border-dashed border-amber/30 bg-gradient-to-br from-amber/[0.07] to-transparent sm:h-60">
              <div className="text-center">
                <span className="block font-display text-xl text-amber sm:text-2xl">
                  YOUR LOGO HERE
                </span>
                <span className="mt-2 block text-[0.68rem] uppercase tracking-[0.2em] text-muted-grey">
                  Exclusive tier · 1 slot
                </span>
              </div>
            </div>
          </div>
        </div>
        </FrameBorder>

        {/* Tiers */}
        <div className="tier-stack mt-16 space-y-12">
          {SPONSOR_TIERS.map((tier) => (
            <SponsorTierRow key={tier.id} tier={tier} />
          ))}
        </div>
      </div>

      {/* Logo belt */}
      <div className="mask-fade-x relative mt-20 overflow-hidden py-6">
        <div ref={marquee} className="flex w-max gap-4">
          {Array.from({ length: 2 }).map((_, half) => (
            <div key={half} className="flex shrink-0 gap-4" aria-hidden={half === 1}>
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="grid h-16 w-44 place-items-center rounded-xl border border-white/10 bg-white/[0.02] text-[0.64rem] uppercase tracking-[0.18em] text-muted-grey"
                >
                  Partner logo
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Partnership contact */}
      <div id="partnership" className="shell mt-16 scroll-mt-28">
        <div className="sp-reveal card-bento p-8 text-center sm:p-12">
          <h3 className="font-display text-2xl text-chrome sm:text-3xl">
            INTERESTED IN SPONSORING BATTLE ARENA?
          </h3>
          <p className="mx-auto mt-4 max-w-lg text-light-grey">
            Tell us which tier fits and we will send the partnership deck, the audience
            numbers and the broadcast plan.
          </p>
          <div className="btn-group mt-8 flex flex-wrap items-center justify-center gap-3">
            {EVENT.emails.map((email, i) => {
              const href = `mailto:${email}?subject=Battle%20Arena%20sponsorship`;
              return i === 0 ? (
                <a key={email} href={href} className="btn btn-primary">
                  {email}
                </a>
              ) : (
                <StarButton key={email} href={href}>
                  {email}
                </StarButton>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

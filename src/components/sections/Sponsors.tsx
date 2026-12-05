"use client";

import { useRef } from "react";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
import SponsorTierRow from "@/components/sections/SponsorTierRow";
import { SPONSOR_TIERS, EVENT } from "@/lib/content";
import ArrowIcon from "@/components/ui/ArrowIcon";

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
    <section ref={root} id="sponsors" className="sec">
      <div className="shell">
        <div className="sp-reveal sec-head sec-head--center">
          <span className="sec-eyebrow">Partners</span>
          <h2 className="sec-title">
            Our <em>sponsors</em>
          </h2>
          <p className="sec-lede">
            Battle Arena puts your brand on the arena floor, on the broadcast and in front of
            Sri Lanka&apos;s sharpest young engineers.
          </p>
        </div>

        {/* Spotlight: the top-tier slot promised to the headline partner (FR-12) */}
        <div className="sp-reveal panel panel--hot mt-14">
          <div className="grid items-center gap-8 p-8 sm:p-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <span className="tag">Sponsor spotlight</span>
              <h3 className="sec-title sec-title--sm mt-5">The Exclusive Partner slot is open</h3>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-light-grey">
                One brand takes top billing: headline placement on the ring, the broadcast
                and the top of this page, for the whole Battle Arena season.
              </p>
              <div className="sec-actions mt-7">
                <a href="#partnership" className="btn-blade btn-blade--solid">
                  Claim the Slot
                  <ArrowIcon />
                </a>
              </div>
            </div>

            {/* TODO: replace with the headline partner's logo once confirmed. */}
            <div className="panel slot h-48 sm:h-60">
              <div className="text-center">
                <span className="num block text-2xl text-off-white sm:text-3xl">Your logo here</span>
                <span className="label mt-3 block">Exclusive tier · 1 slot</span>
              </div>
            </div>
          </div>
        </div>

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
                <div key={i} className="panel slot h-16 w-44">
                  Partner logo
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Partnership contact */}
      <div id="partnership" className="shell mt-16 scroll-mt-28">
        <div className="sp-reveal panel p-8 sm:p-12">
          <div className="sec-head sec-head--center">
            <h3 className="sec-title sec-title--sm">Interested in sponsoring Battle Arena?</h3>
            <p className="sec-lede">
              Tell us which tier fits and we will send the partnership deck, the audience
              numbers and the broadcast plan.
            </p>
          </div>
          <div className="sec-actions sec-actions--center mt-8">
            {EVENT.emails.map((email, i) => (
              <a
                key={email}
                href={`mailto:${email}?subject=Battle%20Arena%20sponsorship`}
                className={`btn-blade ${i === 0 ? "btn-blade--solid" : "btn-blade--outline"}`}
              >
                {email}
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

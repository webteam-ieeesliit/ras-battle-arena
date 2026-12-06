"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
import SponsorTierRow from "@/components/sections/SponsorTierRow";
import { SPONSOR_TIERS, PARTNERS, EVENT } from "@/lib/content";
import ArrowIcon from "@/components/ui/ArrowIcon";

/** The scrolling strip of partner logos. Off until there are logos to put in it. */
const SHOW_LOGO_BELT = false;

export default function Sponsors() {
  const root = useRef<HTMLElement>(null);
  const marquee = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      reveal(".sp-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 78%" },
      });

      reveal(".pt-card", {
        y: 40,
        duration: 0.7,
        stagger: 0.08,
        scrollTrigger: { trigger: ".pt-grid", start: "top 85%" },
      });

      if (SPONSOR_TIERS.some((tier) => !tier.hidden)) {
        reveal(".tier-row", {
          y: 40,
          duration: 0.7,
          stagger: 0.12,
          scrollTrigger: { trigger: ".tier-stack", start: "top 80%" },
        });
      }

      // Endless logo belt. Two identical halves, so resetting at -50% is seamless.
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        if (!SHOW_LOGO_BELT || !marquee.current) return;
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
    { scope: root },
  );

  return (
    <section ref={root} id="sponsors" className="sec">
      <div className="shell">
        <div className="sp-reveal sec-head sec-head--center">
          <span className="sec-eyebrow">Partners</span>
          <h2 className="sec-title">
            Our <em>partners</em>
          </h2>
          <p className="sec-lede">
            Battle Arena puts your brand on the arena floor, on the broadcast
            and in front of Sri Lanka&apos;s sharpest young engineers.
          </p>
        </div>

        {/* Spotlight: the Title Partner slot, open to any brand (FR-12) */}
        <div className="sp-reveal panel panel--hot mt-14">
          <div className="grid items-center gap-8 p-8 sm:p-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <span className="tag">Partner spotlight</span>
              <h3 className="sec-title sec-title--sm mt-5">
                The Title Partner slot is open
              </h3>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-light-grey">
                Put your brand at the centre of Battle Arena. The Title Partner
                slot is still open, and any company can take it. You get the
                headline position wherever the event shows up: on the ring and
                on the broadcast, across the whole season.
              </p>
              <div className="sec-actions mt-7">
                <a href="#partnership" className="btn-blade btn-blade--solid">
                  Claim the Slot
                  <ArrowIcon />
                </a>
              </div>
            </div>

            {/* TODO: replace with the Title Partner's logo once confirmed. */}
            <div className="panel slot h-48 sm:h-60">
              <div className="text-center">
                <span className="num block text-2xl text-off-white sm:text-4xl">
                  Title Partner
                </span>
                <span className="label mt-3 block !text-orange">
                  Open to any brand · 1 slot
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Confirmed partners, with their logos */}
        <div className="mt-16">
          <h3 className="font-title text-xl font-black uppercase italic tracking-[0.06em] text-off-white sm:text-2xl">
            Official partners
          </h3>
          <div className="pt-grid mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {PARTNERS.map((partner) => (
              <div key={partner.name} className="pt-card">
                {/* Light tile: the artwork is drawn for a light ground */}
                <div className="flex h-36 items-center justify-center overflow-hidden bg-white p-5 sm:h-40 [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
                  <Image
                    src={partner.logo}
                    alt={`${partner.name} logo`}
                    width={partner.width}
                    height={partner.height}
                    sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 45vw"
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </div>
                <p className="mt-3 font-title text-sm font-extrabold uppercase italic text-off-white">
                  {partner.name}
                </p>
                <p className="label mt-1 !text-orange">{partner.role}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tiers (hidden ones are kept in the data, not shown) */}
        {SPONSOR_TIERS.some((tier) => !tier.hidden) && (
          <div className="tier-stack mt-16 space-y-12">
            {SPONSOR_TIERS.filter((tier) => !tier.hidden).map((tier) => (
              <SponsorTierRow key={tier.id} tier={tier} />
            ))}
          </div>
        )}
      </div>

      {SHOW_LOGO_BELT && (
        <>
          {/* Logo belt */}
          <div className="mask-fade-x relative mt-20 overflow-hidden py-6">
            <div ref={marquee} className="flex w-max gap-4">
              {Array.from({ length: 2 }).map((_, half) => (
                <div
                  key={half}
                  className="flex shrink-0 gap-4"
                  aria-hidden={half === 1}
                >
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="panel slot h-16 w-44">
                      Partner logo
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Partnership contact */}
      <div id="partnership" className="shell mt-16 scroll-mt-28">
        <div className="sp-reveal panel p-5 sm:p-12">
          <div className="sec-head sec-head--center">
            <h3 className="sec-title sec-title--sm">
              Interested in sponsoring Battle Arena?
            </h3>
            <p className="sec-lede">
              Tell us which tier fits and we will send the partnership deck, the
              audience numbers and the broadcast plan.
            </p>
          </div>
          <div className="sec-actions sec-actions--center mt-8">
            {EVENT.emails.map((email, i) => (
              <a
                key={email}
                href={`mailto:${email}?subject=Battle%20Arena%20sponsorship`}
                className={`btn-blade max-sm:!px-3 max-sm:!text-[0.78rem] max-sm:!whitespace-normal max-sm:break-all ${i === 0 ? "btn-blade--solid" : "btn-blade--outline"}`}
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

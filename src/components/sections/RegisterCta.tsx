"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
import { EVENT } from "@/lib/content";
import ArrowIcon from "@/components/ui/ArrowIcon";

export default function RegisterCta() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      reveal(".rg-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });

      // The arena drifts slower than the page.
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".rg-scene",
          { yPercent: -8 },
          {
            yPercent: 8,
            ease: "none",
            scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      });
    },
    { scope: root }
  );

  return (
    <section
      ref={root}
      id="register"
      className="relative isolate scroll-mt-24 overflow-hidden pb-36 pt-16 sm:pb-44 sm:pt-20"
    >
      {/* The arena from the hero, after the fight */}
      <div aria-hidden className="rg-scene">
        <Image
          src="/hero-frames/desktop/frame-041.webp"
          alt=""
          fill
          sizes="100vw"
          className="scale-110"
        />
      </div>

      <div className="shell">
        <div className="rg-reveal sec-head sec-head--center">
          <span className="sec-eyebrow">Entries open {EVENT.registrationWindow}</span>
          <h2 className="sec-title !text-[clamp(2.4rem,6.4vw,4.8rem)]">
            Ready to enter the <em>arena?</em>
          </h2>
          <p className="sec-lede">
            Build your bot, bring your team, and take your place in the circle. Registration
            closes 31 January 2027 and brackets are drawn the same week.
          </p>
        </div>

        <div className="rg-reveal sec-actions sec-actions--center mt-10">
          {/* TODO: point at the real registration form once it exists. */}
          <a href="/register" className="btn-blade btn-blade--solid">
            Register Now
            <ArrowIcon />
          </a>
          <a href="#categories" className="btn-blade btn-blade--outline">
            Check Eligibility First
          </a>
        </div>

        <p className="rg-reveal label mt-8 text-center">{EVENT.venue}</p>
      </div>
    </section>
  );
}

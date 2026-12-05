"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal, splitWords, prefersReducedMotion } from "@/lib/gsap";
import StarButton from "@/components/ui/StarButton";

export default function EventPitch() {
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const words = splitWords(heading.current!);
      if (!prefersReducedMotion()) {
        gsap.from(words, {
          yPercent: 110,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.08,
          scrollTrigger: { trigger: heading.current, start: "top 85%" },
        });
      }

      reveal(".pitch-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 72%" },
      });

      // Counters tick up as their card lands — or land on their value outright
      // when motion is reduced.
      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
        const target = Number(el.dataset.count);
        const decimals = Number(el.dataset.decimals ?? 0);

        if (prefersReducedMotion()) {
          el.textContent = target.toFixed(decimals);
          return;
        }

        const proxy = { v: 0 };
        gsap.to(proxy, {
          v: target,
          duration: 1.6,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 88%" },
          onUpdate: () => {
            el.textContent = proxy.v.toFixed(decimals);
          },
        });
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} id="event" className="relative overflow-hidden pb-24 pt-[68vw] sm:pb-32 md:pt-32">
      {/* Arena photo, darkened so the copy stays readable. On phones it is a
          banner showing both robots; from md up it fills the section. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/3] md:bottom-0 md:aspect-auto"
      >
        <Image
          src="/assets/images/backgrounds/arena-sparks.jpg"
          alt=""
          fill
          loading="eager"
          sizes="100vw"
          className="object-cover object-[41%_center] md:object-[60%_center]"
        />
        <div className="absolute inset-0 hidden bg-abyss/70 md:block" />
        <div className="absolute inset-0 bg-gradient-to-b from-abyss/60 via-transparent via-60% to-abyss md:from-abyss md:via-50%" />
      </div>

      <div className="shell relative grid gap-14 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div>
          <h2
            ref={heading}
            className="font-display text-[clamp(2rem,5.2vw,3.6rem)] leading-[1.02] text-chrome"
          >
            WHAT IS BATTLE ARENA?
          </h2>

          <p className="pitch-reveal mt-7 max-w-xl text-base leading-relaxed text-light-grey sm:text-lg">
            Battle Arena is the robot-combat series run by the IEEE RAS Student Branch
            Chapter at SLIIT. It opens with the{" "}
            <strong className="font-semibold text-off-white">Mini Battle</strong> — a sumo
            duel fought inside a circular ring, where two bots push, lift and out-drive each
            other until one is forced out.
          </p>
          <p className="pitch-reveal mt-4 max-w-xl text-base leading-relaxed text-light-grey sm:text-lg">
            School and University teams run their own brackets to their own champion. Build
            it, test it, then prove it in the circle.
          </p>

          <div className="pitch-reveal mt-9">
            <StarButton href="#categories">
              Check Eligibility
              <span aria-hidden>→</span>
            </StarButton>
          </div>
        </div>

        {/* Bento */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card-bento pitch-reveal p-7">
            <span
              data-count="2"
              className="block font-display text-5xl leading-none text-off-white"
            >
              0
            </span>
            <span className="mt-3 block font-semibold text-off-white">Categories</span>
            <span className="mt-1 block text-xs uppercase tracking-[0.16em] text-muted-grey">
              School and University
            </span>
          </div>

          <div className="card-bento pitch-reveal p-7">
            <span className="flex items-baseline gap-1">
              <span
                data-count="1.5"
                data-decimals="1"
                className="font-display text-5xl leading-none text-amber"
              >
                0
              </span>
              <span className="font-display text-2xl text-amber">kg</span>
            </span>
            <span className="mt-3 block font-semibold text-off-white">Mini Class</span>
            <span className="mt-1 block text-xs uppercase tracking-[0.16em] text-muted-grey">
              Maximum robot weight
            </span>
          </div>

          <div className="card-bento card-bento--hot pitch-reveal p-7 sm:col-span-2">
            <div className="flex items-start justify-between gap-6">
              <div>
                <span className="font-display text-3xl leading-none text-chrome sm:text-4xl">
                  SUMO FORMAT
                </span>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-light-grey">
                  Two bots enter a circular ring. Force your opponent out to take the round.
                  No projectiles, no fire — just drive, grip and leverage.
                </p>
              </div>
              <div
                aria-hidden
                className="ring-motif hidden h-20 w-20 shrink-0 rounded-full border border-orange/30 sm:block"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

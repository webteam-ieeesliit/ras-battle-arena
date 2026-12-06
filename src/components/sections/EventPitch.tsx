"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal, prefersReducedMotion } from "@/lib/gsap";
import ArrowIcon from "@/components/ui/ArrowIcon";

const CATEGORY_NAMES = ["School", "University"];

export default function EventPitch() {
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      // Heading wiped in left to right, as the hero title is.
      if (!prefersReducedMotion()) {
        gsap.fromTo(
          heading.current,
          { clipPath: "inset(-20% 100% -20% -5%)", x: -24 },
          {
            clipPath: "inset(-20% -5% -20% -5%)",
            x: 0,
            duration: 0.9,
            ease: "power4.inOut",
            clearProps: "clipPath",
            scrollTrigger: { trigger: heading.current, start: "top 85%" },
          }
        );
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
    <section ref={root} id="event" className="relative overflow-clip py-24 sm:py-32">
      {/* Arena photo behind the whole section, darkened so the copy stays
          readable. From md up it fills the section, its dark left side behind
          the copy. On phones the section is far taller than the screen, so the
          photo is held to one screen and stays put while the copy scrolls
          over it, keeping the ring in view rather than a stretched blur. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="sticky top-0 h-[100svh] md:absolute md:inset-0 md:h-auto">
          <Image
            src="/assets/images/backgrounds/background-1.png"
            alt=""
            fill
            loading="eager"
            sizes="100vw"
            className="object-cover object-[76%_center] md:object-[65%_center]"
          />
          {/* Phones: dark behind the copy at the top, the ring left clear below */}
          <div className="absolute inset-0 bg-gradient-to-b from-abyss/90 via-abyss/60 via-45% to-abyss/25 md:hidden" />
          <div className="absolute inset-0 hidden bg-abyss/60 md:block" />
          <div className="absolute inset-0 hidden bg-gradient-to-b from-abyss via-transparent via-50% to-abyss md:block" />
        </div>
        {/* Section edges fade into the page */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-abyss to-transparent md:hidden" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-abyss to-transparent md:hidden" />
      </div>

      <div className="shell relative grid gap-14 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div>
          <span className="pitch-reveal sec-eyebrow">The event</span>
          <h2 ref={heading} className="sec-title">
            What is Battle <em>Arena?</em>
          </h2>

          <p className="pitch-reveal sec-lede">
            Battle Arena is a robotics combat event series organized by the IEEE Robotics and
            Automation Society (RAS), Student Branch Chapter of SLIIT.
          </p>
          <p className="pitch-reveal sec-lede !mt-4">
            Bringing together school and university students, the event challenges
            participants to design, build and compete with robots in an exciting combat
            environment.
          </p>
          <p className="pitch-reveal sec-lede !mt-4">
            From the <strong className="font-semibold text-off-white">Mini Battle</strong> to
            the headline <strong className="font-semibold text-off-white">Final Battle</strong>,
            participants get the opportunity to put their skills, creativity and
            problem-solving abilities to the test.
          </p>

          <div className="pitch-reveal sec-actions mt-9">
            <a href="#categories" className="btn-blade btn-blade--outline">
              Check Eligibility
              <ArrowIcon />
            </a>
          </div>
        </div>

        {/* Key facts */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="pitch-reveal panel col-span-2 grid items-center gap-5 p-5 sm:grid-cols-[auto_1fr] sm:gap-6 sm:p-6 xl:gap-8 xl:p-7">
            {/* The count, with its name */}
            <div className="flex items-end gap-4 sm:block">
              <span data-count="2" className="num block text-6xl sm:text-7xl">
                0
              </span>
              <span className="label mb-1 block sm:mt-3">Categories</span>
            </div>

            {/* The two categories, named large */}
            <div className="grid grid-cols-2 gap-y-3 sm:border-l sm:border-white/10 sm:pl-6 lg:grid-cols-1 xl:pl-8">
              {CATEGORY_NAMES.map((name, i) => (
                <div key={name} className={
                    i
                      ? "border-l border-white/10 pl-4 sm:pl-6 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-3"
                      : "pr-4 sm:pr-6 lg:pr-0"
                  }>
                  <span className="label !text-orange">0{i + 1}</span>
                  <span className="mt-2 block font-title text-xl font-black uppercase italic leading-none text-off-white min-[400px]:text-2xl lg:text-3xl">
                    {name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pitch-reveal panel panel--hot col-span-2 p-5 sm:col-span-1 sm:p-7">
            <span className="slab" aria-hidden />
            <h3 className="sec-title sec-title--sm mt-4">Mini Battle</h3>
            <span className="label mt-3 block">Sumo battle</span>
            <p className="mt-3 text-sm leading-relaxed text-light-grey">
              Two bots enter a circular ring. Force your opponent out to take the round. No
              projectiles, no fire: just drive, grip and leverage.
            </p>
          </div>

          <div className="pitch-reveal panel panel--hot col-span-2 p-5 sm:col-span-1 sm:p-7">
            <span className="slab" aria-hidden />
            <h3 className="sec-title sec-title--sm mt-4">Final Battle</h3>
            <span className="label mt-3 block">The main battle</span>
            <p className="mt-3 text-sm leading-relaxed text-light-grey">
              To be announced. Format and details will be revealed closer to the day.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

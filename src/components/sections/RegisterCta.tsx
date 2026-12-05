"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
import { EVENT } from "@/lib/content";
import StarButton from "@/components/ui/StarButton";

export default function RegisterCta() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      reveal(".rg-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });

      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        // Idle float, the same drift as the hero bot; offset so the two
        // never bob in step.
        gsap.utils.toArray<HTMLElement>(".rg-bot").forEach((bot, i) => {
          gsap.to(bot, {
            y: 22,
            duration: 4.5,
            delay: i * 1.2,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        });
        gsap.to(".rg-bot", {
          yPercent: -16,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        });
        // Slow breath on the ring behind the CTA.
        gsap.to(".rg-ring", {
          scale: 1.08,
          opacity: 0.75,
          duration: 3.4,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
      });
    },
    { scope: root }
  );

  return (
    <section
      ref={root}
      id="register"
      className="relative scroll-mt-24 overflow-hidden py-48 sm:py-56 lg:py-36"
    >
      <div
        aria-hidden
        className="rg-ring pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-orange/20 opacity-50"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[100px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,107,26,0.18), transparent 68%)",
        }}
      />

      {/* Floating renders: opposite corners on phones, either side on desktop. */}
      <Image
        src="/assets/images/bots/bot-hook-forks.webp"
        alt=""
        aria-hidden
        width={800}
        height={533}
        loading="eager"
        className="rg-bot pointer-events-none absolute -left-6 top-8 h-auto w-48 opacity-80 drop-shadow-[0_30px_50px_rgba(0,0,0,0.6)] sm:w-60 lg:-left-20 lg:bottom-10 lg:top-auto lg:w-[360px]"
      />
      <Image
        src="/assets/images/bots/bot-chassis.webp"
        alt=""
        aria-hidden
        width={800}
        height={533}
        loading="eager"
        className="rg-bot pointer-events-none absolute -right-8 bottom-4 h-auto w-48 opacity-70 drop-shadow-[0_30px_50px_rgba(0,0,0,0.6)] sm:w-60 lg:-right-24 lg:bottom-6 lg:w-[360px]"
      />

      <div className="shell relative text-center">
        <p className="rg-reveal eyebrow">Entries open {EVENT.registrationWindow}</p>
        <h2 className="rg-reveal mx-auto mt-5 max-w-3xl font-display text-[clamp(2.2rem,6vw,4.2rem)] leading-[1.0] text-chrome">
          READY TO ENTER THE ARENA?
        </h2>
        <p className="rg-reveal mx-auto mt-6 max-w-xl text-light-grey sm:text-lg">
          Build your bot, bring your team, and take your place in the circle. Registration
          closes 27 January 2027 — brackets are drawn the same week.
        </p>

        <div className="rg-reveal btn-group mt-10 flex flex-wrap items-center justify-center gap-3">
          {/* TODO: point at the real registration form once it exists. */}
          <a href="/register" className="btn btn-primary">
            Register Now
            <span aria-hidden>→</span>
          </a>
          <StarButton href="#categories">
            Check Eligibility First
          </StarButton>
        </div>

        <p className="rg-reveal mt-7 text-xs uppercase tracking-[0.18em] text-muted-grey">
          {EVENT.venue}
        </p>
      </div>
    </section>
  );
}

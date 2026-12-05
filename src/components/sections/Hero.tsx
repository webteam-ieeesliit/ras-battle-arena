"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, splitWords, prefersReducedMotion } from "@/lib/gsap";
import { EVENT } from "@/lib/content";
import StarButton from "@/components/ui/StarButton";

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const line1 = useRef<HTMLSpanElement>(null);
  const line2 = useRef<HTMLSpanElement>(null);
  const bot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const words = [
        ...splitWords(line1.current!),
        ...splitWords(line2.current!),
      ];

      // Reduced motion: show the hero as it ends up, skip the whole overture.
      if (prefersReducedMotion()) {
        gsap.set([".hero-eyebrow", ".hero-tagline", ".hero-pitch", ".hero-actions"], {
          opacity: 1,
          y: 0,
        });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from(ring.current, {
        scale: 0.65,
        opacity: 0,
        rotate: -25,
        duration: 1.6,
        ease: "power2.out",
      })
        .from(
          ".hero-wordmark",
          { opacity: 0, scale: 1.18, duration: 1.4 },
          "-=1.3"
        )
        .to(".hero-eyebrow", { opacity: 1, y: 0, duration: 0.6 }, "-=1.0")
        // The headline rises word by word out of its own mask.
        .from(words, { yPercent: 115, duration: 1, stagger: 0.07 }, "-=0.75")
        .to(".hero-tagline", { opacity: 1, y: 0, duration: 0.6 }, "-=0.5")
        .to(".hero-pitch", { opacity: 1, y: 0, duration: 0.7 }, "-=0.4")
        .to(".hero-actions", { opacity: 1, y: 0, duration: 0.7 }, "-=0.45")
        .from(
          bot.current,
          { yPercent: 18, opacity: 0, scale: 0.92, duration: 1.3, ease: "back.out(1.2)" },
          "-=1.1"
        );

      const mm = gsap.matchMedia();

      mm.add(
        {
          motionOK: "(prefers-reduced-motion: no-preference)",
          desktop: "(min-width: 1024px)",
        },
        (ctx) => {
          const { motionOK, desktop } = ctx.conditions as Record<string, boolean>;
          if (!motionOK) return;

          // Idle drift, so the bot never sits perfectly still.
          gsap.to(bot.current, {
            y: 22,
            duration: 4.5,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
          gsap.to(ring.current, {
            rotate: 360,
            duration: 90,
            ease: "none",
            repeat: -1,
          });

          // Hero recedes as the next section arrives.
          gsap.to(".hero-content", {
            y: -90,
            opacity: 0,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
          gsap.to(bot.current, {
            yPercent: 26,
            scale: 1.08,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });

          if (!desktop) return;

          // Pointer parallax — a few pixels of depth, nothing dizzying.
          const xBot = gsap.quickTo(bot.current, "x", { duration: 0.9, ease: "power3" });
          const yBot = gsap.quickTo(bot.current, "y", { duration: 0.9, ease: "power3" });
          const xRing = gsap.quickTo(ring.current, "x", { duration: 1.2, ease: "power3" });

          const onMove = (e: PointerEvent) => {
            const dx = e.clientX / window.innerWidth - 0.5;
            const dy = e.clientY / window.innerHeight - 0.5;
            xBot(dx * 46);
            yBot(dy * 26);
            xRing(dx * -28);
          };
          window.addEventListener("pointermove", onMove);
          return () => window.removeEventListener("pointermove", onMove);
        }
      );
    },
    { scope: root }
  );

  return (
    <section
      ref={root}
      id="top"
      className="relative flex min-h-[100svh] items-center overflow-hidden pb-28 pt-28 sm:pb-32 sm:pt-32"
    >
      {/* ---- Atmosphere ---- */}
      <div aria-hidden className="absolute inset-0 bg-grid opacity-[0.55]" />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[58%] h-[780px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,107,26,0.22) 0%, rgba(255,107,26,0.06) 45%, transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-72"
        style={{ background: "linear-gradient(180deg, transparent, #0B0C10)" }}
      />

      {/* Sumo ring motif */}
      <div
        ref={ring}
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[56%] h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 sm:h-[760px] sm:w-[760px]"
      >
        <div className="absolute inset-0 rounded-full border border-orange/20" />
        <div className="absolute inset-[9%] rounded-full border border-dashed border-orange/15" />
        <div className="absolute inset-[22%] rounded-full border border-amber/10" />
      </div>

      {/* Oversized background wordmark */}
      <span
        aria-hidden
        className="hero-wordmark pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 select-none whitespace-nowrap font-display text-[17vw] leading-none text-steel/20"
      >
        ARENA
      </span>

      {/* Hero bot — a backdrop, anchored to the floor of the section */}
      <div
        ref={bot}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -bottom-[5%] z-0 mx-auto w-[min(78vw,560px)]"
      >
        <Image
          src="/assets/images/bots/bot-combat-vehicle.webp"
          alt=""
          width={900}
          height={600}
          priority
          className="h-auto w-full drop-shadow-[0_40px_70px_rgba(0,0,0,0.8)]"
        />
        {/* Scrim so the copy always clears the render */}
        <div
          className="absolute inset-x-0 top-0 h-2/3"
          style={{ background: "linear-gradient(180deg, #0B0C10 8%, transparent)" }}
        />
      </div>

      {/* ---- Content ---- */}
      <div className="shell relative z-10">
        <div className="hero-content mx-auto max-w-3xl text-center">
          <p className="hero-eyebrow eyebrow pre-reveal translate-y-4">
            {EVENT.organiser} presents
          </p>

          {/* The padding on the word spans stops the italic overhang being clipped. */}
          <h1 className="mt-5 font-hero text-[clamp(4rem,14vw,8.5rem)] font-extrabold italic leading-[0.88] [&_span_span]:px-[0.08em]">
            <span ref={line1} className="block text-chrome">
              BATTLE
            </span>
            <span ref={line2} className="block text-ember">
              ARENA
            </span>
          </h1>

          <p className="hero-tagline pre-reveal mt-5 translate-y-4 font-display text-lg tracking-[0.3em] text-amber sm:text-2xl">
            BUILD. TEST. BATTLE.
          </p>

          <p className="hero-pitch pre-reveal mx-auto mt-6 max-w-xl translate-y-4 text-base leading-relaxed text-light-grey sm:text-lg">
            {EVENT.pitch}
          </p>

          <div className="hero-actions pre-reveal mt-9 btn-group flex translate-y-4 flex-wrap items-center justify-center gap-3">
            <a href="#register" className="btn btn-primary">
              Register Now
              <span aria-hidden>→</span>
            </a>
            <StarButton href="#event">
              Explore the Arena
            </StarButton>
          </div>
        </div>
      </div>
    </section>
  );
}

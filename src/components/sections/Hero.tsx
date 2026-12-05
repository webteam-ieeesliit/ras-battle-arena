"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { HERO } from "@/lib/content";
import EmberField, { type EmberControl } from "@/components/sections/hero/EmberField";
import HeroFrames, { FRAME_COUNT, type FramesStatus } from "@/components/sections/hero/HeroFrames";
import type { FramePlayer } from "@/components/sections/hero/framePlayer";

/**
 * How far the hero scrolls (as a share of its own height) while the battle
 * plays. The fight is over before the arena leaves the screen, so it is seen
 * in full without holding the visitor back.
 */
const PLAY_DISTANCE = 0.85;

/**
 * The cinematic hero. Built in independent layers, back to front:
 *
 *   .hero-bg            dark base shown until the first frame decodes
 *   .hero-frames        the robot battle, an image sequence on a canvas
 *   .hero-stage         lighting that reacts to the fight (ring glow, flash)
 *   .hero-smoke-layer   drifting smoke
 *   .hero-embers        canvas sparks (EmberField)
 *   .hero-vignette      grading
 *   .hero-content       copy and calls to action
 *   .hero-cue-wrap      scroll indicator
 *
 * Two GSAP timelines drive it:
 *   1. The entrance, played once on load.
 *   2. A scrubbed scroll timeline. There is no pin: the page scrolls on as
 *      normal and the battle frames play while the hero passes by. The copy
 *      scrolls with the page and is not animated away.
 * Lenis (SmoothScroll) feeds ScrollTrigger, so the frames follow the
 * smoothed scroll position.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const embers = useRef<EmberControl>({ intensity: 1 });
  const player = useRef<FramePlayer | null>(null);
  const [frames, setFrames] = useState<FramesStatus>("loading");

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        // Show the finished composition, still.
        gsap.set(".pre-reveal", { opacity: 1 });
        gsap.set(".hero-desc, .hero-cue", { y: 0 });
        return;
      }

      // ---------------------------------------------------------------
      // 1. Entrance (about 1.6s, buttons usable after ~1.2s)
      // ---------------------------------------------------------------
      // Read before the entrance overrides it inline.
      const eyebrow = root.current!.querySelector<HTMLElement>(".hero-eyebrow");
      const eyebrowSpacing = eyebrow ? getComputedStyle(eyebrow).letterSpacing : "0.42em";

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl
        .to(".hero-bg", { opacity: 1, duration: 0.4, ease: "power1.out" }, 0)
        .fromTo(
          ".hero-frames",
          { opacity: 0, filter: "brightness(0.25)" },
          { opacity: 1, filter: "brightness(1)", duration: 1, ease: "power2.out", clearProps: "filter" },
          0
        )
        .to(".hero-smoke", { opacity: 1, duration: 1, stagger: 0.08, ease: "power1.out" }, 0.2)
        .fromTo(
          ".hero-eyebrow",
          { opacity: 0, letterSpacing: "0.8em" },
          // Settles on the stylesheet's spacing (tighter on phones).
          { opacity: 1, letterSpacing: eyebrowSpacing, duration: 0.6, clearProps: "letterSpacing" },
          0.3
        )
        // The title art is wiped in left to right, then settles from a slight zoom
        .fromTo(
          ".hero-title__art",
          { opacity: 1, scale: 1.06, clipPath: "inset(-10% 100% -10% -10%)" },
          { scale: 1, clipPath: "inset(-10% -10% -10% -10%)", duration: 0.8, ease: "power4.inOut", clearProps: "clipPath" },
          0.35
        )
        .to(".hero-desc", { opacity: 1, y: 0, duration: 0.5 }, 0.85)
        .fromTo(".hero-cta--primary", { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.5 }, 0.95)
        .fromTo(".hero-cta--secondary", { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.5 }, 1)
        .to(".hero-cue", { opacity: 1, y: 0, duration: 0.5 }, 1.15);

      // Idle loops, started once the entrance has landed.
      gsap.to(".hero-cue__chev", { y: 7, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: -1, delay: tl.duration() });
      gsap.utils.toArray<HTMLElement>(".hero-smoke").forEach((el, i) => {
        gsap.to(el, {
          xPercent: i % 2 ? -8 : 8,
          yPercent: i % 2 ? 4 : -4,
          scale: 1.08,
          duration: 9 + i * 2,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
      });

      // ---------------------------------------------------------------
      // 2. Scroll: the battle plays as the hero scrolls past
      // ---------------------------------------------------------------
      const impact = (HERO.frames.impactFrame - 1) / Math.max(FRAME_COUNT - 1, 1);
      const push = Math.min(impact + 0.15, 1);
      const fx = { p: 0 };

      const st = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: () => `+=${Math.round(root.current!.offsetHeight * PLAY_DISTANCE)}`,
          // A short catch-up eases the jump between frames, so the fight
          // steps evenly even when the wheel moves in bursts.
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });

      st
        // Scroll position picks the frame
        .to(fx, { p: 1, duration: 1, onUpdate: () => player.current?.setProgress(fx.p) }, 0)
        .to(".hero-cue-wrap", { autoAlpha: 0, duration: 0.1 }, 0)
        // Lighting answers the collision
        .to(".hero-flash", { opacity: 1, duration: 0.03 }, impact)
        .to(".hero-flash", { opacity: 0, duration: 0.12 }, impact + 0.03)
        .to(embers.current, { intensity: 4.5, duration: 0.04 }, impact - 0.02)
        .to(embers.current, { intensity: 2.2, duration: push - impact }, impact + 0.04)
        .to(".hero-ringboost", { opacity: 1, duration: 0.05 }, impact)
        .to(".hero-ringboost", { opacity: 0.35, duration: push - impact }, impact + 0.06)
        .to(embers.current, { intensity: 1, duration: Math.max(1 - push, 0.01) }, push);

      // The arena drifts down a little as the page scrolls, so the robots
      // stay on screen for the whole fight. Camera only; the robots' motion
      // comes from the frames.
      gsap.to(".hero-scene", {
        yPercent: 40,
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    },
    { scope: root }
  );

  return (
    <section
      ref={root}
      id="top"
      data-frames={frames}
      className="hero relative h-[100svh] min-h-[560px] overflow-hidden bg-abyss"
    >
      {/* ---- Scene: background, battle frames, lighting, atmosphere ---- */}
      <div className="hero-scene absolute inset-0">
        <div className="hero-bg pre-reveal absolute inset-0" aria-hidden>
          <div className="hero-bg__haze absolute inset-0" />
        </div>

        <HeroFrames player={player} onStatus={setFrames} />

        <div className="hero-stage pointer-events-none absolute inset-0" aria-hidden>
          <div className="hero-ringboost" />
          <div className="hero-flash" />
        </div>

        <div className="hero-smoke-layer pointer-events-none absolute inset-0" aria-hidden>
          <span className="hero-smoke hero-smoke--1 pre-reveal" />
          <span className="hero-smoke hero-smoke--2 pre-reveal" />
          <span className="hero-smoke hero-smoke--3 pre-reveal" />
          <span className="hero-smoke hero-smoke--4 pre-reveal" />
        </div>
        <EmberField control={embers} className="hero-embers pointer-events-none absolute inset-0 h-full w-full" />
      </div>

      <div className="hero-vignette pointer-events-none absolute inset-0" aria-hidden />

      {/* ---- Content ---- */}
      <div className="hero-content">
        <p className="hero-eyebrow pre-reveal">
          {HERO.eyebrow}
        </p>

        <h1 className="hero-title">
          <span className="sr-only">Battle Arena</span>
          {/* Artwork only: not selectable, draggable or clickable, so a
              right-click or long-press never offers it for saving. */}
          <span className="hero-title__art pre-reveal" aria-hidden>
            <Image
              src="/assets/images/title-trimmed.png"
              alt=""
              width={1819}
              height={547}
              priority
              draggable={false}
              sizes="(max-width: 767px) 88vw, 640px"
            />
          </span>
        </h1>

        <p className="hero-desc pre-reveal translate-y-4">
          {HERO.description.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>

        <div className="hero-actions">
          <div className="hero-cta--primary pre-reveal">
            <a href={HERO.primaryCta.href} className="btn-blade btn-blade--solid">
              {HERO.primaryCta.label}
              <ArrowIcon />
            </a>
          </div>
          <div className="hero-cta--secondary pre-reveal">
            <a href={HERO.secondaryCta.href} className="btn-blade btn-blade--outline">
              {HERO.secondaryCta.label}
            </a>
          </div>
        </div>
      </div>

      {/* ---- Scroll indicator ---- */}
      <div className="hero-cue-wrap">
        <a href="#event" className="hero-cue pre-reveal translate-y-3" aria-label="Scroll to explore">
          <span className="hero-cue__label">Scroll to explore</span>
          <svg className="hero-cue__chev" viewBox="0 0 28 16" aria-hidden>
            <path d="M2 2l12 11L26 2" />
          </svg>
        </a>
      </div>
    </section>
  );
}

function ArrowIcon() {
  return (
    <svg className="btn-blade__arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden>
      <path d="M3 10h13M11 4.5 16.5 10 11 15.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

let instance: Lenis | null = null;

/** The app's one Lenis instance, or null (reduced motion, or before mount). */
export function getLenis(): Lenis | null {
  return instance;
}

/**
 * Smooth scrolling for the whole page, driven by GSAP's ticker so Lenis,
 * ScrollTrigger and every scrubbed timeline advance in the same frame. This
 * is the integration Lenis documents for GSAP:
 *   lenis.on("scroll", ScrollTrigger.update)
 *   gsap.ticker.add((t) => lenis.raf(t * 1000))
 *   gsap.ticker.lagSmoothing(0)
 *
 * Mount it once (the landing page does). Touch devices keep native scrolling
 * (Lenis' default), and visitors who prefer reduced motion get plain native
 * scrolling with no Lenis at all.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (instance || prefersReducedMotion()) return;

    const lenis = new Lenis({
      lerp: 0.1,
      // In-page links (#timeline, #register...) scroll through Lenis, so
      // they glide like the wheel does and honour each section's
      // scroll-margin-top.
      anchors: true,
      // GSAP's ticker drives it below; no second requestAnimationFrame loop.
      autoRaf: false,
    });
    instance = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    // A dropped frame must not make GSAP jump time and desync from Lenis.
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      instance = null;
    };
  }, []);

  return null;
}

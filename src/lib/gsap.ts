"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);
// A phone's address bar sliding away must not re-measure pinned sections.
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * Wraps every word of an element in a span, and each word's glyphs in an inner
 * span, so a timeline can stagger them. Written by hand rather than pulled from
 * SplitText so the animation never depends on a plugin build being present.
 *
 * Returns the inner spans, outermost-first, ready to hand to gsap.from().
 */
export function splitWords(el: HTMLElement): HTMLElement[] {
  const text = el.textContent ?? "";

  // A gradient clipped to text (.text-chrome / .text-ember) is painted by the
  // element that owns the glyphs. Once the words move into their own masking
  // spans the parent has no text left to clip to, so the fill has to travel
  // with them — otherwise the heading renders invisible.
  const computed = getComputedStyle(el);
  const gradient =
    computed.backgroundImage !== "none" &&
    (computed.webkitBackgroundClip === "text" || computed.backgroundClip === "text")
      ? computed.backgroundImage
      : null;

  el.textContent = "";
  if (gradient) el.style.backgroundImage = "none";

  const inners: HTMLElement[] = [];

  text.split(/(\s+)/).forEach((chunk) => {
    if (!chunk.trim()) {
      el.appendChild(document.createTextNode(" "));
      return;
    }
    const outer = document.createElement("span");
    outer.style.display = "inline-block";
    outer.style.overflow = "hidden";
    outer.style.verticalAlign = "top";

    const inner = document.createElement("span");
    inner.style.display = "inline-block";
    inner.textContent = chunk;

    if (gradient) {
      inner.style.backgroundImage = gradient;
      inner.style.webkitBackgroundClip = "text";
      inner.style.backgroundClip = "text";
      inner.style.color = "transparent";
    }

    outer.appendChild(inner);
    el.appendChild(outer);
    inners.push(inner);
  });

  return inners;
}

/** Standard entrance used by most sections, so the page reads as one system. */
export const REVEAL = {
  y: 44,
  opacity: 0,
  duration: 0.9,
  ease: "power3.out",
} as const;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Section entrance. When the visitor has asked for reduced motion the content
 * is simply shown — no travel, no scroll-linked fade — instead of being left
 * at the opacity: 0 that gsap.from() would otherwise set.
 */
export function reveal(targets: gsap.TweenTarget, vars: gsap.TweenVars = {}) {
  if (prefersReducedMotion()) {
    gsap.set(targets, { opacity: 1, y: 0, clearProps: "transform" });
    return;
  }
  gsap.from(targets, { ...REVEAL, ...vars });
}

export { gsap, ScrollTrigger, useGSAP };

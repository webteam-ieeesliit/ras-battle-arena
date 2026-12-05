"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { HERO } from "@/lib/content";
import manifest from "../../../../public/hero-frames/manifest.json";
import { FramePlayer } from "@/components/sections/hero/framePlayer";

export type FramesStatus = "loading" | "ready" | "error";

/** Frames in the battle sequence, read from the manifest at build time. */
export const FRAME_COUNT = manifest.count;

/**
 * The battle sequence canvas and its loading indicator. The FramePlayer it
 * creates is handed back through `player`, and the hero's scroll timeline
 * drives it from there. React renders this once; loading progress is written
 * straight to the DOM and only the ready/error moments reach React state.
 */
export default function HeroFrames({
  player,
  onStatus,
}: {
  player: MutableRefObject<FramePlayer | null>;
  onStatus: (status: FramesStatus) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const reduce = prefersReducedMotion();
    const phone = window.matchMedia("(max-width: 767px)").matches;

    let instance: FramePlayer;
    try {
      instance = new FramePlayer({
        canvas: el,
        base: HERO.frames.base,
        manifest,
        // Phones get the lighter set: a third of the bytes and the memory.
        set: phone ? "mobile" : "desktop",
        // Reduced motion: the opening frame as a still, nothing else loaded.
        only: reduce ? [1] : undefined,
        focusX: 0.5,
        focusY: 0.72,
        // Narrow screens zoom out rather than crop a robot off either side.
        minVisibleWidth: 0.64,
        onProgress: (loaded, total) => {
          const p = loaded / total;
          if (bar.current) bar.current.style.transform = `scaleX(${p})`;
          if (label.current) label.current.textContent = `${Math.round(p * 100)}%`;
        },
        onReady: () => onStatus("ready"),
        onError: () => onStatus("error"),
      });
    } catch {
      onStatus("error");
      return;
    }
    player.current = instance;

    return () => {
      instance.destroy();
      if (player.current === instance) player.current = null;
    };
  }, [player, onStatus]);

  return (
    <>
      <canvas ref={canvas} className="hero-frames pre-reveal" aria-hidden />
      <div className="hero-loader" role="status" aria-live="polite">
        <span className="hero-loader__text">
          Powering up the arena <span ref={label}>0%</span>
        </span>
        <span className="hero-loader__track" aria-hidden>
          <span ref={bar} className="hero-loader__bar" />
        </span>
      </div>
    </>
  );
}

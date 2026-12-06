"use client";

import { useEffect } from "react";

/**
 * Discourages saving the site's artwork: no right-click / long-press menu and
 * no dragging on images and canvases. Anything inside an element marked
 * `data-allow-save` (the committee photos) is left alone.
 *
 * This is a deterrent only. An image a browser can show can always be taken
 * from its developer tools or a screenshot; see globals.css for the matching
 * CSS (no iOS save callout, no selection, no drag ghost).
 */
export default function ImageGuard() {
  useEffect(() => {
    const guarded = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      if (target.closest("[data-allow-save]")) return false;
      return target.closest("img, canvas, picture, svg image") !== null;
    };
    const block = (e: Event) => {
      if (guarded(e.target)) e.preventDefault();
    };

    document.addEventListener("contextmenu", block);
    document.addEventListener("dragstart", block);
    return () => {
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("dragstart", block);
    };
  }, []);

  return null;
}

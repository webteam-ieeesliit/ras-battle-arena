import type { ReactNode } from "react";

/**
 * A crisp edge with light travelling round it, and a soft bloom outside.
 * Wraps any content; match the child's corner radius to 1.25rem (.card-bento).
 * Styles live under "Frame border" in globals.css.
 */
export default function FrameBorder({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`frame-border ${className}`}>
      {/* Blur sits on the parent so it is not clipped by the ring's mask. */}
      <span aria-hidden className="frame-border__glow">
        <span className="frame-border__ring" />
      </span>
      {children}
      <span aria-hidden className="frame-border__ring" />
    </div>
  );
}

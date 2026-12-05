"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import StarBorder from "@/components/ui/StarBorder";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
  /** Renders a link instead of a button. */
  href?: string;
  children: ReactNode;
  /** The standard pill size and frosted surface. Off for icon and tab buttons. */
  pill?: boolean;
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
};

const PILL =
  "min-h-[3.5rem] px-8 py-3 font-bold tracking-[0.02em] backdrop-blur-md transition-[transform,color] hover:-translate-y-0.5 hover:!text-orange";

/**
 * The site's non-orange button: a dark glass pill with StarBorder revealed on
 * hover and focus. Change the effect here and every such button follows.
 */
export default function StarButton({
  href,
  className = "",
  children,
  pill = true,
  ...rest
}: Props) {
  const as = href === undefined ? "button" : href.startsWith("/") ? Link : "a";

  return (
    <StarBorder
      as={as}
      {...(href === undefined ? null : { href })}
      color="#ff6b1a"
      trailColor="#ff6b1a"
      duration={4}
      direction="clockwise"
      stars={1}
      trailLength={0.1}
      thickness={1}
      radius={999}
      glow={0.4}
      hover="reveal"
      sparkle
      clickPulse
      backgroundColor="rgba(43, 47, 58, 0.5)"
      textColor="var(--off-white)"
      borderColor="var(--hairline-strong)"
      className={`${pill ? PILL : ""} ${className}`}
      {...rest}
    >
      {children}
    </StarBorder>
  );
}

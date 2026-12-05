import type { CSSProperties, ElementType, ReactNode } from "react";

export type StarBorderProps = {
  as?: ElementType;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  color?: string;
  trailColor?: string;
  duration?: number;
  direction?: "clockwise" | "counterclockwise";
  stars?: number;
  trailLength?: number;
  thickness?: number;
  radius?: number;
  glow?: number;
  sparkle?: boolean;
  hover?: "lap" | "brighten" | "reveal" | "none";
  clickPulse?: boolean;
  theme?: "dark" | "light";
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  /** Anything else is passed to the rendered element. */
  [prop: string]: unknown;
};

declare const StarBorder: (props: StarBorderProps) => ReactNode;
export default StarBorder;

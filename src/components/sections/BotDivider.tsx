"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";

export type DividerBot = {
  src: string;
  width: number;
  height: number;
  /** Edge it drives in from, and the side it parks on. */
  side: "left" | "right";
  /** Mirror the art so it faces into the page. */
  flip?: boolean;
};

const COMBAT_VEHICLE: DividerBot[] = [
  {
    src: "/assets/images/bots/bot-combat-vehicle.webp",
    width: 900,
    height: 600,
    side: "right",
    flip: true,
  },
];

/**
 * Combat bots parked on the seam between two sections.
 *
 * Each drives in from its own edge as the seam scrolls up the screen, nose
 * dipped as it brakes, then creeps on a little as the seam leaves. They move
 * only with the scroll and hold still otherwise.
 *
 * The wrapper takes no height, so the sections around it keep their spacing.
 */
export default function BotDivider({ bots = COMBAT_VEHICLE }: { bots?: DividerBot[] }) {
  const root = useRef<HTMLDivElement>(null);
  const pair = bots.length > 1;

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current,
          // The drive-in takes most of a screen of scroll, so it reads as
          // driving rather than a snap.
          start: "top bottom",
          end: "top 10%",
          scrub: 1.2,
        },
      });

      gsap.utils.toArray<HTMLElement>(".bd-drive").forEach((el) => {
        // +1 comes in from the right, -1 from the left.
        const dir = el.dataset.side === "left" ? -1 : 1;
        tl
          // Drive in and brake
          .fromTo(
            el,
            { xPercent: 110 * dir, rotate: 4 * dir },
            { xPercent: 0, rotate: 0, ease: "sine.out", duration: 0.8 },
            0
          )
          // Creep on as it leaves
          .to(el, { xPercent: -10 * dir, duration: 0.2 }, 0.8);
      });

      tl.fromTo(
        ".bd-glow",
        { opacity: 0, scaleX: 0.4 },
        { opacity: 1, scaleX: 1, duration: 0.8 },
        0
      );
    },
    { scope: root }
  );

  return (
    <div
      ref={root}
      aria-hidden
      className="pointer-events-none relative z-10 h-0 overflow-x-clip"
    >
      <div className="shell relative">
        {bots.map((bot) => (
          <div
            key={bot.src}
            className={`absolute top-0 -translate-y-1/2 ${
              pair ? "w-[clamp(140px,24vw,360px)]" : "w-[clamp(170px,28vw,400px)]"
            } ${bot.side === "left" ? "left-0 sm:left-6" : "right-0 sm:right-6"}`}
          >
            <div className="bd-drive relative" data-side={bot.side}>
              {/* Heat on the floor under it */}
              <span className="bd-glow absolute inset-x-[8%] bottom-[4%] h-[18%] rounded-[50%] bg-orange/40 blur-2xl" />
              <Image
                src={bot.src}
                alt=""
                width={bot.width}
                height={bot.height}
                sizes="(min-width: 1024px) 400px, 45vw"
                draggable={false}
                className={`relative h-auto w-full select-none drop-shadow-[0_24px_30px_rgba(0,0,0,0.7)] ${
                  bot.flip ? "-scale-x-100" : ""
                }`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

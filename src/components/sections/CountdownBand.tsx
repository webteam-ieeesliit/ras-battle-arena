"use client";

import { useRef } from "react";
import { useGSAP, reveal } from "@/lib/gsap";
import CountdownTimer from "@/components/sections/CountdownTimer";
import { EVENT } from "@/lib/content";

const KEY_DATES = [
  { label: "Registration", value: EVENT.registrationWindow },
  { label: "Mini Battle", value: "8 Feb 2027" },
  { label: "Venue", value: EVENT.venue },
];

export default function CountdownBand() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      reveal(".cd-reveal", {
        stagger: 0.12,
        scrollTrigger: { trigger: root.current, start: "top 82%" },
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative border-y border-white/5 py-16 sm:py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(ellipse 60% 100% at 50% 0%, rgba(255,107,26,0.10), transparent 70%)",
        }}
      />

      <div className="shell relative">
        <p className="cd-reveal eyebrow text-center">Mini Battle begins in</p>

        <div className="cd-reveal mx-auto mt-6 max-w-2xl">
          <CountdownTimer targetISO={EVENT.miniBattleISO} />
        </div>

        <div className="cd-reveal mt-10 flex flex-col items-center justify-center gap-y-5 sm:flex-row sm:flex-wrap sm:gap-x-10">
          {KEY_DATES.map((d) => (
            <div key={d.label} className="text-center">
              <span className="block text-[0.64rem] uppercase tracking-[0.24em] text-muted-grey">
                {d.label}
              </span>
              <span className="mt-1.5 block font-semibold text-off-white">{d.value}</span>
            </div>
          ))}
        </div>

        <div className="cd-reveal mt-10 text-center">
          <a href="#register" className="btn btn-primary">
            Register Your Team
            <span aria-hidden>→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

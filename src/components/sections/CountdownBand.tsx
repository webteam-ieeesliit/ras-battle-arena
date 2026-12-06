"use client";

import { useRef } from "react";
import { useGSAP, reveal } from "@/lib/gsap";
import CountdownTimer from "@/components/sections/CountdownTimer";
import { EVENT } from "@/lib/content";
import ArrowIcon from "@/components/ui/ArrowIcon";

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
    <section ref={root} className="cd-band relative">
      <div className="shell">
        <div className="cd-reveal sec-head sec-head--center">
          <span className="sec-eyebrow">Registration opens in</span>
        </div>

        <div className="cd-reveal mx-auto mt-7 max-w-3xl">
          <CountdownTimer targetISO={EVENT.registrationOpensISO} />
        </div>

        <dl className="cd-reveal cd-facts mt-10">
          {KEY_DATES.map((d) => (
            <div key={d.label}>
              <dt className="label">{d.label}</dt>
              <dd>{d.value}</dd>
            </div>
          ))}
        </dl>

        <div className="cd-reveal sec-actions sec-actions--center mt-10">
          <a href="#register" className="btn-blade btn-blade--solid">
            Register Your Team
            <ArrowIcon />
          </a>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useRef } from "react";
import { useGSAP, reveal } from "@/lib/gsap";
import TeamLeads from "./TeamLeads";

export default function Committee() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      reveal(".cm-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });

    },
    { scope: root }
  );

  return (
    <section ref={root} id="committee" className="sec !pb-14">
      <div className="shell">
        <div className="cm-reveal sec-head sec-head--center">
          <span className="sec-eyebrow">The team</span>
          <h2 className="sec-title">
            Organizing <em>committee</em>
          </h2>
          <p className="sec-lede">
            The IEEE RAS SLIIT team running the event.
          </p>
        </div>

      </div>

      <TeamLeads />
    </section>
  );
}

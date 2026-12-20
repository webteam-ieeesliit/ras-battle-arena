"use client";

import { useRef } from "react";
import Image from "next/image";
import { useGSAP, reveal } from "@/lib/gsap";
import { COMMITTEE } from "@/lib/content";
import TeamLeads from "./TeamLeads";

export default function Committee() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      reveal(".cm-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });

      reveal(".cm-card", {
        y: 54,
        duration: 0.75,
        stagger: 0.1,
        scrollTrigger: { trigger: ".cm-grid", start: "top 84%" },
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

        <div
          data-allow-save
          className="cm-grid mx-auto mt-14 grid max-w-xs grid-cols-1 gap-4 sm:max-w-4xl sm:grid-cols-3 sm:gap-6"
        >
          {COMMITTEE.map((member, i) => (
            <article key={`${member.role}-${i}`} className="cm-card panel panel--hover p-2 sm:p-3.5">
              <div className="panel aspect-[4/5] w-full [--cut:14px]">
                {member.photo ? (
                  <Image
                    src={member.photo}
                    alt={member.name}
                    fill
                    sizes="(min-width: 1024px) 320px, (min-width: 640px) 33vw, 90vw"
                    className="object-cover [clip-path:inherit]"
                  />
                ) : (
                  // Placeholder silhouette until real photos arrive.
                  <svg viewBox="0 0 80 80" className="absolute inset-0 m-auto h-16 w-16" aria-hidden>
                    <circle cx="40" cy="29" r="15" fill="none" stroke="#4a4f5a" strokeWidth="4" />
                    <path d="M11 72c0-17 13-29 29-29s29 12 29 29" fill="none" stroke="#4a4f5a" strokeWidth="4" />
                  </svg>
                )}
              </div>

              <h3 className="mt-3 font-title text-sm font-extrabold italic leading-tight text-off-white sm:mt-5 sm:text-lg">
                {member.name}
              </h3>
              <p className="label mt-1.5 !text-[0.6rem] !tracking-[0.14em] !text-orange sm:!text-[0.7rem] sm:!tracking-[0.22em]">{member.role}</p>
              <a
                href={`mailto:${member.email}`}
                className="mt-2 block break-all text-[0.65rem] leading-snug text-light-grey transition-colors hover:text-orange sm:mt-3 sm:text-xs"
              >
                {member.email}
              </a>
            </article>
          ))}
        </div>

        <p className="cm-reveal label mt-8 text-center">
          Contact the committee
        </p>
      </div>

      <TeamLeads />
    </section>
  );
}

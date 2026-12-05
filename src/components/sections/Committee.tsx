"use client";

import { useRef } from "react";
import Image from "next/image";
import { useGSAP, reveal } from "@/lib/gsap";
import { COMMITTEE } from "@/lib/content";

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
    <section ref={root} id="committee" className="sec">
      <div className="shell">
        <div className="cm-reveal sec-head sec-head--center">
          <span className="sec-eyebrow">The team</span>
          <h2 className="sec-title">
            Organizing <em>committee</em>
          </h2>
          <p className="sec-lede">
            The IEEE RAS SLIIT team running the event. Names and photos go live with the
            full announcement.
          </p>
        </div>

        <div className="cm-grid mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {COMMITTEE.map((member, i) => (
            <article key={`${member.role}-${i}`} className="cm-card panel panel--hover p-6">
              <div className="panel aspect-square w-full [--cut:14px]">
                {member.photo ? (
                  <Image
                    src={member.photo}
                    alt={member.name}
                    fill
                    sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 90vw"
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

              <h3 className="mt-5 font-title text-lg font-extrabold italic text-off-white">
                {member.name}
              </h3>
              <p className="label mt-1.5 !text-orange">{member.role}</p>
            </article>
          ))}
        </div>

        <p className="cm-reveal label mt-8 text-center">
          Contact the committee through the emails below, never personal numbers.
        </p>
      </div>
    </section>
  );
}

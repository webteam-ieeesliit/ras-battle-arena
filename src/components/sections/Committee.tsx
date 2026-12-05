"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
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

      // Cards lean towards the cursor.
      gsap.matchMedia().add(
        "(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)",
        () => {
          const cleanups: Array<() => void> = [];

          gsap.utils.toArray<HTMLElement>(".cm-card").forEach((card) => {
            const rotX = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3" });
            const rotY = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3" });

            const onMove = (e: PointerEvent) => {
              const r = card.getBoundingClientRect();
              rotY(((e.clientX - r.left) / r.width - 0.5) * 14);
              rotX(((e.clientY - r.top) / r.height - 0.5) * -14);
            };
            const onLeave = () => {
              rotX(0);
              rotY(0);
            };

            card.addEventListener("pointermove", onMove);
            card.addEventListener("pointerleave", onLeave);
            cleanups.push(() => {
              card.removeEventListener("pointermove", onMove);
              card.removeEventListener("pointerleave", onLeave);
            });
          });

          return () => cleanups.forEach((fn) => fn());
        }
      );
    },
    { scope: root }
  );

  return (
    <section ref={root} id="committee" className="relative py-24 sm:py-32">
      <div className="shell">
        <div className="text-center">
          <h2 className="cm-reveal font-display text-[clamp(2rem,5.2vw,3.6rem)] leading-[1.02] text-chrome">
            ORGANIZING COMMITTEE
          </h2>
          <p className="cm-reveal mx-auto mt-5 max-w-xl text-light-grey">
            The IEEE RAS SLIIT team running the event. Names and photos go live with the
            full announcement.
          </p>
        </div>

        <div
          className="cm-grid mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          style={{ perspective: "1000px" }}
        >
          {COMMITTEE.map((member, i) => (
            <article
              key={`${member.role}-${i}`}
              className="cm-card card-bento group p-7 text-center"
              style={{ transformStyle: "preserve-3d" }}
            >
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background:
                    "radial-gradient(circle at 50% 0%, rgba(255,107,26,0.16), transparent 65%)",
                }}
              />

              <div className="relative mx-auto grid h-24 w-24 place-items-center rounded-full border border-white/10 bg-steel/60">
                {member.photo ? (
                  <Image
                    src={member.photo}
                    alt={member.name}
                    width={96}
                    height={96}
                    className="h-24 w-24 rounded-full object-cover"
                  />
                ) : (
                  // Placeholder silhouette until real photos arrive.
                  <svg viewBox="0 0 80 80" className="h-11 w-11" aria-hidden>
                    <circle
                      cx="40"
                      cy="29"
                      r="15"
                      fill="none"
                      stroke="#8A8F9A"
                      strokeWidth="4"
                    />
                    <path
                      d="M11 72c0-17 13-29 29-29s29 12 29 29"
                      fill="none"
                      stroke="#8A8F9A"
                      strokeWidth="4"
                    />
                  </svg>
                )}
              </div>

              <h3 className="relative mt-5 font-display text-base text-muted-grey">
                {member.name}
              </h3>
              <p className="relative mt-2 text-xs font-bold uppercase tracking-[0.16em] text-orange">
                {member.role}
              </p>
            </article>
          ))}
        </div>

        <p className="cm-reveal mt-8 text-center text-xs uppercase tracking-[0.18em] text-muted-grey">
          Contact the committee through the emails below — never personal numbers.
        </p>
      </div>
    </section>
  );
}

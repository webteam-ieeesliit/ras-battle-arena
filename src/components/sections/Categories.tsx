"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
import { CATEGORIES, type Category } from "@/lib/content";
import ArrowIcon from "@/components/ui/ArrowIcon";

const BOT_FOR: Record<Category["id"], string> = {
  school: "/assets/images/bots/bot-skull.webp",
  university: "/assets/images/bots/bot-bronco.webp",
};

export default function Categories() {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<Category["id"]>("school");

  const active = CATEGORIES.find((c) => c.id === activeId)!;

  useGSAP(
    () => {
      reveal(".cat-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 78%" },
      });
    },
    { scope: root }
  );

  function selectTab(id: Category["id"]) {
    if (id === activeId) return;

    // Swap the panel out, switch the data at the midpoint, swap back in.
    gsap
      .timeline()
      .to(panel.current, { opacity: 0, y: 14, duration: 0.22, ease: "power2.in" })
      .add(() => setActiveId(id))
      .to(panel.current, { opacity: 1, y: 0, duration: 0.38, ease: "power3.out" })
      .from(
        panel.current?.querySelectorAll(".cat-stagger") ?? [],
        { y: 22, opacity: 0, duration: 0.5, stagger: 0.07, ease: "power3.out" },
        "<"
      );
  }

  return (
    <section ref={root} id="categories" className="sec">
      <div className="shell">
        <div className="cat-reveal sec-head sec-head--center">
          <span className="sec-eyebrow">Mini Battle · 8 Feb 2027</span>
          <h2 className="sec-title">
            Pick your <em>circle</em>
          </h2>
          <p className="sec-lede">
            Two categories, one arena. Check your division before entries close on 31 January
            2027.
          </p>
          <p className="sec-lede mt-3">
            The ring size, robot limits and match rules are all in the Mini Battle rulebook.
          </p>
          <div className="sec-actions sec-actions--center mt-6">
            <a
              href="/rulebook.pdf"
              download="Battle-Arena-Mini-Battle-Rulebook.pdf"
              className="btn-blade btn-blade--outline"
            >
              Download the rulebook (PDF)
            </a>
          </div>
        </div>

        {/* Category switch */}
        <div className="cat-reveal mt-10 flex justify-center">
          <div role="tablist" aria-label="Mini Battle categories" className="switch">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                id={`cat-tab-${c.id}`}
                aria-selected={activeId === c.id}
                aria-controls="cat-panel"
                onClick={() => selectTab(c.id)}
                className="switch__btn"
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Panel */}
        <div
          ref={panel}
          id="cat-panel"
          role="tabpanel"
          aria-labelledby={`cat-tab-${active.id}`}
          className="mt-12 grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
        >
          <div>
            <h3 className="cat-stagger sec-title sec-title--sm">{active.headline}</h3>
            <p className="cat-stagger mt-4 max-w-lg leading-relaxed text-light-grey">
              {active.body}
            </p>

            <ul className="ticks mt-7">
              {active.points.map((point) => (
                <li key={point} className="cat-stagger text-off-white">
                  {point}
                </li>
              ))}
            </ul>

            <div className="cat-stagger sec-actions mt-9">
              <a href="/register" className="btn-blade btn-blade--solid">
                Enter the {active.label} Bracket
                <ArrowIcon />
              </a>
            </div>
          </div>

          {/* Category render */}
          <div className="cat-stagger panel order-first p-6 sm:p-9 lg:order-none">
            <Image
              src={BOT_FOR[active.id]}
              alt=""
              aria-hidden
              width={700}
              height={467}
              className="mx-auto h-auto w-full max-w-sm drop-shadow-[0_26px_40px_rgba(0,0,0,0.6)]"
            />
            <p className="label mt-6 text-center">
              Brackets drawn when registration closes, 31 Jan 2027
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
import { CATEGORIES, type Category } from "@/lib/content";
import StarButton from "@/components/ui/StarButton";

const BOT_FOR: Record<Category["id"], string> = {
  school: "/assets/images/bots/bot-skull.webp",
  university: "/assets/images/bots/bot-bronco.webp",
};

export default function Categories() {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<Category["id"]>("school");

  const active = CATEGORIES.find((c) => c.id === activeId)!;

  /** Park the pill under the active tab. Measured off the shared container so
   *  it stays correct whatever the offsetParent happens to be. */
  const moveIndicator = useCallback((id: string, animate: boolean) => {
    const btn = list.current?.querySelector<HTMLElement>(`[data-tab="${id}"]`);
    if (!btn || !list.current || !indicator.current) return;

    const x = btn.getBoundingClientRect().left - list.current.getBoundingClientRect().left;
    const width = btn.offsetWidth;

    gsap.to(indicator.current, {
      x,
      width,
      duration: animate ? 0.42 : 0,
      ease: "power3.out",
    });
  }, []);

  useGSAP(
    () => {
      reveal(".cat-reveal", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 78%" },
      });
      moveIndicator(activeId, false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    { scope: root }
  );

  useEffect(() => {
    const onResize = () => moveIndicator(activeId, false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeId, moveIndicator]);

  function selectTab(id: Category["id"]) {
    if (id === activeId) return;
    moveIndicator(id, true);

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
    <section ref={root} id="categories" className="relative py-24 sm:py-32">
      <div className="shell relative">
        <div className="text-center">
          <p className="cat-reveal eyebrow">Mini Battle · 8 Feb 2027</p>
          <h2 className="cat-reveal mt-4 font-display text-[clamp(2rem,5.2vw,3.6rem)] leading-[1.02] text-chrome">
            PICK YOUR CIRCLE
          </h2>
          <p className="cat-reveal mx-auto mt-5 max-w-xl text-light-grey">
            Two categories, one arena. Check your division before entries close on 27 January
            2027.
          </p>
        </div>

        {/* Tabs */}
        <div className="cat-reveal mt-10 flex justify-center">
          <div
            ref={list}
            role="tablist"
            aria-label="Mini Battle categories"
            className="glass relative inline-flex rounded-full p-1.5"
          >
            <span
              ref={indicator}
              aria-hidden
              className="absolute inset-y-1.5 left-0 rounded-full bg-gradient-to-br from-amber to-orange"
            />
            {CATEGORIES.map((c) => (
              <StarButton
                key={c.id}
                data-tab={c.id}
                role="tab"
                aria-selected={activeId === c.id}
                onClick={() => selectTab(c.id)}
                pill={false}
                backgroundColor="transparent"
                borderColor="transparent"
                textColor={activeId === c.id ? "var(--charcoal)" : "var(--light-grey)"}
                className="z-10 min-h-10 !py-2 px-7 text-sm !font-bold uppercase tracking-wider sm:px-10"
              >
                {c.label}
              </StarButton>
            ))}
          </div>
        </div>

        {/* Panel */}
        <div
          ref={panel}
          role="tabpanel"
          className="mt-12 grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
        >
          <div>
            <h3 className="cat-stagger font-display text-2xl text-off-white sm:text-3xl">
              {active.headline}
            </h3>
            <p className="cat-stagger mt-4 max-w-lg leading-relaxed text-light-grey">
              {active.body}
            </p>

            <ul className="mt-7 space-y-3.5">
              {active.points.map((point) => (
                <li key={point} className="cat-stagger flex items-start gap-3">
                  <span
                    aria-hidden
                    className="mt-[7px] h-2.5 w-2.5 shrink-0 rotate-45 bg-gradient-to-br from-amber to-orange"
                  />
                  <span className="text-off-white">{point}</span>
                </li>
              ))}
            </ul>

            <a href="#register" className="cat-stagger btn btn-primary mt-9">
              Enter the {active.label} Bracket
              <span aria-hidden>→</span>
            </a>
          </div>

          {/* Category render */}
          <div className="cat-stagger card-bento relative order-first p-6 sm:p-9 lg:order-none">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-50"
              style={{
                background:
                  "radial-gradient(circle at 70% 30%, rgba(255,107,26,0.14), transparent 60%)",
              }}
            />
            <Image
              src={BOT_FOR[active.id]}
              alt=""
              aria-hidden
              width={700}
              height={467}
              loading="eager"
              className="relative mx-auto h-auto w-full max-w-sm drop-shadow-[0_26px_40px_rgba(0,0,0,0.6)]"
            />

            <p className="relative mt-6 text-center text-sm text-amber">
              Brackets are drawn when registration closes — 27 Jan 2027.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

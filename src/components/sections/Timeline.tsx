"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, reveal } from "@/lib/gsap";
import PipelineRail from "@/components/ui/PipelineRail";
import { TIMELINE } from "@/lib/content";

/**
 * One photo per milestone, in TIMELINE order. It fills that date's card and,
 * dimly, the section behind. `focus` is what the tall crop keeps in view.
 */
const PHOTOS = [
  { src: "/assets/images/timeline/announce.jpg", focus: "object-[62%_center]" },
  { src: "/assets/images/timeline/regopen.jpg", focus: "object-[30%_center]" },
  { src: "/assets/images/timeline/regclose.webp", focus: "object-center" },
  { src: "/assets/images/timeline/battle.jpg", focus: "object-[62%_center]" },
  { src: "/assets/images/timeline/final.jpg", focus: "object-[56%_center]" },
];

export default function Timeline() {
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      reveal(".tl-head", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });

      const frame = viewport.current!;
      const el = track.current!;
      const line = rail.current!;
      const items = gsap.utils.toArray<HTMLElement>(".tl-item");
      const nodes = gsap.utils.toArray<HTMLElement>(".tl-node");
      const layers = gsap.utils.toArray<HTMLElement>(".tl-bg");
      let stops: number[] = [];
      let length = 0;
      let progress = 0;

      // Fill the line up to `p`, light every step it has reached and show the
      // backdrop belonging to the latest one.
      const draw = (p: number) => {
        progress = p;
        line.style.setProperty("--pipe-progress", String(p));

        // On phones the head stays mid-screen, level with whichever card is
        // centred, so the first date is already met at rest.
        const phone = window.innerWidth < 1024;
        let latest = -1;
        items.forEach((item, i) => {
          // On desktop the line has to start moving before the first date
          // counts as met, so its photo is seen in black and white.
          const reached = (phone || p > 0.005) && stops[i] <= p * length + 1;
          item.dataset.reached = String(reached);
          if (reached) latest = i;
        });

        // In colour: on phones the card nearest the middle of the screen,
        // whichever way you scroll; on desktop the date the line met last.
        if (phone) latest = Math.round(p * (items.length - 1));

        items.forEach((item, i) => {
          item.dataset.current = String(i === latest);
        });
        layers.forEach((layer, i) => {
          layer.dataset.active = String(i === Math.max(latest, 0));
          layer.dataset.color = String(i === latest);
        });
      };

      // The line runs across, from the first node to the last.
      const measure = () => {
        const base = el.getBoundingClientRect();
        const centres = nodes.map((node) => {
          const r = node.getBoundingClientRect();
          return {
            x: r.left - base.left + r.width / 2,
            y: r.top - base.top + r.height / 2,
          };
        });
        const first = centres[0];
        stops = centres.map((c) => c.x - first.x);
        length = stops[stops.length - 1];
        Object.assign(line.style, {
          left: `${first.x}px`,
          top: `${first.y - 1}px`,
          width: `${length}px`,
          height: "2px",
        });
        draw(progress);
      };

      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(el);

      const mm = gsap.matchMedia();

      mm.add(
        {
          // Pinning needs motion to be welcome and enough height to fit.
          pinned: "(prefers-reduced-motion: no-preference) and (min-height: 620px)",
          swiped:
            "(prefers-reduced-motion: reduce), (prefers-reduced-motion: no-preference) and (max-height: 619px)",
        },
        (ctx) => {
          el.dataset.pipe = "on";
          progress = 0;

          // Otherwise the dates are an ordinary sideways scroller.
          if (!ctx.conditions!.pinned) {
            const follow = () => {
              const max = frame.scrollWidth - frame.clientWidth;
              draw(max > 0 ? Math.max(0.01, frame.scrollLeft / max) : 1);
            };
            frame.style.overflowX = "auto";
            measure();
            follow();
            frame.addEventListener("scroll", follow, { passive: true });
            return () => frame.removeEventListener("scroll", follow);
          }

          // Pin the section and drag the track sideways with the scroll.
          const distance = () => Math.max(0, el.scrollWidth - frame.clientWidth);
          frame.style.overflowX = "hidden";
          frame.scrollLeft = 0;
          measure();

          gsap.to(el, {
            x: () => -distance(),
            ease: "none",
            onUpdate() {
              draw(this.progress());
            },
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: () => `+=${Math.max(distance(), window.innerHeight)}`,
              pin: true,
              // Phones follow the finger exactly; desktop eases behind.
              scrub: window.innerWidth < 1024 ? true : 1,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              // Measure the pin before triggers further down the page, such
              // as the nav's section highlighting.
              refreshPriority: 1,
              // A re-measure can leave the line behind the cards; resync it.
              onRefresh: (self) => draw(self.animation?.progress() ?? self.progress),
              // On a phone one date fills the screen, so come to rest on one.
              snap:
                window.innerWidth < 1024
                  ? {
                      snapTo: 1 / (TIMELINE.length - 1),
                      duration: { min: 0.2, max: 0.5 },
                      delay: 0.1,
                      ease: "power2.inOut",
                    }
                  : undefined,
            },
          });
        }
      );

      return () => observer.disconnect();
    },
    { scope: root }
  );

  return (
    <section
      ref={root}
      id="timeline"
      className="relative isolate flex h-[100svh] min-h-[620px] flex-col justify-center overflow-hidden pt-20"
    >
      {/* The current photo again, faint, behind the cards */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {PHOTOS.map((photo, i) => (
          <div
            key={photo.src}
            className="tl-bg absolute inset-0"
            data-active={i === 0}
            data-color="false"
          >
            <Image
              src={photo.src}
              alt=""
              fill
              loading="eager"
              sizes="50vw"
              className={`scale-110 object-cover opacity-30 blur-md ${photo.focus}`}
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-abyss via-abyss/30 to-abyss" />
      </div>

      <div className="shell">
        <h2 className="tl-head font-display text-[clamp(2rem,5.2vw,3.6rem)] leading-[1.02] text-chrome">
          The Road to the Arena
        </h2>
        {/* Dropped on short screens so the cards keep their height. */}
        <p className="tl-head mt-3 hidden max-w-xl text-sm text-light-grey [@media(min-height:760px)]:block">
          Five milestones from announcement to the final bell. Miss the registration window
          and the next ring is in May.
        </p>
      </div>

      <div ref={viewport} className="mt-4 overflow-hidden lg:mt-2">
        {/* On phones the side padding keeps the current card centred. */}
        <div ref={track} className="relative flex w-max items-start px-[14vw] pt-3 lg:px-12">
          <PipelineRail ref={rail} />

          {TIMELINE.map((m, i) => (
            <div
              key={m.title}
              className="tl-item group relative flex w-[72vw] shrink-0 flex-col items-center px-2 pb-12 text-center lg:w-[max(24vw,calc(var(--card-h)*0.7_+_5rem))] lg:pb-8"
            >
              {/* Cards sit alternately high and low */}
              <div className={`flex w-full flex-col items-center ${i % 2 ? "pt-7 lg:pt-5" : "pb-7 lg:pb-5"}`}>
                <div className="tl-card relative aspect-[7/10] overflow-hidden rounded-2xl border">
                  <Image
                    src={PHOTOS[i].src}
                    alt=""
                    fill
                    loading="eager"
                    // A tall crop of a wide photo needs more than the card's width.
                    sizes="640px"
                    className={`object-cover ${PHOTOS[i].focus}`}
                  />
                  {m.status === "next" && (
                    <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-orange/50 bg-abyss/80 px-3 py-1 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-amber">
                      Up next
                    </span>
                  )}
                </div>

                <div className="pipe-step mt-4 lg:mt-3">
                  <h3 className="font-display text-base uppercase tracking-wide text-off-white sm:text-lg">
                    {m.title}
                  </h3>
                  <span className="mt-1.5 block text-[0.68rem] font-bold uppercase tracking-[0.24em] text-orange">
                    {m.date}
                  </span>
                  {/* Room is always held; the text shows for the current date. */}
                  <p className="tl-body mx-auto mt-2 line-clamp-3 min-h-[3.75rem] max-w-[17rem] lg:line-clamp-2 lg:min-h-[2.5rem] lg:max-w-[22rem] text-xs leading-5 text-light-grey">
                    {m.body}
                  </p>
                </div>
              </div>

              {/* Node */}
              <span
                aria-hidden
                className="tl-node absolute bottom-3 left-1/2 z-10 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-orange bg-orange shadow-[0_0_18px_rgba(255,107,26,0.8)] transition-colors duration-300 group-data-[reached=false]:border-muted-grey group-data-[reached=false]:bg-abyss group-data-[reached=false]:shadow-none"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

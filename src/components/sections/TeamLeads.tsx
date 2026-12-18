"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ImageLogo, LogoLoopProps } from "@/components/ui/LogoLoop";
import { TEAM_LEADS, type TeamLead } from "@/lib/content";

const motionPreference = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(notify: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

type TeamLeadItem = ImageLogo & { person: TeamLead };

const logos: TeamLeadItem[] = TEAM_LEADS.map((person) => ({
  person,
  src: person.photo,
  alt: person.name,
  title: `${person.name}, ${person.team} ${person.role}`,
}));

/**
 * The same cut-corner square card the committee uses above, only smaller.
 * The image rules use "!" because the loop styles every <img> with a fixed height.
 */
function TeamLeadCard({ person, className = "w-40" }: { person: TeamLead; className?: string }) {
  return (
    <figure className={`panel panel--hover p-2 [--cut:10px] ${className}`}>
      <div className="panel relative aspect-square w-full [--cut:8px]">
        <Image
          src={person.photo}
          alt={person.name}
          fill
          sizes="160px"
          loading="lazy"
          className="!h-full !w-full !object-cover [clip-path:inherit]"
        />
      </div>
      <figcaption className="mt-2.5 min-h-[3.4rem] text-left">
        <span className="block font-title text-[0.8rem] font-extrabold italic leading-tight text-off-white">
          {person.name}
        </span>
        <span className="label mt-1.5 block !text-[0.55rem] !leading-snug !tracking-[0.14em] !text-orange">
          {person.team} · {person.role}
        </span>
      </figcaption>
    </figure>
  );
}

function renderLead(item: TeamLeadItem) {
  return <TeamLeadCard person={item.person} />;
}

function StaticPreview() {
  return (
    <ul className="flex list-none gap-8 overflow-hidden px-6 pt-3">
      {TEAM_LEADS.map((person) => (
        <li key={person.photo} className="shrink-0">
          <TeamLeadCard person={person} />
        </li>
      ))}
    </ul>
  );
}

const LogoLoop = dynamic<LogoLoopProps<TeamLeadItem>>(
  () => import("@/components/ui/LogoLoop").then((module) => module.default),
  { ssr: false, loading: StaticPreview }
);

export default function TeamLeads() {
  const reducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(motionPreference).matches,
    () => false
  );
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false);
  const [loadLoop, setLoadLoop] = useState(false);
  const loopRegion = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const region = loopRegion.current;
    if (reducedMotion || loadLoop || !region) return;
    if (typeof IntersectionObserver === "undefined") {
      setLoadLoop(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setLoadLoop(true);
      observer.disconnect();
    }, { rootMargin: "360px 0px" });

    observer.observe(region);
    return () => observer.disconnect();
  }, [reducedMotion, loadLoop]);

  return (
    // Sits inside the Organizing committee section, under the committee cards.
    <div role="region" aria-labelledby="team-leads" className="mt-16 overflow-hidden">
      <div className="shell">
        <h3 id="team-leads" className="sec-title text-center !text-[clamp(1.5rem,3.5vw,2.25rem)]">
          Team <em>leads</em>
        </h3>
      </div>

      {reducedMotion ? (
        <ul className="shell mt-8 grid list-none grid-cols-2 justify-items-center gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
          {TEAM_LEADS.map((person) => (
            <li key={person.photo} className="w-full min-w-0 max-w-[11rem]">
              <TeamLeadCard person={person} className="w-full" />
            </li>
          ))}
        </ul>
      ) : (
        <div
          ref={loopRegion}
          role="group"
          aria-labelledby="team-leads"
          tabIndex={0}
          className="mt-8 min-h-[14.5rem] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange"
          onFocus={(event) => setHasKeyboardFocus(event.target.matches(":focus-visible"))}
          onPointerDown={() => setHasKeyboardFocus(false)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setHasKeyboardFocus(false);
          }}
        >
          {loadLoop ? (
            <LogoLoop
              logos={logos}
              renderItem={renderLead}
              speed={hasKeyboardFocus ? 0 : 60}
              direction="left"
              logoHeight={160}
              gap={32}
              hoverSpeed={0}
              fadeOut
              fadeOutWidth={0.1}
              intro={false}
              ariaLabel="Team leads and co-leads"
            />
          ) : <StaticPreview />}
        </div>
      )}
    </div>
  );
}

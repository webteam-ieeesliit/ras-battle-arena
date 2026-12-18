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

function TeamLeadCard({ person }: { person: TeamLead }) {
  return (
    <figure className="flex w-44 max-w-full flex-col items-center gap-3 text-center">
      <Image
        src={person.photo}
        alt={person.name}
        width={112}
        height={112}
        sizes="112px"
        loading="lazy"
        className="!h-28 !w-28 shrink-0 rounded-full !object-cover ring-1 ring-white/15"
      />
      <figcaption className="min-h-[4.75rem]">
        <span className="block text-base font-semibold leading-tight text-off-white">{person.name}</span>
        <span className="mt-1 block text-sm leading-tight text-light-grey">{person.team} · {person.role}</span>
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
    <section aria-labelledby="team-leads" className="sec overflow-hidden !pt-8">
      <div className="shell">
        <div className="sec-head sec-head--center">
          <h2 id="team-leads" className="sec-title">Team <em>leads</em></h2>
        </div>
      </div>

      {reducedMotion ? (
        <ul className="shell mt-10 grid list-none grid-cols-2 justify-items-center gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
          {TEAM_LEADS.map((person) => (
            <li key={person.photo} className="min-w-0">
              <TeamLeadCard person={person} />
            </li>
          ))}
        </ul>
      ) : (
        <div
          ref={loopRegion}
          role="group"
          aria-labelledby="team-leads"
          tabIndex={0}
          className="mt-10 min-h-[14.5rem] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange"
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
              logoHeight={112}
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
    </section>
  );
}

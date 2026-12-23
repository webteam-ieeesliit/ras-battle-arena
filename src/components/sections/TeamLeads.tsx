"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ImageLogo, LogoLoopProps } from "@/components/ui/LogoLoop";
import { COMMITTEE, TEAM_LEADS } from "@/lib/content";

const motionPreference = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(notify: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

/** One card in the loop. The three committee heads come first and are shown a little larger. */
type Person = { name: string; caption: string; photo: string; featured: boolean };
type TeamLeadItem = ImageLogo & { person: Person };

const PEOPLE: Person[] = [
  ...COMMITTEE.flatMap((m) =>
    m.photo ? [{ name: m.name, caption: m.role, photo: m.photo, featured: true }] : []
  ),
  ...TEAM_LEADS.map((p) => ({
    name: p.name,
    caption: `${p.team} · ${p.role}`,
    photo: p.photo,
    featured: false,
  })),
];

const logos: TeamLeadItem[] = PEOPLE.map((person) => ({
  person,
  src: person.photo,
  alt: person.name,
  title: `${person.name}, ${person.caption}`,
}));

/**
 * The same cut-corner square card the committee uses above, only smaller.
 * The image rules use "!" because the loop styles every <img> with a fixed height.
 */
function TeamLeadCard({ person, className }: { person: Person; className?: string }) {
  const size = className ?? (person.featured ? "w-44" : "w-40");
  return (
    // The committee heads' photos can be saved, as they could before (see ImageGuard).
    <figure
      {...(person.featured ? { "data-allow-save": "" } : {})}
      className={`panel panel--hover p-2 [--cut:10px] ${size}`}
    >
      <div className="panel relative aspect-square w-full [--cut:8px]">
        <Image
          src={person.photo}
          alt={person.name}
          fill
          sizes="176px"
          loading="lazy"
          className="!h-full !w-full !object-cover [clip-path:inherit]"
        />
      </div>
      <figcaption className="mt-2.5 min-h-[3.4rem] text-left">
        <span className="block font-title text-[0.8rem] font-extrabold italic leading-tight text-off-white">
          {person.name}
        </span>
        <span className="label mt-1.5 block !text-[0.55rem] !leading-snug !tracking-[0.14em] !text-orange">
          {person.caption}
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
      {PEOPLE.map((person) => (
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
    <div role="region" aria-label="Organizing committee and team leads" className="mt-12 overflow-hidden">
      {reducedMotion ? (
        <ul className="shell grid list-none grid-cols-2 justify-items-center gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {PEOPLE.map((person) => (
            <li key={person.photo} className="w-full min-w-0 max-w-[11rem]">
              <TeamLeadCard person={person} className="w-full" />
            </li>
          ))}
        </ul>
      ) : (
        <div
          ref={loopRegion}
          role="group"
          aria-label="Organizing committee and team leads"
          tabIndex={0}
          className="min-h-[15.5rem] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange"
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
              ariaLabel="Organizing committee and team leads"
            />
          ) : <StaticPreview />}
        </div>
      )}
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { NAV_LINKS } from "@/lib/content";
import StarButton from "@/components/ui/StarButton";

export default function Nav() {
  const root = useRef<HTMLElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string>("");
  const [open, setOpen] = useState(false);

  useGSAP(
    () => {
      if (!prefersReducedMotion()) {
        gsap.from(pill.current, {
          y: -90,
          opacity: 0,
          duration: 1.1,
          ease: "power3.out",
          delay: 0.2,
        });
      }

      // Tighten the bar once the hero is behind us.
      ScrollTrigger.create({
        start: "top -120",
        end: 99999,
        onToggle: (self) =>
          gsap.to(pill.current, {
            paddingTop: self.isActive ? 8 : 14,
            paddingBottom: self.isActive ? 8 : 14,
            backgroundColor: self.isActive
              ? "rgba(11,12,16,0.82)"
              : "rgba(20,22,28,0.45)",
            duration: 0.4,
            ease: "power2.out",
          }),
      });

      // Nothing is "current" while the hero still fills the screen.
      // Looked up on document: selector strings here are scoped to the header,
      // and the hero lives outside it.
      const hero = document.getElementById("top");
      if (hero) {
        ScrollTrigger.create({
          trigger: hero,
          start: "top 45%",
          end: "bottom 45%",
          onToggle: (self) => self.isActive && setActive(""),
        });
      }

      // Light the current section in the bar.
      NAV_LINKS.forEach(({ href }) => {
        const section = document.querySelector(href);
        if (!section) return;
        ScrollTrigger.create({
          trigger: section,
          start: "top 45%",
          end: "bottom 45%",
          onToggle: (self) => self.isActive && setActive(href),
        });
      });
    },
    { scope: root }
  );

  return (
    <header ref={root} className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:pt-6">
      <div
        ref={pill}
        className="glass mx-auto flex max-w-shell items-center justify-between gap-4 rounded-full py-3.5 pl-5 pr-3.5 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.9)]"
      >
        <a href="#top" className="shrink-0" aria-label="Battle Arena — home">
          <Image
            src="/assets/logos/logo-white-trimmed.png"
            alt="Battle Arena"
            width={453}
            height={74}
            priority
            // Logo size: change these heights (h-6 = 24px, sm:h-8 = 32px).
            className="h-6 w-auto sm:h-8"
          />
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                active === href
                  ? "bg-white/10 text-off-white"
                  : "text-light-grey hover:text-off-white"
              }`}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a href="#register" className="btn btn-primary hidden min-h-10 px-6 py-2 text-sm sm:inline-flex">
            Register
          </a>
          <StarButton
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            pill={false}
            className="h-10 w-10 !p-0 md:hidden"
          >
            <span className="relative block h-3.5 w-4">
              <span
                className={`absolute left-0 block h-0.5 w-4 bg-off-white transition-transform duration-300 ${
                  open ? "top-1.5 rotate-45" : "top-0"
                }`}
              />
              <span
                className={`absolute left-0 top-1.5 block h-0.5 w-4 bg-off-white transition-opacity duration-200 ${
                  open ? "opacity-0" : "opacity-100"
                }`}
              />
              <span
                className={`absolute left-0 block h-0.5 w-4 bg-off-white transition-transform duration-300 ${
                  open ? "top-1.5 -rotate-45" : "top-3"
                }`}
              />
            </span>
          </StarButton>
        </div>
      </div>

      {/* Mobile sheet */}
      <div
        className={`glass mx-auto mt-2 max-w-shell overflow-hidden rounded-3xl transition-all duration-400 md:hidden ${
          open ? "max-h-96 opacity-100" : "pointer-events-none max-h-0 opacity-0"
        }`}
      >
        <nav className="flex flex-col p-3">
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="rounded-2xl px-4 py-3 text-sm font-semibold text-light-grey hover:bg-white/5 hover:text-off-white"
            >
              {label}
            </a>
          ))}
          <a
            href="#register"
            onClick={() => setOpen(false)}
            className="btn btn-primary mt-2"
          >
            Register Now
          </a>
        </nav>
      </div>
    </header>
  );
}

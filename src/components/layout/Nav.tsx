"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { NAV_LINKS } from "@/lib/content";
import { getLenis } from "@/components/layout/SmoothScroll";

const MENU_ID = "nav-menu";

export default function Nav() {
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const sheetTl = useRef<gsap.core.Timeline | null>(null);
  const [active, setActive] = useState<string>("#top");
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useGSAP(
    () => {
      if (!prefersReducedMotion()) {
        // Lands alongside the hero entrance.
        gsap
          .timeline({ delay: 0.2, defaults: { ease: "power3.out" } })
          .from(".nav-brand", { y: -24, opacity: 0, duration: 0.7 })
          .from(".nav-link", { y: -16, opacity: 0, duration: 0.5, stagger: 0.05 }, 0.15)
          // Faded in, not slid: a transform here could leave the button
          // offset towards the top edge.
          .from(".nav-cta, .nav-toggle", { opacity: 0, duration: 0.5, clearProps: "opacity" }, 0.35);
      }

      // Looked up on document: selector strings here are scoped to the header,
      // and the hero lives outside it.
      const hero = document.getElementById("top");

      // A section lights its link while it is under the 45% line and clears
      // it on leaving, so sections with no link (About) light nothing.
      const light = (href: string, on: boolean) =>
        setActive((current) => (on ? href : current === href ? "" : current));

      // The bar stays clear over the hero and turns solid once the hero has
      // scrolled away, measured from the hero's live position.
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: () => {
          if (hero) setSolid(hero.getBoundingClientRect().bottom < 96);
        },
      });

      // Home is current while the hero fills the screen.
      if (hero) {
        ScrollTrigger.create({
          trigger: hero,
          start: "top 45%",
          end: "bottom 45%",
          onToggle: (self) => light("#top", self.isActive),
        });
      }

      // Light the current section in the bar.
      NAV_LINKS.forEach(({ href }) => {
        if (href === "#top") return;
        const section = document.querySelector(href);
        if (!section) return;
        ScrollTrigger.create({
          trigger: section,
          start: "top 45%",
          end: "bottom 45%",
          onToggle: (self) => light(href, self.isActive),
        });
      });
    },
    { scope: root }
  );

  // Menu motion, in the site's own language: the panel wipes down like the
  // section headings, then the links slide in like the hero buttons.
  // Closing runs the same moves back, faster.
  useEffect(() => {
    const panel = sheet.current;
    if (!panel) return;
    const links = panel.querySelectorAll<HTMLElement>(".nav-sheet__link");
    const cta = panel.querySelector<HTMLElement>(".nav-sheet__cta");
    const parts = [...links, cta].filter(Boolean) as HTMLElement[];

    sheetTl.current?.kill();

    if (prefersReducedMotion()) {
      gsap.set(panel, { visibility: open ? "visible" : "hidden", clearProps: "clipPath" });
      gsap.set(parts, { clearProps: "all" });
      return;
    }

    if (open) {
      // Same move as the hero's call-to-action buttons: in from the left with
      // a fade, power3.out, 0.5s; here one after another in quick order.
      sheetTl.current = gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .set(panel, { visibility: "visible" })
        .fromTo(
          panel,
          { clipPath: "inset(0% 0% 100% 0%)" },
          { clipPath: "inset(0% 0% -20% 0%)", duration: 0.4, ease: "power4.inOut" }
        )
        .fromTo(
          parts,
          { opacity: 0, x: -40 },
          { opacity: 1, x: 0, duration: 0.5, stagger: 0.045, clearProps: "transform,opacity" },
          0.12
        );
    } else if (getComputedStyle(panel).visibility !== "hidden") {
      sheetTl.current = gsap
        .timeline({ defaults: { ease: "power2.in" } })
        .to(parts, { opacity: 0, x: -40, duration: 0.22, stagger: { each: 0.02, from: "end" } }, 0)
        .to(panel, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.32, ease: "power4.inOut" }, 0.1)
        .set(panel, { visibility: "hidden" })
        .set(parts, { clearProps: "all" });
    }
  }, [open]);

  useEffect(() => () => {
    sheetTl.current?.kill();
  }, []);

  // Open menu: hold the page still, close on Escape or a tap outside, and
  // close if the screen grows to the desktop layout.
  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setOpen(false);

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    wide.addEventListener("change", onWide);
    return () => {
      lenis?.start();
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  // Lenis ignores scroll requests while stopped, and its anchor handler runs
  // after this one, so it is restarted before the link is followed.
  const closeForLink = () => {
    getLenis()?.start();
    setOpen(false);
  };

  return (
    <header
      ref={root}
      className={`nav fixed inset-x-0 top-0 z-50 ${solid ? "nav--solid" : ""} ${open ? "nav--open" : ""}`}
    >
      <div className="nav-bar">
        <div className="nav-inner">
          <a href="#top" className="nav-brand" aria-label="Battle Arena home" onClick={closeForLink}>
            <Image
              src="/assets/logos/logo-white-trimmed.png"
              alt="Battle Arena"
              width={453}
              height={74}
              priority
              draggable={false}
              className="nav-brand__img"
            />
          </a>

          <nav className="nav-links" aria-label="Primary">
            {NAV_LINKS.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                aria-current={active === href ? "true" : undefined}
                className={`nav-link ${active === href ? "nav-link--active" : ""}`}
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <a href="#register" className="nav-cta btn-blade btn-blade--ember">
              Register Team
              <ArrowIcon />
            </a>
            <button
              ref={toggle}
              type="button"
              className="nav-toggle"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls={MENU_ID}
            >
              <span className="nav-toggle__bars" aria-hidden>
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Small screens: drop-down panel under the bar */}
      <div
        ref={sheet}
        id={MENU_ID}
        className="nav-sheet"
        data-lenis-prevent
        inert={!open}
        aria-hidden={!open}
      >
        <nav aria-label="Mobile">
          <ul className="nav-sheet__list">
            {NAV_LINKS.map(({ href, label }, i) => (
              <li key={href} style={{ ['--i' as string]: i }}>
                <a
                  href={href}
                  onClick={closeForLink}
                  aria-current={active === href ? "true" : undefined}
                  className={`nav-sheet__link ${active === href ? "nav-sheet__link--active" : ""}`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href="#register"
            onClick={closeForLink}
            style={{ ['--i' as string]: NAV_LINKS.length }}
            className="nav-sheet__cta btn-blade btn-blade--solid"
          >
            Register Team
            <ArrowIcon />
          </a>
        </nav>
      </div>
    </header>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden className="btn-blade__arrow">
      <path
        d="M3 10h13M11 4.5 16.5 10 11 15.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

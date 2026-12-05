import Image from "next/image";
import { EVENT } from "@/lib/content";

// TODO: replace the "#" hrefs with the real social profiles before launch.
const SOCIALS = [
  { label: "Facebook", href: "#", glyph: "f" },
  { label: "Instagram", href: "#", glyph: "ig" },
  { label: "LinkedIn", href: "#", glyph: "in" },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-white/8 pt-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange/50 to-transparent"
      />

      <div className="shell">
        <div className="grid gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          <div>
            <Image
              src="/assets/logos/logo-white-trimmed.png"
              alt="Battle Arena"
              width={453}
              height={74}
              loading="eager"
              // Footer logo size: change these heights.
              className="h-10 w-auto sm:h-12"
            />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-grey">
              {EVENT.tagline} The robot-combat series run by the {EVENT.organiser}.
            </p>
          </div>

          <div className="lg:justify-self-center">
            <span className="block text-[0.62rem] uppercase tracking-[0.24em] text-muted-grey">
              Co-organized by
            </span>
            <div className="mt-4 inline-block rounded-xl bg-off-white px-5 py-3.5">
              <Image
                src="/assets/logos/partners-lockup.png"
                alt="SLIIT IEEE Student Branch — a student chapter of IEEE Robotics & Automation Society"
                width={520}
                height={97}
                loading="eager"
                className="h-10 w-auto"
              />
            </div>
          </div>

          <div className="lg:justify-self-end">
            <span className="block text-[0.62rem] uppercase tracking-[0.24em] text-muted-grey">
              Contact
            </span>
            <div className="mt-4 flex flex-col gap-2">
              {EVENT.emails.map((email) => (
                <a
                  key={email}
                  href={`mailto:${email}`}
                  className="text-sm text-light-grey transition-colors hover:text-orange"
                >
                  {email}
                </a>
              ))}
            </div>

            <div className="mt-6 flex gap-2.5">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/12 text-xs font-bold uppercase text-muted-grey transition-colors hover:border-orange hover:text-orange"
                >
                  {s.glyph}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 border-t border-white/8 py-7 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-xs text-muted-grey">
            © 2026–2027 IEEE RAS SLIIT Student Branch Chapter
          </p>
          <p className="text-xs text-muted-grey">
            Mini Battle · 8 Feb 2027 · {EVENT.venue}
          </p>
        </div>
      </div>
    </footer>
  );
}

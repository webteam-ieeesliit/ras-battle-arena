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
    <footer id="contact" className="relative border-t border-white/10 bg-[#0d0f13] pt-16">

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
            <span className="label block">Co-organized by</span>
            <div className="mt-4 inline-block bg-off-white px-5 py-3.5 [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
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
            <span className="label block">Contact</span>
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
                  className="ft-social"
                >
                  {s.glyph}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 border-t border-white/10 py-7 text-center sm:flex-row sm:justify-between sm:text-left">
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

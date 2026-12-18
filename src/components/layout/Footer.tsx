import Image from "next/image";
import { EVENT } from "@/lib/content";

const ICON = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Chapter website and social profiles, each with its logo. */
const SOCIALS = [
  {
    label: "Website",
    href: "https://ras.ieeesliit.com/",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden className="h-[1.15rem] w-[1.15rem]" {...ICON}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.6 2.6 4 5.6 4 9s-1.4 6.4-4 9c-2.6-2.6-4-5.6-4-9s1.4-6.4 4-9Z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/ieeeras_sliit",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden className="h-[1.15rem] w-[1.15rem]" {...ICON}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/people/IEEE-RAS-Student-Branch-Chapter-of-SLIIT/61550336176884/",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden className="h-[1.15rem] w-[1.15rem]" fill="currentColor">
        <path d="M13.6 21v-8h2.7l.5-3.2h-3.2V7.9c0-.9.4-1.7 1.8-1.7H17V3.4c-.3 0-1.3-.2-2.4-.2-2.5 0-4.2 1.5-4.2 4.3v2.3H7.6V13h2.8v8h3.2Z" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/ieee-robotics-and-automation-society-of-sliit",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden className="h-[1.15rem] w-[1.15rem]" fill="currentColor">
        <path d="M5.2 8.6H8V20H5.2V8.6ZM6.6 4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4ZM10.1 8.6h2.7v1.6h.1c.4-.7 1.3-1.8 3.1-1.8 3.3 0 3.9 2.2 3.9 5V20h-2.8v-5.8c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V20h-2.8V8.6Z" />
      </svg>
    ),
  },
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
              // Footer logo size: change these heights.
              className="h-10 w-auto sm:h-12"
            />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-grey">
              {EVENT.tagline} The robot-combat series run by the {EVENT.organiser}.
            </p>
          </div>

          <div className="lg:justify-self-center">
            <span className="label block">Organized by</span>
            {/* White artwork on a transparent ground, so it sits straight on the dark footer. */}
            <Image
              src="/assets/logos/RAS.png"
              alt="SLIIT IEEE Student Branch, a student chapter of IEEE Robotics & Automation Society"
              width={2025}
              height={378}
              draggable={false}
              className="mt-4 h-12 w-auto sm:h-14"
            />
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
                  title={s.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ft-social"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 border-t border-white/10 py-7 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-xs text-muted-grey">
            © 2026–2027 IEEE RAS Student Branch Chapter of SLIIT
          </p>
          <p className="text-xs text-muted-grey">
            <a href="/privacy" className="transition-colors hover:text-orange">
              Privacy Policy
            </a>
            {" · "}Developed by IEEE Student Branch of SLIIT
          </p>
        </div>
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ArrowIcon from "@/components/ui/ArrowIcon";

export const metadata: Metadata = {
  title: "Page not found | Battle Arena",
  robots: { index: false, follow: false },
};

/**
 * 404: any URL with no page behind it, and the unpublished source files
 * listed in next.config.js. Same arena, same type and buttons as the landing
 * page, so a wrong turn still feels like part of the event.
 */
export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      {/* The empty arena after the fight, as behind the closing call to action */}
      <div aria-hidden className="rg-scene">
        <Image
          src="/hero-frames/desktop/frame-041.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-110"
        />
      </div>

      <header className="shell flex items-center py-6">
        <Link href="/" aria-label="Battle Arena home">
          <Image
            src="/assets/logos/logo-white-trimmed.png"
            alt="Battle Arena"
            width={453}
            height={74}
            priority
            className="h-7 w-auto sm:h-8"
          />
        </Link>
      </header>

      <section className="shell flex flex-1 flex-col items-center justify-center pb-24 pt-8 text-center">
        <span className="sec-eyebrow">Error 404</span>

        <p
          aria-hidden
          className="sec-title !mt-4 !text-[clamp(6rem,24vw,13rem)] !leading-[0.85]"
        >
          4<em>0</em>4
        </p>

        <h1 className="sec-title sec-title--sm !mt-6">
          Knocked out of the <em>ring</em>
        </h1>
        <p className="sec-lede mx-auto max-w-md">
          This page was pushed out of the arena, or it never entered. Head back
          and find your way to the action.
        </p>

        <div className="sec-actions sec-actions--center mt-10 w-full max-w-md sm:w-auto sm:max-w-none">
          <Link href="/" className="btn-blade btn-blade--solid">
            Back to the Arena
            <ArrowIcon />
          </Link>
          <Link href="/#timeline" className="btn-blade btn-blade--outline">
            See the Timeline
          </Link>
        </div>
      </section>
    </main>
  );
}

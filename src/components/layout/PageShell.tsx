import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import Footer from "@/components/layout/Footer";

/**
 * Frame for the standalone public pages (About, Rules, Schedule and so on):
 * logo back to the landing page, a title, the content and the footer. Page tasks
 * use it as it is, so none of them has to edit shared files.
 */
export default function PageShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <>
      <header className="shell py-6">
        <Link href="/" aria-label="Battle Arena home" className="inline-block">
          <Image
            src="/assets/logos/logo-white-trimmed.png"
            alt="Battle Arena"
            width={453}
            height={74}
            priority
            className="h-8 w-auto"
          />
        </Link>
      </header>
      <main className="shell min-h-[60svh] pb-24 pt-8">
        <h1 className="font-display text-3xl text-chrome sm:text-5xl">{title}</h1>
        {intro ? <p className="mt-4 max-w-2xl text-light-grey">{intro}</p> : null}
        <div className="mt-10">{children}</div>
      </main>
      <Footer />
    </>
  );
}

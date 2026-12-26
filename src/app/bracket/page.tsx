import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Nav from "@/components/layout/Nav";
import { CATEGORIES } from "@/lib/content";
import { getPublicBrackets } from "@/lib/db/public-bracket";
import Bracket from "./Bracket";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brackets — Battle Arena",
  description:
    "Follow live Mini Battle brackets, rounds, match statuses, and published winners for the School and University categories.",
};

/**
 * Public tournament brackets, one tab per category (BA-30, SRS FR-8).
 * Reads only the `public_bracket` view so unpublished outcomes stay hidden.
 */
export default async function BracketPage() {
  const categoryTabs = CATEGORIES.map((c) => ({ id: c.id, label: c.label }));
  const result = await getPublicBrackets(categoryTabs.map((c) => c.id));

  return (
    <>
      <Nav />
      <main className="overflow-x-clip pt-24 sm:pt-28">
        {/* Triggers Nav's solid bar state on sub-pages without a full-screen hero. */}
        <div id="top" className="h-0" aria-hidden="true" />
        <section className="sec !pt-10 sm:!pt-14">
          <div className="shell">
            <div className="sec-head sec-head--center">
              <span className="sec-eyebrow">Mini Battle · 8 Feb 2027</span>
              <h1 className="sec-title">
                Tournament <em>brackets</em>
              </h1>
              <p className="sec-lede">
                Follow each category&apos;s rounds and published match winners. Refresh the page to
                see newly published results.
              </p>
            </div>

            {result.ok ? (
              <Bracket categories={categoryTabs} brackets={result.brackets} />
            ) : (
              <section
                className="panel mx-auto mt-12 max-w-2xl p-6 text-center sm:p-10"
                role="status"
              >
                <span className="tag">Temporarily unavailable</span>
                <h2 className="sec-title sec-title--sm mt-5">
                  Brackets <em>offline</em>
                </h2>
                <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-light-grey">
                  We couldn&apos;t load the live brackets right now. Please refresh the page in a
                  moment.
                </p>
              </section>
            )}

            <div className="sec-actions sec-actions--center mt-14">
              <Link href="/" className="btn-blade btn-blade--outline">
                ← Back to Battle Arena
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

import type { Metadata } from "next";
import StarButton from "@/components/ui/StarButton";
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
    <main className="mx-auto max-w-shell overflow-x-clip px-4 py-20 sm:px-6 sm:py-28">
      <p className="eyebrow">Mini Battle</p>
      <h1 className="mt-4 font-display text-4xl text-chrome sm:text-5xl">BRACKETS</h1>
      <p className="mt-5 max-w-xl text-light-grey">
        Follow each category&apos;s rounds and published match winners. Refresh the page to see
        newly published results.
      </p>

      {result.ok ? (
        <Bracket categories={categoryTabs} brackets={result.brackets} />
      ) : (
        <section className="card-bento mt-10 p-6 sm:p-8" role="status">
          <h2 className="font-display text-xl uppercase text-off-white">
            Brackets temporarily unavailable
          </h2>
          <p className="mt-3 text-sm text-light-grey">
            We couldn&apos;t load the live brackets right now. Please refresh the page in a moment.
          </p>
        </section>
      )}

      <StarButton href="/" className="mt-12">
        Back to Battle Arena
      </StarButton>
    </main>
  );
}

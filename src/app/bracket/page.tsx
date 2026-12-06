import { CATEGORIES } from "@/lib/content";
import StarButton from "@/components/ui/StarButton";

/**
 * Brackets and leaderboards, one per category (SRS FR-8). No matches exist
 * before the draw, so each tab shows its empty state until entries close.
 */
export default function BracketPage() {
  return (
    <main className="mx-auto max-w-shell px-6 py-28">
      <p className="eyebrow">Mini Battle</p>
      <h1 className="mt-4 font-display text-4xl text-chrome sm:text-5xl">BRACKETS</h1>
      <p className="mt-5 max-w-xl text-light-grey">
        Draws are published once registration closes on 31 January 2027.
      </p>

      <div className="mt-12 grid gap-5 sm:grid-cols-2">
        {CATEGORIES.map((c) => (
          <section key={c.id} className="card-bento p-8">
            <h2 className="font-display text-xl text-off-white">{c.label}</h2>
            <p className="mt-3 text-sm text-muted-grey">
              No matches yet — the bracket is drawn from approved teams.
            </p>
          </section>
        ))}
      </div>

      <StarButton href="/" className="mt-12">
        Back to Battle Arena
      </StarButton>
    </main>
  );
}

import StarButton from "@/components/ui/StarButton";


/**
 * SRS FR-14: the final battle gets a placeholder until its format and
 * categories are confirmed. Those become configurable without a code change
 * once the admin content tools land (FR-10).
 */
export default function FinalBattlePage() {
  return (
    <main className="grid min-h-screen place-items-center px-6 py-24 text-center">
      <div>
        <p className="eyebrow">30 May 2027</p>
        <h1 className="mt-4 font-display text-4xl text-chrome sm:text-6xl">
          THE FINAL BATTLE
        </h1>
        <p className="mx-auto mt-6 max-w-md text-light-grey">
          The headline event. Format, categories and the arena spec are still being
          written — details coming soon.
        </p>
        <StarButton href="/" className="mt-9">
          Back to Battle Arena
        </StarButton>
      </div>
    </main>
  );
}

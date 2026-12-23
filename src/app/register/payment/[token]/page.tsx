import type { Metadata } from "next";
import StarButton from "@/components/ui/StarButton";
import { findReplaceableSlip } from "@/lib/db/payments";
import ReplaceSlipForm from "./ReplaceSlipForm";

export const dynamic = "force-dynamic";

// A private link: never indexed, and never passed on to another site in a Referer header.
export const metadata: Metadata = {
  title: "Upload a new payment slip | Battle Arena",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * The page a rejected team reaches from its email. The link is the team's only
 * way to upload a replacement, once, for a limited time.
 */
export default async function ReplaceSlipPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const slip = await findReplaceableSlip(token);

  return (
    <main className="mx-auto max-w-xl px-6 py-28">
      <p className="eyebrow">Battle Arena</p>
      <h1 className="mt-4 font-display text-3xl text-chrome sm:text-4xl">PAYMENT SLIP</h1>

      {slip ? (
        <div className="mt-6">
          <ReplaceSlipForm token={token} teamName={slip.team_name} reason={slip.note} />
        </div>
      ) : (
        <p className="mt-6 text-light-grey">
          This link is not valid any more. It may have expired or already been used. Write to the organizers if you need
          help.
        </p>
      )}

      <StarButton href="/" className="mt-12">
        Back to Battle Arena
      </StarButton>
    </main>
  );
}

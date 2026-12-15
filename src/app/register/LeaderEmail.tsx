import type { ReactNode } from "react";

/** The team leader's email field, with a note on what is sent there. */
export default function LeaderEmail({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-3">
      {children}
      <p className="rounded-lg border border-white/10 bg-steel px-3 py-2.5 text-sm text-off-white">
        <strong className="font-semibold">Confirmation email:</strong> we send it to the team
        leader&apos;s email, along with the approval or rejection of your entry.
      </p>
    </div>
  );
}

import type { TeamStatus } from "./validation";

const STYLES: Record<TeamStatus, string> = {
  pending: "border-amber/40 bg-amber/15 text-amber",
  approved: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  rejected: "border-orange/50 bg-orange/15 text-orange",
};

const LABELS: Record<TeamStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export default function StatusBadge({ status }: { status: TeamStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}

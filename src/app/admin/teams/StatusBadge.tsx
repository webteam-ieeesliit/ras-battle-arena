import type { TeamStatus } from "./validation";

const STYLES: Record<TeamStatus, string> = {
  pending: "adm-badge--pending",
  approved: "adm-badge--good",
  rejected: "adm-badge--bad",
};

const LABELS: Record<TeamStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export default function StatusBadge({ status }: { status: TeamStatus }) {
  return <span className={`adm-badge ${STYLES[status]}`}>{LABELS[status]}</span>;
}

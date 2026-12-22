import type { PaymentFilter } from "./validation";

const STYLES: Record<PaymentFilter, string> = {
  pending: "adm-badge--pending",
  verified: "adm-badge--good",
  rejected: "adm-badge--bad",
};

const LABELS: Record<PaymentFilter, string> = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
};

/** The payment's status only. The picture is never part of any list or badge. */
export default function PaymentBadge({ status }: { status: PaymentFilter | null }) {
  if (!status) return <span className="adm-badge adm-badge--neutral">No slip</span>;
  return <span className={`adm-badge ${STYLES[status]}`}>{LABELS[status]}</span>;
}

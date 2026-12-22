import type { PaymentFilter } from "./validation";

const STYLES: Record<PaymentFilter, string> = {
  pending: "border-amber/40 bg-amber/15 text-amber",
  verified: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  rejected: "border-orange/50 bg-orange/15 text-orange",
};

/** The payment's status only. The picture is never part of any list or badge. */
export default function PaymentBadge({ status }: { status: PaymentFilter | null }) {
  if (!status) return <span className="text-xs text-light-grey">No slip</span>;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${STYLES[status]}`}
    >
      Payment: {status}
    </span>
  );
}

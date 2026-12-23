"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/admin/icons";
import PaymentActions from "./PaymentActions";
import PaymentBadge from "./PaymentBadge";
import type { PaymentFilter } from "./validation";

export type SlipSummary = {
  slipId: string;
  teamName: string;
  category: string;
  university: string | null;
  expected: string;
  uploaded: string;
  teamStatus: string;
  status: PaymentFilter;
  note: string | null;
  reusedByOthers: number;
  replaced: boolean;
  checked: string | null;
};

/**
 * "Review slip" opens a card over the list: the picture on one side, the facts and the
 * Verify / Reject form on the other. The picture is fetched only when the card opens,
 * through the route that checks the finance role (and records that it was viewed).
 */
export default function SlipReview({ slip, small = false }: { slip: SlipSummary; small?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  // A new form each time the card opens, so an old "saved" result cannot close it at once.
  const [round, setRound] = useState(0);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const imageUrl = `/admin/payments/${slip.slipId}/slip`;

  return (
    <>
      <button
        type="button"
        className={`adm-btn${small ? " adm-btn--sm" : ""}${slip.status === "pending" ? " adm-btn--primary" : ""}`}
        onClick={() => {
          setFailed(false);
          setRound((n) => n + 1);
          setOpen(true);
        }}
      >
        <Icon name="eye" size={16} />
        {slip.status === "pending" ? "Review slip" : "View slip"}
      </button>

      <dialog
        ref={dialog}
        className="adm-dialog"
        aria-label={`Payment slip for ${slip.teamName}`}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // A click on the dimmed area (the dialog element itself) closes the card.
          if (event.target === dialog.current) setOpen(false);
        }}
      >
        <div className="adm-dialog-head">
          <div>
            <h2 className="adm-card-title">{slip.teamName}</h2>
            <p className="adm-card-sub">
              {slip.category}
              {slip.university ? ` · ${slip.university}` : ""}
            </p>
          </div>
          <button type="button" className="adm-icon-btn" aria-label="Close" onClick={() => setOpen(false)}>
            <Icon name="close" />
          </button>
        </div>

        <div className="adm-dialog-body">
          <div className="adm-slip">
            {open && !failed ? (
              // The same-origin route answers 404 to anyone without the finance role.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt={`Payment slip uploaded by ${slip.teamName}`} onError={() => setFailed(true)} />
            ) : (
              <p className="adm-slip-hint">{failed ? "The slip could not be loaded." : ""}</p>
            )}
          </div>

          <div className="adm-dialog-side">
            <dl className="adm-dl">
              <div>
                <dt>Payment</dt>
                <dd>
                  <PaymentBadge status={slip.status} />
                </dd>
              </div>
              <div>
                <dt>Expected amount</dt>
                <dd>{slip.expected}</dd>
              </div>
              <div>
                <dt>Uploaded</dt>
                <dd>{slip.uploaded}</dd>
              </div>
              <div>
                <dt>Team status</dt>
                <dd className="adm-capitalize">
                  {slip.teamStatus}
                </dd>
              </div>
              {slip.replaced && (
                <div>
                  <dt>Replaced</dt>
                  <dd>Once</dd>
                </div>
              )}
              {slip.checked && (
                <div>
                  <dt>Checked</dt>
                  <dd>{slip.checked}</dd>
                </div>
              )}
            </dl>

            {slip.reusedByOthers > 0 && (
              <p role="alert" className="adm-alert">
                <Icon name="alert" size={16} />
                <span>
                  The same picture was uploaded by {slip.reusedByOthers} other{" "}
                  {slip.reusedByOthers === 1 ? "team" : "teams"}. Check this slip carefully.
                </span>
              </p>
            )}

            <PaymentActions key={round} slipId={slip.slipId} currentNote={slip.note} onDone={() => setOpen(false)} />

            <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="adm-back">
              <Icon name="external" size={15} />
              Open the picture in a new tab
            </a>
          </div>
        </div>
      </dialog>
    </>
  );
}

"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AdminField, AdminMessage } from "@/components/admin/forms";
import type { FormState } from "@/components/ui/form";
import { reviewTeamAction } from "./actions";
import { REVIEW_NOTE_MAX, type TeamStatus } from "./validation";

function DecisionButtons({ currentStatus }: { currentStatus: TeamStatus }) {
  const { pending } = useFormStatus();
  return (
    <div className="adm-btn-row">
      <button type="submit" name="status" value="approved" disabled={pending} className="adm-btn adm-btn--primary">
        {pending ? "Saving..." : currentStatus === "approved" ? "Update approval" : "Approve team"}
      </button>
      <button type="submit" name="status" value="rejected" disabled={pending} className="adm-btn adm-btn--danger">
        {pending ? "Saving..." : currentStatus === "rejected" ? "Update rejection" : "Reject team"}
      </button>
    </div>
  );
}

export default function ReviewForm({
  teamId,
  currentStatus,
  currentNote,
}: {
  teamId: string;
  currentStatus: TeamStatus;
  currentNote: string | null;
}) {
  const [state, action] = useActionState<FormState, FormData>(reviewTeamAction, {});

  return (
    <form action={action} className="adm-card adm-card-pad adm-stack">
      <div>
        <h2 className="adm-card-title">Review decision</h2>
        <p className="adm-card-sub">
          Approving or rejecting updates the team&apos;s status, records an audit entry, and queues a status email.
        </p>
      </div>

      <input type="hidden" name="teamId" value={teamId} />

      <AdminField label="Review note (optional)" error={state.errors?.note}>
        <textarea
          name="note"
          rows={3}
          maxLength={REVIEW_NOTE_MAX}
          defaultValue={currentNote ?? ""}
          placeholder="Add verification notes or reason for rejection (max 500 characters)"
          className="adm-input"
        />
      </AdminField>

      <AdminMessage state={state} />
      <DecisionButtons currentStatus={currentStatus} />
    </form>
  );
}

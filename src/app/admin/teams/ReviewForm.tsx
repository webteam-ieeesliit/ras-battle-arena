"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Field, FormMessage, INPUT_CLASS, type FormState } from "@/components/ui/form";
import { reviewTeamAction } from "./actions";
import { REVIEW_NOTE_MAX, type TeamStatus } from "./validation";

function DecisionButtons({ currentStatus }: { currentStatus: TeamStatus }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap gap-3 pt-2">
      <button
        type="submit"
        name="status"
        value="approved"
        disabled={pending}
        className="btn-blade btn-blade--solid disabled:opacity-60"
      >
        {pending ? "Saving..." : currentStatus === "approved" ? "Update approval" : "Approve team"}
      </button>
      <button
        type="submit"
        name="status"
        value="rejected"
        disabled={pending}
        className="btn-blade btn-blade--ember disabled:opacity-60"
      >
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
    <form action={action} className="card-bento space-y-4 p-6">
      <div>
        <h2 className="font-display text-xl text-off-white">Review decision</h2>
        <p className="mt-1 text-sm text-light-grey">
          Approving or rejecting updates the team&apos;s status, records an audit entry, and queues
          a status email.
        </p>
      </div>

      <input type="hidden" name="teamId" value={teamId} />

      <Field label="Review note (optional)" error={state.errors?.note}>
        <textarea
          name="note"
          rows={3}
          maxLength={REVIEW_NOTE_MAX}
          defaultValue={currentNote ?? ""}
          placeholder="Add verification notes or reason for rejection (max 500 characters)"
          className={INPUT_CLASS}
        />
      </Field>

      <FormMessage state={state} />
      <DecisionButtons currentStatus={currentStatus} />
    </form>
  );
}

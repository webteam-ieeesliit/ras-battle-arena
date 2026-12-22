"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { AdminField, AdminMessage } from "@/components/admin/forms";
import type { FormState } from "@/components/ui/form";
import { setPaymentStatusAction } from "./actions";
import { PAYMENT_NOTE_MAX } from "./validation";

function Buttons() {
  const { pending } = useFormStatus();
  return (
    <div className="adm-btn-row">
      <button type="submit" name="status" value="verified" disabled={pending} className="adm-btn adm-btn--primary">
        {pending ? "Saving..." : "Verify payment"}
      </button>
      <button type="submit" name="status" value="rejected" disabled={pending} className="adm-btn adm-btn--danger">
        {pending ? "Saving..." : "Reject"}
      </button>
    </div>
  );
}

export default function PaymentActions({
  slipId,
  currentNote,
  onDone,
}: {
  slipId: string;
  currentNote: string | null;
  /** Called once the decision was saved, so a card around the form can close. */
  onDone?: () => void;
}) {
  const [state, action] = useActionState<FormState, FormData>(setPaymentStatusAction, {});
  useEffect(() => {
    if (state.ok) onDone?.();
  }, [state, onDone]);
  return (
    <form action={action} className="adm-stack">
      <input type="hidden" name="slipId" value={slipId} />
      <AdminField label="Note (required to reject; the team sees it)" error={state.errors?.note}>
        <textarea
          name="note"
          rows={3}
          maxLength={PAYMENT_NOTE_MAX}
          defaultValue={currentNote ?? ""}
          placeholder="For example: the amount is not readable, please upload a clearer photo"
          className="adm-input"
        />
      </AdminField>
      <AdminMessage state={state} />
      <Buttons />
    </form>
  );
}

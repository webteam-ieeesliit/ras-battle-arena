"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Field, FormMessage, INPUT_CLASS, type FormState } from "@/components/ui/form";
import { setPaymentStatusAction } from "./actions";
import { PAYMENT_NOTE_MAX } from "./validation";

function Buttons() {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap gap-3">
      <button type="submit" name="status" value="verified" disabled={pending} className="btn-blade btn-blade--solid disabled:opacity-60">
        {pending ? "Saving..." : "Verify"}
      </button>
      <button type="submit" name="status" value="rejected" disabled={pending} className="btn-blade btn-blade--ember disabled:opacity-60">
        {pending ? "Saving..." : "Reject"}
      </button>
    </div>
  );
}

export default function PaymentActions({ slipId, currentNote }: { slipId: string; currentNote: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(setPaymentStatusAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="slipId" value={slipId} />
      <Field label="Note (required to reject; the team sees it)" error={state.errors?.note}>
        <textarea
          name="note"
          rows={2}
          maxLength={PAYMENT_NOTE_MAX}
          defaultValue={currentNote ?? ""}
          placeholder="For example: the amount is not readable, please upload a clearer photo"
          className={INPUT_CLASS}
        />
      </Field>
      <FormMessage state={state} />
      <Buttons />
    </form>
  );
}

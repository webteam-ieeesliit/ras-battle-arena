"use client";

import { startTransition, useActionState, useState } from "react";
import type { FormEvent } from "react";
import PaymentSlipField from "@/components/register/PaymentSlipField";
import { FormMessage, Honeypot, SubmitButton, type FormState } from "@/components/ui/form";
import { replaceSlipAction } from "./actions";

export default function ReplaceSlipForm({
  token,
  teamName,
  reason,
}: {
  token: string;
  teamName: string;
  reason: string | null;
}) {
  const [state, submit] = useActionState<FormState, FormData>(replaceSlipAction, {});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (state.ok) {
    return (
      <p role="status" className="text-amber">
        {state.message}
      </p>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return setNotice("Please wait a moment while the photo is prepared, then submit again.");
    setNotice(null);
    const data = new FormData(event.currentTarget);
    startTransition(() => submit(data));
  }

  return (
    <form action={submit} onSubmit={handleSubmit} noValidate className="space-y-5">
      <p className="text-light-grey">
        We could not verify the payment slip for <strong className="text-off-white">{teamName}</strong>. You can upload
        one new photo.
      </p>
      {reason && (
        <p className="rounded-lg border border-white/15 bg-white/5 p-3 text-sm text-off-white [overflow-wrap:anywhere]">
          <span className="text-light-grey">Reason: </span>
          {reason}
        </p>
      )}
      <Honeypot />
      <input type="hidden" name="token" value={token} />
      <PaymentSlipField
        serverError={state.errors?.paymentSlip?.[0]}
        submission={state}
        notice={notice}
        onBusyChange={setBusy}
      />
      <FormMessage state={state} />
      <SubmitButton>Upload the new slip</SubmitButton>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/ui/form";
import { resendEmailAction } from "./actions";

export default function ResendButton({ emailId, teamName }: { emailId: string; teamName: string }) {
  const [state, action] = useActionState<FormState, FormData>(resendEmailAction, {});

  return (
    <form action={action} className="space-y-2" aria-label={"Resend email to " + teamName}>
      <input type="hidden" name="emailId" value={emailId} />
      <SubmitButton>Resend</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

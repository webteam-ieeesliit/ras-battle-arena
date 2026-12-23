"use client";

import { useActionState } from "react";
import { AdminMessage, AdminSubmit } from "@/components/admin/forms";
import type { FormState } from "@/components/ui/form";
import { resendEmailAction } from "./actions";

export default function ResendButton({ emailId, teamName }: { emailId: string; teamName: string }) {
  const [state, action] = useActionState<FormState, FormData>(resendEmailAction, {});

  return (
    <form action={action} aria-label={"Resend email to " + teamName}>
      <input type="hidden" name="emailId" value={emailId} />
      <AdminSubmit variant="secondary">Resend</AdminSubmit>
      <AdminMessage state={state} />
    </form>
  );
}

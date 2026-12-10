"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/ui/form";
import { signIn } from "./actions";

export default function AdminLoginPage() {
  const [state, action] = useActionState<FormState, FormData>(signIn, {});

  return (
    <main className="grid min-h-screen place-items-center px-6 py-24">
      <form action={action} className="card-bento w-full max-w-sm space-y-4 p-8">
        <h1 className="font-display text-2xl text-off-white">Organizer sign in</h1>
        <Field label="Email" name="email" type="email" required autoComplete="username" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" />
        <Field
          label="Authenticator code"
          name="code"
          inputMode="numeric"
          pattern="[0-9 ]*"
          maxLength={7}
          autoComplete="one-time-code"
        />
        <FormMessage state={state} />
        <SubmitButton>Sign in</SubmitButton>
      </form>
    </main>
  );
}

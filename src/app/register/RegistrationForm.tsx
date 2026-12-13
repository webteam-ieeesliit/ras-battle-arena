"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { Field, FormMessage, Honeypot, SubmitButton } from "@/components/ui/form";
import type { RegistrationFormState } from "./submission";

type Category = "school" | "university";
type Action = (state: RegistrationFormState, form: FormData) => Promise<RegistrationFormState>;
type Input = InputHTMLAttributes<HTMLInputElement> & { label: string; name: string };

export default function RegistrationForm({ category, action }: { category: Category; action: Action }) {
  const [state, submit, pending] = useActionState(action, {});
  const [values, setValues] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [members, setMembers] = useState([0]);
  const nextMember = useRef(1);
  const receipt = useRef<HTMLHeadingElement>(null);
  const school = category === "school";

  useEffect(() => {
    if (state.ok || state.closed) receipt.current?.focus();
  }, [state.ok, state.closed]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    // Dispatch without React's form reset so a retry retains the consent choice.
    startTransition(() => submit(data));
  }

  function field(input: Input, key = input.name, errorKey = input.name) {
    const error = state.errors?.[errorKey];
    return (
      <Field
        required
        {...input}
        error={error}
        aria-invalid={Boolean(error) || undefined}
        value={values[key] ?? ""}
        onChange={(event) => {
          const value = event.target.value;
          setValues((current) => ({ ...current, [key]: value }));
        }}
      />
    );
  }

  if (state.ok || state.closed) {
    return (
      <div className="card-bento max-w-2xl space-y-4 p-5 sm:p-8">
        <h2 ref={receipt} tabIndex={-1} className="font-display text-xl text-off-white">
          {state.ok ? "Registration received" : "Registration closed"}
        </h2>
        <FormMessage state={state} />
        <Link href="/" className="text-light-grey underline hover:text-orange">Back to Battle Arena</Link>
      </div>
    );
  }

  return (
    <form action={submit} onSubmit={handleSubmit} className="card-bento max-w-2xl p-5 sm:p-8">
      <Honeypot />
      <fieldset disabled={pending} className="min-w-0 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {field({ label: "Team name", name: "teamName", minLength: 2, maxLength: 60 })}
          {field({ label: "Team contact email", name: "contactEmail", type: "email", maxLength: 254, autoComplete: "email" })}
          {school ? (
            <>
              {field({ label: "School name", name: "schoolName", maxLength: 120 })}
              {field({ label: "Teacher or guardian name", name: "supervisorName", maxLength: 120 })}
              {field({ label: "Teacher or guardian phone", name: "supervisorPhone", type: "tel", minLength: 7, maxLength: 25 })}
            </>
          ) : (
            <>
              {field({ label: "University", name: "university", maxLength: 120 })}
              {field({ label: "Faculty", name: "faculty", maxLength: 120 })}
            </>
          )}
        </div>

        <section aria-labelledby="team-members" className="space-y-4">
          <h2 id="team-members" className="font-display text-lg text-off-white">Team members</h2>
          <p className="text-sm text-light-grey">Add 1–5 members.{school ? " School members must be aged 13–19." : ""}</p>
          {state.errors?.members?.map((error) => <p key={error} className="text-sm text-orange">{error}</p>)}
          {members.map((id, index) => (
            <fieldset key={id} className="min-w-0 space-y-3 rounded-lg border border-white/15 p-4">
              <legend className="px-1 font-semibold text-off-white">Member {index + 1}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {field({ label: "Full name", name: "memberName", maxLength: 120 }, id + "-name", "members." + index + ".name")}
                {field({ label: "Age", name: "memberAge", type: "number", min: school ? 13 : 10, max: school ? 19 : 80 }, id + "-age", "members." + index + ".age")}
                {!school && field({ label: "Student ID", name: "studentId", minLength: 3, maxLength: 64 }, id + "-id", "members." + index + ".studentId")}
              </div>
              {members.length > 1 && (
                <button
                  type="button"
                  className="min-h-11 text-sm text-light-grey underline hover:text-orange"
                  aria-label={"Remove member " + (index + 1)}
                  onClick={() => setMembers((current) => current.filter((memberId) => memberId !== id))}
                >
                  Remove member
                </button>
              )}
            </fieldset>
          ))}
          <button
            type="button"
            className="min-h-11 text-sm font-semibold text-amber underline disabled:opacity-50"
            disabled={members.length >= 5}
            onClick={() => {
              const id = nextMember.current++;
              setMembers((current) => [...current, id]);
            }}
          >
            Add member
          </button>
        </section>

        {school && (
          <div className="space-y-2">
            <label className="flex items-start gap-3 py-2 text-sm text-light-grey">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-orange"
                name="consentConfirmed"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                aria-invalid={Boolean(state.errors?.consentConfirmed) || undefined}
              />
              I confirm that a teacher or guardian has given consent for each member under 18.
            </label>
            {state.errors?.consentConfirmed && <p className="text-sm text-orange">{state.errors.consentConfirmed[0]}</p>}
          </div>
        )}

        <FormMessage state={state} />
        <SubmitButton>Submit registration</SubmitButton>
      </fieldset>
    </form>
  );
}

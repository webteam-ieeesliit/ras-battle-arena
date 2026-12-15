"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { Field, FormMessage, Honeypot, SubmitButton } from "@/components/ui/form";
import LeaderEmail from "../LeaderEmail";
import { registerUniversity } from "./actions";
import { universityFieldValidation } from "./validation";

type UniversityField = keyof typeof universityFieldValidation;
type Input = InputHTMLAttributes<HTMLInputElement> & { label: string; name: UniversityField };

export default function UniversityRegistrationForm() {
  const [state, submit, pending] = useActionState(registerUniversity, {});
  const [values, setValues] = useState<Record<string, string>>({});
  const [blurErrors, setBlurErrors] = useState<Record<string, string | null>>({});
  const [members, setMembers] = useState([0]);
  const nextMember = useRef(1);
  const receipt = useRef<HTMLHeadingElement>(null);
  const submitted = useRef({ values, members });

  useEffect(() => {
    if (state.ok || state.closed) receipt.current?.focus();
  }, [state.ok, state.closed]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    submitted.current = { values, members };
    setBlurErrors({});
    startTransition(() => submit(data));
  }

  function renderField(input: Input, member?: { id: number; property: string }) {
    const key = member ? member.id + "-" + member.property : input.name;
    const errorKey = member
      ? "members." + submitted.current.members.indexOf(member.id) + "." + member.property
      : input.name;
    const value = values[key] ?? "";
    const serverError = value === (submitted.current.values[key] ?? "") ? state.errors?.[errorKey]?.[0] : undefined;
    const error = Object.hasOwn(blurErrors, key) ? blurErrors[key] : serverError;
    const errorId = "registration-error-" + key;

    return (
      <div>
        <Field
          required
          {...input}
          value={value}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            const nextValue = event.currentTarget.value;
            setValues((current) => ({ ...current, [key]: nextValue }));
          }}
          onBlur={(event) => {
            const result = universityFieldValidation[input.name].safeParse(event.currentTarget.value);
            const message = result.success ? serverError ?? null : result.error.issues[0].message;
            setBlurErrors((current) => ({ ...current, [key]: message }));
          }}
        />
        {error && <p id={errorId} className="mt-1 text-sm text-orange">{error}</p>}
      </div>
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
    <form action={submit} onSubmit={handleSubmit} noValidate className="card-bento max-w-2xl p-5 sm:p-8">
      <Honeypot />
      <fieldset disabled={pending} className="min-w-0 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {renderField({ label: "Team name", name: "teamName", maxLength: 60 })}
          {renderField({ label: "University", name: "university", maxLength: 120 })}
          {renderField({ label: "Faculty", name: "faculty", maxLength: 120 })}
        </div>

        <section aria-labelledby="team-members" className="space-y-4">
          <h2 id="team-members" className="font-display text-lg text-off-white">Team members</h2>
          <p className="text-sm text-light-grey">Add 1–5 members. Each member needs their own student ID.</p>
          {state.errors?.members?.map((error) => <p key={error} className="text-sm text-orange">{error}</p>)}
          {members.map((id, index) => (
            <fieldset key={id} className="min-w-0 space-y-3 rounded-lg border border-white/15 p-4">
              <legend className="px-1 font-semibold text-off-white">{index === 0 ? "Team leader" : "Member " + (index + 1)}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {renderField({ label: "Full name", name: "memberName", maxLength: 120 }, { id, property: "name" })}
                {renderField({ label: "Student ID", name: "studentId", maxLength: 64 }, { id, property: "studentId" })}
              </div>
              {index === 0 && (
                <LeaderEmail>
                  {renderField({ label: "Team leader's email", name: "contactEmail", type: "email", maxLength: 254, autoComplete: "email" })}
                </LeaderEmail>
              )}
              {index > 0 && (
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

        <FormMessage state={state} />
        <SubmitButton>Submit registration</SubmitButton>
      </fieldset>
    </form>
  );
}

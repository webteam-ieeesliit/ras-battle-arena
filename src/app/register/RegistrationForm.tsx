"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { Field, FormMessage, Honeypot, SubmitButton } from "@/components/ui/form";
import { schoolFieldValidation } from "./fields";
import LeaderEmail from "./LeaderEmail";
import type { RegistrationFormState } from "./submission";

type Action = (state: RegistrationFormState, form: FormData) => Promise<RegistrationFormState>;
type Input = InputHTMLAttributes<HTMLInputElement> & { label: string; name: string };

function isSchoolField(name: string): name is keyof typeof schoolFieldValidation {
  return Object.hasOwn(schoolFieldValidation, name);
}

export default function RegistrationForm({ action }: { action: Action }) {
  const [state, submit, pending] = useActionState(action, {});
  const [values, setValues] = useState<Record<string, string>>({});
  const [blurErrors, setBlurErrors] = useState<Record<string, string | null>>({});
  const [consent, setConsent] = useState(false);
  const [members, setMembers] = useState([0]);
  const nextMember = useRef(1);
  const receipt = useRef<HTMLHeadingElement>(null);
  const submittedValues = useRef<Record<string, string>>({});
  const submittedMembers = useRef<number[]>([]);

  useEffect(() => {
    if (state.ok || state.closed) receipt.current?.focus();
  }, [state.ok, state.closed]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    // Dispatch without React's form reset so a retry retains the consent choice.
    submittedValues.current = values;
    submittedMembers.current = members;
    setBlurErrors({});
    startTransition(() => submit(data));
  }

  function memberErrorKey(id: number, property: string) {
    return "members." + submittedMembers.current.indexOf(id) + "." + property;
  }

  function field(input: Input, key = input.name, errorKey = input.name) {
    const value = values[key] ?? "";
    const serverError = value === (submittedValues.current[key] ?? "") ? state.errors?.[errorKey]?.[0] : undefined;
    const error = Object.hasOwn(blurErrors, key) ? blurErrors[key] : serverError;
    const errorId = "registration-error-" + key;

    return (
      <div>
        <Field
          required
          {...input}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          value={value}
          onChange={(event) => {
            const value = event.target.value;
            setValues((current) => ({ ...current, [key]: value }));
          }}
          onBlur={(event) => {
            const { name } = input;
            if (!isSchoolField(name)) return;
            const result = schoolFieldValidation[name].safeParse(event.currentTarget.value);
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
        {state.ok && state.whatsappUrl && (
          <div className="space-y-3 rounded-lg border border-white/15 bg-white/5 p-4">
            <p className="text-sm text-light-grey">
              Join the WhatsApp group for updates and announcements.
            </p>
            <a
              href={state.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-blade btn-blade--solid inline-flex w-full justify-center text-center max-sm:!whitespace-normal max-sm:!px-4 max-sm:!py-3 max-sm:!leading-snug sm:w-auto"
            >
              Join the participants&apos; WhatsApp group
            </a>
          </div>
        )}
        <Link href="/" className="block text-light-grey underline hover:text-orange">Back to Battle Arena</Link>
      </div>
    );
  }

  // The first member is the team leader; the rest are added below.
  const [leader, ...others] = members;

  function memberFields(id: number, index: number) {
    const phone = { label: "Phone number", name: "memberPhone", type: "tel", minLength: 7, maxLength: 25, autoComplete: index === 0 ? "tel" : "off" };
    const age = { label: "Age", name: "memberAge", type: "text", inputMode: "numeric" } as const;
    return {
      name: field({ label: "Full name", name: "memberName", maxLength: 120 }, id + "-name", memberErrorKey(id, "name")),
      phone: field(phone, id + "-phone", memberErrorKey(id, "phone")),
      email: field(
        { label: index === 0 ? "Team leader's email" : "Email", name: "memberEmail", type: "email", maxLength: 254, autoComplete: index === 0 ? "email" : "off" },
        id + "-email",
        memberErrorKey(id, "email")
      ),
      age: field(age, id + "-age", memberErrorKey(id, "age")),
    };
  }

  const leaderFields = memberFields(leader, 0);

  return (
    <form action={submit} onSubmit={handleSubmit} noValidate className="card-bento max-w-2xl p-5 sm:p-8">
      <Honeypot />
      <fieldset disabled={pending} className="min-w-0 space-y-6">
        <fieldset className="min-w-0 space-y-3 rounded-lg border border-white/15 p-4">
          <legend className="px-1 font-semibold text-off-white">Team leader</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {leaderFields.name}
            {field({ label: "School", name: "schoolName", maxLength: 120 })}
            {leaderFields.phone}
            {leaderFields.age}
          </div>
          <LeaderEmail>{leaderFields.email}</LeaderEmail>
        </fieldset>

        <fieldset className="min-w-0 space-y-3 rounded-lg border border-white/15 p-4">
          <legend className="px-1 font-semibold text-off-white">Teacher in charge / Guardian</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {field({ label: "Full name", name: "supervisorName", maxLength: 120 })}
            {field({ label: "Phone number", name: "supervisorPhone", type: "tel", minLength: 7, maxLength: 25 })}
            {field({ label: "Email", name: "supervisorEmail", type: "email", maxLength: 254 })}
          </div>
        </fieldset>

        {field({ label: "Team name", name: "teamName", minLength: 2, maxLength: 60 })}

        <section aria-labelledby="team-members" className="space-y-4">
          <h2 id="team-members" className="font-display text-lg text-off-white">Team members</h2>
          <p className="text-sm text-light-grey">
            Add up to 4 more members besides the team leader. All members must be aged 13–19.
          </p>
          {state.errors?.members?.map((error) => <p key={error} className="text-sm text-orange">{error}</p>)}
          {others.map((id, position) => {
            const index = position + 1;
            const fields = memberFields(id, index);
            return (
              <fieldset key={id} className="min-w-0 space-y-3 rounded-lg border border-white/15 p-4">
                <legend className="px-1 font-semibold text-off-white">{"Member " + (index + 1)}</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  {fields.name}
                  {fields.phone}
                  {fields.email}
                  {fields.age}
                </div>
                <button
                  type="button"
                  className="min-h-11 text-sm text-light-grey underline hover:text-orange"
                  aria-label={"Remove member " + (index + 1)}
                  onClick={() => setMembers((current) => current.filter((memberId) => memberId !== id))}
                >
                  Remove member
                </button>
              </fieldset>
            );
          })}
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

        <div className="space-y-2">
          <label className="flex items-start gap-3 py-2 text-sm text-light-grey">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-orange"
              name="consentConfirmed"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              aria-invalid={Boolean(state.errors?.consentConfirmed) || undefined}
              aria-describedby={state.errors?.consentConfirmed ? "registration-consent-error" : undefined}
            />
            I confirm that a teacher or guardian has given consent for each member under 18.
          </label>
          {state.errors?.consentConfirmed && (
            <p id="registration-consent-error" className="text-sm text-orange">{state.errors.consentConfirmed[0]}</p>
          )}
        </div>

        <FormMessage state={state} />
        <SubmitButton>Submit registration</SubmitButton>
      </fieldset>
    </form>
  );
}

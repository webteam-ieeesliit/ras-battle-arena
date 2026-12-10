"use client";

/** Shared form pieces, so every task's screens look and behave the same. */
import { useFormStatus } from "react-dom";
import type { InputHTMLAttributes, ReactNode } from "react";
import { HONEYPOT_FIELD } from "@/lib/security/honeypot";

/** What a server action returns to its form. */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

export const INPUT_CLASS =
  "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-off-white outline-none focus:border-orange";

export function Field({
  label,
  error,
  children,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string[];
  /** Replace the input, e.g. with a select or textarea. */
  children?: ReactNode;
}) {
  return (
    <label className="block text-left">
      <span className="mb-1.5 block text-sm font-semibold text-light-grey">{label}</span>
      {children ?? <input className={INPUT_CLASS} {...input} />}
      {error?.length ? <span className="mt-1 block text-sm text-orange">{error[0]}</span> : null}
    </label>
  );
}

export function SubmitButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-blade btn-blade--solid disabled:opacity-60" disabled={pending}>
      {pending ? "Please wait..." : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p role="status" className={`text-sm ${state.ok ? "text-amber" : "text-orange"}`}>
      {state.message}
    </p>
  );
}

/** Put inside every public form; check it with isBot() in the action. */
export function Honeypot() {
  return (
    <input
      type="text"
      name={HONEYPOT_FIELD}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      className="absolute -left-[9999px] h-0 w-0"
    />
  );
}

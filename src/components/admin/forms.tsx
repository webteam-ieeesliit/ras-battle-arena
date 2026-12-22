"use client";

/** Form pieces for the admin portal. They carry the same props as src/components/ui/form.tsx. */
import { useFormStatus } from "react-dom";
import type { InputHTMLAttributes, ReactNode } from "react";
import type { FormState } from "@/components/ui/form";

export function AdminField({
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
    <label className="adm-field">
      <span className="adm-label">{label}</span>
      {children ?? <input className="adm-input" {...input} />}
      {error?.length ? <span className="adm-error">{error[0]}</span> : null}
    </label>
  );
}

export function AdminSubmit({
  children,
  variant = "primary",
  block = false,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary";
  block?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`adm-btn${variant === "primary" ? " adm-btn--primary" : ""}${block ? " adm-btn--block" : ""}`}
    >
      {pending ? "Please wait..." : children}
    </button>
  );
}

export function AdminMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p role="status" className={`adm-msg ${state.ok ? "adm-msg--ok" : "adm-msg--error"}`}>
      {state.message}
    </p>
  );
}

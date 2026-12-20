"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { Field, FormMessage, Honeypot, SubmitButton } from "@/components/ui/form";
import { PAYMENT_ACCOUNT, UNIVERSITY_REGISTRATION_FEE } from "@/lib/content";
import {
  MAX_SLIP_BYTES,
  MAX_SLIP_PICK_BYTES,
  SLIP_MESSAGES,
  SLIP_TYPES,
} from "@/lib/validation/payment-slip-rules";
import { shrinkSlipImage } from "@/lib/validation/shrink-image";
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
  const submitted = useRef({ values, members, slipName: "" });
  const [slip, setSlip] = useState<{ name: string; file: File } | null>(null);
  const [slipError, setSlipError] = useState<string | null>(null);
  const [slipBusy, setSlipBusy] = useState(false);
  const slipTurn = useRef(0);
  const previewCanvas = useRef<HTMLCanvasElement>(null);

  // The preview is painted onto a canvas, not shown through a URL, so no address
  // made from the chosen file ever reaches the page's markup.
  useEffect(() => {
    const canvas = previewCanvas.current;
    if (!slip || !canvas || typeof createImageBitmap !== "function") return;
    let cancelled = false;
    createImageBitmap(slip.file, { imageOrientation: "from-image" })
      .then((bitmap) => {
        const context = canvas.getContext("2d");
        if (!cancelled && context) {
          const scale = Math.min(1, 224 / bitmap.height, 448 / bitmap.width);
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        }
        bitmap.close();
      })
      .catch(() => {}); // no preview is fine; the server still checks the file
    return () => {
      cancelled = true;
    };
  }, [slip]);

  async function chooseSlip(input: HTMLInputElement) {
    const picked = input.files?.[0];
    const turn = ++slipTurn.current; // a newer choice cancels this one
    setSlip(null);
    setSlipBusy(false);
    if (!picked) return setSlipError(null);
    // The server checks again; this only saves a wasted upload.
    if (!(SLIP_TYPES as readonly string[]).includes(picked.type)) return setSlipError(SLIP_MESSAGES.wrongType);
    if (picked.size === 0) return setSlipError(SLIP_MESSAGES.empty);
    if (picked.size > MAX_SLIP_PICK_BYTES) return setSlipError(SLIP_MESSAGES.tooLarge);
    setSlipError(null);

    // Large phone photos are made smaller here so they fit the upload limit.
    setSlipBusy(true);
    const file = await shrinkSlipImage(picked);
    if (turn !== slipTurn.current) return;
    setSlipBusy(false);
    if (file.size > MAX_SLIP_BYTES) return setSlipError(SLIP_MESSAGES.tooLarge);
    if (file !== picked) {
      const files = new DataTransfer();
      files.items.add(file);
      input.files = files.files; // the form now sends the smaller picture
    }
    setSlip({ name: file.name, file });
  }

  useEffect(() => {
    if (state.ok || state.closed) receipt.current?.focus();
  }, [state.ok, state.closed]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (slipBusy) return setSlipError("Please wait a moment while the photo is prepared, then submit again.");
    const data = new FormData(event.currentTarget);
    submitted.current = { values, members, slipName: slip?.name ?? "" };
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

  return (
    <form action={submit} onSubmit={handleSubmit} noValidate className="card-bento max-w-2xl p-5 sm:p-8">
      <Honeypot />
      <fieldset disabled={pending} className="min-w-0 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {renderField({ label: "Team name", name: "teamName", maxLength: 60 })}
          {renderField({ label: "University", name: "university", maxLength: 120 })}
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

        <section aria-labelledby="payment" className="space-y-4 rounded-lg border border-white/15 p-4">
          <h2 id="payment" className="font-display text-lg text-off-white">Payment</h2>
          <p className="text-sm text-light-grey">
            University teams pay a registration fee of <strong className="text-off-white">{UNIVERSITY_REGISTRATION_FEE}</strong>.
            Pay into the account below, then upload a photo of the payment slip.
          </p>
          <dl className="grid gap-x-6 gap-y-3 rounded-lg border border-white/10 bg-white/5 p-4 text-sm sm:grid-cols-2">
            {[
              ["Bank", PAYMENT_ACCOUNT.bank],
              ["Branch", PAYMENT_ACCOUNT.branch],
              ["Account name", PAYMENT_ACCOUNT.accountName],
              ["Account number", PAYMENT_ACCOUNT.accountNumber],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">{label}</dt>
                <dd className="mt-0.5 break-words font-semibold text-off-white">{value}</dd>
              </div>
            ))}
          </dl>

          <div>
            <label htmlFor="payment-slip" className="mb-1.5 block text-sm font-semibold text-off-white">
              Payment slip photo
            </label>
            <input
              id="payment-slip"
              name="paymentSlip"
              type="file"
              required
              accept={SLIP_TYPES.join(",")}
              onChange={(event) => void chooseSlip(event.currentTarget)}
              aria-invalid={Boolean(slipError || (slip?.name === submitted.current.slipName && state.errors?.paymentSlip)) || undefined}
              aria-describedby="payment-slip-help payment-slip-error"
              className="block w-full min-h-11 text-sm text-light-grey file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:font-semibold file:text-off-white hover:file:bg-white/20"
            />
            <p id="payment-slip-help" className="mt-1.5 text-xs text-light-grey">
              JPEG, PNG or WebP (Max size 4MB). Make sure the amount, date and
              account are readable.
            </p>
            {slipBusy && (
              <p role="status" className="mt-1 text-sm text-light-grey">
                Preparing your photo…
              </p>
            )}
            {(slipError || (slip && slip.name === submitted.current.slipName && state.errors?.paymentSlip)) && (
              <p id="payment-slip-error" className="mt-1 text-sm text-orange">
                {slipError ?? state.errors?.paymentSlip?.[0]}
              </p>
            )}
            {slip && (
              <canvas
                ref={previewCanvas}
                role="img"
                aria-label="Preview of the chosen payment slip"
                className="mt-3 max-h-56 max-w-full rounded-lg border border-white/15"
              />
            )}
          </div>
        </section>

        <FormMessage state={state} />
        <SubmitButton>Submit registration</SubmitButton>
      </fieldset>
    </form>
  );
}

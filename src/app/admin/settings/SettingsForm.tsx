"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AdminField, AdminMessage, AdminSubmit } from "@/components/admin/forms";
import type { FormState } from "@/components/ui/form";
import type { SiteSettingsRead } from "@/lib/db/settings-admin";
import { saveSiteSettingAction } from "./actions";
import {
  CONTACT_EMAIL_MAX_COUNT,
  CONTACT_EMAIL_MAX_LENGTH,
  SETTING_URL_MAX_LENGTH,
  contactEmailsSchema,
  siteSettingChangeSchema,
  socialLinksSchema,
} from "./validation";

type SettingStatus = SiteSettingsRead[keyof SiteSettingsRead]["status"];

const invalidFieldStyle = { borderColor: "var(--adm-red)" };

function useSettingSave<Value>(initialValue: () => Value) {
  const [result, action, pending] = useActionState<FormState, FormData>(saveSiteSettingAction, {});
  const [saved, setSaved] = useState(initialValue);
  const [dismissed, setDismissed] = useState<FormState>();
  const submitted = useRef<Value | undefined>(undefined);

  useEffect(() => {
    const value = submitted.current;
    submitted.current = undefined;
    if (result.ok && value !== undefined) setSaved(value);
  }, [result]);

  return {
    state: result === dismissed ? {} : result,
    action,
    pending,
    saved,
    rememberSubmission(value: Value | undefined) { submitted.current = value; },
    dismissFeedback() { setDismissed(result); },
  };
}

function SettingHeading({ id, title, dirty }: { id: string; title: string; dirty: boolean }) {
  return (
    <div className="flex w-full flex-wrap items-start gap-2">
      <h2 id={id} className="adm-card-title">{title}</h2>
      <span role="status" className={dirty ? "ml-auto flex shrink-0" : "sr-only"}>
        {dirty && <span className="adm-badge adm-badge--pending">Unsaved changes</span>}
      </span>
    </div>
  );
}

function DiscardButton({ dirty, pending, onClick }: { dirty: boolean; pending: boolean; onClick: () => void }) {
  if (!dirty) return null;
  return <button type="button" className="adm-btn" disabled={pending} onClick={onClick}>Discard changes</button>;
}

function SettingNotice({ status, missing, malformed }: { status: SettingStatus; missing: string; malformed: string }) {
  if (status === "missing") return <p className="adm-note">{missing}</p>;
  if (status === "malformed") return <p className="adm-alert" role="alert">{malformed}</p>;
  return null;
}

function ContactEmailsForm({ setting }: { setting: SiteSettingsRead["contact_emails"] }) {
  const { state, action, pending, saved, rememberSubmission, dismissFeedback } = useSettingSave(() => {
    const emails = setting.status === "present" && setting.value.length > 0 ? setting.value : [""];
    return emails.map((email, id) => ({ id, email }));
  });
  const [rows, setRows] = useState(saved);
  const nextId = useRef(rows.length);
  const focusAfterEdit = useRef<string | null>(null);
  const draftEmails = rows.map(({ email }) => email.trim());
  const dirty = draftEmails.length !== saved.length
    || draftEmails.some((email, index) => email !== saved[index].email);
  const serverError = state.errors?.contact_emails?.[0];
  const rowErrors = new Map<number, string>();
  let listError: string | undefined;
  if (serverError) {
    const result = contactEmailsSchema.safeParse(draftEmails);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const [index] = issue.path;
        if (typeof index === "number") {
          const { id } = rows[index];
          if (!rowErrors.has(id)) rowErrors.set(id, issue.message);
        } else {
          listError ??= issue.message;
        }
      }
    }
  }

  useEffect(() => {
    if (focusAfterEdit.current) {
      document.getElementById(focusAfterEdit.current)?.focus();
      focusAfterEdit.current = null;
    }
  }, [rows]);

  function addEmail() {
    const id = nextId.current++;
    focusAfterEdit.current = `settings-email-${id}`;
    setRows((current) => [...current, { id, email: "" }]);
  }

  function removeEmail(index: number) {
    const adjacent = rows[index + 1] ?? rows[index - 1];
    if (!adjacent) return;
    focusAfterEdit.current = `settings-email-${adjacent.id}`;
    setRows(rows.filter((_, rowIndex) => rowIndex !== index));
  }

  function discardChanges() {
    focusAfterEdit.current = `settings-email-${saved[0].id}`;
    setRows(saved);
    dismissFeedback();
  }

  return (
    <form
      action={action}
      onSubmit={(event) => {
        const result = contactEmailsSchema.safeParse(new FormData(event.currentTarget).getAll("contact_emails"));
        rememberSubmission(result.success ? rows.map(({ id }, index) => ({ id, email: result.data[index] })) : undefined);
      }}
      noValidate
      className="adm-card adm-card-pad adm-stack min-w-0"
      aria-labelledby="settings-emails"
      aria-describedby={listError ? "settings-email-list-error" : undefined}
      aria-busy={pending}
    >
      <div>
        <SettingHeading id="settings-emails" title="Contact emails" dirty={dirty} />
        <p id="settings-email-hint" className="adm-card-sub">
          Enter at least one organizer email address for public display. You can add up to {CONTACT_EMAIL_MAX_COUNT}.
        </p>
      </div>
      <SettingNotice
        status={setting.status}
        missing="No contact email list has been saved."
        malformed="The stored contact email list could not be displayed. Saving this form replaces the stored list."
      />
      <input type="hidden" name="key" value="contact_emails" />
      {rows.map(({ id, email }, index) => {
        const error = rowErrors.get(id);
        const errorId = `settings-email-${id}-error`;
        return (
          <div key={id}>
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <AdminField
                  id={`settings-email-${id}`}
                  label={`Email address ${index + 1}`}
                  name="contact_emails"
                  type="email"
                  value={email}
                  maxLength={CONTACT_EMAIL_MAX_LENGTH}
                  readOnly={pending}
                  style={error ? invalidFieldStyle : undefined}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `settings-email-hint ${errorId}` : "settings-email-hint"}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setRows((current) => current.map((row) => row.id === id ? { ...row, email: value } : row));
                  }}
                />
              </div>
              <button
                type="button"
                className="adm-btn"
                aria-label={`Remove email address ${index + 1}`}
                disabled={pending || rows.length === 1}
                onClick={() => removeEmail(index)}
              >
                Remove
              </button>
            </div>
            {error && <p id={errorId} className="adm-error">{error}</p>}
          </div>
        );
      })}
      {listError && <p id="settings-email-list-error" className="adm-error" role="status">{listError}</p>}
      {(!state.ok || !dirty) && (!serverError || rowErrors.size > 0) && <AdminMessage state={state} />}
      <div className="adm-btn-row">
        <button
          type="button"
          className="adm-btn"
          disabled={pending || rows.length >= CONTACT_EMAIL_MAX_COUNT}
          onClick={addEmail}
        >
          Add email address
        </button>
        <AdminSubmit>{setting.status === "malformed" ? "Replace contact emails" : "Save contact emails"}</AdminSubmit>
        <DiscardButton dirty={dirty} pending={pending} onClick={discardChanges} />
      </div>
    </form>
  );
}

const socialPlatforms = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["linkedin", "LinkedIn"],
] as const;

function SettingsUrlField({ name, label, value, pending, error, type = "url", placeholder, onChange }: {
  name: string;
  label: string;
  value: string;
  pending: boolean;
  error?: string;
  type?: "url" | "text";
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const errorId = `settings-${name}-error`;
  return (
    <div className="min-w-0">
      <AdminField
        id={`settings-${name}`}
        label={label}
        name={name}
        type={type}
        inputMode="url"
        placeholder={placeholder}
        value={value}
        maxLength={SETTING_URL_MAX_LENGTH}
        readOnly={pending}
        style={error ? invalidFieldStyle : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {error && <p id={errorId} className="adm-error">{error}</p>}
    </div>
  );
}

function SocialLinksForm({ setting }: { setting: SiteSettingsRead["social_links"] }) {
  const { state, action, pending, saved, rememberSubmission, dismissFeedback } = useSettingSave(() =>
    setting.status === "present" ? setting.value : { instagram: "", facebook: "", linkedin: "" }
  );
  const [links, setLinks] = useState(saved);
  const dirty = socialPlatforms.some(([name]) => links[name].trim() !== saved[name]);
  const errors = new Map<string, string>();
  const hasServerErrors = socialPlatforms.some(([name]) => state.errors?.[name]?.length);
  for (const [name] of socialPlatforms) {
    const error = state.errors?.[name]?.[0];
    if (error && !socialLinksSchema.shape[name].safeParse(links[name]).success) errors.set(name, error);
  }

  return (
    <form
      action={action}
      onSubmit={(event) => {
        const form = new FormData(event.currentTarget);
        const result = socialLinksSchema.safeParse(Object.fromEntries(socialPlatforms.map(([name]) => [name, form.get(name)])));
        rememberSubmission(result.success ? result.data : undefined);
      }}
      noValidate
      className="adm-card adm-card-pad adm-stack min-w-0"
      aria-labelledby="settings-social"
      aria-busy={pending}
    >
      <div>
        <SettingHeading id="settings-social" title="Social links" dirty={dirty} />
        <p className="adm-card-sub">Use HTTPS links. Leave a platform blank to clear its link.</p>
      </div>
      <SettingNotice
        status={setting.status}
        missing="No social links have been saved."
        malformed="The stored social links could not be displayed. Saving replaces the stored links when possible. Protected data requires maintainer review."
      />
      <input type="hidden" name="key" value="social_links" />
      {socialPlatforms.map(([name, label]) => (
        <SettingsUrlField
          key={name}
          name={name}
          label={label}
          value={links[name]}
          pending={pending}
          error={errors.get(name)}
          onChange={(value) => setLinks((current) => ({ ...current, [name]: value }))}
        />
      ))}
      {(!state.ok || !dirty) && (!hasServerErrors || errors.size > 0) && <AdminMessage state={state} />}
      <div className="adm-btn-row">
        <AdminSubmit>{setting.status === "malformed" ? "Replace social links" : "Save social links"}</AdminSubmit>
        <DiscardButton dirty={dirty} pending={pending} onClick={() => {
          setLinks(saved);
          dismissFeedback();
          document.getElementById("settings-instagram")?.focus();
        }} />
      </div>
    </form>
  );
}

function RulebookForm({ setting }: { setting: SiteSettingsRead["rulebook_pdf_path"] }) {
  const { state, action, pending, saved, rememberSubmission, dismissFeedback } = useSettingSave(() =>
    setting.status === "present" ? (setting.value ?? "") : ""
  );
  const [url, setUrl] = useState(saved);
  const dirty = url.trim() !== saved;
  const serverError = state.errors?.rulebook_pdf_path?.[0];
  const error = serverError && !siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value: url }).success
    ? serverError
    : undefined;

  return (
    <form
      action={action}
      onSubmit={(event) => {
        const value = new FormData(event.currentTarget).get("rulebook_pdf_path");
        const result = siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value });
        rememberSubmission(result.success && result.data.key === "rulebook_pdf_path" ? (result.data.value ?? "") : undefined);
      }}
      noValidate
      className="adm-card adm-card-pad adm-stack min-w-0"
      aria-labelledby="settings-rulebook"
      aria-busy={pending}
    >
      <div>
        <SettingHeading id="settings-rulebook" title="Rulebook" dirty={dirty} />
        <p className="adm-card-sub">
          Use an HTTPS URL or a site path starting with /, such as /rulebook.pdf. Leave blank to remove the link.
        </p>
      </div>
      <SettingNotice
        status={setting.status}
        missing="No rulebook setting has been saved."
        malformed="The stored rulebook value could not be displayed. Saving this form replaces the stored value."
      />
      <input type="hidden" name="key" value="rulebook_pdf_path" />
      <SettingsUrlField
        name="rulebook_pdf_path"
        label="Rulebook URL or site path"
        value={url}
        pending={pending}
        error={error}
        type="text"
        placeholder="/rulebook.pdf or https://example.com/rulebook.pdf"
        onChange={setUrl}
      />
      {(!state.ok || !dirty) && (!serverError || error) && <AdminMessage state={state} />}
      <div className="adm-btn-row">
        <AdminSubmit>{setting.status === "malformed" ? "Replace rulebook link" : "Save rulebook link"}</AdminSubmit>
        <DiscardButton dirty={dirty} pending={pending} onClick={() => {
          setUrl(saved);
          dismissFeedback();
          document.getElementById("settings-rulebook_pdf_path")?.focus();
        }} />
      </div>
    </form>
  );
}

export default function SettingsForm({ settings }: { settings: SiteSettingsRead }) {
  return (
    <div className="adm-stack max-w-2xl">
      <ContactEmailsForm setting={settings.contact_emails} />
      <SocialLinksForm setting={settings.social_links} />
      <RulebookForm setting={settings.rulebook_pdf_path} />
    </div>
  );
}

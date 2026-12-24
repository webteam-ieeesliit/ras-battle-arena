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

function SettingNotice({ status, missing, malformed }: { status: SettingStatus; missing: string; malformed: string }) {
  if (status === "missing") return <p className="adm-note">{missing}</p>;
  if (status === "malformed") return <p className="adm-alert" role="alert">{malformed}</p>;
  return null;
}

function ContactEmailsForm({ setting }: { setting: SiteSettingsRead["contact_emails"] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSiteSettingAction, {});
  const [rows, setRows] = useState(() =>
    (setting.status === "present" ? setting.value : []).map((email, id) => ({ id, email }))
  );
  const nextId = useRef(rows.length);
  const focusAfterEdit = useRef<string | null>(null);
  const serverError = state.errors?.contact_emails?.[0];
  const rowErrors = new Map<number, string>();
  let listError: string | undefined;
  if (serverError) {
    const filledRows = rows.filter(({ email }) => email.trim() !== "");
    const result = contactEmailsSchema.safeParse(filledRows.map(({ email }) => email));
    if (!result.success) {
      for (const issue of result.error.issues) {
        const [index] = issue.path;
        if (typeof index === "number") {
          const { id } = filledRows[index];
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
    focusAfterEdit.current = adjacent ? `settings-email-${adjacent.id}` : "settings-add-email";
    setRows(rows.filter((_, rowIndex) => rowIndex !== index));
  }

  return (
    <form
      action={action}
      noValidate
      className="adm-card adm-card-pad adm-stack min-w-0"
      aria-labelledby="settings-emails"
      aria-describedby={listError ? "settings-email-list-error" : undefined}
      aria-busy={pending}
    >
      <div>
        <h2 id="settings-emails" className="adm-card-title">Contact emails</h2>
        <p id="settings-email-hint" className="adm-card-sub">
          Use up to {CONTACT_EMAIL_MAX_COUNT} organizer email addresses intended for public display.
        </p>
      </div>
      <SettingNotice
        status={setting.status}
        missing="No contact email list has been saved."
        malformed="The stored contact email list could not be displayed. Saving this form replaces the stored list."
      />
      <input type="hidden" name="key" value="contact_emails" />
      {rows.length === 0 && (
        <>
          <input type="hidden" name="contact_emails" value="" />
          {setting.status === "present" && <p className="adm-note">No addresses in this list.</p>}
        </>
      )}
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
                disabled={pending}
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
      {(!serverError || rowErrors.size > 0) && <AdminMessage state={state} />}
      <div className="adm-btn-row">
        <button
          id="settings-add-email"
          type="button"
          className="adm-btn"
          disabled={pending || rows.length >= CONTACT_EMAIL_MAX_COUNT}
          onClick={addEmail}
        >
          Add email address
        </button>
        <AdminSubmit>{setting.status === "malformed" ? "Replace contact emails" : "Save contact emails"}</AdminSubmit>
      </div>
    </form>
  );
}

const socialPlatforms = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["linkedin", "LinkedIn"],
] as const;

function SettingsUrlField({ name, label, value, pending, error, onChange }: {
  name: string;
  label: string;
  value: string;
  pending: boolean;
  error?: string;
  onChange: (value: string) => void;
}) {
  const errorId = `settings-${name}-error`;
  return (
    <div className="min-w-0">
      <AdminField
        label={label}
        name={name}
        type="url"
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
  const [state, action, pending] = useActionState<FormState, FormData>(saveSiteSettingAction, {});
  const [links, setLinks] = useState(() =>
    setting.status === "present" ? setting.value : { instagram: "", facebook: "", linkedin: "" }
  );
  const errors = new Map<string, string>();
  const hasServerErrors = socialPlatforms.some(([name]) => state.errors?.[name]?.length);
  for (const [name] of socialPlatforms) {
    const error = state.errors?.[name]?.[0];
    if (error && !socialLinksSchema.shape[name].safeParse(links[name]).success) errors.set(name, error);
  }

  return (
    <form action={action} noValidate className="adm-card adm-card-pad adm-stack min-w-0" aria-labelledby="settings-social" aria-busy={pending}>
      <div>
        <h2 id="settings-social" className="adm-card-title">Social links</h2>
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
      {(!hasServerErrors || errors.size > 0) && <AdminMessage state={state} />}
      <div className="adm-btn-row">
        <AdminSubmit>{setting.status === "malformed" ? "Replace social links" : "Save social links"}</AdminSubmit>
      </div>
    </form>
  );
}

function RulebookForm({ setting }: { setting: SiteSettingsRead["rulebook_pdf_path"] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSiteSettingAction, {});
  const [url, setUrl] = useState(() => setting.status === "present" ? (setting.value ?? "") : "");
  const serverError = state.errors?.rulebook_pdf_path?.[0];
  const error = serverError && !siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value: url }).success
    ? serverError
    : undefined;

  return (
    <form action={action} noValidate className="adm-card adm-card-pad adm-stack min-w-0" aria-labelledby="settings-rulebook" aria-busy={pending}>
      <div>
        <h2 id="settings-rulebook" className="adm-card-title">Rulebook</h2>
        <p className="adm-card-sub">Use an HTTPS URL. Leave the field blank to remove the configured link.</p>
      </div>
      <SettingNotice
        status={setting.status}
        missing="No rulebook setting has been saved."
        malformed="The stored rulebook value could not be displayed. Saving this form replaces the stored value."
      />
      <input type="hidden" name="key" value="rulebook_pdf_path" />
      <SettingsUrlField
        name="rulebook_pdf_path"
        label="Rulebook URL"
        value={url}
        pending={pending}
        error={error}
        onChange={setUrl}
      />
      {(!serverError || error) && <AdminMessage state={state} />}
      <div className="adm-btn-row">
        <AdminSubmit>{setting.status === "malformed" ? "Replace rulebook link" : "Save rulebook link"}</AdminSubmit>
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

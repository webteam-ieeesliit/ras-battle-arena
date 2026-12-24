"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/form";
import { requireAdmin } from "../../../lib/auth/middleware";
import { saveSiteSetting, type SaveSiteSettingResult } from "../../../lib/db/settings-admin";
import { siteSettingChangeSchema, siteSettingKeySchema, socialLinksSchema, type SiteSettingChange } from "./validation";

const fieldsByKey: Record<SiteSettingChange["key"], readonly string[]> = {
  contact_emails: ["contact_emails"],
  social_links: Object.keys(socialLinksSchema.shape),
  rulebook_pdf_path: ["rulebook_pdf_path"],
};

function validationError(errors: NonNullable<FormState["errors"]>): FormState {
  return { message: "Check the highlighted fields and try again.", errors };
}

export async function saveSiteSettingAction(_state: FormState, form: FormData): Promise<FormState> {
  const session = await requireAdmin("editor");

  const submittedKeys = form.getAll("key");
  const selected = siteSettingKeySchema.safeParse(submittedKeys[0]);
  if (submittedKeys.length !== 1 || !selected.success) {
    return validationError({ key: ["Submit one supported settings key."] });
  }

  const key = selected.data;
  const fields = fieldsByKey[key];
  for (const name of form.keys()) {
    // React may add $ACTION_* fields when encoding a server action form.
    if (name !== "key" && !name.startsWith("$ACTION_") && !fields.includes(name)) {
      return { message: "The form contains fields that do not belong to this setting." };
    }
  }

  const values: Record<string, string | string[]> = {};
  const errors: NonNullable<FormState["errors"]> = {};
  for (const field of fields) {
    const entries = form.getAll(field);
    const isEmailList = field === "contact_emails";
    if (entries.length === 0) {
      errors[field] = [isEmailList
        ? "Submit a contact email field. Leave it blank to clear the list."
        : "Submit this field. Leave it blank to clear the value."];
    } else if (!isEmailList && entries.length !== 1) {
      errors[field] = ["Submit only one value for this field."];
    } else if (!entries.every((entry) => typeof entry === "string")) {
      errors[field] = ["Submit this field as text."];
    } else {
      values[field] = isEmailList ? entries.filter((email) => email.trim() !== "") : entries[0];
    }
  }
  if (Object.keys(errors).length > 0) return validationError(errors);

  const parsed = siteSettingChangeSchema.safeParse({ key, value: key === "social_links" ? values : values[key] });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const detail = issue.path[1];
      const field = key === "social_links" && typeof detail === "string" ? detail : key;
      (errors[field] ??= []).push(issue.message);
    }
    return validationError(errors);
  }

  let result: SaveSiteSettingResult;
  try {
    result = await saveSiteSetting(parsed.data, session.email);
  } catch {
    return { message: "Could not save the setting. Please try again." };
  }

  if (result === "unchanged") return { ok: true, message: "This setting is already up to date." };
  if (result === "unexpected_social_links") {
    return { message: "The existing social links contain unsupported data. Ask a maintainer to review them before saving." };
  }

  try {
    revalidatePath("/admin/settings");
  } catch {
    return { ok: true, message: "Setting saved. Reload the page to see the latest value." };
  }
  return { ok: true, message: "Setting saved." };
}

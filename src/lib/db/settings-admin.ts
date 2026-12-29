/** Site settings reads and audited writes. SERVER CODE ONLY. */
import type { ZodType } from "zod";
import {
  contactEmailsSchema,
  siteSettingKeySchema,
  socialLinksSchema,
  storedRulebookPdfPathSchema,
  type SiteSettingChange,
} from "../../app/admin/settings/validation";
import { audit } from "./audit";
import { query, transaction } from "./client";

type StoredSetting<Value> =
  | { status: "present"; value: Value }
  | { status: "missing" }
  | { status: "malformed" };

export type SiteSettingsRead = {
  [Setting in SiteSettingChange as Setting["key"]]: StoredSetting<Setting["value"]>;
};

export type SaveSiteSettingResult = "changed" | "unchanged" | "unexpected_social_links";

type SettingRow = { key: string; value: unknown };

function readStoredValue<Value>(row: SettingRow | undefined, schema: ZodType<Value>): StoredSetting<Value> {
  if (!row) return { status: "missing" };
  const parsed = schema.safeParse(row.value);
  return parsed.success ? { status: "present", value: parsed.data } : { status: "malformed" };
}

export async function readSiteSettings(): Promise<SiteSettingsRead> {
  try {
    const rows = await query<SettingRow>(
      "select key, value from site_settings where key = any($1::text[])",
      [siteSettingKeySchema.options]
    );
    const byKey = new Map(rows.map((row) => [row.key, row]));
    return {
      contact_emails: readStoredValue(byKey.get("contact_emails"), contactEmailsSchema),
      social_links: readStoredValue(byKey.get("social_links"), socialLinksSchema),
      rulebook_pdf_path: readStoredValue(byKey.get("rulebook_pdf_path"), storedRulebookPdfPathSchema),
    };
  } catch {
    throw new Error("Could not load site settings.");
  }
}

/** Save a validated change with the actor from the authenticated session. */
export async function saveSiteSetting(change: SiteSettingChange, actorEmail: string): Promise<SaveSiteSettingResult> {
  try {
    return await transaction(async (q): Promise<SaveSiteSettingResult> => {
      const json = JSON.stringify(change.value);
      // Keep unrecognized social data intact. The conflict check runs under the row lock,
      // so it also applies if another writer inserts the row before this save does.
      const [changed] = await q<{ key: string }>(
        `insert into site_settings (key, value, updated_by)
         values ($1, $2::jsonb, $3)
         on conflict (key) do update
           set value = excluded.value, updated_by = excluded.updated_by
         where site_settings.value is distinct from excluded.value
           and case
             when excluded.key <> 'social_links' then true
             when jsonb_typeof(site_settings.value) = 'object'
               then (site_settings.value - $4::text[]) = '{}'::jsonb
                 and not exists (
                   select 1 from jsonb_each(site_settings.value) as platform
                   where jsonb_typeof(platform.value) <> 'string'
                 )
             else false
           end
         returning key`,
        [change.key, json, actorEmail, Object.keys(socialLinksSchema.shape)]
      );

      if (!changed) {
        if (change.key !== "social_links") return "unchanged";
        // A skipped social write can mean either an identical value or protected data.
        const [identical] = await q<{ key: string }>(
          "select key from site_settings where key = $1 and value = $2::jsonb",
          [change.key, json]
        );
        return identical ? "unchanged" : "unexpected_social_links";
      }

      await audit(actorEmail, "site_settings.update", "site_settings", changed.key, { key: changed.key }, q);
      return "changed";
    });
  } catch {
    throw new Error("Could not save the site setting.");
  }
}

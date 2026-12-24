import { z } from "zod";

export const CONTACT_EMAIL_MAX_LENGTH = 254;
export const CONTACT_EMAIL_MAX_COUNT = 10;
export const SETTING_URL_MAX_LENGTH = 2048;

const httpsUrlMessage = "Enter an absolute HTTPS URL without credentials.";

function isAbsoluteHttpsUrl(value: string): boolean {
  // URL alone also accepts forms such as https:example.com and normalizes backslashes.
  if (!/^https:\/\/[^/?#@]+(?:[/?#]|$)/i.test(value) || /[\p{Cc}\s\\]/u.test(value)) return false;

  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

const urlTextSchema = z
  .string()
  .trim()
  .max(SETTING_URL_MAX_LENGTH, `Use ${SETTING_URL_MAX_LENGTH} characters or fewer.`);
const httpsUrlSchema = urlTextSchema.refine(isAbsoluteHttpsUrl, httpsUrlMessage);
const clearableHttpsUrlSchema = urlTextSchema.refine(
  (value) => value === "" || isAbsoluteHttpsUrl(value),
  httpsUrlMessage
);

export const contactEmailsSchema = z
  .array(
    z.string()
      .trim()
      .max(CONTACT_EMAIL_MAX_LENGTH, `Use ${CONTACT_EMAIL_MAX_LENGTH} characters or fewer.`)
      .email("Enter a valid email address.")
  )
  .max(CONTACT_EMAIL_MAX_COUNT, `Enter up to ${CONTACT_EMAIL_MAX_COUNT} addresses.`);

export const socialLinksSchema = z.strictObject({
  instagram: clearableHttpsUrlSchema,
  facebook: clearableHttpsUrlSchema,
  linkedin: clearableHttpsUrlSchema,
});

export const storedRulebookPdfPathSchema = httpsUrlSchema.nullable();
const rulebookPdfPathInputSchema = clearableHttpsUrlSchema.nullable().transform((value) => value || null);

export const siteSettingKeySchema = z.enum(["contact_emails", "social_links", "rulebook_pdf_path"]);

export const siteSettingChangeSchema = z.discriminatedUnion("key", [
  z.strictObject({ key: z.literal(siteSettingKeySchema.enum.contact_emails), value: contactEmailsSchema }),
  z.strictObject({ key: z.literal(siteSettingKeySchema.enum.social_links), value: socialLinksSchema }),
  z.strictObject({ key: z.literal(siteSettingKeySchema.enum.rulebook_pdf_path), value: rulebookPdfPathInputSchema }),
]);

export type SiteSettingChange = z.output<typeof siteSettingChangeSchema>;

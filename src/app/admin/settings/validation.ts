import { z } from "zod";

export const CONTACT_EMAIL_MAX_LENGTH = 254;
export const CONTACT_EMAIL_MAX_COUNT = 10;
export const SETTING_URL_MAX_LENGTH = 2048;

const httpsUrlMessage = "Enter an absolute HTTPS URL without credentials.";
const rulebookLocationMessage =
  "Enter an HTTPS URL without credentials or a safe site path starting with / (for example, /rulebook.pdf).";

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
const clearableHttpsUrlSchema = urlTextSchema.refine(
  (value) => value === "" || isAbsoluteHttpsUrl(value),
  httpsUrlMessage
);

export const contactEmailsSchema = z
  .array(
    z.string()
      .trim()
      .min(1, "Enter an email address or remove this row")
      .max(CONTACT_EMAIL_MAX_LENGTH, `Use ${CONTACT_EMAIL_MAX_LENGTH} characters or fewer.`)
      .pipe(z.email("Enter a valid email address."))
  )
  .min(1, "Enter at least one contact email address.")
  .max(CONTACT_EMAIL_MAX_COUNT, `Enter up to ${CONTACT_EMAIL_MAX_COUNT} addresses.`);

export const socialLinksSchema = z.strictObject({
  instagram: clearableHttpsUrlSchema,
  facebook: clearableHttpsUrlSchema,
  linkedin: clearableHttpsUrlSchema,
});

function isRulebookLocation(value: string): boolean {
  if (isAbsoluteHttpsUrl(value)) return true;
  if (!value.startsWith("/") || /[\s\\]|%2f/i.test(value)) return false;

  try {
    // Check decoded paths too, and reject nested escapes that could hide another decoding pass.
    const decoded = decodeURIComponent(value);
    return !/\/\/|\.\.|\\|%[0-9a-f]{2}|\p{Cc}/iu.test(decoded);
  } catch {
    return false;
  }
}

const clearableRulebookLocationSchema = z.string()
  .refine((value) => value.trim() === "" || !/\p{Cc}/u.test(value), rulebookLocationMessage)
  .pipe(urlTextSchema)
  .refine((value) => value === "" || isRulebookLocation(value), rulebookLocationMessage);

export const storedRulebookPdfPathSchema = clearableRulebookLocationSchema
  .refine((value) => value !== "", rulebookLocationMessage)
  .nullable();
const rulebookPdfPathInputSchema = clearableRulebookLocationSchema.nullable().transform((value) => value || null);

export const siteSettingKeySchema = z.enum(["contact_emails", "social_links", "rulebook_pdf_path"]);

export const siteSettingChangeSchema = z.discriminatedUnion("key", [
  z.strictObject({ key: z.literal(siteSettingKeySchema.enum.contact_emails), value: contactEmailsSchema }),
  z.strictObject({ key: z.literal(siteSettingKeySchema.enum.social_links), value: socialLinksSchema }),
  z.strictObject({ key: z.literal(siteSettingKeySchema.enum.rulebook_pdf_path), value: rulebookPdfPathInputSchema }),
]);

export type SiteSettingChange = z.output<typeof siteSettingChangeSchema>;

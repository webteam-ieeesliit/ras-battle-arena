import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { saveSiteSettingAction } from "../src/app/admin/settings/actions";
import {
  CONTACT_EMAIL_MAX_COUNT,
  CONTACT_EMAIL_MAX_LENGTH,
  SETTING_URL_MAX_LENGTH,
  contactEmailsSchema,
  siteSettingChangeSchema,
  socialLinksSchema,
  storedRulebookPdfPathSchema,
} from "../src/app/admin/settings/validation";
import { audit } from "../src/lib/db/audit";
import { requireAdmin } from "../src/lib/auth/middleware";
import * as settingsDb from "../src/lib/db/settings-admin";

const { readSiteSettings, saveSiteSetting } = settingsDb;

const { poolQuery, connectionQuery, release } = vi.hoisted(() => ({
  poolQuery: vi.fn(),
  connectionQuery: vi.fn(),
  release: vi.fn(),
}));

vi.mock("pg", () => ({
  Pool: class {
    query = poolQuery;

    async connect() {
      return { query: connectionQuery, release };
    }
  },
}));

vi.mock("../src/lib/db/audit", () => ({ audit: vi.fn() }));

const auditMock = vi.mocked(audit);
const actorEmail = "editor@example.com";
const emails = ["contact@example.com", "finance@example.com"];
const socialLinks = {
  instagram: "https://example.com/instagram",
  facebook: "https://example.com/facebook",
  linkedin: "https://example.com/linkedin",
};
const rulebookUrl = "https://example.com/rulebook.pdf";
const rulebookPath = "/rulebook.pdf";
const blankEmailMessage = "Enter an email address or remove this row";
const minimumEmailMessage = "Enter at least one contact email address.";

describe("site settings validation", () => {
  it("matches each setting key to its value shape", () => {
    expect(siteSettingChangeSchema.safeParse({ key: "contact_emails", value: socialLinks }).success).toBe(false);
    expect(siteSettingChangeSchema.safeParse({ key: "social_links", value: emails }).success).toBe(false);
  });

  it("accepts one to ten contact email addresses", () => {
    const allowed = Array.from({ length: CONTACT_EMAIL_MAX_COUNT }, (_, index) => `team${index}@example.com`);
    expect(contactEmailsSchema.safeParse([]).error?.issues).toEqual([
      expect.objectContaining({ path: [], message: minimumEmailMessage }),
    ]);
    expect(contactEmailsSchema.parse([emails[0]])).toEqual([emails[0]]);
    expect(contactEmailsSchema.parse(allowed)).toEqual(allowed);
    expect(contactEmailsSchema.safeParse([...allowed, emails[0]]).success).toBe(false);
  });

  it("reports blank and whitespace-only rows at their original indexes", () => {
    const result = contactEmailsSchema.safeParse([emails[0], "", emails[1], "  \t"]);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: [1], message: blankEmailMessage }),
      expect.objectContaining({ path: [3], message: blankEmailMessage }),
    ]);
  });

  it("rejects malformed email addresses and non-array values", () => {
    expect(contactEmailsSchema.safeParse(["invalid"]).success).toBe(false);
    expect(contactEmailsSchema.safeParse([17]).success).toBe(false);
    expect(contactEmailsSchema.safeParse(emails[0]).success).toBe(false);
  });

  it("enforces the address length after trimming", () => {
    const prefix = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.`;
    const longEmail = (length: number) => `${prefix}${"d".repeat(length - prefix.length - 3)}.io`;
    const atLimit = longEmail(CONTACT_EMAIL_MAX_LENGTH);
    expect(contactEmailsSchema.parse([` ${atLimit} `])).toEqual([atLimit]);
    expect(contactEmailsSchema.safeParse([longEmail(CONTACT_EMAIL_MAX_LENGTH + 1)]).success).toBe(false);
  });

  it("clears one social link while preserving the other platforms", () => {
    expect(socialLinksSchema.parse({ ...socialLinks, facebook: "  " })).toEqual({
      ...socialLinks,
      facebook: "",
    });
  });

  it("rejects missing, extra, and non-string social fields", () => {
    expect(socialLinksSchema.safeParse({ instagram: socialLinks.instagram }).success).toBe(false);
    expect(socialLinksSchema.safeParse({ ...socialLinks, other: "https://example.com" }).success).toBe(false);
    expect(socialLinksSchema.safeParse({ ...socialLinks, facebook: null }).success).toBe(false);
  });

  it.each([
    "https:example.com",
    "https://example.com/a b",
    "http://example.com",
    "javascript:void(0)",
    "https://user:password@example.com",
  ])("rejects %s in both social links and the rulebook", (value) => {
    expect(socialLinksSchema.safeParse({ ...socialLinks, instagram: value }).success).toBe(false);
    expect(siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value }).success).toBe(false);
  });

  it("enforces the URL length boundary for social links and rulebook paths", () => {
    const socialUrl = "https://example.com/".padEnd(SETTING_URL_MAX_LENGTH, "a");
    const sitePath = "/".padEnd(SETTING_URL_MAX_LENGTH, "a");
    expect(socialLinksSchema.safeParse({ ...socialLinks, instagram: socialUrl }).success).toBe(true);
    expect(socialLinksSchema.safeParse({ ...socialLinks, instagram: `${socialUrl}a` }).success).toBe(false);
    expect(siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value: sitePath }).success).toBe(true);
    expect(siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value: `${sitePath}a` }).success).toBe(false);
  });

  it.each([rulebookUrl, "/documents/team%20rules.pdf"])("accepts the rulebook location %s", (value) => {
    expect(siteSettingChangeSchema.parse({ key: "rulebook_pdf_path", value }).value).toBe(value);
  });

  it("rejects relative social links", () => {
    expect(socialLinksSchema.safeParse({ ...socialLinks, instagram: rulebookPath }).success).toBe(false);
  });

  it.each([
    "rulebook.pdf",
    "//example.com/rulebook.pdf",
    "/documents/../rulebook.pdf",
    "/documents//rules.pdf",
    "/\\example.com/rulebook.pdf",
    "/rulebook.pdf\n",
    "/documents%2frules.pdf",
    "/documents/%2E%2e/rulebook.pdf",
    "/documents/%5Crules.pdf",
    "/documents/rules%00.pdf",
    "/%252e%252e/rulebook.pdf",
    "/documents/rules%.pdf",
  ])("rejects unsafe rulebook paths on save and read (%j)", (value) => {
    expect(siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value }).success).toBe(false);
    expect(storedRulebookPdfPathSchema.safeParse(value).success).toBe(false);
  });
});

describe("site settings database access", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgres://fake@localhost/settings_test");
    poolQuery.mockReset().mockResolvedValue({ rows: [] });
    connectionQuery.mockReset().mockResolvedValue({ rows: [] });
    auditMock.mockReset().mockResolvedValue(undefined);
    release.mockClear();
  });

  afterEach(() => vi.unstubAllEnvs());

  it("reads only the allowed settings and returns a stored rulebook path", async () => {
    poolQuery.mockResolvedValueOnce({ rows: [
      { key: "contact_emails", value: emails },
      { key: "social_links", value: socialLinks },
      { key: "rulebook_pdf_path", value: rulebookPath },
    ] });

    await expect(readSiteSettings()).resolves.toEqual({
      contact_emails: { status: "present", value: emails },
      social_links: { status: "present", value: socialLinks },
      rulebook_pdf_path: { status: "present", value: rulebookPath },
    });
    expect(poolQuery).toHaveBeenCalledExactlyOnceWith(
      "select key, value from site_settings where key = any($1::text[])",
      [["contact_emails", "social_links", "rulebook_pdf_path"]]
    );
  });

  it("distinguishes a historical empty contact list, a missing row and a present JSON null", async () => {
    poolQuery.mockResolvedValueOnce({ rows: [
      { key: "contact_emails", value: [] },
      { key: "rulebook_pdf_path", value: null },
    ] });

    await expect(readSiteSettings()).resolves.toEqual({
      contact_emails: { status: "malformed" },
      social_links: { status: "missing" },
      rulebook_pdf_path: { status: "present", value: null },
    });
    expect(connectionQuery).not.toHaveBeenCalled();
  });

  it("returns a friendly read failure", async () => {
    poolQuery.mockRejectedValueOnce(new Error("raw database error"));
    await expect(readSiteSettings()).rejects.toEqual(new Error("Could not load site settings."));
  });

  it.each([
    { key: "contact_emails", value: emails, json: '["contact@example.com","finance@example.com"]' },
    {
      key: "social_links",
      value: { ...socialLinks, facebook: "" },
      json: '{"instagram":"https://example.com/instagram","facebook":"","linkedin":"https://example.com/linkedin"}',
    },
    { key: "rulebook_pdf_path", value: rulebookPath, json: '"/rulebook.pdf"' },
    { key: "rulebook_pdf_path", value: null, json: "null" },
  ])("binds $key as JSON and audits the same transaction on change", async ({ key, value, json }) => {
    const change = siteSettingChangeSchema.parse({ key, value });
    connectionQuery.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [{ key }] });
    auditMock.mockImplementation(async (_actor, _action, _entity, _key, _detail, q) => {
      if (!q) throw new Error("Audit requires the transaction query.");
      await q("select 1");
    });

    await expect(saveSiteSetting(change, actorEmail)).resolves.toBe("changed");
    expect(connectionQuery).toHaveBeenNthCalledWith(
      2, expect.stringContaining("values ($1, $2::jsonb, $3)"),
      [key, json, actorEmail, ["instagram", "facebook", "linkedin"]]
    );
    expect(auditMock).toHaveBeenCalledExactlyOnceWith(
      actorEmail, "site_settings.update", "site_settings", key, { key }, expect.any(Function)
    );
    expect(connectionQuery).toHaveBeenNthCalledWith(3, "select 1", undefined);
    expect(connectionQuery).toHaveBeenLastCalledWith("commit");
  });

  it("skips auditing when the bound JSON equals the existing value", async () => {
    await expect(saveSiteSetting({ key: "rulebook_pdf_path", value: null }, actorEmail)).resolves.toBe("unchanged");
    expect(connectionQuery).toHaveBeenNthCalledWith(2, expect.stringContaining(
      "where site_settings.value is distinct from excluded.value"
    ), ["rulebook_pdf_path", "null", actorEmail, expect.any(Array)]);
    expect(auditMock).not.toHaveBeenCalled();
  });

  it.each([
    { identicalRows: [{ key: "social_links" }], result: "unchanged" },
    { identicalRows: [], result: "unexpected_social_links" },
  ])("classifies a skipped social update as $result without auditing", async ({ identicalRows, result }) => {
    connectionQuery.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: identicalRows });

    await expect(saveSiteSetting({ key: "social_links", value: socialLinks }, actorEmail)).resolves.toBe(result);
    expect(connectionQuery).toHaveBeenNthCalledWith(2, expect.stringContaining(
      "(site_settings.value - $4::text[]) = '{}'::jsonb"
    ), ["social_links", JSON.stringify(socialLinks), actorEmail, ["instagram", "facebook", "linkedin"]]);
    expect(connectionQuery).toHaveBeenNthCalledWith(3,
      "select key from site_settings where key = $1 and value = $2::jsonb",
      ["social_links", JSON.stringify(socialLinks)]
    );
    expect(auditMock).not.toHaveBeenCalled();
  });

  it("rolls back the write when audit fails and returns a safe error", async () => {
    connectionQuery.mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ key: "contact_emails" }] });
    auditMock.mockRejectedValueOnce(new Error("raw audit error"));

    await expect(saveSiteSetting({ key: "contact_emails", value: emails }, actorEmail))
      .rejects.toEqual(new Error("Could not save the site setting."));
    expect(auditMock).toHaveBeenCalledOnce();
    expect(connectionQuery).toHaveBeenNthCalledWith(3, "rollback");
    expect(connectionQuery).not.toHaveBeenCalledWith("commit");
    expect(release).toHaveBeenCalledOnce();
  });
});

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("../src/lib/auth/middleware", () => ({ requireAdmin: vi.fn() }));

describe("save site setting action", () => {
  const guard = vi.mocked(requireAdmin);
  const refresh = vi.mocked(revalidatePath);
  let save: MockInstance<typeof saveSiteSetting>;

  function settingsForm(entries: readonly (readonly [string, string | File])[]): FormData {
    const form = new FormData();
    for (const [name, value] of entries) form.append(name, value);
    return form;
  }

  const rulebookFields = [["key", "rulebook_pdf_path"], ["rulebook_pdf_path", rulebookPath]] as const;
  const socialFields = [["key", "social_links"] as const, ...Object.entries(socialLinks)];
  const upload = new File(["example"], "example.txt");

  beforeEach(() => {
    guard.mockReset().mockResolvedValue({ email: actorEmail, role: "editor" });
    refresh.mockReset();
    save = vi.spyOn(settingsDb, "saveSiteSetting").mockResolvedValue("changed");
  });

  afterEach(() => save.mockRestore());

  it("saves ordered email entries, ignores React metadata, and refreshes settings after saving", async () => {
    const form = settingsForm([
      ["key", "contact_emails"],
      ["contact_emails", ` ${emails[1]} `],
      ["contact_emails", emails[0]],
      ["$ACTION_REF_0", ""],
      ["$ACTION_0:0", upload],
    ]);
    const readField = vi.spyOn(form, "getAll");

    await expect(saveSiteSettingAction({}, form)).resolves.toEqual({ ok: true, message: "Setting saved." });
    expect(guard).toHaveBeenCalledExactlyOnceWith("editor");
    expect(guard).toHaveBeenCalledBefore(readField);
    expect(save).toHaveBeenCalledExactlyOnceWith({ key: "contact_emails", value: [emails[1], emails[0]] }, actorEmail);
    expect(refresh).toHaveBeenCalledExactlyOnceWith("/admin/settings");
    expect(save).toHaveBeenCalledBefore(refresh);
  });

  it("passes an explicitly cleared platform to the save", async () => {
    const form = settingsForm(socialFields);
    form.set("facebook", "");
    await expect(saveSiteSettingAction({}, form)).resolves.toMatchObject({ ok: true });
    expect(save).toHaveBeenCalledExactlyOnceWith({ key: "social_links", value: { ...socialLinks, facebook: "" } }, actorEmail);
  });

  it("stops before reading or saving the form when editor access is denied", async () => {
    const refused = new Error("Not authorised");
    guard.mockRejectedValueOnce(refused);
    const form = settingsForm(rulebookFields);
    const readField = vi.spyOn(form, "getAll");

    await expect(saveSiteSettingAction({}, form)).rejects.toBe(refused);
    expect(guard).toHaveBeenCalledExactlyOnceWith("editor");
    expect(readField).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it.each([[rulebookPath, rulebookPath], ["", null]] as const)(
    "passes rulebook input %j to the save",
    async (value, saved) => {
      const form = settingsForm([["key", "rulebook_pdf_path"], ["rulebook_pdf_path", value]]);
      await expect(saveSiteSettingAction({}, form)).resolves.toMatchObject({ ok: true });
      expect(save).toHaveBeenCalledExactlyOnceWith({ key: "rulebook_pdf_path", value: saved }, actorEmail);
    }
  );

  it.each([
    {
      name: "a blank row between valid entries",
      entries: [
        ["key", "contact_emails"], ["contact_emails", emails[0]], ["contact_emails", ""], ["contact_emails", emails[1]],
      ],
      errors: { contact_emails: [blankEmailMessage] },
    },
    { name: "an empty contact list", entries: [["key", "contact_emails"]], errors: { contact_emails: [minimumEmailMessage] } },
    { name: "an unknown key", entries: [["key", "theme"]], errors: { key: [expect.any(String)] } },
    {
      name: "a missing social field",
      entries: socialFields.filter(([name]) => name !== "facebook"),
      errors: { facebook: [expect.any(String)] },
    },
    {
      name: "a duplicate rulebook field",
      entries: [...rulebookFields, ["rulebook_pdf_path", ""]],
      errors: { rulebook_pdf_path: [expect.any(String)] },
    },
    {
      name: "a file in the contact list",
      entries: [["key", "contact_emails"], ["contact_emails", upload]],
      errors: { contact_emails: [expect.any(String)] },
    },
    {
      name: "an unsafe rulebook path",
      entries: [["key", "rulebook_pdf_path"], ["rulebook_pdf_path", "/%2e%2e/rulebook.pdf"]],
      errors: { rulebook_pdf_path: [expect.any(String)] },
    },
  ] as const)("rejects $name before persistence", async ({ entries, errors }) => {
    const result = await saveSiteSettingAction({}, settingsForm(entries));
    expect(result.errors).toEqual(errors);
    expect(save).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("rejects submitted identity and role fields as unexpected application input", async () => {
    const form = settingsForm([...rulebookFields, ["actorEmail", "spoof@example.com"], ["role", "owner"]]);
    await expect(saveSiteSettingAction({}, form)).resolves.toEqual({
      message: "The form contains fields that do not belong to this setting.",
    });
    expect(save).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("reports unchanged values without revalidating", async () => {
    save.mockResolvedValueOnce("unchanged");
    await expect(saveSiteSettingAction({}, settingsForm(rulebookFields))).resolves.toEqual({
      ok: true,
      message: "This setting is already up to date.",
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("reports protected social data without refreshing or retrying the save", async () => {
    save.mockResolvedValueOnce("unexpected_social_links");
    await expect(saveSiteSettingAction({}, settingsForm(socialFields))).resolves.toEqual({
      message: "The existing social links contain unsupported data. Ask a maintainer to review them before saving.",
    });
    expect(save).toHaveBeenCalledOnce();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns a safe error for a persistence failure and skips revalidation", async () => {
    save.mockRejectedValueOnce(new Error("raw database error"));
    await expect(saveSiteSettingAction({}, settingsForm(rulebookFields))).resolves.toEqual({
      message: "Could not save the setting. Please try again.",
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("still reports success when revalidation fails after a committed save", async () => {
    refresh.mockImplementationOnce(() => { throw new Error("raw revalidation error"); });
    await expect(saveSiteSettingAction({}, settingsForm(rulebookFields))).resolves.toEqual({
      ok: true,
      message: "Setting saved. Reload the page to see the latest value.",
    });
    expect(refresh).toHaveBeenCalledExactlyOnceWith("/admin/settings");
    expect(save).toHaveBeenCalledBefore(refresh);
  });
});

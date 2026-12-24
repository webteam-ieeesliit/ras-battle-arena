import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { saveSiteSettingAction } from "../src/app/admin/settings/actions";
import {
  CONTACT_EMAIL_MAX_COUNT,
  CONTACT_EMAIL_MAX_LENGTH,
  SETTING_URL_MAX_LENGTH,
  contactEmailsSchema,
  siteSettingChangeSchema,
  siteSettingKeySchema,
  socialLinksSchema,
} from "../src/app/admin/settings/validation";
import { audit } from "../src/lib/db/audit";
import { requireAdmin } from "../src/lib/auth/middleware";
import { meets } from "../src/lib/auth/roles";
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

describe("site settings validation", () => {
  it("allows only the three settings keys and matches keys to their value shapes", () => {
    for (const key of ["contact_emails", "social_links", "rulebook_pdf_path"]) {
      expect(siteSettingKeySchema.parse(key)).toBe(key);
    }
    expect(siteSettingKeySchema.safeParse("theme").success).toBe(false);
    expect(siteSettingChangeSchema.safeParse({ key: "theme", value: "dark" }).success).toBe(false);
    expect(siteSettingChangeSchema.safeParse({ key: "contact_emails", value: socialLinks }).success).toBe(false);
    expect(siteSettingChangeSchema.safeParse({ key: "social_links", value: emails }).success).toBe(false);
    expect(siteSettingChangeSchema.safeParse({ key: "contact_emails", value: emails, actorEmail }).success).toBe(false);
  });

  it("trims valid addresses, preserves their order, and allows an empty list", () => {
    const submitted = emails.map((email) => ` ${email} `);
    expect(siteSettingChangeSchema.parse({ key: "contact_emails", value: submitted })).toEqual({
      key: "contact_emails",
      value: emails,
    });
    expect(contactEmailsSchema.parse([])).toEqual([]);
  });

  it.each([
    { input: "invalid" },
    { input: "" },
    { input: null },
    { input: 17 },
    { input: [emails[0], "invalid"] },
    { input: [null] },
    { input: [17] },
    { input: { email: emails[0] } },
  ])(
    "rejects malformed email lists or entries ($input)",
    ({ input }) => expect(contactEmailsSchema.safeParse(input).success).toBe(false)
  );

  it("enforces the email count and address length at their boundaries", () => {
    const allowed = Array.from({ length: CONTACT_EMAIL_MAX_COUNT }, (_, index) => `team${index}@example.com`);
    expect(contactEmailsSchema.parse(allowed)).toEqual(allowed);
    expect(contactEmailsSchema.safeParse([...allowed, emails[0]]).success).toBe(false);

    const prefix = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.`;
    const longEmail = (length: number) => `${prefix}${"d".repeat(length - prefix.length - 3)}.io`;
    const atLimit = longEmail(CONTACT_EMAIL_MAX_LENGTH);
    expect(contactEmailsSchema.parse([` ${atLimit} `])).toEqual([atLimit]);
    expect(contactEmailsSchema.safeParse([longEmail(CONTACT_EMAIL_MAX_LENGTH + 1)]).success).toBe(false);
  });

  it("preserves the seeded social keys and clears each independently to an empty string", () => {
    expect(siteSettingChangeSchema.parse({ key: "social_links", value: socialLinks })).toEqual({
      key: "social_links",
      value: socialLinks,
    });
    for (const platform of Object.keys(socialLinks)) {
      expect(socialLinksSchema.parse({ ...socialLinks, [platform]: "  " })).toEqual({
        ...socialLinks,
        [platform]: "",
      });
    }
  });

  it("rejects missing, extra, and non-string social fields", () => {
    expect(socialLinksSchema.safeParse({ instagram: socialLinks.instagram }).success).toBe(false);
    expect(socialLinksSchema.safeParse({ ...socialLinks, other: "https://example.com" }).success).toBe(false);
    expect(socialLinksSchema.safeParse({ ...socialLinks, facebook: null }).success).toBe(false);
  });

  it.each([
    "example.com",
    "https://",
    "https:example.com",
    "https:///example.com",
    "https://example.com/a b",
    "https://example.com/a\u0000b",
    "http://example.com",
    "ftp://example.com",
    "mailto:contact@example.com",
    "javascript:void(0)",
    "//example.com/rulebook.pdf",
    "https://user@example.com",
    "https://:password@example.com",
    "https://user:password@example.com",
  ])("rejects %s in both social links and the rulebook", (value) => {
    expect(socialLinksSchema.safeParse({ ...socialLinks, instagram: value }).success).toBe(false);
    expect(siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value }).success).toBe(false);
  });

  it("enforces the URL length boundary for both settings", () => {
    const base = "https://example.com/";
    const atLimit = base.padEnd(SETTING_URL_MAX_LENGTH, "a");
    for (const [value, valid] of [[atLimit, true], [`${atLimit}a`, false]] as const) {
      expect(socialLinksSchema.safeParse({ ...socialLinks, instagram: value }).success).toBe(valid);
      expect(siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value }).success).toBe(valid);
    }
  });

  it.each([rulebookUrl, null, "", "   "])("accepts rulebook input %j", (value) => {
    expect(siteSettingChangeSchema.parse({ key: "rulebook_pdf_path", value })).toEqual({
      key: "rulebook_pdf_path",
      value: value === rulebookUrl ? rulebookUrl : null,
    });
  });

  it.each(["/rulebook.pdf", "rulebook.pdf", "../rulebook.pdf", false, { url: rulebookUrl }])(
    "rejects unsupported rulebook input %j",
    (value) => expect(siteSettingChangeSchema.safeParse({ key: "rulebook_pdf_path", value }).success).toBe(false)
  );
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

  it("reads only the parameterized key allowlist and returns a present JSON null", async () => {
    poolQuery.mockResolvedValueOnce({ rows: [
      { key: "contact_emails", value: emails },
      { key: "social_links", value: socialLinks },
      { key: "rulebook_pdf_path", value: null },
    ] });

    await expect(readSiteSettings()).resolves.toEqual({
      contact_emails: { status: "present", value: emails },
      social_links: { status: "present", value: socialLinks },
      rulebook_pdf_path: { status: "present", value: null },
    });
    expect(poolQuery).toHaveBeenCalledExactlyOnceWith(
      "select key, value from site_settings where key = any($1::text[])",
      [["contact_emails", "social_links", "rulebook_pdf_path"]]
    );
  });

  it("distinguishes missing rows from malformed values and does not return their raw contents", async () => {
    poolQuery.mockResolvedValueOnce({ rows: [
      { key: "contact_emails", value: { email: emails[0] } },
      { key: "social_links", value: { ...socialLinks, other: "https://example.com/other" } },
    ] });

    await expect(readSiteSettings()).resolves.toEqual({
      contact_emails: { status: "malformed" },
      social_links: { status: "malformed" },
      rulebook_pdf_path: { status: "missing" },
    });
  });

  it.each(["", "/rulebook.pdf", {}, 42])("marks a stored rulebook value of %j as malformed", async (value) => {
    poolQuery.mockResolvedValueOnce({ rows: [{ key: "rulebook_pdf_path", value }] });
    const settings = await readSiteSettings();
    expect(settings.rulebook_pdf_path).toEqual({ status: "malformed" });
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
    { key: "rulebook_pdf_path", value: rulebookUrl, json: '"https://example.com/rulebook.pdf"' },
    { key: "rulebook_pdf_path", value: null, json: "null" },
  ])("binds $key as JSON and audits the same transaction on change", async ({ key, value, json }) => {
    const change = siteSettingChangeSchema.parse({ key, value });
    connectionQuery.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [{ key }] });
    auditMock.mockImplementation(async (_actor, _action, _entity, _key, _detail, q) => {
      if (!q) throw new Error("Audit requires the transaction query.");
      await q("select 1");
    });

    await expect(saveSiteSetting(change, actorEmail)).resolves.toBe("changed");
    expect(connectionQuery).toHaveBeenNthCalledWith(1, "begin");
    expect(connectionQuery).toHaveBeenNthCalledWith(2, expect.stringMatching(
      /values \(\$1, \$2::jsonb, \$3\)\s+on conflict \(key\) do update\s+set value = excluded\.value, updated_by = excluded\.updated_by/
    ), [key, json, actorEmail, ["instagram", "facebook", "linkedin"]]);
    expect(auditMock).toHaveBeenCalledExactlyOnceWith(
      actorEmail, "site_settings.update", "site_settings", key, undefined, expect.any(Function)
    );
    expect(connectionQuery).toHaveBeenNthCalledWith(3, "select 1", undefined);
    expect(connectionQuery).toHaveBeenNthCalledWith(4, "commit");
    expect(release).toHaveBeenCalledOnce();
  });

  it("skips auditing when the bound JSON equals the existing value", async () => {
    await expect(saveSiteSetting({ key: "rulebook_pdf_path", value: null }, actorEmail)).resolves.toBe("unchanged");
    expect(connectionQuery).toHaveBeenNthCalledWith(2, expect.stringContaining(
      "where site_settings.value is distinct from excluded.value"
    ), ["rulebook_pdf_path", "null", actorEmail, expect.any(Array)]);
    expect(connectionQuery).toHaveBeenNthCalledWith(3, "commit");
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

    await expect(saveSiteSetting({ key: "contact_emails", value: [] }, actorEmail))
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

  const rulebookFields = [["key", "rulebook_pdf_path"], ["rulebook_pdf_path", rulebookUrl]] as const;
  const socialFields = [["key", "social_links"] as const, ...Object.entries(socialLinks)];
  const upload = new File(["example"], "example.txt");

  beforeEach(() => {
    guard.mockReset().mockResolvedValue({ email: actorEmail, role: "editor" });
    refresh.mockReset();
    save = vi.spyOn(settingsDb, "saveSiteSetting").mockResolvedValue("changed");
  });

  afterEach(() => save.mockRestore());

  it("saves ordered email entries, ignores blank rows and React metadata, and refreshes settings after saving", async () => {
    const form = settingsForm([
      ["key", "contact_emails"],
      ["contact_emails", ` ${emails[1]} `],
      ["contact_emails", "  "],
      ["contact_emails", emails[0]],
      ["$ACTION_REF_0", ""],
      ["$ACTION_0:0", upload],
    ]);

    await expect(saveSiteSettingAction({}, form)).resolves.toEqual({ ok: true, message: "Setting saved." });
    expect(save).toHaveBeenCalledExactlyOnceWith({ key: "contact_emails", value: [emails[1], emails[0]] }, actorEmail);
    expect(refresh).toHaveBeenCalledExactlyOnceWith("/admin/settings");
    expect(save).toHaveBeenCalledBefore(refresh);
  });

  it("saves the supported social links and accepts an explicitly cleared platform", async () => {
    const form = settingsForm(socialFields);
    await expect(saveSiteSettingAction({}, form)).resolves.toMatchObject({ ok: true });
    expect(save).toHaveBeenLastCalledWith({ key: "social_links", value: socialLinks }, actorEmail);

    form.set("facebook", "");
    await expect(saveSiteSettingAction({}, form)).resolves.toMatchObject({ ok: true });
    expect(save).toHaveBeenLastCalledWith({ key: "social_links", value: { ...socialLinks, facebook: "" } }, actorEmail);
  });

  it.each(["owner", "admin", "editor", "finance", null] as const)(
    "checks editor access for the %s session before reading the form",
    async (role) => {
      const email = `${role}@example.com`;
      const refused = new Error("Not authorised");
      guard.mockImplementationOnce(async (minimum = "editor") => {
        if (!role || !meets(role, minimum)) throw refused;
        return { email, role };
      });
      const form = settingsForm(rulebookFields);
      const readField = vi.spyOn(form, "getAll");

      if (role === null || role === "finance") {
        await expect(saveSiteSettingAction({}, form)).rejects.toBe(refused);
        expect(readField).not.toHaveBeenCalled();
        expect(save).not.toHaveBeenCalled();
        expect(refresh).not.toHaveBeenCalled();
      } else {
        await expect(saveSiteSettingAction({}, form)).resolves.toMatchObject({ ok: true });
        expect(guard).toHaveBeenCalledBefore(readField);
        expect(save).toHaveBeenCalledExactlyOnceWith({ key: "rulebook_pdf_path", value: rulebookUrl }, email);
      }
      expect(guard).toHaveBeenCalledExactlyOnceWith("editor");
    }
  );

  it("clears email and rulebook values only when blank fields are submitted", async () => {
    await expect(saveSiteSettingAction({}, settingsForm([
      ["key", "contact_emails"], ["contact_emails", ""], ["contact_emails", "  "],
    ]))).resolves.toMatchObject({ ok: true });
    expect(save).toHaveBeenLastCalledWith({ key: "contact_emails", value: [] }, actorEmail);

    await expect(saveSiteSettingAction({}, settingsForm([
      ["key", "rulebook_pdf_path"], ["rulebook_pdf_path", ""],
    ]))).resolves.toMatchObject({ ok: true });
    expect(save).toHaveBeenLastCalledWith({ key: "rulebook_pdf_path", value: null }, actorEmail);
  });

  it.each([
    { name: "a missing key", entries: [], field: "key" },
    { name: "an unknown key", entries: [["key", "theme"]], field: "key" },
    { name: "duplicate keys", entries: [...rulebookFields, ["key", "rulebook_pdf_path"]], field: "key" },
    { name: "a file as the key", entries: [["key", upload]], field: "key" },
    { name: "missing email fields", entries: [["key", "contact_emails"]], field: "contact_emails" },
    { name: "a missing social field", entries: socialFields.filter(([name]) => name !== "facebook"), field: "facebook" },
    { name: "a missing rulebook field", entries: [["key", "rulebook_pdf_path"]], field: "rulebook_pdf_path" },
    { name: "a duplicate social field", entries: [...socialFields, ["instagram", ""]], field: "instagram" },
    { name: "a duplicate rulebook field", entries: [...rulebookFields, ["rulebook_pdf_path", ""]], field: "rulebook_pdf_path" },
    { name: "a file in the contact list", entries: [["key", "contact_emails"], ["contact_emails", upload]], field: "contact_emails" },
    { name: "a file as a social value", entries: [...socialFields.filter(([name]) => name !== "linkedin"), ["linkedin", upload]], field: "linkedin" },
    { name: "a file as the rulebook value", entries: [["key", "rulebook_pdf_path"], ["rulebook_pdf_path", upload]], field: "rulebook_pdf_path" },
    { name: "an invalid email", entries: [["key", "contact_emails"], ["contact_emails", "invalid"]], field: "contact_emails" },
    { name: "an overlong email list", entries: [["key", "contact_emails"], ...Array.from(
      { length: CONTACT_EMAIL_MAX_COUNT + 1 }, (_, index) => ["contact_emails", `contact${index}@example.com`] as const
    )], field: "contact_emails" },
    { name: "an HTTP social URL", entries: [...socialFields.filter(([name]) => name !== "facebook"), ["facebook", "http://example.com"]], field: "facebook" },
    { name: "a relative rulebook path", entries: [["key", "rulebook_pdf_path"], ["rulebook_pdf_path", "/rulebook.pdf"]], field: "rulebook_pdf_path" },
  ] as const)("rejects $name before persistence", async ({ entries, field }) => {
    const result = await saveSiteSettingAction({}, settingsForm(entries));
    expect(result.ok).toBeUndefined();
    expect(result.errors?.[field]).toEqual([expect.any(String)]);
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

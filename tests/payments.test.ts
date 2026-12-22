import { afterEach, describe, expect, it, vi } from "vitest";
import { reviewTeamInTransaction, type AuditWriter } from "../src/app/admin/teams/review";
import { parsePaymentFilter, paymentDecisionSchema } from "../src/app/admin/payments/validation";
import { meets, PAYMENT_ROLES, type AdminRole } from "../src/lib/auth/roles";
import { REPLACEMENT_TOKEN } from "../src/lib/validation/replacement-token";
import { buildEmail } from "../src/lib/email/templates";
import type { Query } from "../src/lib/db/client";

const SLIP = "3f1c6f4e-0d5a-4c58-9a57-5b8b0d5c2a11";
const TEAM = "9d6b8f12-4b0e-4a43-8d3b-7c1a5e2f9c10";

afterEach(() => vi.unstubAllEnvs());

describe("who may open payment slips", () => {
  it("lets finance and owner in, and nobody else", () => {
    expect(meets("finance", PAYMENT_ROLES)).toBe(true);
    expect(meets("owner", PAYMENT_ROLES)).toBe(true);
    expect(meets("admin", PAYMENT_ROLES)).toBe(false);
    expect(meets("editor", PAYMENT_ROLES)).toBe(false);
  });

  it("keeps finance out of every ranked area, because it ranks lowest", () => {
    for (const area of ["editor", "admin", "owner"] as const) expect(meets("finance", area)).toBe(false);
    // The ranked roles keep working as before.
    expect(meets("admin", "editor")).toBe(true);
    expect(meets("owner", "admin")).toBe(true);
    expect(meets("editor", "admin")).toBe(false);
  });
});

describe("the payment decision", () => {
  const ok = { slipId: SLIP, status: "verified", note: "" };

  it("verifies without a note", () => {
    expect(paymentDecisionSchema.safeParse(ok).success).toBe(true);
  });

  it("needs a reason to reject, and shows it to the team", () => {
    expect(paymentDecisionSchema.safeParse({ ...ok, status: "rejected", note: "" }).success).toBe(false);
    expect(paymentDecisionSchema.safeParse({ ...ok, status: "rejected", note: "  ok " }).success).toBe(false);
    expect(paymentDecisionSchema.safeParse({ ...ok, status: "rejected", note: "Amount is not readable" }).success).toBe(true);
  });

  it("refuses a bad id, an unknown status and a very long note", () => {
    expect(paymentDecisionSchema.safeParse({ ...ok, slipId: "1 or 1=1" }).success).toBe(false);
    expect(paymentDecisionSchema.safeParse({ ...ok, status: "pending" }).success).toBe(false);
    expect(paymentDecisionSchema.safeParse({ ...ok, note: "a".repeat(501) }).success).toBe(false);
  });

  it("reads the status filter from the address and ignores anything else", () => {
    expect(parsePaymentFilter("pending")).toBe("pending");
    expect(parsePaymentFilter("verified")).toBe("verified");
    expect(parsePaymentFilter("all")).toBeNull();
    expect(parsePaymentFilter(undefined)).toBeNull();
    expect(parsePaymentFilter("pending; drop table teams")).toBeNull();
  });
});

describe("approving a team needs a verified payment", () => {
  const noAudit: AuditWriter = async () => {};
  const input = (status: "approved" | "rejected" = "approved") => ({
    teamId: TEAM,
    status,
    note: null,
    reviewerEmail: "admin@example.com",
  });
  const queryFor =
    (team: { status: string; form_type: string; payment_status: string | null }): Query =>
    async (sql) => {
      if (sql.includes("from teams")) return [{ id: TEAM, team_name: "Iron Wolves", ...team }] as never;
      if (sql.includes("from matches")) return [] as never;
      if (sql.includes("update teams")) return [{ id: TEAM, team_name: "Iron Wolves", status: "approved" }] as never;
      throw new Error(`Unexpected SQL: ${sql}`);
    };

  it.each([
    ["no slip at all", null, "payment_missing"],
    ["a slip still waiting", "pending", "payment_unverified"],
    ["a rejected slip", "rejected", "payment_unverified"],
  ] as const)("refuses a University team with %s", async (_name, payment_status, reason) => {
    const result = await reviewTeamInTransaction(
      queryFor({ status: "pending", form_type: "university", payment_status }),
      noAudit,
      input()
    );
    expect(result).toEqual({ ok: false, reason });
  });

  it("approves a University team once its payment is verified", async () => {
    const result = await reviewTeamInTransaction(
      queryFor({ status: "pending", form_type: "university", payment_status: "verified" }),
      noAudit,
      input()
    );
    expect(result.ok).toBe(true);
  });

  it("does not ask a School team for a payment", async () => {
    const result = await reviewTeamInTransaction(
      queryFor({ status: "pending", form_type: "school", payment_status: null }),
      noAudit,
      input()
    );
    expect(result.ok).toBe(true);
  });

  it("still lets an organizer reject an unpaid team", async () => {
    const result = await reviewTeamInTransaction(
      queryFor({ status: "pending", form_type: "university", payment_status: "pending" }),
      noAudit,
      input("rejected")
    );
    expect(result.ok).toBe(true);
  });

  it("lets the note of an already approved team be edited", async () => {
    const result = await reviewTeamInTransaction(
      queryFor({ status: "approved", form_type: "university", payment_status: "pending" }),
      noAudit,
      input()
    );
    expect(result.ok).toBe(true);
  });

  it("can be switched off with REQUIRE_VERIFIED_PAYMENT=off", async () => {
    vi.stubEnv("REQUIRE_VERIFIED_PAYMENT", "off");
    const result = await reviewTeamInTransaction(
      queryFor({ status: "pending", form_type: "university", payment_status: null }),
      noAudit,
      input()
    );
    expect(result.ok).toBe(true);
  });
});

describe("the rejection email", () => {
  const data = { teamName: "Iron Wolves", category: "University" };

  it("carries the reason and the private link, and no bank details", () => {
    const { subject, html, text } = buildEmail("payment_rejected", {
      ...data,
      paymentNote: "The amount is not readable",
      replaceUrl: "https://example.com/register/payment/abc",
    });
    expect(subject).toMatch(/payment slip/i);
    for (const body of [html, text]) {
      expect(body).toContain("The amount is not readable");
      expect(body).toContain("https://example.com/register/payment/abc");
      expect(body).not.toMatch(/account number|branch|IBAN|swift/i);
    }
  });

  it("escapes the reason and refuses a link that is not a web address", () => {
    const { html, text } = buildEmail("payment_rejected", {
      ...data,
      paymentNote: '<img src=x onerror="alert(1)">',
      replaceUrl: "javascript:alert(1)",
    });
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).not.toContain("<img");
    expect(html + text).not.toContain("javascript:");
  });

  it("never adds a payment link to the other emails", () => {
    const { html, text } = buildEmail("team_approved", { ...data, replaceUrl: "https://example.com/x", paymentNote: "secret" });
    expect(html + text).not.toContain("https://example.com/x");
    expect(html + text).not.toContain("secret");
  });
});

describe("the private replacement link", () => {
  it("is exactly 43 URL-safe characters", () => {
    expect(REPLACEMENT_TOKEN.test("A".repeat(43))).toBe(true);
    expect(REPLACEMENT_TOKEN.test("a-_" + "9".repeat(40))).toBe(true);
    for (const bad of ["", "A".repeat(42), "A".repeat(44), "A".repeat(42) + "/", "A".repeat(42) + " ", "../".repeat(15)]) {
      expect(REPLACEMENT_TOKEN.test(bad)).toBe(false);
    }
  });
});

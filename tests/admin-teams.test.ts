import { describe, expect, it } from "vitest";
import {
  REVIEW_NOTE_MAX,
  parseCategoryFilter,
  parseStatusFilter,
  reviewTeamSchema,
  teamIdSchema,
} from "../src/app/admin/teams/validation";

const VALID_ID = "11111111-2222-4333-8444-555555555555";

describe("admin team queue validation (BA-04)", () => {
  it("accepts a valid approval with an empty note", () => {
    const result = reviewTeamSchema.safeParse({
      teamId: VALID_ID,
      status: "approved",
      note: "   ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.note).toBe("");
    }
  });

  it("accepts a valid rejection with a trimmed note", () => {
    const result = reviewTeamSchema.safeParse({
      teamId: VALID_ID,
      status: "rejected",
      note: "  Missing student ID for member 2  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.note).toBe("Missing student ID for member 2");
    }
  });

  it("rejects non-UUID team IDs", () => {
    expect(teamIdSchema.safeParse("not-a-uuid").success).toBe(false);
    expect(
      reviewTeamSchema.safeParse({
        teamId: "123",
        status: "approved",
        note: "",
      }).success
    ).toBe(false);
  });

  it("rejects invalid review statuses (including pending)", () => {
    expect(
      reviewTeamSchema.safeParse({
        teamId: VALID_ID,
        status: "pending",
        note: "",
      }).success
    ).toBe(false);
    expect(
      reviewTeamSchema.safeParse({
        teamId: VALID_ID,
        status: "deleted",
        note: "",
      }).success
    ).toBe(false);
  });

  it("rejects review notes longer than the maximum length", () => {
    const result = reviewTeamSchema.safeParse({
      teamId: VALID_ID,
      status: "rejected",
      note: "a".repeat(REVIEW_NOTE_MAX + 1),
    });
    expect(result.success).toBe(false);
  });

  it("parses valid status filters and ignores invalid ones", () => {
    expect(parseStatusFilter("pending")).toBe("pending");
    expect(parseStatusFilter("approved")).toBe("approved");
    expect(parseStatusFilter("rejected")).toBe("rejected");
    expect(parseStatusFilter("all")).toBeNull();
    expect(parseStatusFilter(undefined)).toBeNull();
  });

  it("parses valid category filters against known slugs", () => {
    const slugs = ["school", "university"];
    expect(parseCategoryFilter("school", slugs)).toBe("school");
    expect(parseCategoryFilter("university", slugs)).toBe("university");
    expect(parseCategoryFilter("unknown", slugs)).toBeNull();
    expect(parseCategoryFilter(undefined, slugs)).toBeNull();
  });
});

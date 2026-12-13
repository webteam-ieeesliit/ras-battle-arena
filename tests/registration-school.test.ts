import { describe, expect, it } from "vitest";
import { schoolEntry } from "../src/app/register/fields";

const entry = {
  category: "school",
  teamName: "Sumo Team",
  contactEmail: " team@example.com ",
  schoolName: "Example School",
  supervisorName: "Example Teacher",
  supervisorPhone: "+94 77 123 4567",
  consentConfirmed: true,
  members: [{ name: "Example Member", age: "13" }],
};

describe("school registration form", () => {
  it("normalizes form strings and accepts an eligible student with consent", () => {
    const parsed = schoolEntry.parse(entry);
    expect(parsed.teamName).toBe("Sumo Team");
    expect(parsed.contactEmail).toBe("team@example.com");
    expect(parsed.members[0].age).toBe(13);
  });

  it("gives team names with repeated spaces the same value before length validation", () => {
    const canonical = schoolEntry.parse({ ...entry, teamName: "QA Team" }).teamName;
    expect(schoolEntry.parse({ ...entry, teamName: " QA  Team " }).teamName).toBe(canonical);
    expect(schoolEntry.parse({ ...entry, teamName: "QA" + " ".repeat(60) + "Team" }).teamName)
      .toBe(canonical);
    expect(schoolEntry.safeParse({ ...entry, teamName: "A".repeat(61) }).success).toBe(false);
  });

  it("requires consent for under-18s and accepts adult-only school teams without it", () => {
    expect(schoolEntry.safeParse({ ...entry, consentConfirmed: false }).success).toBe(false);
    expect(schoolEntry.safeParse({
      ...entry,
      consentConfirmed: false,
      members: [{ ...entry.members[0], age: "19" }],
    }).success).toBe(true);
  });

  it.each(["12", "20"])("rejects ineligible ages such as %s", (age) => {
    expect(schoolEntry.safeParse({ ...entry, members: [{ ...entry.members[0], age }] }).success).toBe(false);
  });
});

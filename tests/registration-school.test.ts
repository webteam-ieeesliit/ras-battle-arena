import { describe, expect, it } from "vitest";
import { schoolEntry, schoolFieldValidation } from "../src/app/register/fields";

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

  it("accepts multilingual names with combining marks and allowed punctuation", () => {
    expect(schoolEntry.parse({
      ...entry,
      teamName: "தமிழ் 2",
      schoolName: "ශ්‍රී ලංකා පාසල",
      supervisorName: "க. சிவகுமார்",
      supervisorPhone: "+94 (77) 123-4567",
      members: [
        { name: "ශ්‍රීනි පෙරේරා", age: "13" },
        { name: "J. Anne-Marie O'Neil", age: "19" },
      ],
    }).members).toHaveLength(2);
  });

  it.each(["0000000000", "@#$%%", "2erge"])("rejects junk personal names like %s", (junk) => {
    const message = "Enter a name using letters only.";
    const result = schoolEntry.safeParse({
      ...entry,
      supervisorName: junk,
      members: [{ ...entry.members[0], name: junk }],
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map((issue) => [issue.path.join("."), issue.message])).toEqual([
      ["members.0.name", message],
      ["supervisorName", message],
    ]);
  });

  it("returns friendly text for each invalid field in both the field and entry schemas", () => {
    const invalid = {
      ...entry,
      teamName: "0000000000",
      schoolName: "@#$%%",
      supervisorPhone: "0000000000",
      contactEmail: "2erge",
      members: [{ ...entry.members[0], age: "2erge" }],
    };
    const result = schoolEntry.safeParse(invalid);
    expect(result.success).toBe(false);
    if (result.success) return;
    const messages = Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
    expect(messages).toEqual({
      teamName: "Include at least one letter.",
      schoolName: "Include at least one letter.",
      supervisorPhone: "Enter a valid phone number.",
      contactEmail: "Enter a valid email address.",
      "members.0.age": "Age must be a whole number from 13 to 19.",
    });
    expect(schoolFieldValidation.teamName.safeParse(invalid.teamName).error?.issues[0].message).toBe(messages.teamName);
    expect(schoolFieldValidation.schoolName.safeParse(invalid.schoolName).error?.issues[0].message).toBe(messages.schoolName);
    expect(schoolFieldValidation.supervisorPhone.safeParse(invalid.supervisorPhone).error?.issues[0].message).toBe(messages.supervisorPhone);
    expect(schoolFieldValidation.contactEmail.safeParse(invalid.contactEmail).error?.issues[0].message).toBe(messages.contactEmail);
    expect(schoolFieldValidation.memberAge.safeParse(invalid.members[0].age).error?.issues[0].message).toBe(messages["members.0.age"]);
  });

  it("requires consent for under-18s and accepts adult-only school teams without it", () => {
    expect(schoolEntry.safeParse({ ...entry, consentConfirmed: false }).success).toBe(false);
    expect(schoolEntry.safeParse({
      ...entry,
      consentConfirmed: false,
      members: [{ ...entry.members[0], age: "19" }],
    }).success).toBe(true);
  });

  it.each(["12", "20", "13.5", "1.3e1", "0xD", ""])("rejects ineligible ages such as %s", (age) => {
    expect(schoolEntry.safeParse({ ...entry, members: [{ ...entry.members[0], age }] }).success).toBe(false);
  });
});

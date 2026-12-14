import { describe, expect, it } from "vitest";
import { readUniversityFields, universityFieldValidation, universityTeamEntry } from "../src/app/register/university/validation";

function formWithIds(ids: string[]) {
  const form = new FormData();
  form.set("teamName", "Example Team");
  form.set("contactEmail", "team@example.com");
  form.set("university", "Example University");
  form.set("faculty", "Computing");
  for (const name of ["Member One", "Member Two"]) form.append("memberName", name);
  for (const id of ids) form.append("studentId", id);
  return readUniversityFields(form);
}

describe("university registration form", () => {
  it("keeps each submitted student ID with the corresponding member", () => {
    const { members } = universityTeamEntry.parse(formWithIds([" ID001 ", "ID002"]));
    expect(members).toEqual([
      { name: "Member One", studentId: "ID001" },
      { name: "Member Two", studentId: "ID002" },
    ]);
  });

  it.each(["D'Souza", "D’Souza"])("accepts member name %s in the form and server", (name) => {
    const input = formWithIds(["ID001", "ID002"]);
    const entry = { ...input, members: [{ name, studentId: "ID001" }, input.members[1]] };
    expect(universityFieldValidation.memberName.parse(name)).toBe(name);
    expect(universityTeamEntry.parse(entry).members[0].name).toBe(name);
  });

  it("normalizes spaces before checking the team name length", () => {
    const input = formWithIds(["ID001", "ID002"]);
    expect(universityTeamEntry.parse({ ...input, teamName: "QA" + " ".repeat(60) + "Team" }).teamName)
      .toBe("QA Team");
    expect(universityTeamEntry.safeParse({ ...input, teamName: "A".repeat(61) }).success).toBe(false);
  });

  it("accepts multilingual names and numeric student IDs", () => {
    const input = formWithIds(["0012345", "2026-CS-002"]);
    const parsed = universityTeamEntry.parse({
      ...input,
      teamName: "  தமிழ்   Team 2 ",
      university: "ශ්‍රී ලංකා විශ්වවිද්‍යාලය",
      faculty: "Computer Science 2",
      members: [
        { name: "ශ්‍රීනි පෙරේරා", studentId: "0012345" },
        { name: "க. சிவகுமார்", studentId: "2026-CS-002" },
      ],
    });
    expect(parsed.teamName).toBe("தமிழ் Team 2");
    expect(parsed.members.map(({ studentId }) => studentId)).toEqual(["0012345", "2026-CS-002"]);
  });

  it("uses the same friendly messages in the form and server schema", () => {
    const input = formWithIds(["ID001", "ID002"]);
    const invalid = {
      ...input,
      teamName: "@#$%%",
      university: "0000000000",
      faculty: "",
      contactEmail: "2erge",
      members: [
        { name: "2erge", studentId: "@#$%%" },
        input.members[1],
      ],
    };
    const result = universityTeamEntry.safeParse(invalid);
    const messages: Record<string, string> = {};
    for (const issue of result.error?.issues ?? []) {
      messages[issue.path.join(".")] ??= issue.message;
    }
    expect(messages).toEqual({
      teamName: "Include at least one letter.",
      university: "Include at least one letter.",
      faculty: "Include at least one letter.",
      contactEmail: "Enter a valid email address.",
      "members.0.name": "Enter a name using letters only.",
      "members.0.studentId": "Enter a valid student ID with at least 3 characters.",
    });
    expect(universityFieldValidation.memberName.safeParse("2erge").error?.issues[0].message).toBe(messages["members.0.name"]);
    expect(universityFieldValidation.studentId.safeParse("@#$%%").error?.issues[0].message).toBe(messages["members.0.studentId"]);
  });

  it("requires an ID for every member", () => {
    expect(universityTeamEntry.safeParse(formWithIds(["ID001"])).success).toBe(false);
  });

  it("rejects repeated student IDs within a team", () => {
    const result = universityTeamEntry.safeParse(formWithIds(["ID001", " id001 "]));
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["members", 1, "studentId"],
        message: "Enter a different student ID for each member.",
      }),
    ]);
  });
});

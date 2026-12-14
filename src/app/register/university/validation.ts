import { z } from "zod";
import { universityRegistration } from "../../../lib/validation/registration";
import { schoolFieldValidation } from "../fields";

const {
  teamName, contactEmail, memberName, schoolName: institutionName,
} = schoolFieldValidation;
const studentIdMessage = "Enter a valid student ID with at least 3 characters.";

export const universityFieldValidation = {
  teamName,
  contactEmail,
  university: institutionName,
  faculty: institutionName,
  memberName,
  studentId: z.string({ error: studentIdMessage }).trim()
    .min(3, studentIdMessage)
    .max(64, "Use 64 characters or fewer for the student ID.")
    .refine((value) => /[\p{L}\p{N}]/u.test(value) && !/[\p{Cc}\p{Cf}]/u.test(value), studentIdMessage),
};

export const universityTeamEntry = universityRegistration.omit({ studentIds: true }).extend({
  teamName: universityFieldValidation.teamName,
  contactEmail: universityFieldValidation.contactEmail,
  university: universityFieldValidation.university,
  faculty: universityFieldValidation.faculty,
  members: z.array(z.object({
    name: universityFieldValidation.memberName,
    studentId: universityFieldValidation.studentId,
  })).min(1, "Add at least one team member.").max(5, "Add no more than five team members."),
}).superRefine(({ members }, context) => {
  const ids = new Set<string>();
  members.forEach(({ studentId }, index) => {
    const normalized = studentId.toLowerCase();
    if (ids.has(normalized)) {
      context.addIssue({
        code: "custom",
        path: ["members", index, "studentId"],
        message: "Enter a different student ID for each member.",
      });
    }
    ids.add(normalized);
  });
});

export function readUniversityFields(form: FormData) {
  const ids = form.getAll("studentId");
  return {
    category: "university",
    teamName: form.get("teamName"),
    contactEmail: form.get("contactEmail"),
    university: form.get("university"),
    faculty: form.get("faculty"),
    members: form.getAll("memberName").slice(0, 6).map((name, index) => ({
      name,
      studentId: ids[index],
    })),
  };
}

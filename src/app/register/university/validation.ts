import { z } from "zod";
import { universityRegistration } from "../../../lib/validation/registration";
import { schoolFieldValidation } from "../fields";

const {
  teamName, contactEmail, memberName, schoolName: institutionName,
} = schoolFieldValidation;
const ageMessage = "Age must be a whole number from 10 to 80.";
const studentIdMessage = "Enter a valid student ID with at least 3 characters.";

export const universityFieldValidation = {
  teamName,
  contactEmail,
  university: institutionName,
  faculty: institutionName,
  memberName,
  memberAge: z.preprocess(
    (value) => typeof value === "string" && /^[0-9]+$/.test(value.trim()) ? Number(value) : value,
    z.number({ error: ageMessage }).int(ageMessage).min(10, ageMessage).max(80, ageMessage)
  ),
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
    age: universityFieldValidation.memberAge,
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

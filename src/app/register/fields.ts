import { z } from "zod";
import { schoolRegistration, universityRegistration } from "../../lib/validation/registration";

const baseFields = {
  teamName: z.string().trim().min(2, "Enter at least 2 characters.").max(60),
  contactEmail: z.string().trim().max(254).email("Enter a valid email address."),
};
const name = z.string().trim().min(2, "Enter at least 2 characters.").max(120);
const member = z.object({ name, age: z.coerce.number().int().min(10).max(80) });

export const schoolEntry = schoolRegistration.extend({
  ...baseFields,
  teamName: z.string()
    .transform((value) => value.trim().replace(/\s+/g, " "))
    .pipe(baseFields.teamName),
  schoolName: name,
  supervisorName: name,
  supervisorPhone: z.string().trim().min(7).max(25)
    .regex(/^\+?[\d ().-]*\d[\d ().-]*$/, "Enter a valid phone number.")
    .refine((phone) => phone.replace(/\D/g, "").length >= 7, "Enter a valid phone number."),
  members: z.array(member.extend({ age: z.coerce.number().int().min(13).max(19) })).min(1).max(5),
}).refine(
  (entry) => entry.consentConfirmed || entry.members.every((person) => person.age >= 18),
  { path: ["consentConfirmed"], message: "Confirm teacher or guardian consent for members under 18." }
);

export const universityEntry = universityRegistration.omit({ studentIds: true }).extend({
  ...baseFields,
  university: name,
  faculty: name,
  members: z.array(member.extend({
    studentId: z.string().trim().min(3, "Enter the student's ID.").max(64),
  })).min(1).max(5),
}).refine(
  (entry) => new Set(entry.members.map((person) => person.studentId.toLowerCase())).size === entry.members.length,
  { path: ["members"], message: "Enter a different student ID for each member." }
);

export function readTeamFields(form: FormData) {
  const ages = form.getAll("memberAge");
  const ids = form.getAll("studentId");
  return {
    teamName: form.get("teamName"),
    contactEmail: form.get("contactEmail"),
    members: form.getAll("memberName").slice(0, 6).map((memberName, index) => ({
      name: memberName,
      age: ages[index],
      studentId: ids[index],
    })),
  };
}

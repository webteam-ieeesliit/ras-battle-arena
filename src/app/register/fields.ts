import { z } from "zod";
import { schoolRegistration, universityRegistration } from "../../lib/validation/registration";

const baseFields = {
  teamName: z.string().trim().min(2, "Enter at least 2 characters.").max(60),
  contactEmail: z.string().trim().max(254).email("Enter a valid email address."),
};
const name = z.string().trim().min(2, "Enter at least 2 characters.").max(120);
const member = z.object({ name, age: z.coerce.number().int().min(10).max(80) });

const nameMessage = "Enter a name using letters only.";
const letterMessage = "Include at least one letter.";
const phoneMessage = "Enter a valid phone number.";
const emailMessage = "Enter a valid email address.";
const ageMessage = "Age must be a whole number from 13 to 19.";
const letter = /\p{L}/u;
// Marks and joiners after a combining mark support names written in Indic scripts.
const nameCharacters = /^(?:[\p{L}\p{M} .'-]|(?<=\p{M})[\u200C\u200D](?=\p{L}))+$/u;
const phoneCharacters = /^\+?(?:\([0-9]+\)|[0-9])(?:[0-9]|[ .-](?=[0-9(])|\([0-9]+\))*$/;

const personName = z.string({ error: nameMessage }).trim()
  .max(120, "Use 120 characters or fewer.")
  .refine((value) => letter.test(value) && nameCharacters.test(value), nameMessage)
  .refine((value) => Array.from(value).length >= 2, "Enter at least 2 characters.");

function organizationName(max: number) {
  return z.string({ error: letterMessage })
    .refine((value) => letter.test(value), letterMessage)
    .refine((value) => Array.from(value).length >= 2, "Enter at least 2 characters.")
    .max(max, "Use " + max + " characters or fewer.");
}

export const schoolFieldValidation = {
  teamName: z.string({ error: letterMessage })
    .transform((value) => value.trim().replace(/\s+/g, " "))
    .pipe(organizationName(60)),
  schoolName: z.string({ error: letterMessage }).trim().pipe(organizationName(120)),
  supervisorName: personName,
  memberName: personName,
  supervisorPhone: z.string({ error: phoneMessage }).trim().max(25, phoneMessage)
    .refine((phone) => {
      const digits = phone.replace(/\D/g, "");
      return phoneCharacters.test(phone) && digits.length >= 7 && /[1-9]/.test(digits);
    }, phoneMessage),
  contactEmail: z.string({ error: emailMessage }).trim().max(254, emailMessage).email(emailMessage),
  memberAge: z.preprocess(
    (value) => typeof value === "string" && /^[0-9]+$/.test(value.trim()) ? Number(value) : value,
    z.number({ error: ageMessage }).int(ageMessage).min(13, ageMessage).max(19, ageMessage)
  ),
};

export const schoolEntry = schoolRegistration.extend({
  teamName: schoolFieldValidation.teamName,
  contactEmail: schoolFieldValidation.contactEmail,
  schoolName: schoolFieldValidation.schoolName,
  supervisorName: schoolFieldValidation.supervisorName,
  supervisorPhone: schoolFieldValidation.supervisorPhone,
  members: z.array(z.object({
    name: schoolFieldValidation.memberName,
    age: schoolFieldValidation.memberAge,
  })).min(1, "Add at least one team member.").max(5, "Add no more than five team members."),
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

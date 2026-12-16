import { z } from "zod";
import { schoolRegistration } from "../../lib/validation/registration";

const nameMessage = "Enter a name using letters only.";
const letterMessage = "Include at least one letter.";
const phoneMessage = "Enter a valid phone number.";
const emailMessage = "Enter a valid email address.";
const ageMessage = "Age must be a whole number from 13 to 19.";
const letter = /\p{L}/u;
// Marks and joiners after a combining mark support names written in Indic scripts.
const nameCharacters = /^(?:[\p{L}\p{M} .'’-]|(?<=\p{M})[\u200C\u200D](?=\p{L}))+$/u;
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

const phoneField = z.string({ error: phoneMessage }).trim().max(25, phoneMessage)
  .refine((phone) => {
    const digits = phone.replace(/\D/g, "");
    return phoneCharacters.test(phone) && digits.length >= 7 && /[1-9]/.test(digits);
  }, phoneMessage);
const emailField = z.string({ error: emailMessage }).trim().max(254, emailMessage).email(emailMessage);

export const schoolFieldValidation = {
  teamName: z.string({ error: letterMessage })
    .transform((value) => value.trim().replace(/\s+/g, " "))
    .pipe(organizationName(60)),
  schoolName: z.string({ error: letterMessage }).trim().pipe(organizationName(120)),
  supervisorName: personName,
  memberName: personName,
  supervisorPhone: phoneField,
  supervisorEmail: emailField,
  contactEmail: emailField,
  memberPhone: phoneField,
  memberEmail: emailField,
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
  supervisorEmail: schoolFieldValidation.supervisorEmail,
  members: z.array(z.object({
    name: schoolFieldValidation.memberName,
    phone: schoolFieldValidation.memberPhone,
    email: schoolFieldValidation.memberEmail,
    age: schoolFieldValidation.memberAge,
  })).min(1, "Add at least one team member.").max(5, "Add no more than five team members."),
}).refine(
  (entry) => entry.consentConfirmed || entry.members.every((person) => person.age >= 18),
  { path: ["consentConfirmed"], message: "Confirm teacher or guardian consent for members under 18." }
);

/**
 * The team leader is the first member, and the leader's email is the address the
 * confirmation and status emails go to.
 */
export function readTeamFields(form: FormData) {
  const ages = form.getAll("memberAge");
  const phones = form.getAll("memberPhone");
  const emails = form.getAll("memberEmail");
  return {
    teamName: form.get("teamName"),
    contactEmail: emails[0],
    members: form.getAll("memberName").slice(0, 6).map((memberName, index) => ({
      name: memberName,
      phone: phones[index],
      email: emails[index],
      age: ages[index],
    })),
  };
}

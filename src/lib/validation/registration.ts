import { z } from "zod";

/**
 * Mini Battle registration payload (SRS FR-2 … FR-5).
 * Shared by the API route and the client form so both reject the same things.
 */

const member = z.object({
  name: z.string().min(2, "Member name is required"),
  age: z.coerce.number().int().min(10).max(80),
});

const base = {
  teamName: z.string().min(2, "Team name is required").max(60),
  members: z.array(member).min(1, "At least one member").max(5),
  contactEmail: z.string().email("A valid email is required"),
};

export const schoolRegistration = z.object({
  ...base,
  category: z.literal("school"),
  schoolName: z.string().min(2, "School name is required"),
  /** Teacher or guardian — the responsible adult for the team (FR-3). */
  supervisorName: z.string().min(2, "Supervisor name is required"),
  supervisorPhone: z.string().min(7, "Supervisor contact is required"),
  /** Required whenever any member is under 18 (FR-3). */
  consentConfirmed: z.boolean(),
});

export const universityRegistration = z.object({
  ...base,
  category: z.literal("university"),
  members: z.array(member.omit({ age: true })).min(1, "At least one member").max(5),
  university: z.string().min(2, "University is required"),
  faculty: z.string().min(2, "Faculty is required"),
  studentIds: z.array(z.string().min(3)).min(1, "Student IDs are required"),
});

export const registrationSchema = z
  .discriminatedUnion("category", [schoolRegistration, universityRegistration])
  .superRefine((data, ctx) => {
    if (data.category !== "school") return;
    const hasMinor = data.members.some((m) => m.age < 18);
    if (hasMinor && !data.consentConfirmed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["consentConfirmed"],
        message: "Guardian or teacher consent is required for members under 18",
      });
    }
  });

export type Registration = z.infer<typeof registrationSchema>;

/** Registration window from the SRS: 16 Dec 2026 → 31 Jan 2027, Asia/Colombo. */
export const REGISTRATION_OPENS = new Date("2026-12-16T00:00:00+05:30");
export const REGISTRATION_CLOSES = new Date("2027-01-31T23:59:59+05:30");

/** FR-6: entries close automatically on the deadline. */
export function registrationIsOpen(now: Date = new Date()): boolean {
  return now >= REGISTRATION_OPENS && now <= REGISTRATION_CLOSES;
}

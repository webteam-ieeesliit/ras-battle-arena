import { describe, it, expect } from "vitest";
import {
  registrationSchema,
  registrationIsOpen,
} from "../src/lib/validation/registration";

const schoolTeam = {
  category: "school" as const,
  teamName: "Iron Sumo",
  contactEmail: "coach@school.lk",
  schoolName: "Example College",
  supervisorName: "A. Perera",
  supervisorPhone: "0771234567",
  consentConfirmed: true,
  members: [{ name: "Nimal", age: 15 }],
};

describe("registration validation", () => {
  it("accepts a complete school entry", () => {
    expect(registrationSchema.safeParse(schoolTeam).success).toBe(true);
  });

  it("rejects a school entry with a minor and no consent", () => {
    const result = registrationSchema.safeParse({
      ...schoolTeam,
      consentConfirmed: false,
    });
    expect(result.success).toBe(false);
  });

  it("allows an adult-only school entry without consent", () => {
    const result = registrationSchema.safeParse({
      ...schoolTeam,
      consentConfirmed: false,
      members: [{ name: "Kasun", age: 19 }],
    });
    expect(result.success).toBe(true);
  });

  it("requires student IDs on a university entry", () => {
    const entry = {
      category: "university",
      teamName: "Torque",
      contactEmail: "team@uni.lk",
      university: "SLIIT",
      faculty: "Computing",
      studentIds: ["ID1234"],
      members: [{ name: "Sanduni" }],
    };
    expect(registrationSchema.safeParse(entry).success).toBe(true);
    expect(registrationSchema.safeParse({ ...entry, studentIds: [] }).success).toBe(false);
  });

  it("is open only from 6:00 am on 19 Dec 2026 to 31 Jan 2027", () => {
    expect(registrationIsOpen(new Date("2026-12-19T05:59:00+05:30"))).toBe(false);
    expect(registrationIsOpen(new Date("2026-12-19T06:00:00+05:30"))).toBe(true);
    expect(registrationIsOpen(new Date("2027-01-10T10:00:00+05:30"))).toBe(true);
    expect(registrationIsOpen(new Date("2027-01-31T20:00:00+05:30"))).toBe(true);
    expect(registrationIsOpen(new Date("2027-02-01T10:00:00+05:30"))).toBe(false);
  });
});

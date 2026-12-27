import { beforeEach, describe, expect, it, vi } from "vitest";
import { audit } from "../src/lib/db/audit";
import type { Query } from "../src/lib/db/client";
import {
  createScheduleItem,
  deleteScheduleItem,
  moveScheduleItem,
  setScheduleItemActive,
  todayInSriLanka,
  updateScheduleItem,
} from "../src/lib/db/schedule-admin";
import { scheduleItemSchema } from "../src/app/admin/schedule/validation";

vi.mock("../src/lib/db/audit", () => ({ audit: vi.fn() }));

const fakeQuery = (rows: unknown[]) => vi.fn(async () => rows) as unknown as Query;
const valid = { competitionId: "", title: "Mini Battle", description: "", occursOn: "2027-02-08" };

describe("schedule editor (BA-34)", () => {
  beforeEach(() => vi.mocked(audit).mockClear());

  it("validates dates and text lengths", () => {
    expect(scheduleItemSchema.safeParse(valid).success).toBe(true);
    expect(scheduleItemSchema.safeParse({ ...valid, occursOn: "2027-02-30" }).success).toBe(false);
    expect(scheduleItemSchema.safeParse({ ...valid, title: " " }).success).toBe(false);
    expect(scheduleItemSchema.safeParse({ ...valid, title: "a".repeat(101) }).success).toBe(false);
    expect(scheduleItemSchema.safeParse({ ...valid, description: "a".repeat(501) }).success).toBe(false);
  });

  it("audits hide and delete", async () => {
    const q = fakeQuery([{ id: "a", title: "A" }]);
    await setScheduleItemActive(q, "me@test", "a", false);
    await deleteScheduleItem(q, "me@test", "a");
    expect(vi.mocked(audit).mock.calls.map((c) => c[1])).toEqual(["schedule.hide", "schedule.delete"]);
  });

  it("does not audit a missing item or a move past the end", async () => {
    expect(await deleteScheduleItem(fakeQuery([]), "me@test", "x")).toBe(false);
    expect(await moveScheduleItem(fakeQuery([{ id: "a" }]), "me@test", "a", "up")).toBe(false);
    expect(audit).not.toHaveBeenCalled();
  });

  it("uses the Sri Lankan date", () => {
    expect(todayInSriLanka(new Date("2026-12-31T18:29:00Z"))).toBe("2026-12-31");
    expect(todayInSriLanka(new Date("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
  });

  it("refuses a past date on a new item, but accepts today", async () => {
    const input = { competitionId: null, title: "A", description: null, occursOn: "2000-01-01" };
    const q = fakeQuery([{ id: "a" }]);
    expect(await createScheduleItem(q, "me@test", input)).toBe("past");
    expect(q).not.toHaveBeenCalled();
    expect(await createScheduleItem(q, "me@test", { ...input, occursOn: todayInSriLanka() })).toBe("saved");
  });

  it("keeps an existing past date, but refuses a changed one", async () => {
    const input = { competitionId: null, title: "A", description: null, occursOn: "2000-01-01" };
    const q = fakeQuery([{ occurs_on: "2000-01-01" }]);
    expect(await updateScheduleItem(q, "me@test", "a", input)).toBe("saved");
    expect(await updateScheduleItem(q, "me@test", "a", { ...input, occursOn: "2000-01-02" })).toBe("past");
    expect(audit).toHaveBeenCalledTimes(1);
  });
});

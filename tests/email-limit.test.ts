import { describe, expect, it } from "vitest";
import { DEFAULT_HOURLY_LIMIT, hourlyLimit, LIMIT_REASON } from "../src/lib/email/limit";

describe("hourly email limit", () => {
  it("uses the default when the setting is missing or unreasonable", () => {
    for (const raw of [undefined, "", "abc", "0", "-5", "2.5", "100000"]) {
      expect(hourlyLimit(raw)).toBe(DEFAULT_HOURLY_LIMIT);
    }
  });

  it("accepts a whole number from 1 to 500", () => {
    expect(hourlyLimit("1")).toBe(1);
    expect(hourlyLimit("120")).toBe(120);
    expect(hourlyLimit("500")).toBe(500);
  });

  it("explains a paused send without exposing anything sensitive", () => {
    expect(LIMIT_REASON(40)).toMatch(/paused.*40.*last hour/i);
  });
});

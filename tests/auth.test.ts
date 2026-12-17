import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/lib/auth/password.mjs";
import { createToken, readToken, SESSION_HOURS } from "../src/lib/auth/token";

// Made fresh on every run, so no secret-looking value is ever written in the repo.
const SECRET = randomBytes(32).toString("hex");
const previous = process.env.ADMIN_SESSION_SECRET;
beforeAll(() => {
  process.env.ADMIN_SESSION_SECRET = SECRET;
});
afterAll(() => {
  process.env.ADMIN_SESSION_SECRET = previous;
});

describe("passwords", () => {
  it("verifies the right password only, and never stores it", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored).not.toContain("correct horse");
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("wrong password here", stored)).toBe(false);
    expect(await verifyPassword("anything", null)).toBe(false);
  });
});

describe("session tokens", () => {
  it("round-trips a signed email", () => {
    expect(readToken(createToken("a@b.lk"))).toBe("a@b.lk");
  });

  it("rejects altered, expired and missing tokens", () => {
    const token = createToken("a@b.lk", 0);
    expect(readToken(token, SESSION_HOURS * 3_600_000 + 1)).toBeNull();
    const [, signature] = createToken("a@b.lk").split(".");
    const forged = Buffer.from(JSON.stringify({ email: "x@y.lk", exp: Date.now() + 9e6 }));
    expect(readToken(`${forged.toString("base64url")}.${signature}`)).toBeNull();
    expect(readToken(undefined)).toBeNull();
  });

  it("signs nobody in without a strong secret", () => {
    const token = createToken("a@b.lk");
    process.env.ADMIN_SESSION_SECRET = "short";
    expect(readToken(token)).toBeNull();
    expect(() => createToken("a@b.lk")).toThrow();
    process.env.ADMIN_SESSION_SECRET = SECRET;
  });
});

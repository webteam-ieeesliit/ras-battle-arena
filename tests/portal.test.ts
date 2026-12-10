import { generateKeyPair, SignJWT } from "jose";
import { afterEach, describe, expect, it, vi } from "vitest";
import { adminEnabled, checkAccess, portal } from "../src/lib/auth/portal";
import { base32Encode, codeAt, matchingStep } from "../src/lib/auth/totp.mjs";

afterEach(() => vi.unstubAllEnvs());

const TEAM = "example.cloudflareaccess.com";

describe("portal", () => {
  it("has no admin area in production unless it is the admin portal", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PORTAL", "");
    expect(portal()).toBe("public");
    expect(adminEnabled()).toBe(false);
    vi.stubEnv("PORTAL", "admin");
    expect(adminEnabled()).toBe(true);
  });
});

describe("Cloudflare Access gate", () => {
  const production = (team = TEAM, aud = "aud-1") => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CF_ACCESS_TEAM_DOMAIN", team);
    vi.stubEnv("CF_ACCESS_AUD", aud);
    vi.stubEnv("ADMIN_ACCESS_GATE", "");
  };

  it("stays shut in production when not set up", async () => {
    production("", "");
    expect((await checkAccess(null)).allowed).toBe(false);
    vi.stubEnv("ADMIN_ACCESS_GATE", "off");
    expect((await checkAccess(null)).allowed).toBe(true);
    vi.stubEnv("CF_ACCESS_AUD", "aud-1");
    expect((await checkAccess(null)).allowed).toBe(false);
  });

  it("accepts only a current token signed for this application", async () => {
    production();
    const real = await generateKeyPair("RS256");
    const other = await generateKeyPair("RS256");
    const sign = (key = real.privateKey, aud = "aud-1", expires = "5m", issuer = TEAM) =>
      new SignJWT({ email: "Lead@Example.com" })
        .setProtectedHeader({ alg: "RS256" })
        .setIssuer(`https://${issuer}`)
        .setAudience(aud)
        .setExpirationTime(expires)
        .sign(key);
    const check = async (token: string | null) => checkAccess(token, real.publicKey);

    expect(await check(await sign())).toEqual({ allowed: true, email: "lead@example.com" });
    for (const bad of [
      null,
      "not-a-token",
      await sign(other.privateKey),
      await sign(real.privateKey, "aud-2"),
      await sign(real.privateKey, "aud-1", "-1m"),
      await sign(real.privateKey, "aud-1", "5m", "evil.cloudflareaccess.com"),
    ]) {
      expect((await check(bad)).allowed).toBe(false);
    }
  });
});

describe("authenticator codes", () => {
  // The published test key and values of RFC 6238, cut to 6 digits.
  const secret = base32Encode(Buffer.from("12345678901234567890"));

  it("matches the RFC 6238 test values", () => {
    expect(codeAt(secret, Math.floor(59 / 30))).toBe("287082");
    expect(codeAt(secret, Math.floor(1111111109 / 30))).toBe("081804");
    expect(codeAt(secret, Math.floor(2000000000 / 30))).toBe("279037");
  });

  it("allows one step of clock drift and nothing more", () => {
    const now = 1_700_000_000_000;
    const step = Math.floor(now / 30_000);
    expect(matchingStep(secret, codeAt(secret, step), now)).toBe(step);
    expect(matchingStep(secret, codeAt(secret, step - 1), now)).toBe(step - 1);
    expect(matchingStep(secret, codeAt(secret, step - 3), now)).toBeNull();
    expect(matchingStep(secret, "", now)).toBeNull();
  });
});

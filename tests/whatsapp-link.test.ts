import { afterEach, describe, expect, it } from "vitest";
import { getWhatsAppGroupUrl, parseWhatsAppGroupUrl } from "../src/lib/validation/whatsapp";

// Made-up invite address for tests only — never put a real link in the repository.
const SAMPLE_INVITE = "https://chat.whatsapp.com/TestInviteCode12345678";

describe("WhatsApp group invite URL validation (BA-24)", () => {
  const originalEnv = process.env.WHATSAPP_GROUP_URL;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.WHATSAPP_GROUP_URL;
    } else {
      process.env.WHATSAPP_GROUP_URL = originalEnv;
    }
  });

  it("accepts a valid https://chat.whatsapp.com invite link", () => {
    expect(parseWhatsAppGroupUrl(SAMPLE_INVITE)).toBe(SAMPLE_INVITE);
    expect(parseWhatsAppGroupUrl(`  ${SAMPLE_INVITE}  `)).toBe(SAMPLE_INVITE);
    expect(parseWhatsAppGroupUrl(`${SAMPLE_INVITE}?mode=ac_t`)).toBe(`${SAMPLE_INVITE}?mode=ac_t`);
  });

  it("returns null when unset, empty, or whitespace", () => {
    expect(parseWhatsAppGroupUrl(undefined)).toBeNull();
    expect(parseWhatsAppGroupUrl(null)).toBeNull();
    expect(parseWhatsAppGroupUrl("")).toBeNull();
    expect(parseWhatsAppGroupUrl("   ")).toBeNull();
  });

  it("rejects non-https schemes, wrong hosts, and malformed invite paths", () => {
    expect(parseWhatsAppGroupUrl("http://chat.whatsapp.com/TestInviteCode12345678")).toBeNull();
    expect(parseWhatsAppGroupUrl("javascript:alert(1)")).toBeNull();
    expect(parseWhatsAppGroupUrl("https://whatsapp.com/TestInviteCode12345678")).toBeNull();
    expect(parseWhatsAppGroupUrl("https://chat.whatsapp.com.evil.example/TestInviteCode12345678")).toBeNull();
    expect(parseWhatsAppGroupUrl("https://chat.whatsapp.com/")).toBeNull();
    expect(parseWhatsAppGroupUrl("https://chat.whatsapp.com/short")).toBeNull();
    expect(parseWhatsAppGroupUrl("https://chat.whatsapp.com/a/b/TestInviteCode12345678")).toBeNull();
    expect(parseWhatsAppGroupUrl("https://user@chat.whatsapp.com/TestInviteCode12345678")).toBeNull();
    expect(parseWhatsAppGroupUrl("https://chat.whatsapp.com:8443/TestInviteCode12345678")).toBeNull();
    expect(parseWhatsAppGroupUrl(`${SAMPLE_INVITE}#fragment`)).toBeNull();
  });

  it("reads WHATSAPP_GROUP_URL from the server environment and fails closed", () => {
    delete process.env.WHATSAPP_GROUP_URL;
    expect(getWhatsAppGroupUrl()).toBeNull();

    process.env.WHATSAPP_GROUP_URL = "https://example.com/not-whatsapp";
    expect(getWhatsAppGroupUrl()).toBeNull();

    process.env.WHATSAPP_GROUP_URL = SAMPLE_INVITE;
    expect(getWhatsAppGroupUrl()).toBe(SAMPLE_INVITE);
  });
});

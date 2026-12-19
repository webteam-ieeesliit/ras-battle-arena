import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildRawMessage, parseSender } from "../src/lib/email/gmail";
import { sendWithResend as sendEmail } from "../src/lib/email/resend";
import { sendEmail as sendViaProvider } from "../src/lib/email/send";
import { buildEmail } from "../src/lib/email/templates";

// Fake credentials, made fresh on every run so nothing secret-looking is written in the repo.
const fake = (label: string) => `${label}-${randomBytes(9).toString("hex")}`;
const CLIENT_ID = fake("id");
const CLIENT_SECRET = fake("secret");
const REFRESH_TOKEN = fake("refresh");
const API_KEY = fake("key");

const message = { to: "leader@example.com", subject: "Hi", html: "<p>Hi</p>", text: "Hi", idempotencyKey: "a/b" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("team email templates", () => {
  it("escapes the team name in HTML", () => {
    const { html } = buildEmail("registration_received", {
      teamName: '<a href="x">Win</a>',
      category: "School",
      siteUrl: "javascript:alert(1)",
    });
    expect(html).toContain("&lt;a href=&quot;x&quot;&gt;Win&lt;/a&gt;");
    expect(html).not.toContain("<a href=");
  });
});

describe("sending", () => {
  it("reports missing settings without calling the service", async () => {
    vi.stubEnv("EMAIL_API_KEY", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await sendEmail(message)).sent).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns the message id, or a short reason", async () => {
    vi.stubEnv("EMAIL_API_KEY", API_KEY);
    vi.stubEnv("EMAIL_FROM", "Battle Arena <no-reply@example.com>");
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "msg_1" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: "API key is invalid" }), { status: 401 }))
      .mockRejectedValueOnce(new Error("offline"));
    vi.stubGlobal("fetch", fetch);

    expect(await sendEmail(message)).toEqual({ sent: true, id: "msg_1" });
    expect(await sendEmail(message)).toEqual({ sent: false, reason: "Resend 401: API key is invalid" });
    expect(await sendEmail(message)).toEqual({ sent: false, reason: "Could not reach the email service." });
    expect(fetch.mock.calls[0][1].headers["Idempotency-Key"]).toBe("a/b");
  });
});

describe("Gmail sender (send-only login)", () => {
  const settings = () => {
    vi.stubEnv("EMAIL_PROVIDER", "gmail");
    vi.stubEnv("GMAIL_CLIENT_ID", CLIENT_ID);
    vi.stubEnv("GMAIL_CLIENT_SECRET", CLIENT_SECRET);
    vi.stubEnv("GMAIL_REFRESH_TOKEN", REFRESH_TOKEN);
    vi.stubEnv("EMAIL_FROM", "Battle Arena <team@gmail.com>");
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const decodeRaw = (init: { body: string }) =>
    Buffer.from(JSON.parse(init.body).raw, "base64url").toString("utf8");

  afterEach(async () => {
    // Forget the cached access token between tests.
    vi.resetModules();
  });

  it("exchanges the refresh token, then sends one message and returns its id", async () => {
    settings();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json({ access_token: "access-1", expires_in: 3599 }))
      .mockResolvedValueOnce(json({ id: "gm_1", threadId: "t_1" }));
    vi.stubGlobal("fetch", fetch);
    const { sendEmail: send } = await import("../src/lib/email/send");

    expect(await send(message)).toEqual({ sent: true, id: "gm_1" });
    expect(fetch.mock.calls[0][0]).toBe("https://oauth2.googleapis.com/token");
    expect(String(fetch.mock.calls[0][1].body)).toContain("grant_type=refresh_token");
    expect(fetch.mock.calls[1][0]).toBe("https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    expect(fetch.mock.calls[1][1].headers.Authorization).toBe("Bearer access-1");
    const raw = decodeRaw(fetch.mock.calls[1][1]);
    expect(raw).toContain("From: Battle Arena <team@gmail.com>");
    expect(raw).toContain("To: leader@example.com");
    expect(raw).toContain("Reply-To: ");
  });

  it("reuses the access token for the next message", async () => {
    settings();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json({ access_token: "access-1", expires_in: 3599 }))
      .mockResolvedValueOnce(json({ id: "gm_1" }))
      .mockResolvedValueOnce(json({ id: "gm_2" }));
    vi.stubGlobal("fetch", fetch);
    const { sendEmail: send } = await import("../src/lib/email/send");
    await send(message);
    await send(message);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("says plainly when the login was cancelled, without revealing any secret", async () => {
    settings();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ error: "invalid_grant", error_description: "Token has been revoked" }, 400)));
    const { sendEmail: send } = await import("../src/lib/email/send");
    const result = await send(message);
    expect(result.sent).toBe(false);
    const reason = result.sent ? "" : result.reason;
    expect(reason).toMatch(/cancelled or expired/i);
    for (const secret of [REFRESH_TOKEN, CLIENT_SECRET, CLIENT_ID]) expect(reason).not.toContain(secret);
  });

  it("retries once when Gmail says the access token has expired", async () => {
    settings();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json({ access_token: "old", expires_in: 3599 }))
      .mockResolvedValueOnce(json({ error: { message: "Invalid Credentials" } }, 401))
      .mockResolvedValueOnce(json({ access_token: "new", expires_in: 3599 }))
      .mockResolvedValueOnce(json({ id: "gm_9" }));
    vi.stubGlobal("fetch", fetch);
    const { sendEmail: send } = await import("../src/lib/email/send");
    expect(await send(message)).toEqual({ sent: true, id: "gm_9" });
    expect(fetch.mock.calls[3][1].headers.Authorization).toBe("Bearer new");
  });

  it("names the missing settings, never their values, and calls nothing", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "gmail");
    vi.stubEnv("GMAIL_CLIENT_ID", "");
    vi.stubEnv("GMAIL_CLIENT_SECRET", "x");
    vi.stubEnv("GMAIL_REFRESH_TOKEN", "");
    vi.stubEnv("EMAIL_FROM", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const result = await sendViaProvider(message);
    expect(result).toEqual({
      sent: false,
      reason: "Email is not set up: GMAIL_CLIENT_ID, GMAIL_REFRESH_TOKEN, EMAIL_FROM missing.",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses a recipient that could add a second address or header, before any network call", async () => {
    settings();
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { sendEmail: send } = await import("../src/lib/email/send");
    for (const to of [
      "a@example.com\r\nBcc: attacker@example.com",
      "a@example.com, b@example.com",
      "Name <a@example.com>",
      "a@example.com\nSubject: x",
      "not-an-address",
    ]) {
      const result = await send({ ...message, to });
      expect(result.sent).toBe(false);
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("builds a message that cannot be split by a line break in the subject or sender", () => {
    const from = parseSender("Battle Arena <team@gmail.com>")!;
    expect(() => buildRawMessage({ ...message, subject: "Hi\r\nBcc: x@y.com" }, from, [])).toThrow();
    expect(parseSender("Evil\r\nBcc: x@y.com <team@gmail.com>")).toBeNull();
    expect(parseSender("team@gmail.com\r\nBcc: x@y.com")).toBeNull();
  });

  it("encodes a non-English subject and sender name safely", () => {
    const from = parseSender("Battle Arena, Sri Lanka <team@gmail.com>")!;
    expect(from.header).toMatch(/^=\?UTF-8\?B\?.+\?= <team@gmail.com>$/);
    const raw = buildRawMessage({ ...message, subject: "ලියාපදිංචිය ලැබුණා" }, from, ["a@example.com"]);
    expect(raw).toMatch(/Subject: =\?UTF-8\?B\?/);
    expect(raw).toContain("Reply-To: a@example.com");
    expect(raw).toContain("Content-Type: multipart/alternative");
  });

  it("keeps using Resend unless Gmail is chosen", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "");
    vi.stubEnv("EMAIL_API_KEY", API_KEY);
    vi.stubEnv("EMAIL_FROM", "Battle Arena <no-reply@example.com>");
    const fetch = vi.fn().mockResolvedValue(json({ id: "msg_r" }));
    vi.stubGlobal("fetch", fetch);
    expect(await sendViaProvider(message)).toEqual({ sent: true, id: "msg_r" });
    expect(fetch.mock.calls[0][0]).toBe("https://api.resend.com/emails");
  });
});

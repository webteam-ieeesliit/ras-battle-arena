import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "../src/lib/email/resend";
import { buildEmail } from "../src/lib/email/templates";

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
    vi.stubEnv("EMAIL_API_KEY", "test-key");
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

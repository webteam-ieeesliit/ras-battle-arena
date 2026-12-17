/**
 * Connects the Battle Arena mailbox, once, with a SEND-ONLY login.
 *
 *   npm run gmail:authorize -- --send-test someone@example.com
 *
 * The person who owns the Gmail account signs in at Google's own page, in their
 * browser, and approves one permission: "Send email on your behalf". Their
 * password never reaches this project or this script.
 *
 * What you get is a refresh token. It is copied to the clipboard, never printed
 * and never written to a file. Paste it into Vercel as GMAIL_REFRESH_TOKEN
 * (Sensitive). It can only send mail: it cannot read the inbox. The account owner
 * can cancel it any time at https://myaccount.google.com/permissions
 *
 * Needs a Google Cloud OAuth client of type "Desktop app" (see the steps in the
 * pull request). The client secret is typed at a hidden prompt.
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";

const SCOPE = "https://www.googleapis.com/auth/gmail.send";
const args = process.argv.slice(2);
const testIndex = args.indexOf("--send-test");
const testTo = testIndex >= 0 ? args[testIndex + 1] : null;
if (testTo && !/^[^\s@<>",;:\\()[\]]+@[^\s@<>",;:\\()[\]]+\.[^\s@<>",;:\\()[\]]+$/.test(testTo)) {
  console.error("Give one plain email address after --send-test.");
  process.exit(1);
}

function ask(question, hidden = false) {
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted || !hidden) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer.trim());
    });
    muted = true;
  });
}

const clientId = await ask("OAuth client ID: ");
const clientSecret = await ask("OAuth client secret (hidden): ", true);
if (!clientId || !clientSecret) {
  console.error("Both are needed.");
  process.exit(1);
}

const verifier = randomBytes(48).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const state = randomBytes(24).toString("base64url");

// A one-shot listener on this computer only; it accepts one correct callback and stops.
const { code, redirectUri } = await new Promise((resolve, reject) => {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    if (url.pathname !== "/callback") {
      response.writeHead(404).end();
      return;
    }
    const ok = url.searchParams.get("state") === state && url.searchParams.get("code");
    response.writeHead(ok ? 200 : 400, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(ok ? "Connected. You can close this tab and go back to the terminal." : "Not accepted. Start again.");
    server.close();
    ok
      ? resolve({ code: url.searchParams.get("code"), redirectUri: `http://127.0.0.1:${server.address()?.port ?? port}/callback` })
      : reject(new Error(url.searchParams.get("error") ?? "The answer did not match this request."));
  });
  let port = 0;
  server.listen(0, "127.0.0.1", () => {
    port = server.address().port;
    const redirect = `http://127.0.0.1:${port}/callback`;
    const consent = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    consent.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirect,
      response_type: "code",
      scope: SCOPE,
      access_type: "offline",
      prompt: "consent",
      code_challenge: challenge,
      code_challenge_method: "S256",
      state,
    }).toString();
    console.log("\nOpen this address in the browser, sign in as the mailbox owner and approve:");
    console.log(`\n${consent}\n`);
    if (process.platform === "win32") spawn("cmd", ["/c", "start", "", consent.toString().replace(/&/g, "^&")], { stdio: "ignore" });
  });
  setTimeout(() => {
    server.close();
    reject(new Error("No answer within 5 minutes."));
  }, 5 * 60 * 1000).unref();
});

const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
    code_verifier: verifier,
  }),
});
const tokens = await tokenResponse.json().catch(() => ({}));
if (!tokenResponse.ok || !tokens.refresh_token) {
  console.error(`Google did not give a refresh token (${tokens.error ?? tokenResponse.status}).`);
  console.error("If you connected this account before, remove the app at https://myaccount.google.com/permissions and run this again.");
  process.exit(1);
}
// Refuse anything broader than "send": a token that could read the inbox must never be stored.
if (tokens.scope?.trim() !== SCOPE) {
  console.error(`Unexpected permissions granted: ${tokens.scope}. Nothing was kept. Cancel it at https://myaccount.google.com/permissions.`);
  process.exit(1);
}

if (testTo) {
  const message = [
    `To: ${testTo}`,
    "Subject: Battle Arena email test",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "",
    "This is a test from the Battle Arena website. If you can read it, sending works.",
  ].join("\r\n");
  const sent = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${tokens.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: Buffer.from(message).toString("base64url") }),
  });
  console.log(sent.ok ? `Test email sent to ${testTo}.` : `The test email failed (${sent.status}).`);
}

if (process.platform === "win32") {
  const clip = spawn("clip", { stdio: ["pipe", "ignore", "ignore"] });
  clip.stdin.end(tokens.refresh_token);
  await new Promise((resolve) => clip.on("close", resolve));
  console.log("\nThe refresh token is on your clipboard. It is not shown or saved anywhere.");
  console.log("Paste it into Vercel as GMAIL_REFRESH_TOKEN (Sensitive), then copy something else to clear the clipboard.");
} else {
  console.log("\nCopy the token below into Vercel as GMAIL_REFRESH_TOKEN (Sensitive), then clear this terminal:");
  console.log(tokens.refresh_token);
}
console.log("Permission granted: send email only.");

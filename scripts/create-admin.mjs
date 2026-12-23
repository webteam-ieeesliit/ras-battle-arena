/**
 * Create an organizer account, or reset its password.
 *
 *   npm run admin:create -- someone@example.com owner
 *
 * For any database that is not local it also sets up an authenticator code and
 * shows the setup key once. Add --2fa to get one on the local database too.
 *
 * Uses DATABASE_URL from the environment or .env.local. The password is typed at
 * a hidden prompt: it is never stored in a file or shell history.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import pg from "pg";
import { hashPassword } from "../src/lib/auth/password.mjs";
import { matchingStep, newSecret } from "../src/lib/auth/totp.mjs";

const args = process.argv.slice(2);
const [email, role = "admin"] = args.filter((arg) => !arg.startsWith("--"));
if (!email?.includes("@") || !["owner", "admin", "editor", "finance"].includes(role)) {
  console.error("Usage: npm run admin:create -- <email> [owner|admin|editor|finance] [--2fa]");
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (.env.local or the environment).");
  process.exit(1);
}

function askHidden(question) {
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  });
}

const password = await askHidden("New password (at least 12 characters): ");
if (password.length < 12) {
  console.error("Too short.");
  process.exit(1);
}
if ((await askHidden("Type it again: ")) !== password) {
  console.error("The passwords do not match.");
  process.exit(1);
}

const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const secret = !local || args.includes("--2fa") ? newSecret() : null;

if (secret) {
  const label = encodeURIComponent(`Battle Arena Admin:${email}`);
  console.log("\nIn your authenticator app choose \"Enter a setup key\" and add:");
  console.log(`  Account: ${email}`);
  console.log(`  Key:     ${secret.match(/.{1,4}/g).join(" ")}   (time based)`);
  console.log(`  Or link: otpauth://totp/${label}?secret=${secret}&issuer=Battle%20Arena\n`);
  // Saved only after the app shows a working code, so nobody gets locked out.
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const code = await new Promise((resolve) => rl.question("Type the 6-digit code it shows: ", resolve));
  rl.close();
  if (matchingStep(secret, code) === null) {
    console.error("That code does not match. Nothing was saved; run the command again.");
    process.exit(1);
  }
}

const client = new pg.Client({
  connectionString: url,
  // The server's certificate is verified when DATABASE_CA_CERT is provided.
  ssl: local
    ? false
    : process.env.DATABASE_CA_CERT
      ? { ca: process.env.DATABASE_CA_CERT, rejectUnauthorized: true }
      : { rejectUnauthorized: false },
});
await client.connect();
console.log(`Database: ${client.host}`);
await client.query(
  `insert into admin_users (email, role, password_hash, totp_secret, active)
   values ($1, $2, $3, $4, true)
   on conflict (email) do update set role = excluded.role,
     password_hash = excluded.password_hash, totp_secret = excluded.totp_secret,
     totp_last_step = null, active = true`,
  [email.trim().toLowerCase(), role, await hashPassword(password), secret]
);
await client.end();
console.log(`Saved ${email.trim().toLowerCase()} as ${role}.`);

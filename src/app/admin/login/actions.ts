"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { SESSION_COOKIE } from "@/lib/auth/middleware";
import { hashPassword, verifyPassword } from "@/lib/auth/password.mjs";
import { ACCESS_HEADER, adminEnabled, checkAccess } from "@/lib/auth/portal";
import { createToken, SESSION_HOURS } from "@/lib/auth/token";
import { matchingStep } from "@/lib/auth/totp.mjs";
import { audit } from "@/lib/db/audit";
import { query } from "@/lib/db/client";
import { allowAttempt } from "@/lib/security/rate-limit";

// Checked when the email is unknown, so both cases take the same time.
const DECOY = hashPassword("not-a-real-password");

const credentials = z.object({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().max(200),
  code: z.string().max(10),
});

export async function signIn(_state: FormState, form: FormData): Promise<FormState> {
  const input = credentials.safeParse({
    email: form.get("email") ?? "",
    password: form.get("password") ?? "",
    code: form.get("code") ?? "",
  });
  if (!input.success) return { message: "Wrong email, password or code." };
  const { email, password, code } = input.data;

  // Server actions are public endpoints: refuse here too, not only in middleware.
  const access = adminEnabled() ? await checkAccess((await headers()).get(ACCESS_HEADER)) : null;
  if (!access?.allowed) return { message: "Sign in is not available." };

  // Behind Cloudflare, organizers can arrive from the same address, so the limit
  // is also split by the verified Access email.
  const key = access.email ?? "";
  if (!(await allowAttempt("login", { max: 8, minutes: 15, key }))) {
    return { message: "Too many attempts. Wait 15 minutes and try again." };
  }

  const [user] = await query<{ password_hash: string | null; totp_secret: string | null }>(
    "select password_hash, totp_secret from admin_users where email = $1 and active",
    [email]
  );
  const valid = await verifyPassword(password, user?.password_hash ?? (await DECOY));
  // One message for every failure: it must not reveal which emails exist.
  const refused = { message: "Wrong email, password or code." };
  if (!user?.password_hash || !valid) return refused;
  if (access.email && access.email !== email) return refused;

  if (user.totp_secret) {
    const step = matchingStep(user.totp_secret, code);
    if (step === null) return refused;
    // Claims the code in one statement, so it works only once.
    const claimed = await query(
      `update admin_users set totp_last_step = $2
        where email = $1 and (totp_last_step is null or totp_last_step < $2)
        returning email`,
      [email, step]
    );
    if (!claimed.length) return refused;
  } else if (process.env.NODE_ENV === "production") {
    // Every live account needs an authenticator: npm run admin:create sets one up.
    return refused;
  }

  (await cookies()).set(SESSION_COOKIE, createToken(email), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: SESSION_HOURS * 3600,
  });
  await query("update admin_users set last_login_at = now() where email = $1", [email]);
  await audit(email, "admin.sign_in");
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", { path: "/admin", maxAge: 0 });
  redirect("/admin/login");
}

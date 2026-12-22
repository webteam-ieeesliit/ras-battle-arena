"use client";

import Image from "next/image";
import { useActionState } from "react";
import siteIcon from "@/app/icon.png";
import { AdminField, AdminMessage, AdminSubmit } from "@/components/admin/forms";
import type { FormState } from "@/components/ui/form";
import { signIn } from "./actions";

export default function AdminLoginPage() {
  const [state, action] = useActionState<FormState, FormData>(signIn, {});

  return (
    <div className="adm-login">
      <form action={action} className="adm-card adm-login-card adm-stack">
        <div className="adm-brand">
          <span className="adm-brand-mark" aria-hidden="true">
            <Image src={siteIcon} alt="" width={34} height={34} priority />
          </span>
          <span className="adm-brand-text">
            <span className="adm-brand-name">Battle Arena</span>
            <span className="adm-brand-sub">Organizer sign in</span>
          </span>
        </div>
        <AdminField label="Email" name="email" type="email" required autoComplete="username" />
        <AdminField label="Password" name="password" type="password" required autoComplete="current-password" />
        <AdminField
          label="Authenticator code"
          name="code"
          inputMode="numeric"
          pattern="[0-9 ]*"
          maxLength={7}
          autoComplete="one-time-code"
        />
        <AdminMessage state={state} />
        <AdminSubmit block>Sign in</AdminSubmit>
      </form>
    </div>
  );
}

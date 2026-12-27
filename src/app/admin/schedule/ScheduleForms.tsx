"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { AdminField, AdminMessage, AdminSubmit } from "@/components/admin/forms";
import type { FormState } from "@/components/ui/form";
import type { ScheduleItem } from "@/lib/db/schedule-admin";
import { itemAction, saveItemAction } from "./actions";
import { DESCRIPTION_MAX, TITLE_MAX } from "./validation";

type Competition = { id: string; name: string };

export function ItemForm({ item, competitions }: { item?: ScheduleItem; competitions: Competition[] }) {
  const [state, action] = useActionState<FormState, FormData>(saveItemAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  // After a successful save, clear the "add" form, or close the "edit" panel
  // once "Saved." has been visible for a moment. Errors leave both as they are.
  useEffect(() => {
    if (!state.ok) return;
    if (!item) {
      formRef.current?.reset();
      return;
    }
    const timer = setTimeout(() => formRef.current?.closest("details")?.removeAttribute("open"), 1000);
    return () => clearTimeout(timer);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <form
      ref={formRef}
      action={action}
      // Submitting this way stops React clearing the fields when the server refuses the date.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="adm-stack"
    >
      {item && <input type="hidden" name="id" value={item.id} />}
      <AdminField label="Title" name="title" required maxLength={TITLE_MAX} defaultValue={item?.title} error={state.errors?.title} />
      <AdminField label="Date" name="occursOn" type="date" required defaultValue={item?.occurs_on} error={state.errors?.occursOn} />
      <AdminField label="Competition" error={state.errors?.competitionId}>
        <select key={item?.competition_id} name="competitionId" className="adm-input" defaultValue={item?.competition_id ?? ""}>
          <option value="">General (no competition)</option>
          {competitions.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </AdminField>
      <AdminField label="Description (optional)" error={state.errors?.description}>
        <textarea name="description" rows={3} maxLength={DESCRIPTION_MAX} className="adm-input" defaultValue={item?.description ?? ""} />
      </AdminField>
      <AdminMessage state={state} />
      <div className="adm-btn-row">
        <AdminSubmit>{item ? "Save changes" : "Add item"}</AdminSubmit>
      </div>
    </form>
  );
}

export function ItemControls({ item, first, last }: { item: ScheduleItem; first: boolean; last: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(itemAction, {});
  // One form per button, so the chosen intent is always sent with the request.
  const button = (intent: string, label: string, disabled = false, style = "") => (
    <form action={action}>
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="intent" value={intent} />
      <button type="submit" disabled={pending || disabled} className={`adm-btn adm-btn--sm ${style}`}>
        {label}
      </button>
    </form>
  );
  return (
    <div className="adm-stack">
      <div className="adm-btn-row">
        {button("up", "Move up", first)}
        {button("down", "Move down", last)}
        {item.active ? button("hide", "Hide") : button("show", "Show")}
      </div>
      <details>
        <summary className="adm-muted">Delete</summary>
        <p>Delete “{item.title}”? This cannot be undone.</p>
        {button("delete", "Yes, delete", false, "adm-btn--danger")}
      </details>
      <AdminMessage state={state} />
    </div>
  );
}

"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth/middleware";
import { transaction } from "@/lib/db/client";
import {
  createScheduleItem,
  deleteScheduleItem,
  moveScheduleItem,
  PAST_DATE_MESSAGE,
  setScheduleItemActive,
  updateScheduleItem,
} from "@/lib/db/schedule-admin";
import { itemActionSchema, itemIdSchema, scheduleItemSchema } from "./validation";

const FAILED = "Could not save. Please try again.";
const GONE = "That item no longer exists. Refresh the page.";

/** Adds an item, or updates one when the form carries an id. */
export async function saveItemAction(_state: FormState, form: FormData): Promise<FormState> {
  const session = await requireAdmin("editor");
  const parsed = scheduleItemSchema.safeParse({
    competitionId: String(form.get("competitionId") ?? ""),
    title: String(form.get("title") ?? ""),
    description: String(form.get("description") ?? ""),
    occursOn: String(form.get("occursOn") ?? ""),
  });
  if (!parsed.success) {
    return { message: "Please check the fields.", errors: parsed.error.flatten().fieldErrors };
  }
  const rawId = form.get("id");
  const id = rawId === null ? null : itemIdSchema.safeParse(rawId);
  if (id && !id.success) return { message: GONE };

  try {
    const result = await transaction((q) =>
      id
        ? updateScheduleItem(q, session.email, id.data, parsed.data)
        : createScheduleItem(q, session.email, parsed.data)
    );
    if (result === "missing") return { message: GONE };
    if (result === "past") {
      return { message: "Please check the fields.", errors: { occursOn: [PAST_DATE_MESSAGE] } };
    }
  } catch {
    return { message: FAILED };
  }
  revalidatePath("/admin/schedule");
  return { ok: true, message: id ? "Saved." : "Added." };
}

/** Move, show, hide or delete one item. */
export async function itemAction(_state: FormState, form: FormData): Promise<FormState> {
  const session = await requireAdmin("editor");
  const parsed = itemActionSchema.safeParse({ id: form.get("id"), intent: form.get("intent") });
  if (!parsed.success) return { message: FAILED };
  const { id, intent } = parsed.data;

  try {
    await transaction((q) => {
      if (intent === "up" || intent === "down") return moveScheduleItem(q, session.email, id, intent);
      if (intent === "delete") return deleteScheduleItem(q, session.email, id);
      return setScheduleItemActive(q, session.email, id, intent === "show");
    });
  } catch {
    return { message: FAILED };
  }
  revalidatePath("/admin/schedule");
  return { ok: true };
}

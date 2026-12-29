
import { audit } from "./audit";
import type { Query } from "./client";

export type ScheduleItem = {
  id: string;
  competition_id: string | null;
  title: string;
  description: string | null;
  occurs_on: string;
  active: boolean;
};

export type ScheduleInput = {
  competitionId: string | null;
  title: string;
  description: string | null;
  occursOn: string;
};

const ENTITY = "schedule_items";

export const PAST_DATE_MESSAGE = "Enter today's date or a later date";

/** Today in Sri Lanka as YYYY-MM-DD, whatever time zone the server runs in. */
export function todayInSriLanka(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(now);
}

export function listScheduleItems(q: Query): Promise<ScheduleItem[]> {
  return q<ScheduleItem>(
    `select id, competition_id, title, description, occurs_on::text as occurs_on, active
       from schedule_items
      order by sort_order, occurs_on, created_at, id`
  );
}

export function listCompetitionOptions(q: Query): Promise<{ id: string; name: string }[]> {
  return q<{ id: string; name: string }>("select id, name from competitions order by sort_order");
}

export async function createScheduleItem(q: Query, actor: string, input: ScheduleInput): Promise<"saved" | "past"> {
  if (input.occursOn < todayInSriLanka()) return "past";
  const [row] = await q<{ id: string }>(
    `insert into schedule_items (competition_id, title, description, occurs_on, sort_order)
     values ($1, $2, $3, $4, (select coalesce(max(sort_order), 0) + 1 from schedule_items))
     returning id`,
    [input.competitionId, input.title, input.description, input.occursOn]
  );
  await audit(actor, "schedule.create", ENTITY, row.id, { ...input }, q);
  return "saved";
}

export async function updateScheduleItem(q: Query, actor: string, id: string, input: ScheduleInput): Promise<"saved" | "past" | "missing"> {
  const [current] = await q<{ occurs_on: string }>(
    "select occurs_on::text as occurs_on from schedule_items where id = $1 for update",
    [id]
  );
  if (!current) return "missing";
  // A date that is already saved may stay, but it cannot be changed to a past one.
  if (input.occursOn !== current.occurs_on && input.occursOn < todayInSriLanka()) return "past";
  await q(
    `update schedule_items
        set competition_id = $2, title = $3, description = $4, occurs_on = $5
      where id = $1`,
    [id, input.competitionId, input.title, input.description, input.occursOn]
  );
  await audit(actor, "schedule.update", ENTITY, id, { ...input }, q);
  return "saved";
}

export async function setScheduleItemActive(q: Query, actor: string, id: string, active: boolean): Promise<boolean> {
  const rows = await q("update schedule_items set active = $2 where id = $1 returning id", [id, active]);
  if (rows.length === 0) return false;
  await audit(actor, active ? "schedule.show" : "schedule.hide", ENTITY, id, undefined, q);
  return true;
}

export async function moveScheduleItem(q: Query, actor: string, id: string, direction: "up" | "down"): Promise<boolean> {
  // Lock the rows so two organizers reordering at once cannot mix up the order.
  await q("lock table schedule_items in share row exclusive mode");
  const ids = (await listScheduleItems(q)).map((item) => item.id);
  const from = ids.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= ids.length) return false;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  for (const [index, itemId] of ids.entries()) {
    await q("update schedule_items set sort_order = $2 where id = $1", [itemId, index + 1]);
  }
  await audit(actor, "schedule.reorder", ENTITY, id, { direction }, q);
  return true;
}

export async function deleteScheduleItem(q: Query, actor: string, id: string): Promise<boolean> {
  const [row] = await q<{ title: string }>("delete from schedule_items where id = $1 returning title", [id]);
  if (!row) return false;
  await audit(actor, "schedule.delete", ENTITY, id, { title: row.title }, q);
  return true;
}

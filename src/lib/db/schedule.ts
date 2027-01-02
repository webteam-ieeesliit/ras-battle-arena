import { query } from "@/lib/db/client";

export type PublicScheduleItem = {
  id: string;
  title: string;
  description: string | null;
  occurs_on: string;
};

/** Active items only, earliest first. Hidden items never leave the database. */
export function listPublicSchedule(): Promise<PublicScheduleItem[]> {
  return query<PublicScheduleItem>(
    `select id, title, description, occurs_on::text as occurs_on
       from schedule_items
      where active
      order by occurs_on, sort_order, created_at`
  );
}

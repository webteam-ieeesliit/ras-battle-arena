import { query, type Query } from "@/lib/db/client";

/** Record who did what. Call it from every admin action that changes or exports data. */
export async function audit(
  actorEmail: string,
  action: string,
  entity?: string,
  entityId?: string,
  detail?: Record<string, unknown>,
  q: Query = query
): Promise<void> {
  await q(
    `insert into admin_audit_log (actor_email, action, entity, entity_id, detail)
     values ($1, $2, $3, $4, $5)`,
    [actorEmail, action, entity ?? null, entityId ?? null, detail ? JSON.stringify(detail) : null]
  );
}

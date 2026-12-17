/** email_log queries (SRS FR-5). SERVER CODE ONLY. */
import type { TeamEmail } from "@/lib/email/notify";
import { query } from "./client";

export const EMAIL_STATUSES = ["queued", "sent", "failed"] as const;
export type EmailStatus = (typeof EMAIL_STATUSES)[number];

/** Null when this team has already been sent this kind of email. */
export async function queueEmail(teamId: string, kind: TeamEmail): Promise<string | null> {
  const [row] = await query<{ id: string }>(
    `insert into email_log (team_id, kind)
     select $1::uuid, $2::email_kind
      where not exists (select 1 from email_log
                         where team_id = $1::uuid and kind = $2::email_kind and status = 'sent')
     returning id`,
    [teamId, kind]
  );
  return row?.id ?? null;
}

export type OutgoingEmail = {
  id: string;
  team_id: string;
  kind: TeamEmail;
  alreadySent: boolean;
  team_name: string;
  category_name: string;
  team_status: "pending" | "approved" | "rejected";
  contact_email: string | null;
};

export async function getOutgoingEmail(id: string): Promise<OutgoingEmail | null> {
  const [row] = await query<OutgoingEmail>(
    `select e.id, e.team_id, e.kind, t.team_name, cat.name as category_name,
            t.status as team_status, t.contact_email,
            exists (select 1 from email_log s
                     where s.team_id = e.team_id and s.kind = e.kind and s.status = 'sent') as "alreadySent"
       from email_log e
       join teams t on t.id = e.team_id
       join categories cat on cat.id = t.category_id
      where e.id = $1`,
    [id]
  );
  return row ?? null;
}

export async function markSent(id: string, providerMessageId: string): Promise<void> {
  await query(
    `update email_log set status = 'sent', provider_message_id = $2, error = null, sent_at = now()
      where id = $1`,
    [id, providerMessageId]
  );
}

export async function markFailed(id: string, reason: string): Promise<void> {
  await query("update email_log set status = 'failed', error = $2 where id = $1 and status <> 'sent'", [
    id,
    reason,
  ]);
}

/** Emails recorded as sent during the last hour (for the hourly sending cap). */
export async function countSentLastHour(): Promise<number> {
  const [row] = await query<{ total: string }>(
    "select count(*) as total from email_log where status = 'sent' and sent_at > now() - interval '1 hour'"
  );
  return Number(row?.total ?? 0);
}

export type EmailLogRow = {
  id: string;
  team_name: string;
  kind: TeamEmail;
  status: EmailStatus;
  error: string | null;
  created_at: Date;
  sent_at: Date | null;
};

/** Newest first, limited to the latest 200. */
export async function listEmails(status: EmailStatus | null): Promise<EmailLogRow[]> {
  return query<EmailLogRow>(
    `select e.id, t.team_name, e.kind, e.status, e.error, e.created_at, e.sent_at
       from email_log e
       join teams t on t.id = e.team_id
      where ($1::email_status is null or e.status = $1::email_status)
      order by e.created_at desc, e.id
      limit 200`,
    [status]
  );
}

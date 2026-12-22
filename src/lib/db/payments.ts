/**
 * Payment slip queries for finance (BA-19). SERVER CODE ONLY.
 *
 * Only the functions that open a slip (getSlipImage) read the picture. Lists and
 * badges never do, and nothing here logs a slip or a file name.
 */
import { createHash, randomBytes } from "node:crypto";
import type { PaymentSlip } from "@/lib/validation/payment-slip";
import { REPLACEMENT_TOKEN } from "@/lib/validation/replacement-token";
import { audit } from "./audit";
import { query, transaction } from "./client";

export type PaymentStatus = "pending" | "verified" | "rejected";

/** Days a rejected team has to use its private replacement link. */
export const REPLACEMENT_DAYS = 14;

export type PaymentRow = {
  slip_id: string;
  team_id: string;
  team_name: string;
  category_name: string;
  university: string | null;
  team_status: "pending" | "approved" | "rejected";
  status: PaymentStatus;
  size_bytes: number;
  created_at: Date;
  checked_by: string | null;
  checked_at: Date | null;
  note: string | null;
  replacements: number;
  /** How many OTHER teams uploaded the very same picture. */
  reused_by_others: number;
};

/** Pending first, then the oldest first, so nothing waits behind newer slips. */
export async function listPayments(status: PaymentStatus | null): Promise<PaymentRow[]> {
  return query<PaymentRow>(
    `select ps.id as slip_id, t.id as team_id, t.team_name, cat.name as category_name,
            t.university, t.status as team_status, ps.status, ps.size_bytes, ps.created_at,
            ps.checked_by, ps.checked_at, ps.note, ps.replacements,
            (select count(*)::int from payment_slips other
              where other.sha256 = ps.sha256 and other.id <> ps.id) as reused_by_others
       from payment_slips ps
       join teams t on t.id = ps.team_id
       join categories cat on cat.id = t.category_id
      where ($1::payment_status is null or ps.status = $1)
      order by (ps.status = 'pending') desc, ps.created_at asc, ps.id
      limit 300`,
    [status]
  );
}

export async function countPayments(): Promise<Record<PaymentStatus, number>> {
  const [row] = await query<Record<PaymentStatus, number>>(
    `select count(*) filter (where status = 'pending')::int as pending,
            count(*) filter (where status = 'verified')::int as verified,
            count(*) filter (where status = 'rejected')::int as rejected
       from payment_slips`
  );
  return row ?? { pending: 0, verified: 0, rejected: 0 };
}

/** The stored picture. Call it only after the caller has been checked for the finance role. */
export async function getSlipImage(
  slipId: string
): Promise<{ image: Buffer; mime_type: string; team_id: string } | null> {
  const [row] = await query<{ image: Buffer; mime_type: string; team_id: string }>(
    "select image, mime_type, team_id from payment_slips where id = $1",
    [slipId]
  );
  return row ?? null;
}

export type SetPaymentResult =
  | {
      ok: true;
      teamId: string;
      teamName: string;
      status: PaymentStatus;
      statusChanged: boolean;
      replacements: number;
    }
  | { ok: false; reason: "not_found" };

export async function setPaymentStatus(input: {
  slipId: string;
  status: "verified" | "rejected";
  note: string | null;
  actorEmail: string;
}): Promise<SetPaymentResult> {
  return transaction(async (q): Promise<SetPaymentResult> => {
    const [slip] = await q<{
      id: string;
      team_id: string;
      team_name: string;
      status: PaymentStatus;
      replacements: number;
    }>(
      `select ps.id, ps.team_id, t.team_name, ps.status, ps.replacements
         from payment_slips ps join teams t on t.id = ps.team_id
        where ps.id = $1
          for update of ps`,
      [input.slipId]
    );
    if (!slip) return { ok: false, reason: "not_found" };

    // Deciding again also cancels any replacement link that was already sent.
    await q(
      `update payment_slips
          set status = $2, note = $3, checked_by = $4, checked_at = now(),
              replace_token_hash = null, replace_expires_at = null
        where id = $1`,
      [slip.id, input.status, input.note, input.actorEmail]
    );
    await audit(
      input.actorEmail,
      input.status === "verified" ? "payment.verified" : "payment.rejected",
      "payment_slip",
      slip.id,
      { team_name: slip.team_name, previous_status: slip.status, note: input.note },
      q
    );
    return {
      ok: true,
      teamId: slip.team_id,
      teamName: slip.team_name,
      status: input.status,
      statusChanged: slip.status !== input.status,
      replacements: slip.replacements,
    };
  });
}

/** Records that someone opened a slip. The picture itself is never logged. */
export async function auditSlipView(actorEmail: string, slipId: string, teamId: string): Promise<void> {
  await audit(actorEmail, "payment.view", "payment_slip", slipId, { team_id: teamId });
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");


/**
 * Makes a fresh private link for a rejected slip and returns its secret part. Only
 * the hash is stored. A resent email gets a new link and the old one stops working.
 * Null when the slip is not rejected or its one replacement was already used.
 */
export async function issueReplacementToken(
  teamId: string
): Promise<{ token: string; note: string | null } | null> {
  const token = randomBytes(32).toString("base64url");
  const [row] = await query<{ note: string | null }>(
    `update payment_slips
        set replace_token_hash = $2,
            replace_expires_at = now() + make_interval(days => $3::int)
      where team_id = $1 and status = 'rejected' and replacements < 1
      returning note`,
    [teamId, sha256(token), REPLACEMENT_DAYS]
  );
  return row ? { token, note: row.note } : null;
}

/** The team a valid, unused, unexpired replacement link belongs to. */
export async function findReplaceableSlip(token: string): Promise<{ team_name: string; note: string | null } | null> {
  if (!REPLACEMENT_TOKEN.test(token)) return null;
  const [row] = await query<{ team_name: string; note: string | null }>(
    `select t.team_name, ps.note
       from payment_slips ps join teams t on t.id = ps.team_id
      where ps.replace_token_hash = $1 and ps.replace_expires_at > now()
        and ps.status = 'rejected' and ps.replacements < 1`,
    [sha256(token)]
  );
  return row ?? null;
}

/** Swaps in the new picture, once, and uses up the link. False when the link is not valid. */
export async function replaceSlip(token: string, slip: PaymentSlip): Promise<boolean> {
  if (!REPLACEMENT_TOKEN.test(token)) return false;
  return transaction(async (q) => {
    const [row] = await q<{ id: string; team_id: string }>(
      `select id, team_id from payment_slips
        where replace_token_hash = $1 and replace_expires_at > now()
          and status = 'rejected' and replacements < 1
          for update`,
      [sha256(token)]
    );
    if (!row) return false;
    await q(
      `update payment_slips
          set image = $2, mime_type = $3, size_bytes = $4, sha256 = $5,
              status = 'pending', checked_by = null, checked_at = null, note = null,
              replacements = replacements + 1,
              replace_token_hash = null, replace_expires_at = null
        where id = $1`,
      [row.id, slip.bytes, slip.mimeType, slip.sizeBytes, slip.sha256]
    );
    await audit("team (replacement link)", "payment.replaced", "payment_slip", row.id, { team_id: row.team_id }, q);
    return true;
  });
}

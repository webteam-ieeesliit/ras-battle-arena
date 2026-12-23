-- BA-19: payment verification. Run after 005_payment_slips.sql
-- (Supabase: SQL Editor). Safe on a database that already holds teams and slips.
--
-- Adds the `finance` organizer role, the "payment rejected" email, and what a
-- rejected team needs to upload one replacement slip through a private link.

-- Each value is added on its own and not used in this file, so it works inside the
-- SQL editor's transaction too.
alter type admin_role add value if not exists 'finance';
alter type email_kind add value if not exists 'payment_rejected';

-- One replacement per team. The link is a random value shown only in the email;
-- only its SHA-256 is stored, so reading the table does not reveal a working link.
alter table payment_slips
  add column replacements        int  not null default 0 check (replacements between 0 and 1),
  add column replace_token_hash  text check (replace_token_hash is null or replace_token_hash ~ '^[0-9a-f]{64}$'),
  add column replace_expires_at  timestamptz;

create unique index payment_slips_replace_token_idx
  on payment_slips (replace_token_hash) where replace_token_hash is not null;

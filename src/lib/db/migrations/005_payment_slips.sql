-- BA-18: payment slips for University teams. Run after 004_registration_contacts.sql
-- (Supabase: SQL Editor). Safe on a database that already holds teams.
--
-- The image itself is stored here, in its own table, so it is never fetched by
-- the queries that list teams. Only server code reads it (see the admin payments
-- page, BA-19); row level security with no policies blocks Supabase's public API.

create type payment_status as enum ('pending', 'verified', 'rejected');

create table payment_slips (
  id         uuid primary key default gen_random_uuid(),
  -- One slip per team. A replacement (BA-19) updates this row.
  team_id    uuid not null unique references teams (id) on delete cascade,
  image      bytea not null,
  -- The type is decided from the file's own first bytes, never from its name.
  mime_type  text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes int  not null check (size_bytes between 1 and 4194304),
  -- Lets finance see when the same picture was used for two teams.
  sha256     text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  status     payment_status not null default 'pending',
  checked_by text,
  checked_at timestamptz,
  note       text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_slips_sha256_idx on payment_slips (sha256);
create index payment_slips_status_idx on payment_slips (status);

create trigger payment_slips_updated_at before update on payment_slips
  for each row execute function set_updated_at();

alter table payment_slips enable row level security;
do $$
begin
  -- These roles exist on Supabase, not on a plain local Postgres.
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on payment_slips from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on payment_slips from authenticated;
  end if;
end $$;

-- The retention routine also removes slips of teams it anonymises (the same
-- competitions.retention_until date as every other personal detail).
create or replace function purge_expired_personal_data() returns int language plpgsql as $$
declare
  affected int;
begin
  delete from team_members tm
   using teams t, categories cat, competitions c
   where tm.team_id = t.id and t.category_id = cat.id and cat.competition_id = c.id
     and c.retention_until is not null and c.retention_until <= current_date
     and t.anonymised_at is null;

  delete from payment_slips ps
   using teams t, categories cat, competitions c
   where ps.team_id = t.id and t.category_id = cat.id and cat.competition_id = c.id
     and c.retention_until is not null and c.retention_until <= current_date
     and t.anonymised_at is null;

  with gone as (
    update teams t
       set contact_email = 'removed@invalid.example',
           school_name = null, supervisor_name = null, supervisor_phone = null,
           supervisor_email = null,
           consent_confirmed = null, consent_confirmed_at = null,
           university = null, faculty = null,
           review_note = null, reviewed_by = null,
           anonymised_at = now()
      from categories cat, competitions c
     where t.category_id = cat.id and cat.competition_id = c.id
       and c.retention_until is not null and c.retention_until <= current_date
       and t.anonymised_at is null
    returning t.id
  )
  select count(*) into affected from gone;

  delete from email_log el using teams t
   where el.team_id = t.id and t.anonymised_at is not null;

  return affected;
end $$;

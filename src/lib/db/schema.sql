-- =============================================================================
-- Battle Arena: database schema (Postgres, tested on Supabase's Postgres 15+)
-- SRS section 6 data model, plus what FR-1 to FR-16 need to run.
--
-- Run ONCE on an empty database (Supabase: SQL Editor -> New query -> paste -> Run).
-- Then run seed.sql. Later changes go in new numbered files under migrations/,
-- never by editing this file after it has been applied.
--
-- Security model: the website reaches the database from the SERVER only, using
-- the connection string. Row Level Security is switched on for every table with
-- NO policies, and the public roles are stripped of access, so even if the
-- Supabase Data API is ever enabled, nothing is readable from outside.
-- =============================================================================

-- ---------------------------------------------------------------- enum types --

create type competition_status as enum ('upcoming', 'registration_open', 'in_progress', 'completed'); -- FR-1
create type category_form      as enum ('school', 'university');            -- which registration form a category uses
create type team_status        as enum ('pending', 'approved', 'rejected'); -- FR-7
create type match_status       as enum ('scheduled', 'in_progress', 'completed');
create type result_outcome     as enum ('win', 'forfeit', 'no_contest');
create type sponsor_tier       as enum ('title', 'platinum', 'gold', 'silver', 'bronze'); -- FR-12 ("title" = the top, spotlight tier)
create type admin_role         as enum ('owner', 'admin', 'editor');
create type email_kind         as enum ('registration_received', 'team_approved', 'team_rejected');
create type email_status       as enum ('queued', 'sent', 'failed');

-- ------------------------------------------------------------ shared helpers --

create function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ------------------------------------------------------ competitions (FR-1, FR-14) --

create table competitions (
  id                     uuid primary key default gen_random_uuid(),
  slug                   text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name                   text not null,
  description            text,
  event_date             date not null,
  venue                  text,
  status                 competition_status not null default 'upcoming',
  -- FR-6: the form is open only between these two moments. Null = not open.
  registration_opens_at  timestamptz,
  registration_closes_at timestamptz,
  -- Open items from SRS section 11 (ring diameter, robot size and weight, format)
  -- live here until decided, so no code change is needed.
  details                jsonb not null default '{}'::jsonb,
  -- Personal data of entrants is anonymised after this date (SRS section 6).
  -- Left null until the organizers set the retention period.
  retention_until        date,
  sort_order             int not null default 0,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  constraint competitions_window_order check (
    (registration_opens_at is null and registration_closes_at is null)
    or (registration_opens_at < registration_closes_at)
  )
);

create table categories (
  id             uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions (id) on delete cascade,
  slug           text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null,
  form_type      category_form not null,   -- decides which fields a team must give
  eligibility    text,                     -- shown to entrants
  active         boolean not null default true,
  sort_order     int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (competition_id, slug),
  unique (competition_id, name)
);

-- ------------------------------------------------- registrations (FR-2 to FR-7) --

create table teams (
  id               uuid primary key default gen_random_uuid(),
  category_id      uuid not null references categories (id) on delete restrict,
  team_name        text not null check (char_length(btrim(team_name)) between 2 and 60),
  contact_email    text not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status           team_status not null default 'pending',

  -- School entries (FR-3)
  school_name        text,
  supervisor_name    text,                  -- teacher or guardian
  supervisor_phone   text,
  consent_confirmed  boolean,
  consent_confirmed_at timestamptz,

  -- University entries (FR-4)
  university       text,
  faculty          text,

  -- Review by an organizer (FR-7)
  review_note      text,
  reviewed_by      text,
  reviewed_at      timestamptz,

  anonymised_at    timestamptz,             -- set when personal data has been removed
  created_at       timestamptz not null default now(),   -- "registered at"
  updated_at       timestamptz not null default now(),

  constraint teams_reviewed_when_decided check (status = 'pending' or reviewed_at is not null)
);

-- FR-5: no two live teams share a name inside a category (case and spacing ignored).
-- A rejected team does not hold its name, so it can try again.
create unique index teams_name_unique_per_category
  on teams (category_id, lower(btrim(team_name)))
  where status <> 'rejected';

create index teams_category_status_idx on teams (category_id, status);
create index teams_created_idx on teams (created_at);

create table team_members (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references teams (id) on delete cascade,
  full_name  text not null check (char_length(btrim(full_name)) >= 2),
  age        int check (age between 5 and 100),
  student_id text,                          -- university entries (FR-4)
  created_at timestamptz not null default now()
);
create index team_members_team_idx on team_members (team_id);

-- Which fields each form type must (and must not) carry. Checked on insert and
-- when those fields change; skipped once a team has been anonymised.
create function teams_check_form_fields() returns trigger language plpgsql as $$
declare
  form category_form;
begin
  if new.anonymised_at is not null then
    return new;
  end if;
  select form_type into form from categories where id = new.category_id;
  if form = 'school' then
    if nullif(btrim(new.school_name), '') is null
       or nullif(btrim(new.supervisor_name), '') is null
       or nullif(btrim(new.supervisor_phone), '') is null
       or new.consent_confirmed is null then
      raise exception 'School teams need school name, supervisor name, supervisor phone and consent' using errcode = 'check_violation';
    end if;
    if new.university is not null or new.faculty is not null then
      raise exception 'University fields do not apply to a School team' using errcode = 'check_violation';
    end if;
  else
    if nullif(btrim(new.university), '') is null or nullif(btrim(new.faculty), '') is null then
      raise exception 'University teams need university and faculty' using errcode = 'check_violation';
    end if;
    if new.school_name is not null or new.supervisor_name is not null
       or new.supervisor_phone is not null or new.consent_confirmed is not null then
      raise exception 'School fields do not apply to a University team' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

create trigger teams_form_fields
  before insert or update of category_id, school_name, supervisor_name, supervisor_phone,
    consent_confirmed, university, faculty, anonymised_at
  on teams for each row execute function teams_check_form_fields();

-- FR-6: entries close on the configured deadline, enforced here as well as in the app.
-- An organizer fixing an entry after the deadline can bypass it inside one transaction:
--   begin; set local app.bypass_registration_window = 'on'; ... commit;
create function teams_check_registration_window() returns trigger language plpgsql as $$
declare
  opens  timestamptz;
  closes timestamptz;
begin
  if coalesce(current_setting('app.bypass_registration_window', true), 'off') = 'on' then
    return new;
  end if;
  select c.registration_opens_at, c.registration_closes_at
    into opens, closes
    from categories cat
    join competitions c on c.id = cat.competition_id
   where cat.id = new.category_id;
  if opens is null or closes is null or now() < opens or now() > closes then
    raise exception 'REGISTRATION_CLOSED' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger teams_registration_window
  before insert on teams for each row execute function teams_check_registration_window();

-- Registration emails sent (FR-5), so failures can be retried and nothing is sent twice.
create table email_log (
  id                  uuid primary key default gen_random_uuid(),
  team_id             uuid not null references teams (id) on delete cascade,
  kind                email_kind not null,
  status              email_status not null default 'queued',
  provider_message_id text,
  error               text,
  created_at          timestamptz not null default now(),
  sent_at             timestamptz
);
create index email_log_team_idx on email_log (team_id);

-- ---------------------------------------------------- brackets and results (FR-8, FR-9) --

create table matches (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references categories (id) on delete cascade,
  round        int not null check (round >= 1),
  slot         int not null check (slot >= 1),     -- position within the round
  team_a_id    uuid references teams (id) on delete set null,   -- null until known (bye, or earlier round pending)
  team_b_id    uuid references teams (id) on delete set null,
  status       match_status not null default 'scheduled',
  scheduled_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (category_id, round, slot),
  constraint matches_two_different_teams check (team_a_id is distinct from team_b_id or team_a_id is null)
);
create index matches_category_round_idx on matches (category_id, round);

-- "Matches never mix categories" (SRS section 12): both teams must be approved
-- entries of the match's own category.
create function matches_check_teams() returns trigger language plpgsql as $$
declare
  t uuid;
  ok boolean;
begin
  foreach t in array array[new.team_a_id, new.team_b_id] loop
    continue when t is null;
    select exists (
      select 1 from teams where id = t and category_id = new.category_id and status = 'approved'
    ) into ok;
    if not ok then
      raise exception 'Team % is not an approved team of this match''s category', t using errcode = 'check_violation';
    end if;
  end loop;
  return new;
end $$;

create trigger matches_teams
  before insert or update of category_id, team_a_id, team_b_id
  on matches for each row execute function matches_check_teams();

-- The outcome is kept apart from the match so it stays hidden until published (FR-9).
create table results (
  id             uuid primary key default gen_random_uuid(),
  match_id       uuid not null unique references matches (id) on delete cascade,
  winner_team_id uuid references teams (id) on delete set null,
  outcome        result_outcome not null,
  notes          text,
  published      boolean not null default false,
  published_at   timestamptz,
  entered_by     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint results_winner_matches_outcome check ((outcome = 'no_contest') = (winner_team_id is null)),
  constraint results_published_has_time check (published = (published_at is not null))
);
create index results_published_idx on results (published);

create function results_check_winner() returns trigger language plpgsql as $$
declare
  a uuid;
  b uuid;
begin
  if new.winner_team_id is null then
    return new;
  end if;
  select team_a_id, team_b_id into a, b from matches where id = new.match_id;
  if new.winner_team_id is distinct from a and new.winner_team_id is distinct from b then
    raise exception 'The winner must be one of the two teams in the match' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger results_winner
  before insert or update of match_id, winner_team_id
  on results for each row execute function results_check_winner();

-- What the public bracket page reads: every match, but winners only once published.
create view public_bracket with (security_invoker = true) as
select cat.slug               as category_slug,
       m.round, m.slot, m.status, m.scheduled_at,
       ta.team_name           as team_a,
       tb.team_name           as team_b,
       case when r.published then w.team_name end as winner,
       case when r.published then r.outcome   end as outcome
  from matches m
  join categories cat on cat.id = m.category_id
  left join teams ta on ta.id = m.team_a_id
  left join teams tb on tb.id = m.team_b_id
  left join results r on r.match_id = m.id
  left join teams w on w.id = r.winner_team_id;

-- Leaderboard per category from published results only (FR-8).
create view public_leaderboard with (security_invoker = true) as
select cat.slug as category_slug,
       t.team_name,
       count(*) filter (where r.published)                                   as played,
       count(*) filter (where r.published and r.winner_team_id = t.id)       as wins
  from teams t
  join categories cat on cat.id = t.category_id
  left join matches m on t.id in (m.team_a_id, m.team_b_id)
  left join results r on r.match_id = m.id
 where t.status = 'approved'
 group by cat.slug, t.id, t.team_name;

-- ------------------------------------------- site content, editable without code (FR-10, FR-12, FR-16) --

create table schedule_items (          -- the key-dates timeline
  id             uuid primary key default gen_random_uuid(),
  competition_id uuid references competitions (id) on delete cascade,
  title          text not null,
  description    text,
  occurs_on      date not null,
  sort_order     int not null default 0,
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index schedule_items_date_idx on schedule_items (occurs_on);

create table sponsors (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  tier        sponsor_tier not null,
  logo_path   text,
  website_url text check (website_url is null or website_url ~* '^https?://'),
  active      boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- FR-12: one spotlight (title) sponsor at a time.
create unique index sponsors_one_active_title on sponsors ((true)) where tier = 'title' and active;

create table committee_members (       -- FR-16
  id                      uuid primary key default gen_random_uuid(),
  full_name               text not null,
  role                    text not null,
  photo_path              text,
  photo_consent_recorded  boolean not null default false,
  photo_consent_at        timestamptz,
  active                  boolean not null default true,
  sort_order              int not null default 0,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  -- Privacy (SRS section 8): no photo without recorded consent. Only the
  -- committee's shared email addresses are published, so none is stored here.
  constraint committee_photo_needs_consent check (photo_path is null or photo_consent_recorded)
);

create table pages (                   -- About, Rules text, and similar
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title      text not null,
  body       text not null default '',
  published  boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table news_posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title        text not null,
  summary      text,
  body         text not null default '',
  published_at timestamptz,            -- null = draft
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  updated_by   text
);
create index news_posts_published_idx on news_posts (published_at desc);

create table faq_items (
  id         uuid primary key default gen_random_uuid(),
  question   text not null,
  answer     text not null,
  sort_order int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table site_settings (           -- small named values: rulebook PDF path, contact emails, social links
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- ---------------------------------------------------------- admins and audit --

-- Who may sign in to the admin area. Works with any sign-in method: after a
-- person proves their email, the app checks it is listed here and active.
create table admin_users (
  email      text primary key check (email = lower(email) and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role       admin_role not null default 'editor',
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
-- Suggested meaning: owner = everything and manages admins; admin = registrations,
-- results and content; editor = content only (no registration data).

create table admin_audit_log (
  id          bigint generated always as identity primary key,
  actor_email text not null,
  action      text not null,            -- e.g. 'team.approve', 'result.publish', 'registrations.export'
  entity      text,
  entity_id   text,
  detail      jsonb,
  created_at  timestamptz not null default now()
);
create index admin_audit_created_idx on admin_audit_log (created_at desc);

-- ------------------------------------------------------------ data retention --

-- SRS section 6: personal data of minors is removed after the event plus the
-- period the organizers set. Set competitions.retention_until, then run:
--   select purge_expired_personal_data();
-- It keeps team names, categories and results (the public record) but removes
-- names, ages, student IDs, contact emails, phones and review notes. Schedule it
-- (Supabase: Database -> Cron) or run it by hand once the date has passed.
create function purge_expired_personal_data() returns int language plpgsql as $$
declare
  affected int;
begin
  delete from team_members tm
   using teams t, categories cat, competitions c
   where tm.team_id = t.id and t.category_id = cat.id and cat.competition_id = c.id
     and c.retention_until is not null and c.retention_until <= current_date
     and t.anonymised_at is null;

  with gone as (
    update teams t
       set contact_email = 'removed@invalid.example',
           school_name = null, supervisor_name = null, supervisor_phone = null,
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

-- ------------------------------------------------ updated_at on edited tables --

do $$
declare
  t text;
begin
  foreach t in array array['competitions','categories','teams','matches','results','schedule_items',
                           'sponsors','committee_members','pages','news_posts','faq_items','site_settings']
  loop
    execute format('create trigger %I before update on %I for each row execute function set_updated_at()',
                   t || '_updated_at', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ security --

do $$
declare
  t text;
begin
  -- Locked by default: RLS on, no policies. The server's own connection (the
  -- table owner) is unaffected; anyone else gets nothing.
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;

  -- Supabase's public roles. Skipped on plain Postgres where they do not exist.
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on all tables    in schema public from anon;
    revoke all on all sequences in schema public from anon;
    revoke all on all functions in schema public from anon;
    alter default privileges in schema public revoke all on tables from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on all tables    in schema public from authenticated;
    revoke all on all sequences in schema public from authenticated;
    revoke all on all functions in schema public from authenticated;
    alter default privileges in schema public revoke all on tables from authenticated;
  end if;
end $$;

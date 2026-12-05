-- Battle Arena — initial schema (SRS §4: FR-2 … FR-9)
-- Target: Postgres. Not yet applied; the hosting/DB choice is still open.

create type team_category as enum ('school', 'university');
create type team_status   as enum ('pending', 'approved', 'rejected');

create table teams (
  id              uuid primary key default gen_random_uuid(),
  category        team_category not null,
  team_name       text          not null,
  contact_email   text          not null,
  status          team_status   not null default 'pending',

  -- School entries (FR-3)
  school_name       text,
  supervisor_name   text,
  supervisor_phone  text,
  consent_confirmed boolean,

  -- University entries (FR-4)
  university text,
  faculty    text,

  created_at timestamptz not null default now(),

  -- FR-5: team names are unique inside a category, not across the event.
  constraint teams_name_unique_per_category unique (category, team_name)
);

create table team_members (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references teams (id) on delete cascade,
  full_name  text not null,
  age        int,
  student_id text
);

create table matches (
  id          uuid primary key default gen_random_uuid(),
  category    team_category not null,
  round       int  not null,
  team_a      uuid references teams (id),
  team_b      uuid references teams (id),
  winner      uuid references teams (id),
  -- FR-9: results stay hidden until an admin publishes them.
  published   boolean not null default false,
  scheduled_at timestamptz
);

create table sponsors (
  id        uuid primary key default gen_random_uuid(),
  name      text not null,
  tier      text not null,
  logo_url  text,
  website   text,
  sort_order int not null default 0
);

create table committee_members (
  id         uuid primary key default gen_random_uuid(),
  full_name  text not null,
  role       text not null,
  photo_url  text,
  sort_order int not null default 0
);

create index teams_category_status_idx on teams (category, status);
create index matches_category_round_idx on matches (category, round);

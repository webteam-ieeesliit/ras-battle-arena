-- Admin sign-in with platform credentials, and a small table for rate limiting.
-- Run after schema.sql (Supabase: SQL Editor).

-- Only a salted scrypt hash is stored, never the password.
alter table admin_users
  add column password_hash text,
  add column last_login_at timestamptz;

-- One row per attempt (sign-in, registration). `bucket` is a hash, so no raw
-- IP address or email is kept. Old rows are removed as new ones arrive.
create table rate_limit_hits (
  id         bigint generated always as identity primary key,
  bucket     text not null,
  created_at timestamptz not null default now()
);
create index rate_limit_hits_bucket_idx on rate_limit_hits (bucket, created_at);
alter table rate_limit_hits enable row level security;

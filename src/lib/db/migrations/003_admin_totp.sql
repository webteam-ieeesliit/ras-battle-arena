-- Authenticator-app codes for organizer sign-in.
-- Run after 002_admin_auth.sql (Supabase: SQL Editor).

alter table admin_users
  add column totp_secret    text,
  -- The last code used, so one code cannot be used twice.
  add column totp_last_step bigint;

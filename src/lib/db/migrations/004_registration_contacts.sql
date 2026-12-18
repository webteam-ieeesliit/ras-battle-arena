-- BA-16: contact details the School form now collects, and no faculty for
-- University entries. Run after 003_admin_totp.sql (Supabase: SQL Editor).
-- Safe to run on a database that already holds teams: the new columns are
-- nullable, so existing rows stay valid.

-- Teacher or guardian email, and each member's own phone and email.
alter table teams
  add column supervisor_email text
    check (supervisor_email is null
           or (char_length(supervisor_email) <= 254 and supervisor_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'));

alter table team_members
  add column phone text check (phone is null or char_length(phone) <= 25),
  add column email text
    check (email is null
           or (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'));

-- University teams no longer give a faculty. The column stays so older entries
-- keep what they entered; new ones leave it empty.
create or replace function teams_check_form_fields() returns trigger language plpgsql as $$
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
    if nullif(btrim(new.university), '') is null then
      raise exception 'University teams need a university' using errcode = 'check_violation';
    end if;
    if new.school_name is not null or new.supervisor_name is not null
       or new.supervisor_phone is not null or new.supervisor_email is not null
       or new.consent_confirmed is not null then
      raise exception 'School fields do not apply to a University team' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

-- The retention routine must clear the new teacher email too. Member phones and
-- emails go with the member rows it already deletes.
create or replace function purge_expired_personal_data() returns int language plpgsql as $$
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

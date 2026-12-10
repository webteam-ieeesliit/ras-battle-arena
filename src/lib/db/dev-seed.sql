-- FAKE DATA FOR LOCAL DEVELOPMENT ONLY. Loaded automatically by docker compose.
-- It refuses to run anywhere except the local database.

do $$
begin
  if current_database() <> 'battle_arena' then
    raise exception 'dev-seed.sql is for the local battle_arena database only';
  end if;
end $$;

-- Open registration now, so forms can be tested before the real opening date.
update competitions
   set registration_opens_at = now() - interval '1 day',
       registration_closes_at = now() + interval '180 days'
 where slug = 'mini-battle';

-- Approved and pending teams in both categories.
insert into teams (category_id, team_name, contact_email, status, reviewed_at,
                   school_name, supervisor_name, supervisor_phone, consent_confirmed)
select c.id, v.name, 'school@example.com', v.status::team_status,
       case when v.status = 'pending' then null else now() end,
       'Example College', 'Test Supervisor', '0700000000', true
  from categories c
  cross join (values ('Iron Wolves','approved'), ('Steel Hawks','approved'),
                     ('Copper Foxes','approved'), ('Tin Titans','approved'),
                     ('New Sparks','pending')) as v(name, status)
 where c.slug = 'school';

insert into teams (category_id, team_name, contact_email, status, reviewed_at, university, faculty)
select c.id, v.name, 'uni@example.com', v.status::team_status,
       case when v.status = 'pending' then null else now() end,
       'Example University', 'Computing'
  from categories c
  cross join (values ('Circuit Breakers','approved'), ('Gear Shift','approved'),
                     ('Late Entry','pending')) as v(name, status)
 where c.slug = 'university';

insert into team_members (team_id, full_name, age, student_id)
select id, 'Test Member', case when school_name is null then 21 else 16 end,
       case when school_name is null then 'IT00000000' end
  from teams;

-- A first round in the School category: one published result, one not.
insert into matches (category_id, round, slot, team_a_id, team_b_id)
select c.id, 1, v.slot,
       (select id from teams where team_name = v.a),
       (select id from teams where team_name = v.b)
  from categories c
  cross join (values (1,'Iron Wolves','Steel Hawks'), (2,'Copper Foxes','Tin Titans')) as v(slot, a, b)
 where c.slug = 'school';

insert into results (match_id, winner_team_id, outcome, published, published_at)
select m.id, m.team_a_id, 'win', m.slot = 1, case when m.slot = 1 then now() end
  from matches m;

insert into sponsors (name, tier, website_url) values
  ('Example Title Sponsor', 'title', 'https://example.com'),
  ('Example Gold Sponsor', 'gold', 'https://example.com');

insert into committee_members (full_name, role, sort_order) values
  ('Test Chair', 'Event Chair', 1),
  ('Test Vice', 'Vice-Chair', 2);

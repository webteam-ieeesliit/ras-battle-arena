-- =============================================================================
-- Battle Arena: starting data. Run once, after schema.sql.
-- Mirrors what the landing page shows today (src/lib/content.ts) so the admin
-- panel can take over from that file (FR-10). Contains no personal data: add the
-- committee members through the admin panel once each person has consented.
-- =============================================================================

-- Competitions (FR-1, FR-14). Times are Asia/Colombo (UTC+05:30).
insert into competitions (slug, name, description, event_date, venue, status,
                          registration_opens_at, registration_closes_at, details, sort_order)
values
  ('mini-battle', 'Mini Battle',
   'The first Battle Arena competition: a sumo battle in a circular ring.',
   '2027-02-08', 'SLIIT New Building, 14th Floor', 'upcoming',
   '2026-12-16 00:00:00+05:30', '2027-01-31 23:59:59+05:30',
   '{"format": "Sumo battle in a circular ring", "ring_diameter": null, "robot_size_weight": null}',
   1),
  -- No registration window: the final battle stays a "details coming soon" page
  -- and cannot take entries until the organizers set one (FR-14).
  ('final-battle', 'Final Battle',
   'The headline event. Format and categories to be announced.',
   '2027-05-30', null, 'upcoming',
   null, null,
   '{}',
   2);

-- Categories of the Mini Battle (FR-2 to FR-4). The final battle has none yet.
insert into categories (competition_id, slug, name, form_type, eligibility, sort_order)
select c.id, v.slug, v.name, v.form_type::category_form, v.eligibility, v.sort_order
  from competitions c
  cross join (values
    ('school', 'School', 'school',
     'Open to students aged 13 to 19. Teacher or guardian consent is required for members under 18.', 1),
    ('university', 'University', 'university',
     'Open to enrolled undergraduates. A valid student ID is required at check-in.', 2)
  ) as v(slug, name, form_type, eligibility, sort_order)
 where c.slug = 'mini-battle';

-- Key dates timeline.
insert into schedule_items (competition_id, title, description, occurs_on, sort_order)
select c.id, v.title, v.description, v.occurs_on::date, v.sort_order
  from competitions c
  join (values
    ('mini-battle',  'Registration Open',  'Lock in your team for the School or University category. Places are limited.', '2026-12-16', 1),
    ('mini-battle',  'Registration Close', 'Final call. Brackets are drawn from the approved teams the moment entries close.', '2027-01-31', 2),
    ('mini-battle',  'Mini Battle',        'Sumo combat in a circular ring at SLIIT New Building, 14th Floor.', '2027-02-08', 3),
    ('final-battle', 'Final Battle',       'The headline event. Format and categories to be announced.', '2027-05-30', 4)
  ) as v(slug, title, description, occurs_on, sort_order) on v.slug = c.slug;

-- Public contact details (FR-15). Only the committee's shared addresses.
insert into site_settings (key, value) values
  ('contact_emails', '["ieeerasbattlearenafinance@gmail.com", "ieeerassliit@gmail.com"]'),
  ('social_links', '{
      "instagram": "https://www.instagram.com/ieeeras_sliit",
      "facebook": "https://www.facebook.com/people/IEEE-RAS-Student-Branch-Chapter-of-SLIIT/61550336176884/",
      "linkedin": "https://www.linkedin.com/company/ieee-robotics-and-automation-society-of-sliit"
   }'),
  ('rulebook_pdf_path', 'null');   -- FR-11: set once the organizers supply the rulebook

-- Pages the SRS lists, ready for content (FR-10). Bodies are filled in the admin panel.
insert into pages (slug, title, body, published) values
  ('about', 'About', '', false),
  ('rules', 'Rules', '', false);

-- FIRST ADMIN: replace the address below with the real organizer email, then run
-- this block. Add the others later from the admin panel.
-- insert into admin_users (email, role) values ('organizer@example.com', 'owner');

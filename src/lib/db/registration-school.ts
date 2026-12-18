import type { z } from "zod";
import type { schoolEntry } from "@/app/register/fields";
import { query, transaction } from "./client";

type RegistrationWindow = {
  opensAt: Date;
  closesAt: Date;
  status: "upcoming" | "open" | "closed";
};

export async function getRegistrationWindow(
  category: "school" | "university"
): Promise<RegistrationWindow | null> {
  const [window] = await query<RegistrationWindow>(
    `select c.registration_opens_at as "opensAt", c.registration_closes_at as "closesAt",
       case
         when now() < c.registration_opens_at then 'upcoming'
         when now() > c.registration_closes_at then 'closed'
         else 'open'
       end as status
       from competitions c join categories cat on cat.competition_id = c.id
      where c.slug = 'mini-battle' and cat.slug = $1 and cat.form_type::text = $1
        and cat.active and c.registration_opens_at < c.registration_closes_at`,
    [category]
  );
  return window ?? null;
}

export function getSchoolRegistrationWindow() {
  return getRegistrationWindow("school");
}

export async function saveSchoolTeam(entry: z.infer<typeof schoolEntry>): Promise<string | null> {
  return transaction(async (q) => {
    // The unique index handles concurrent inserts of normalized names. Also
    // recognize names saved with repeated spaces before normalization existed.
    const [existing] = await q(
      `select 1
         from teams t
         join categories cat on cat.id = t.category_id
         join competitions c on c.id = cat.competition_id
        where c.slug = 'mini-battle' and cat.slug = 'school'
          and t.status <> 'rejected'
          and lower(btrim(regexp_replace(t.team_name, '[[:space:]]+', ' ', 'g'))) = lower($1)
        limit 1`,
      [entry.teamName]
    );
    if (existing) return null;

    const [team] = await q<{ id: string }>(
      `insert into teams (
         category_id, team_name, contact_email, school_name, supervisor_name, supervisor_phone,
         supervisor_email, consent_confirmed, consent_confirmed_at
       )
       select cat.id, $1, $2, $3, $4, $5, $6, $7::boolean, case when $7::boolean then now() end
         from categories cat join competitions c on c.id = cat.competition_id
        where c.slug = 'mini-battle' and cat.slug = 'school' and cat.form_type = 'school' and cat.active
       returning id`,
      [
        entry.teamName, entry.contactEmail, entry.schoolName, entry.supervisorName,
        entry.supervisorPhone, entry.supervisorEmail, entry.consentConfirmed,
      ]
    );
    if (!team) throw new Error("REGISTRATION_CLOSED");

    // Members are listed by created_at, so stepping it keeps the team leader first.
    await q(
      `insert into team_members (team_id, full_name, phone, email, age, created_at)
       select $1, member.name, member.phone, member.email, member.age,
              now() + member.position * interval '1 microsecond'
         from rows from (jsonb_to_recordset($2::jsonb) as (name text, phone text, email text, age int))
              with ordinality as member(name, phone, email, age, position)`,
      [team.id, JSON.stringify(entry.members)]
    );
    return team.id;
  });
}

import type { z } from "zod";
import type { universityTeamEntry } from "@/app/register/university/validation";
import { transaction } from "./client";

export async function saveUniversityTeam(entry: z.infer<typeof universityTeamEntry>): Promise<string | null> {
  return transaction(async (q) => {
    // The unique index handles concurrent inserts of normalized names.
    // Check legacy names too, which may still contain repeated spaces.
    const [existing] = await q(
      `select 1
         from teams t
         join categories cat on cat.id = t.category_id
         join competitions c on c.id = cat.competition_id
        where c.slug = 'mini-battle' and cat.slug = 'university'
          and t.status <> 'rejected'
          and lower(btrim(regexp_replace(t.team_name, '[[:space:]]+', ' ', 'g'))) = lower($1)
        limit 1`,
      [entry.teamName]
    );
    if (existing) return null;

    const [team] = await q<{ id: string }>(
      `insert into teams (category_id, team_name, contact_email, university, faculty)
       select cat.id, $1, $2, $3, $4
         from categories cat join competitions c on c.id = cat.competition_id
        where c.slug = 'mini-battle' and cat.slug = 'university' and cat.form_type = 'university' and cat.active
       returning id`,
      [entry.teamName, entry.contactEmail, entry.university, entry.faculty]
    );
    if (!team) throw new Error("REGISTRATION_CLOSED");

    // Members are listed by created_at, so stepping it keeps the team leader first.
    await q(
      `insert into team_members (team_id, full_name, student_id, created_at)
       select $1, member.name, member."studentId", now() + member.position * interval '1 microsecond'
         from rows from (jsonb_to_recordset($2::jsonb) as (name text, "studentId" text))
              with ordinality as member(name, "studentId", position)`,
      [team.id, JSON.stringify(entry.members)]
    );
    return team.id;
  });
}

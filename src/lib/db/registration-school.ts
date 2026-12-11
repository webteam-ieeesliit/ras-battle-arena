import type { z } from "zod";
import type { schoolEntry } from "@/app/register/fields";
import { transaction } from "./client";

export async function saveSchoolTeam(entry: z.infer<typeof schoolEntry>): Promise<string> {
  return transaction(async (q) => {
    const [team] = await q<{ id: string }>(
      `insert into teams (
         category_id, team_name, contact_email, school_name, supervisor_name, supervisor_phone,
         consent_confirmed, consent_confirmed_at
       )
       select cat.id, $1, $2, $3, $4, $5, $6::boolean, case when $6::boolean then now() end
         from categories cat join competitions c on c.id = cat.competition_id
        where c.slug = 'mini-battle' and cat.slug = 'school' and cat.form_type = 'school' and cat.active
       returning id`,
      [entry.teamName, entry.contactEmail, entry.schoolName, entry.supervisorName, entry.supervisorPhone, entry.consentConfirmed]
    );
    if (!team) throw new Error("REGISTRATION_CLOSED");

    await q(
      `insert into team_members (team_id, full_name, age)
       select $1, member.name, member.age
         from jsonb_to_recordset($2::jsonb) as member(name text, age int)`,
      [team.id, JSON.stringify(entry.members)]
    );
    return team.id;
  });
}

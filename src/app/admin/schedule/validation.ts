import { z } from "zod";

export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 500;

export const itemIdSchema = z.uuid("Invalid item.");

export const scheduleItemSchema = z.object({
  competitionId: z.union([z.uuid(), z.literal("")], "Choose a competition.").transform((v) => v || null),
  title: z.string().trim().min(1, "Enter a title.").max(TITLE_MAX, `Use ${TITLE_MAX} characters or fewer.`),
  description: z
    .string()
    .trim()
    .max(DESCRIPTION_MAX, `Use ${DESCRIPTION_MAX} characters or fewer.`)
    .transform((v) => v || null),
  occursOn: z.iso.date("Enter a valid date."),
});

export const itemActionSchema = z.object({
  id: itemIdSchema,
  intent: z.enum(["up", "down", "show", "hide", "delete"]),
});

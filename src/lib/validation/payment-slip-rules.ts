/**
 * The slip limits and messages, kept free of server-only imports so the form
 * can show the same rules the server enforces (BA-18).
 */

/**
 * Vercel refuses request bodies over about 4.5 MB, and the form's other fields
 * share that body, so the picture is capped a little below it.
 */
export const MAX_SLIP_BYTES = 4 * 1024 * 1024;

export const SLIP_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type SlipType = (typeof SLIP_TYPES)[number];

export const SLIP_MESSAGES = {
  missing: "Upload a photo of your payment slip.",
  empty: "That file is empty. Choose your payment slip photo again.",
  tooLarge: "The photo is too large. Use a photo under 4 MB.",
  wrongType: "Upload a JPEG, PNG or WebP photo of the slip.",
} as const;

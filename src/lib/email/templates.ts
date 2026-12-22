/** The three team emails. Only the team name and category are personal to the team. */
import { EVENT } from "../content";
import type { TeamEmail } from "./notify";

type TemplateData = {
  teamName: string;
  category: string;
  siteUrl?: string;
  /** payment_rejected only: what finance wrote, and the team's private upload link. */
  paymentNote?: string | null;
  replaceUrl?: string;
};

const COPY: Record<TeamEmail, { subject: string; heading: string; message: (team: string) => string }> = {
  registration_received: {
    subject: "We received your Battle Arena registration",
    heading: "Registration received",
    message: (team) => `We received the registration for ${team}. An organizer will review it and we will email you the result.`,
  },
  team_approved: {
    subject: "Your Battle Arena team is approved",
    heading: "Team approved",
    message: (team) => `${team} is approved to compete. See you in the arena.`,
  },
  team_rejected: {
    subject: "Your Battle Arena registration was not approved",
    heading: "Registration not approved",
    message: (team) => `The registration for ${team} was not approved. Write to the organizers if you think this is a mistake.`,
  },
  payment_rejected: {
    subject: "Please upload your Battle Arena payment slip again",
    heading: "Payment slip needs attention",
    message: (team) =>
      `We could not verify the payment slip for ${team}. You can upload one new photo of the slip using the private link below. Do not share the link.`,
  },
};

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Only a web address may be linked from an email. */
function safeLink(url: string | undefined): string | null {
  return url && /^https?:\/\/[^\s"'<>]+$/.test(url) ? url : null;
}

export function buildEmail(kind: TeamEmail, { teamName, category, siteUrl, paymentNote, replaceUrl }: TemplateData) {
  const { subject, heading, message } = COPY[kind];
  const link = safeLink(siteUrl);
  const uploadLink = kind === "payment_rejected" ? safeLink(replaceUrl) : null;
  const reason = kind === "payment_rejected" && paymentNote ? paymentNote : null;
  const contact = EVENT.emails.join(" or ");
  const text = [
    heading,
    message(teamName),
    ...(reason ? [`Reason: ${reason}`] : []),
    ...(uploadLink ? [`Upload a new slip (private link, valid for 14 days): ${uploadLink}`] : []),
    `Category: ${category}`,
    `Venue: ${EVENT.venue}`,
    ...(link ? [`Website: ${link}`] : []),
    `Questions? Write to ${contact}.`,
  ].join("\n\n");

  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,sans-serif;color:#14161c">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:4px solid #ff6b1a;border-radius:8px;padding:24px">
<p style="margin:0 0 8px;font-size:12px;letter-spacing:2px;color:#2b2f3a">BATTLE ARENA</p>
<h1 style="margin:0 0 16px;font-size:22px">${escapeHtml(heading)}</h1>
<p style="margin:0 0 16px;line-height:1.5">${escapeHtml(message(teamName))}</p>
${reason ? `<p style="margin:0 0 16px;line-height:1.5"><strong>Reason:</strong> ${escapeHtml(reason)}</p>\n` : ""}${uploadLink ? `<p style="margin:0 0 16px"><a href="${escapeHtml(uploadLink)}" style="color:#00629b">Upload a new payment slip</a> (private link, valid for 14 days)</p>\n` : ""}<p style="margin:0 0 4px">Category: ${escapeHtml(category)}</p>
<p style="margin:0 0 16px">Venue: ${escapeHtml(EVENT.venue)}</p>
${link ? `<p style="margin:0 0 16px"><a href="${escapeHtml(link)}" style="color:#00629b">Battle Arena website</a></p>\n` : ""}<p style="margin:0;font-size:13px;color:#555">Questions? Write to ${escapeHtml(contact)}.</p>
</div>
</body></html>`;

  return { subject, html, text };
}

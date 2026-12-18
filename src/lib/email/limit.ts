/**
 * Hourly cap on emails the site sends. Registrations are low volume, so a burst far above
 * this means a bug or someone abusing the sender. Reaching it stops sending until the hour
 * passes (or an admin raises EMAIL_HOURLY_LIMIT). Pure, so it is safe to import anywhere.
 */
export const DEFAULT_HOURLY_LIMIT = 40;

export function hourlyLimit(raw = process.env.EMAIL_HOURLY_LIMIT): number {
  const value = Number(raw);
  return Number.isInteger(value) && value >= 1 && value <= 500 ? value : DEFAULT_HOURLY_LIMIT;
}

export const LIMIT_REASON = (limit: number) =>
  `Sending paused: ${limit} emails were already sent in the last hour. Try again later, and check the Gmail Sent folder if this was unexpected.`;

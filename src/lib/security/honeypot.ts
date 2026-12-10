/** Name of the hidden form field that people never fill in but bots do. */
export const HONEYPOT_FIELD = "company_website";

export function isBot(form: FormData): boolean {
  return String(form.get(HONEYPOT_FIELD) ?? "") !== "";
}

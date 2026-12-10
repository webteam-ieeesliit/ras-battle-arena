# Implementation rules

Every pull request must meet these. For setup and workflow, see the
**[contributing guide](CONTRIBUTING.md)**.

**Auto** means the pipeline checks it. **Review** means the lead checks it.

## Security

| # | Rule | Checked by | OWASP Top 10 (2021) |
| --- | --- | --- | --- |
| R1 | **Access control.** Admin pages start with `requireAdminPage(role)`; admin actions and routes start with `requireAdmin(role)`. Use the lowest role that fits. | Auto, Review | A01 |
| R2 | **No SQL injection.** Write SQL as a fixed string inside the call and pass every value as `$1`, `$2`. Never join or interpolate strings. For optional filters use `($1::text is null or status = $1)`. | Auto | A03 |
| R3 | **Server-side validation.** Validate all input on the server with zod, with a maximum length on every string and list. Browser checks are not enough. | Auto, Review | A03, A04 |
| R4 | **Rate limits and spam.** Every public action calls `allowAttempt(...)`. Every public form also uses `<Honeypot />` and `isBot(form)`. | Auto, Review | A04, A07 |
| R5 | **No secrets in code.** Keys, passwords and connection strings come from environment variables. Use `NEXT_PUBLIC_` only for values anyone may read. | Auto | A02, A05 |
| R6 | **Safe output.** No `dangerouslySetInnerHTML` or `eval`. Accept only `https:` links. Escape CSV cells that start with `= + - @`. | Auto, Review | A03 |
| R7 | **Packages.** Ask the lead before adding one. | Auto, Review | A06, A08 |

## Data and privacy

| # | Rule | Checked by | OWASP Top 10 (2021) |
| --- | --- | --- | --- |
| R8 | **No data in code.** Names, contacts, dates and other editable content come from the database. | Review | A04 |
| R9 | **Minimum personal data.** Collect and show only what the task needs. Never show private contact details of members, minors or committee members. | Review | A01, A04 |
| R10 | **Quiet errors.** Visitors see a short message, never a stack trace or database error. Never log passwords or personal data. | Review | A05, A09 |
| R11 | **Audit.** Every admin change or export calls `audit(...)`. | Review | A09 |

## Requirements

**R12.** Meet the requirements and the "Done when" list in your issue, plus all of these:

| Area | What to do |
| --- | --- |
| Performance | Pages load in under 3 s on a mobile connection. Use `next/image` and avoid new client-side libraries. |
| Availability | A failed email or missing optional setting must not break registration or results. |
| Security | Follow R1 to R7. |
| Privacy | Require consent for under-18s and for committee photos. |
| Usability | A team can register in under 5 minutes on a phone. |
| Accessibility | Readable contrast and text size, labels on inputs, alt text, keyboard access. |
| Compatibility | Current Chrome, Safari and Firefox, on phone and desktop. |
| Maintainability | Organizers can change content and results without a developer. |

## About the automatic checks

They are `tests/rules.test.ts` (run by `npm test`), CodeQL, dependency review and the secret
scan. They catch common mistakes, not all of them, so a green result does not replace
following the rules.

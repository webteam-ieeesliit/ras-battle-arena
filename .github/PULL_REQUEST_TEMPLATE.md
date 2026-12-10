<!-- Title: [BA-04] Team approval queue   (or fix: / chore: / docs: ...) -->

Closes #

## What changed

<!-- Two or three sentences. -->

## Backend

<!-- Queries, server actions, SQL. Write "none" if none. -->

## Frontend

<!-- Screens and components. Add a phone and a desktop screenshot. -->

## How to check it

<!-- Steps a reviewer can follow locally. -->

## Checklist

- [ ] Only files listed in the task were changed (otherwise explain why)
- [ ] I followed `IMPLEMENTATION_RULES.md`
- [ ] Every server action and route checks `requireAdmin(...)`, or is a public form with `isBot` and `allowAttempt`
- [ ] Input is validated on the server with length limits; SQL uses parameters only
- [ ] The task's SRS requirements and the non-functional ones are met
- [ ] `npm run lint`, `npm run typecheck`, `npm test` pass
- [ ] Tried on the local database, at phone width
- [ ] No secrets, real registrations or personal data in the code, tests or screenshots

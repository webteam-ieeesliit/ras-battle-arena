# Contributing guide

Follow this guide together with the **[implementation rules](IMPLEMENTATION_RULES.md)**.
Every pull request is checked against both.

1. [Set up your computer](#1-set-up-your-computer)
2. [Take a task](#2-take-a-task)
3. [Build it](#3-build-it)
4. [Check your work](#4-check-your-work)
5. [Open a pull request](#5-open-a-pull-request)

## 1. Set up your computer

You need Node 22 or newer and Docker Desktop (running).

```bash
npm ci
cp .env.example .env.local
```

Open `.env.local` and set `ADMIN_SESSION_SECRET` (the comment above it shows how to make
one). Then:

```bash
npm run db:up                                    # local database with test data
npm run admin:create -- you@example.com owner    # your local admin account
npm run dev                                      # http://localhost:3000
```

Sign in at <http://localhost:3000/admin/login> and leave the code field empty.

After pulling changes: run `npm ci` if `package-lock.json` changed, and `npm run db:reset`
if SQL files changed. `db:reset` erases your local database, so create your account again.

## 2. Take a task

1. Pick an issue on the project board, assign it to yourself and move it to **In Progress**.
2. Check that the tasks listed under **Start after** are merged.
3. Create a branch from an up-to-date `main`:

   ```bash
   git switch main
   git pull
   git switch -c task/ba-04-team-queue
   ```

## 3. Build it

Each task includes both the backend and the frontend.

| Part | Where it goes |
| --- | --- |
| Database queries | `src/lib/db/<area>.ts`, using `query` or `transaction` |
| Server actions | `actions.ts` next to your page |
| Screens | your page folder, with inputs from `@/components/ui/form` |
| Tests | `tests/<area>.test.ts` |

- Follow the **[implementation rules](IMPLEMENTATION_RULES.md)**.
- Change only the files your issue lists. For anything shared (a package, a database
  change, a layout), ask the lead first. It goes in a separate pull request.
- A database change is a new file in `src/lib/db/migrations/`. Never edit an existing one.
- Pages that read the database need `export const dynamic = "force-dynamic"`.

## 4. Check your work

All of these must pass:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Then try your feature in the browser, at phone width and desktop width.

## 5. Open a pull request

1. Title it with the task number, for example `[BA-04] Team approval queue`.
2. Write `Closes #<issue number>` in the description and fill in the template.
3. Move the card to **In Review**.
4. Wait for all checks to pass and for the lead to approve.
5. **Squash and merge**. Merging to `main` publishes the live website.

This repository is public. Never commit `.env` files, passwords, keys, real registrations
or personal data. If you commit one by mistake, tell the lead immediately.

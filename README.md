# Battle Arena — Website

The public site for **Battle Arena**, the robot-combat series run by the IEEE RAS Student
Branch Chapter at SLIIT. Tagline: *Build. Test. Battle.*

Right now the repository ships the **pre-launch landing page**: one animated scroll that
carries the event pitch, countdown, key dates, category eligibility, sponsor tiers,
organizing committee and the registration call to action. The routes for the full
multi-page site (registration, admin, brackets) are scaffolded but not yet implemented.

## Contributing

Read these before you start:

- **[Contributing guide](CONTRIBUTING.md)**: setup, taking a task and opening a pull request
- **[Implementation rules](IMPLEMENTATION_RULES.md)**: security, privacy and quality rules
  every pull request must meet

## Stack

- **Next.js 15** (App Router) + React 19 + TypeScript
- **Tailwind CSS** for layout, with the Arena Fire tokens in `src/styles/tokens.css`
- **GSAP + ScrollTrigger** for every animation, via the `useGSAP` hook

## Running it

For the website alone. Admin and database work needs the full setup in the
[contributing guide](CONTRIBUTING.md#1-set-up-your-computer).

```bash
npm ci
npm run dev          # http://localhost:3000
```

Other scripts:

```bash
npm run build        # production build
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm test             # vitest
```

Copy `.env.example` to `.env.local` before working on anything that touches the database
or email. No secrets belong in the repository.

## Layout

```
public/assets/logos/    site and partner logos
public/assets/images/   bots/ renders, timeline/ date photos, backgrounds/
src/app/                routes: landing page, register, admin, bracket
src/components/layout/  Nav and Footer
src/components/sections/ one component per landing-page section, plus their helpers
src/components/ui/      reusable effects and controls (buttons, counter, borders)
src/lib/                content data, GSAP setup, validation, db/auth/email stubs
src/styles/             design tokens
tests/                  vitest
```

### Reference material

Design references (`design-reference/`) and planning documents (`docs/`) are kept locally
and git-ignored. Ask a maintainer for a copy. Nothing in the site imports from them.

## Before launch

Search the codebase for `TODO` — the placeholders are all marked. The main ones:

- Committee names and photos (`src/lib/content.ts`, `public/assets/committee/`)
- Real sponsor logos in place of the tier and marquee placeholder slots
- The live registration form, and a real link behind every **Register** button
- Social media links in `src/components/layout/Footer.tsx`
- GitHub handles in `.github/CODEOWNERS`
- `public/rulebook.pdf`, once the organizers supply it (FR-11)

# SVMS release verification

This report covers the release consolidation on top of segueit/SVMS main at `a2c56fc` and SVMS-Personal main at `3455869`. The browser checks run against local services and fixtures. Vercel production configuration and live lead delivery require separate verification.

## Release inventory

| Area | Status |
| --- | --- |
| Admin access | Main already includes the `ENABLE_ADMIN_PANEL` gate, protected sessions and role checks, responsive sign-in and workspace, and removal of the Admin alias. |
| Admin workspace | Main already includes Docker-local support, shared drafts, publish and restore, lead persistence, session and revision recovery, filename sanitization, Heading Undo, and accessible canvas inputs. |
| Public site | Main already includes the V1 and V2 screenshot galleries, reserved preview space, lazy-loaded skeletons, refreshed CBTC copy and legal pages, and WCAG contrast and table focus fixes. |
| Agent Relay | The release carries forward the explicit narrow grid track and option-by-option layout regression from the personal repo. |
| Demo requests | The release adds accessible validation before verification, Turnstile load and retry states, a missing-configuration email fallback, and the Cloudflare connection CSP allowance. Browser tests cover both lead forms using a request fixture. |
| QA | The release supplies axe checks, visual layout checks for gallery geometry, deterministic input fuzz checks, and the existing security and Admin HTTP regressions under one command. |

## Verification commands

- `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, and `pnpm test`
- `pnpm run test:security` after building
- `pnpm run test:fuzz`
- `pnpm run test:a11y` and `pnpm run test:visual`
- `pnpm exec playwright test tests/browser/demo-booking.spec.mjs`

Set `SVMS_PLAYWRIGHT_BASE_URL` to target an already-running local app. For authenticated Builder scans, set `SVMS_ADMIN_TEST_ORIGIN` to the Docker-local Admin server and provide the local publisher credentials via environment variables. The public axe checks run without Admin credentials. To test the successful Turnstile branch, use a local build with `NEXT_PUBLIC_TURNSTILE_SITE_KEY` set to a fixture value, then run the browser test with that same variable set.

## Local verification results

Typecheck, lint, and the production build passed. The release checks passed 67 unit tests, two seeded fuzz tests, 21 targeted security tests plus the production-mode HTTP fixture, 28 Chromium axe scans with zero WCAG 2.1 AA violations, and eight visual layout checks across 375, 768, 1280, and 1440px.

## Release boundaries

The older AntiGravity checkout and its original screenshot baselines remain available. Those snapshots were captured against the retired browser-local Admin and an earlier page layout and were excluded from this release. No PostgreSQL draft branch, local environment file, caches, or scratch files are part of the patch.

Vercel production branch tracking must be checked in the Vercel project. SVMS-Personal has automatic deployments from `main` disabled in its repository configuration. When deploying the release, verify the public Turnstile key is present at build time, the matching secret is server-side, and the deployment hostname is allowed by Cloudflare. Confirm a submission reaches the configured delivery provider before signing off live lead delivery.

# Campus Market — PR and Verification Summary

## What shipped

Campus Market is a mobile-first second-hand marketplace prototype built with Next.js App Router, TypeScript, and Vitest. It supports the SPEC's 12 invented listings, demo sign-in, browse and item detail, 15-minute holds, countdowns, confirmation, seller Sold/edit/remove actions, and privacy-aware contact projection. The in-memory and Redis implementations share a Store interface; Redis credentials are read only on the server.

## Slice-by-slice summary

| Branch | Scope shipped | AI-generated work and review/adjustments |
|---|---|---|
| `slice/01-walking-skeleton` | App Router and TypeScript skeleton, health route, Store contract, seeded in-memory/Redis stores, initial tests, and security headers. | AI generated the scaffold and tests. Review and dependency-audit evidence changed the initial Next.js and Vitest versions; the unsupported JSX transform setting was replaced with the Vite React plugin. See Branch 1 entries in `REJECT_LOG.md`. |
| `slice/02-browse-and-sign-in` | Browse projection for 12 items, demo-user sign-in and server-side sessions, read endpoints, and mobile-first screens. | AI generated the feature and route tests. Review removed the unavailable `server-only` import from the shared factory while keeping it server-side by usage, and removed generated Next.js agent rules to preserve the supplied project guidance. |
| `slice/03-holds-and-races` | Fifteen-minute holds, server expiry values, idempotent retry, computed Held status, hold API, and item detail countdown. | AI generated the rules, storage operations, UI, and race tests. Review and behavior checks resulted in a globally shared in-memory store for server entry points, persisted hold expiry for retry stability, and a Lua-backed Redis operation using atomic `SET ... NX EX 900`. |
| `slice/04-confirm-sold-edit-remove` | Buyer confirmation, seller Sold/edit/remove actions, permission/error rules, and contract coverage. | AI generated the rules, handlers, UI, and tests. Review corrected missing-hold classification (`NOT_HOLDER` versus `HOLD_EXPIRED`) and separated the Sold conflict response from permission denial. |
| `slice/05-polish-accessibility-and-security` | Shared Requirements 1–12 contract suite for memory and Redis, security/error/input assertions, skip links, visible focus, countdown accessibility, responsive polish, and raw title-length validation. | AI generated tests and changes. Review retained server-side raw-length validation rather than trusting browser `maxLength`, and changed the countdown from a per-second live announcement to a semantic timer to avoid repeated interruption. |

Across slices, the human review workflow was spec-first and branch-by-branch: review the diff, run tests/checks, and record changed or declined suggestions in `docs/REJECT_LOG.md`. AI produced implementation and test drafts; the human reviewed their behavior and the resulting diffs before approving each next slice.

## Final verification

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Passed. |
| `npx vitest run` | Passed: **68 passed, 19 skipped**. Redis-backed tests were skipped because no live Redis credentials were configured. |
| `npm run build` | Passed; Next.js compiled, type-checked, and generated the app routes. |
| `git diff --check` | Passed with no whitespace errors. |
| Local browser at 320px | Passed: browse page loaded; document/body width was 305px for a 320px viewport, with no horizontal overflow. |
| Local browser at 375px | Passed: browse page loaded; document/body width was 360px for a 375px viewport, with no horizontal overflow. |
| Local security/accessibility checks | Required CSP, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY` are asserted; focus-visible styling, skip links, text escaping, and absence of Redis secrets from client components are covered by tests. |

## Not checked

- Live Redis behavior with deployment credentials; Redis contract tests are present but skipped when credentials are absent.
- Live Vercel deployment or its response headers.
- Physical phone browser, touch, or assistive-technology behavior.
- Production marketplace use: all accounts, names, phone values, and listings are invented demo data.

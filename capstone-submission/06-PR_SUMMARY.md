# Campus Market — PR and Verification Summary

## What shipped

Campus Market is a mobile-first second-hand marketplace prototype built with Next.js App Router, TypeScript, and Vitest. It supports the SPEC's 12 invented listings, demo sign-in, browse and item detail, 15-minute holds, buyer hold cancellation, countdowns, a simulated ₦10,000 demo wallet, seller Sold/edit/remove actions, and privacy-aware contact projection. A successful wallet purchase atomically debits the demo balance and marks the item Sold; online payment and real top-ups are explicitly unavailable. The in-memory and Redis implementations share a Store interface; Redis credentials are read only on the server.

## Slice-by-slice summary

| Branch | Scope shipped | AI-generated work and review/adjustments |
|---|---|---|
| `slice/01-walking-skeleton` | App Router and TypeScript skeleton, health route, Store contract, seeded in-memory/Redis stores, initial tests, and security headers. | AI generated the scaffold and tests. Review and dependency-audit evidence changed the initial Next.js and Vitest versions; the unsupported JSX transform setting was replaced with the Vite React plugin. See Branch 1 entries in `REJECT_LOG.md`. |
| `slice/02-browse-and-sign-in` | Browse projection for 12 items, demo-user sign-in and server-side sessions, read endpoints, and mobile-first screens. | AI generated the feature and route tests. Review removed the unavailable `server-only` import from the shared factory while keeping it server-side by usage, and removed generated Next.js agent rules to preserve the supplied project guidance. |
| `slice/03-holds-and-races` | Fifteen-minute holds, server expiry values, idempotent retry, computed Held status, hold API, and item detail countdown. | AI generated the rules, storage operations, UI, and race tests. Review and behavior checks resulted in a globally shared in-memory store for server entry points, persisted hold expiry for retry stability, and a Lua-backed Redis operation using atomic `SET ... NX EX 900`. |
| `slice/04-confirm-sold-edit-remove` | Buyer confirmation, seller Sold/edit/remove actions, permission/error rules, and contract coverage. | AI generated the rules, handlers, UI, and tests. Review corrected missing-hold classification (`NOT_HOLDER` versus `HOLD_EXPIRED`) and separated the Sold conflict response from permission denial. |
| `slice/05-polish-accessibility-and-security` | Shared Requirements 1–12 contract suite for memory and Redis, security/error/input assertions, skip links, visible focus, countdown accessibility, responsive polish, and raw title-length validation. | AI generated tests and changes. Review retained server-side raw-length validation rather than trusting browser `maxLength`, and changed the countdown from a per-second live announcement to a semantic timer to avoid repeated interruption. |
| `feature/hold-cancellation-marketplace-refresh` | Holder-authorized atomic cancellation, responsive marketplace refresh, payment choice, fictional ₦10,000 wallet debit, atomic Sold transition, insufficient-funds and online-unavailable feedback, and Out of stock display. | AI generated test-first contracts, routes, Store changes, and UI. Review preserved the eight allowed error codes and canonical `Listed` status, required a Redis Lua transaction for wallet debit plus item sale, and kept real payment/top-up integrations out of scope. |
| `feature/demo-wallet-purchase` | Payment choice after purchase confirmation, fictional ₦10,000 wallet debit, atomic Sold transition, insufficient-funds and online-unavailable feedback, and Out of stock display. | AI generated the test-first shared contract, route/store changes, and UI. Review requires one Redis Lua transaction for wallet debit and item sale; no real payment provider or top-up is claimed. |

Across slices, the human review workflow was spec-first and branch-by-branch: review the diff, run tests/checks, and record changed or declined suggestions in `docs/REJECT_LOG.md`. AI produced implementation and test drafts; the human reviewed their behavior and the resulting diffs before approving each next slice.

The follow-up cancellation tests were run before implementation and initially failed: **7 failed, 3 skipped** (the Redis tests were skipped without credentials). Failures exposed the missing Store release method, `DELETE` route, and Cancel Hold UI. Purchase-flow tests were also added before implementation to verify wallet debit, no overdraft under concurrent purchases, insufficient funds, and payment UI states.

## Final verification

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Passed. |
| `npx vitest run` | Passed: **92 passed, 25 skipped (117 total)** across 25 files, re-run on 1 December 2026. Redis-backed tests were skipped because no live Redis credentials were configured. |
| `npm run build` | Passed; Next.js compiled, type-checked, and generated the app routes. |
| `git diff --check` | Passed with no whitespace errors. |
| Local browser at 320px | Passed: browse page width 305px and item detail width 320px for a 320px viewport, with no horizontal overflow. |
| Local browser at 375px | Passed: browse page width 360px and item detail width 375px for a 375px viewport, with no horizontal overflow. |
| Local hold cancellation flow | Passed: the buyer holds and cancels an item; Available state and the Hold CTA return immediately, and the contact card disappears after release. |
| Demo purchase tests | Passed: wallet debit, idempotent retry, insufficient funds, concurrent no-overdraft behavior, online-unavailable response, and Sold/Out of stock response. Live Redis execution remains skipped without credentials. |
| Local demo purchase flow | Passed in browser: online payment showed unavailable; wallet purchase debited ₦6,000 from ₦10,000, displayed Purchase confirmed, and showed the listing Out of stock. A ₦12,000 item produced an insufficient-funds/top-up message while keeping the hold and item unchanged. |
| Local detail viewport and keyboard | Passed at 320px and 375px with no horizontal overflow (document content widths 305px and 360px). Keyboard Tab reached the payment option button with focus visible. |
| Local security/accessibility checks | Required CSP, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY` are asserted; focus-visible styling, skip links, text escaping, and absence of Redis secrets from client components are covered by tests. |

## Not checked

- Redis contract tests with live credentials: they are present but still skipped. Live Redis behavior was checked on the deployed link by a 50-simultaneous-hold test, which produced exactly one winner.
- Vercel response headers on the deployed site. The deployment itself is live at https://campus-market-coral-mu.vercel.app.
- Physical phone browser, touch, or assistive-technology behavior.
- Keyboard navigation and visible focus are covered by tests and a local first-Tab focus check; on-device assistive technology was not checked.
- Production marketplace use: all accounts, names, phone values, and listings are invented demo data.

# AGENTS.md: Campus Market

How to write code in Campus Market. Every rule has a reason; the reason is there so you can tell when the rule does not apply.

## Ownership and change process

- **Owner:** Praise Anifowose. **Review cadence:** read before every work session; reviewed again after any PR that touches a rule.
- **Change process:** change this file only through a PR whose description states the rule, the reason and the evidence (a failing case or a review finding). A second reviewer approves when one exists; otherwise the owner re-reads the diff line by line before merging.
  *Why: rules that change silently stop being rules.*

## Project shape

Next.js (App Router) with TypeScript, deployed on Vercel's free plan, with Redis for storage and Vitest for tests. Phones never touch Redis directly; only route handlers under `/api` do.
- Add a dependency, framework or new service only when the task says so.
  *Why: a small surface is easier to review, and the free plans have limits.*
- Layout: `lib/rules` (business rules, no framework code), `lib/store` (the store interface plus in-memory and Redis versions), `app/api` (thin route handlers), `app` (screens), `tests`.

## Where the rules live

- Rules live in `lib/rules`. Route handlers and screens never decide who may do what.
  *Why: one place to test, and a second path that skips a check lets bad data in.*
- Every error has one shape: `{ error: { code, message } }`. Codes come from one list (INVALID_LOGIN, ALREADY_HELD, CANNOT_HOLD_OWN, ITEM_SOLD, NOT_SELLER, NOT_HOLDER, HOLD_EXPIRED, INVALID_INPUT). Never return a stack trace.
- Validate every request body with one schema before any logic runs.

## Races and time

- A hold is one atomic set-if-absent command with an expiry (`SET key value NX EX 900`). Never read "is it held?" and then write.
  *Why: two reads then two writes let both buyers win; this is the rule that can break.*
- Status is worked out on every read from the sold flag and the hold; never store "Held".
  *Why: nothing needs a timer, and an expired hold cannot be left behind.*
- The store's expiry is the clock. The browser's clock is only used to draw the countdown from the server's expiry time.

## Security, privacy and secrets

- The Redis URL and token live only in the host's environment variables, never in the repo and never in browser code.
- Every user-typed string is escaped when drawn and length-limited on the server.
- Contact fields are added to a reply only for the current holder or the seller; otherwise the field is absent, not empty.
- All data is invented. Never collect or store a real phone number, name or password.
- Demo sign-in is a presentation gate, not security. Credentials are fake and visible on the sign-in screen.
  *Why: privacy and honesty; a demo gate must never be mistaken for real login.*

## Tests and verification

- Every requirement in `SPEC.md` has a test, written before the code, run with Vitest. The same contract tests run against the in-memory store and the Redis store.
- A test must assert behaviour (a returned code or a changed value), not that nothing threw. The two-at-once test sends 50 holds at once and asserts exactly one winner.
- After every change: type-check, run the tests, then check the deployed link on a phone. The final message lists what was checked and what was not. The agent's own checks are not evidence.

## Agent workflow and PR review norms

- Spec first. Ask the agent for a plan only, review it against this file before any code. One slice per branch.
- Read every diff line by line. "Looks good" is not a review.
- Run the review checklist on each PR: correctness, boundary cases, dependencies and APIs, security, secrets, tests, licence and IP.
- Changes to `lib/rules` or to this file need a second reviewer when one exists.
- Each PR description states what AI wrote and what a human did, and lists any suggestion declined or changed in `docs/REJECT_LOG.md`.
- Change only what the task requires. If a request conflicts with a rule, follow the rule and say why, or ask.

# AGENTS.md: Campus Market

How to write code in Campus Market. Every rule has a reason; the reason is there so you can tell when the rule does not apply.

## Ownership and change process

### Owner

- **Owner:** Praise Anifowose is accountable for these project rules and their accuracy.
  *Why: one accountable owner makes questions and rule conflicts resolvable.*

### Review Cadence

- Read this file before every work session and review it again after any PR that touches a rule.
  *Why: contributors need the current constraints before proposing or reviewing code.*

### Change Process

- Change this file only through a PR whose description states the rule, the reason and the evidence (a failing case or a review finding).
- A second reviewer approves when one exists; otherwise the owner re-reads the diff line by line before merging.
  *Why: explicit evidence and review prevent silent policy drift.*

## Project shape

Next.js (App Router) with TypeScript, deployed on Vercel's free plan, with Redis for storage and Vitest for tests. Phones never touch Redis directly; only route handlers under `/api` do.
- Add a dependency, framework or new service only when the task says so.
  *Why: a small surface is easier to review, and the free plans have limits.*
- Layout: `lib/rules` (business rules, no framework code), `lib/store` (the store interface plus in-memory and Redis versions), `app/api` (thin route handlers), `app` (screens), `tests`.
  *Why: the boundaries keep domain behavior testable and prevent clients from bypassing server-side storage.*

## Where the rules live

- Rules live in `lib/rules`. Route handlers and screens never decide who may do what.
  *Why: one place to test, and a second path that skips a check lets bad data in.*
- Every error has one shape: `{ error: { code, message } }`. Codes come from one list (INVALID_LOGIN, ALREADY_HELD, CANNOT_HOLD_OWN, ITEM_SOLD, NOT_SELLER, NOT_HOLDER, HOLD_EXPIRED, INVALID_INPUT). Never return a stack trace.
  *Why: callers can handle failures consistently without exposing implementation details.*
- Validate every request body with one schema before any logic runs.
  *Why: malformed or oversized input must not reach rules or persistence.*

## Races and time

- A hold is one atomic set-if-absent command with an expiry (`SET key value NX EX 900`). Never read "is it held?" and then write.
  *Why: two reads then two writes let both buyers win; this is the rule that can break.*
- Status is worked out on every read from the sold flag and the hold; never store "Held".
  *Why: nothing needs a timer, and an expired hold cannot be left behind.*
- The store's expiry is the clock. The browser's clock is only used to draw the countdown from the server's expiry time.
  *Why: clients cannot extend a hold or disagree about whether it has expired.*

## Security, privacy and secrets

- The Redis URL and token live only in the host's environment variables, never in the repo and never in browser code.
  *Why: browser bundles and source history are visible to users and are not secret stores.*
- Every user-typed string is escaped when drawn and length-limited on the server.
  *Why: output encoding prevents markup injection and server limits cannot be bypassed by direct requests.*
- Contact fields are added to a reply only for the current holder or the seller; otherwise the field is absent, not empty.
  *Why: omission avoids leaking private data through alternate clients or serialized payloads.*
- All data is invented. Never collect or store a real phone number, name or password.
  *Why: this prototype is for a demo and must not become an accidental personal-data system.*
- Demo sign-in is a presentation gate, not security. Credentials are fake and visible on the sign-in screen.
  *Why: privacy and honesty; a demo gate must never be mistaken for real login.*

## Tests and verification

- Every requirement in `SPEC.md` has a test, written before the code, run with Vitest. The same contract tests run against the in-memory store and the Redis store.
  *Why: one shared contract catches behavior differences between local development and deployment storage.*
- A test must assert behaviour (a returned code or a changed value), not that nothing threw. The two-at-once test sends 50 holds at once and asserts exactly one winner.
  *Why: observable assertions protect the promises the user relies on, especially race safety.*
- After every change: type-check, run the tests, then check the deployed link on a phone. The final message lists what was checked and what was not. The agent's own checks are not evidence.
  *Why: static checks and automated tests do not replace real-device deployment verification.*

## Agent workflow and PR review norms

- Spec first. Ask the agent for a plan only, review it against this file before any code. One slice per branch.
  *Why: small reviewed increments make scope and regressions easier to manage.*
- Read every diff line by line. "Looks good" is not a review.
  *Why: review must evaluate actual changes rather than an overall impression.*
- Run the review checklist on each PR: correctness, boundary cases, dependencies and APIs, security, secrets, tests, licence and IP.
  *Why: a consistent checklist covers risks that are easy to miss in a feature-focused review.*
- Changes to `lib/rules` or to this file need a second reviewer when one exists.
  *Why: domain invariants and contributor policy have broad effects beyond one screen.*
- Each PR description states what AI wrote and what a human did, and lists any suggestion declined or changed in `docs/REJECT_LOG.md`.
  *Why: authorship and design decisions should be inspectable rather than hidden in chat history.*
- Change only what the task requires. If a request conflicts with a rule, follow the rule and say why, or ask.
  *Why: narrow changes reduce unrelated risk and preserve established behavior.*

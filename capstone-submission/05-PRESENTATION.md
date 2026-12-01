# Campus Market — 5–7 Minute Presentation Script

**Target duration: 6 minutes.** The timings are approximate; speak at a natural pace and pause briefly when demonstrating the interface.

## 0:00–0:40 — The problem

“Campus Market is a small second-hand marketplace prototype built around one specific problem: two buyers can think they reserved the same item, and neither buyer nor seller knows what happened. The app turns that race into an explicit, time-limited hold. It is intentionally a demo: all users, names, contacts, and listings are invented. The sign-in credentials are fake and visibly labeled as demo credentials.”

## 0:40–1:35 — What shipped

“The product follows the requirements in `SPEC.md`. Visitors browse twelve seeded listings with a naira price, seller name, and derived status. A signed-in buyer can hold an item for fifteen minutes, see the server-provided expiry as a countdown, cancel their own hold early, or confirm a purchase through a fictional ₦10,000 demo wallet. Online payment is unavailable; an insufficient balance leaves the item held and unsold. A successful demo debit marks the item Sold and the screen says out of stock. The seller sees buyer confirmation, and can edit an unsold item or remove it. Contact details are shown only to the seller or current holder. The app also has mobile-first screens, keyboard skip links, visible focus, server-side input checks, and security response headers.”

“The core build was delivered in five branches: the walking skeleton; browse and sign-in; holds and races; confirmation plus seller actions; and accessibility and security polish. This follow-up feature branch adds buyer cancellation and a shopping-focused visual refresh. Keeping one slice per branch gave us review boundaries rather than one large patch.”

## 1:35–2:30 — Where AI helped

“AI helped accelerate scaffolding, route and screen implementation, Store interfaces, and test drafting. It was especially useful to translate each requirement into assertions that inspect behavior: returned error codes, item state, expiry values, and privacy fields. It also helped repeat the same store contract across the in-memory implementation and Redis, so the two adapters can be compared against one behavioral expectation.”

“But generated output was a draft, not authority. The team reviewed diffs and tests at each slice, and the rejection log preserves cases where the first approach changed.”

## 2:30–3:35 — Where AI failed and how review corrected it

“A few examples show why review matters. Dependency audits rejected the initial Next.js and Vitest versions, and the first JSX transform setup did not work with the selected toolchain. During hold work, deriving a fresh expiry from Redis TTL meant a retry by the same buyer could return a different expiry. A browser-clock countdown also caused a hydration mismatch. During confirmation, treating every missing hold as expired would incorrectly label a user who never held the item; the correct response is `NOT_HOLDER`, while an expired former holder receives `HOLD_EXPIRED`. For accessibility, announcing a ticking countdown every second would be disruptive, so it was changed to a semantic timer outside the live announcement queue. Each decision is recorded in `docs/REJECT_LOG.md` with what changed and why.”

## 3:35–4:40 — Correctness and security control

“The race condition is the core technical risk. Redis hold acquisition uses one Lua operation, including `SET key value NX EX 900`, so checking and acquiring cannot be separated into a vulnerable read-then-write sequence. The store’s expiry is authoritative; the browser only draws a countdown from the server expiry. Status is computed on every read: Sold takes precedence, then a live hold means Held, otherwise Listed. We never persist a Held item status.”

“The tests also assert fifty simultaneous hold attempts produce exactly one winner and forty-nine `ALREADY_HELD` errors. Other contract cases cover same-buyer retries, expiry, ownership checks, Sold and confirmation behavior, edit/remove permissions, contact privacy, and invalid input. Errors share one envelope and only the eight allowed codes. Contact fields are omitted—not blanked—for unauthorized readers. CSP, `nosniff`, and frame denial are configured, and the client-source tests check that Redis credentials are not exposed.”

## 4:40–5:35 — Verification and demo

“The final verification passed TypeScript with `npx tsc --noEmit`, Vitest with 92 passing and 25 skipped tests, the production build, and `git diff --check`. The skipped tests are the Redis-backed cases, which need live credentials. After deploying to Vercel with Upstash Redis, I ran fifty simultaneous holds against the live address: exactly one buyer won and forty-two got ALREADY_HELD. In a local browser, the browse page was checked at 320 and 375 pixels; both widths had no horizontal overflow. Accessibility checks cover skip links and keyboard focus. We also verified escaped user text and the configured security headers.”

“For a quick walkthrough, I would browse the twelve items, use a status filter, sign in with the fake credentials, open a listing, and show its hold and countdown. I would then cancel the hold and show the available state and CTA return immediately. On another held listing, I would open Confirm purchase, choose online to show the unavailable message, then choose the demo account to show its fictional balance being debited and the item becoming out of stock. I would also demonstrate seller confirmation and explain that concurrent buyers cannot win the same hold or spend one demo balance twice.”

## 5:35–6:00 — Limits and close

“This is not production-ready authentication or a live marketplace. The Redis contract tests have not yet run with live credentials, I have not tested on a physical phone, and the interface rules are not a substitute for real identity or payment systems. The key outcome is a tested, reviewable prototype with explicit invariants and a record of how AI suggestions were verified or changed. Thank you.”

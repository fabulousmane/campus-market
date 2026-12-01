# Verification Report

## Scope and snapshot

The commands below were run locally on `slice/05-polish-accessibility-and-security` immediately before assembling this bundle. This is a captured pre-bundle snapshot: it records the prior `HEAD` and a clean status before `capstone-submission/` was created. The bundle is committed separately; its resulting commit is reported after that commit and is not misrepresented as the captured pre-bundle hash.

## Exact local verification outputs

### `npx tsc --noEmit`

Exit code: `0`

```text
(no output)
```

### `npx vitest run`

Exit code: `0`

```text
RUN  v5.1.2 C:/Users/anifo/OneDrive/Documents/GitHub/campus-market

 Test Files  16 passed | 4 skipped (20)
      Tests  68 passed | 19 skipped (87)
   Start at  01:41:24
   Duration  7.48s (import 61%, tests 20%, transform 10%, worker 8%)
```

The skipped tests include Redis-backed coverage; no live Redis credentials were configured.

### `npm run build`

Exit code: `0`

```text
> campus-market@0.1.0 build
> next build

▲ Next.js 16.4.6 (Turbopack)
✓ Running next.config.mjs took 67ms

  Creating an optimized production build ...
✓ Compiled successfully in 3.0s
  Running TypeScript ...
  Finished TypeScript in 13.0s ...
  Collecting page data using 11 workers ...
  Generating static pages using 11 workers (0/6) ...
  Generating static pages using 11 workers (1/6)
  Generating static pages using 11 workers (2/6)
  Generating static pages using 11 workers (4/6)
✓ Generating static pages using 11 workers (6/6) in 788ms
  Finalizing page optimization ...

Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /api/auth/login
├ ƒ /api/auth/session
├ ƒ /api/health
├ ƒ /api/items
├ ƒ /api/items/[id]
├ ƒ /api/items/[id]/confirm
├ ƒ /api/items/[id]/sold
├ ƒ /api/items/hold
├ ƒ /items/[id]
└ ƒ /sign-in

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

### `git diff --check`

Exit code: `0`

```text
(no output)
```

### `git status --short --branch`

Exact pre-bundle output:

```text
## slice/05-polish-accessibility-and-security
```

### `git remote -v`

Exact output:

```text
(no output; no Git remote is configured)
```

### `git rev-parse --verify HEAD`

Exact output:

```text
d8c10a270a285f3e0841f0ac494c0228c55d55bb
```

### `git branch --show-current`

Exact output:

```text
slice/05-polish-accessibility-and-security
```

### `git log -n 6 --oneline`

Exact output:

```text
d8c10a2 Add Week 8 capstone submission artifacts
b5b22a4 Polish accessibility and security
67ef923 Add confirmation and seller item actions
f7d2757 Add holds and race safety
7dfa4ad Add browse and demo sign-in
9876811 Build walking skeleton
```

## Remote and deployment verification

- The local branch name is `slice/05-polish-accessibility-and-security`.
- No remote was configured in the captured local state, so no remote commit or branch URL can be verified yet.
- Do not treat a URL template as a live URL. After configuring `origin` and pushing, verify the remote hash using `git ls-remote origin refs/heads/slice/05-polish-accessibility-and-security` and compare it with `git rev-parse --verify HEAD`.
- GitHub branch URL format after push: `https://github.com/<OWNER>/<REPO>/tree/slice/05-polish-accessibility-and-security`.
- GitHub commit URL format after push: `https://github.com/<OWNER>/<REPO>/commit/<COMMIT_SHA>`.
- Create and verify a PR only after the push, using the instructions in [INDEX.md](./INDEX.md).

## Not checked

- Live Redis behavior using configured credentials; Redis tests were skipped without credentials.
- A live deployed Vercel URL, deployment build, or deployed response headers.
- A physical phone browser, touch behavior, or on-device assistive-technology behavior.

## Follow-up feature branch verification

The following supplemental verification was run on `feature/hold-cancellation-marketplace-refresh`, created from `slice/05-polish-accessibility-and-security`. It is a later working-tree verification snapshot; no commit for this feature branch had been created at capture time. The earlier Branch 5 verification above remains as historical context.

### Test-first evidence

Before feature implementation, the focused cancellation run reported **7 failed, 3 skipped** (Redis tests were skipped without credentials). Failures showed the Store did not expose `releaseHold`, the hold API did not export `DELETE`, and the HoldPanel had no cancellation action. After implementation, the focused cancellation, API, and UI tests passed.

The demo-purchase tests were also written first. The pre-implementation run reported **6 failed, 10 passed**; failures exposed missing wallet methods and purchase-choice / out-of-stock UI. After implementation, focused API and UI tests passed, and the shared memory Store purchase contract passed. Redis contract tests remain skipped without configured credentials.

A separate sold-state regression test then failed before correction: a non-buyer received HTTP 403 instead of the expected HTTP 409 after a successful purchase because the missing-hold check ran before the Sold check. The pure rule was reordered, and the focused test passed.

### Current checks

- `npx tsc --noEmit`: exit code `0`, no output.
- `npx vitest run`: exit code `0`; **20 test files passed, 5 skipped; 84 tests passed, 25 skipped (109 total)**. Redis-backed tests were skipped because Redis credentials were not configured.
- `npm run build`: exit code `0`; Next.js production build and TypeScript phase completed successfully. Routes include `/`, `/api/items/hold`, and `/items/[id]`.
- `git diff --check`: passed.
- Local browser at 320px: browse document width 305px; item detail width 320px.
- Local browser at 375px: browse document width 360px; item detail width 375px.
- Local keyboard check: keyboard navigation focused the skip link with `:focus-visible` and a solid focus outline.
- Local buyer flow: sign in, hold an available item, observe the countdown and authorized contact card, cancel the hold, then observe “In Stock · Available,” the Hold CTA, and no contact card. The header active-hold count returned to zero.
- Purchase behavior tests: successful ₦6,000 purchase leaves ₦4,000, repeated purchase does not debit twice, a ₦12,000 item leaves the ₦10,000 wallet/item/hold unchanged, and two simultaneous purchases cannot overdraw one wallet. HTTP tests also verify the online-unavailable response and Sold status after wallet payment.
- Local purchase browser flow: the online option showed the unavailable message; wallet purchase charged ₦6,000 from ₦10,000 and showed “Purchase confirmed” plus “Out of stock.” A ₦12,000 listing showed insufficient funds/top-up guidance while preserving the active hold and unsold item.
- Item-detail viewport: 320px content width 305px; 375px content width 360px, with no horizontal overflow. Keyboard Tab reached “Pay online” with visible focus.
- Vercel CLI: installed globally; `vercel.cmd whoami` reports logged out, so no deployment was created.
- Git: no remote is configured; branch changes remain uncommitted in this snapshot.

### Follow-up checks not performed

- Live Redis contract execution with credentials.
- A deployed Vercel URL or its response headers.
- A physical phone browser or on-device assistive technology.

## Addendum: deployed verification (1 December 2026)

The sections above record the earlier local run (84 tests). These results were taken after the pull request was merged and the app was deployed.

- Pull request #1 (`feature/marketplace-signature-refresh` into `main`) merged as commit `6c0abd03b6b9898457ced531519b3d04728fec52`.
- `npx vitest run` re-run on the PR branch: 92 passed, 25 skipped (117 total) across 25 files.
- Live address: https://campus-market-coral-mu.vercel.app, deployed on Vercel with Upstash Redis.
- Deployed `/api/health` returned `{"status":"ok"}`. Deployed `/api/items` returned all 12 items; production refuses the in-memory store, so this read came from Redis.
- Live race test: 50 simultaneous holds on `item-12` from 7 demo buyers produced 1 distinct winner, 8 responses of 200 (the winner's repeat presses), 42 responses of 409 `ALREADY_HELD`, and 0 other results. The winner then released the hold (200).
- Still not checked: Redis contract tests with live credentials (still skipped); a physical phone browser; response headers on the deployed site.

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

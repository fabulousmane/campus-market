# Week 8 Capstone Submission

This folder contains the complete review bundle. The verification report records the local pre-bundle verification snapshot; the bundle itself is committed separately afterward. No Git remote, pushed branch, GitHub PR, or deployed URL is claimed here.

## Deliverables

1. [SPEC](./01-SPEC.md) — requirements and scope.
2. [Team AGENTS guide](./02-AGENTS.md) — ownership, review/change process, project rules, and rationales.
3. [AI rejection log](./03-REJECT_LOG.md) — suggestions changed or declined and the reasons.
4. [Capstone reflection](./04-REFLECTION.md) — verified 400–600 word reflection.
5. [Presentation script](./05-PRESENTATION.md) — timed 5–7 minute presentation.
6. [PR and verification summary](./06-PR_SUMMARY.md) — five slices, verification, and unchecked items.
7. [Verification report](./VERIFICATION_REPORT.md) — exact local command outputs and remote-verification instructions.

## Push the branch

From the repository root, after configuring an `origin` remote:

```powershell
git switch feature/hold-cancellation-marketplace-refresh
git push -u origin feature/hold-cancellation-marketplace-refresh
```

If no `origin` remote exists, configure the correct repository first; do not guess its URL:

```powershell
git remote add origin https://github.com/<OWNER>/<REPO>.git
```

## Open a GitHub pull request

The pull request was opened from `feature/marketplace-signature-refresh` into `main` and merged as PR #1. To view it:

```powershell
gh pr view 1 --json url,state,headRefName,baseRefName
```

## Verify the remote branch, commit, and PR

Replace `<OWNER>` and `<REPO>` with the actual GitHub repository values, then compare the fetched remote hash to the intended local commit:

```powershell
git ls-remote origin refs/heads/feature/marketplace-signature-refresh
git rev-parse --verify HEAD
```

After push, the branch URL format is:

```text
https://github.com/<OWNER>/<REPO>/tree/feature/hold-cancellation-marketplace-refresh
```

The commit URL format is:

```text
https://github.com/<OWNER>/<REPO>/commit/<COMMIT_SHA>
```

After creating a PR, verify it with:

```powershell
gh pr view --web
gh pr view --json url,headRefName,baseRefName,state
```

No live GitHub URL is available until the branch is pushed and the PR is opened.

## Live address and demo video

- Live address: https://campus-market-coral-mu.vercel.app
- Demo video: https://drive.google.com/file/d/1gTsf-zpaucVsqK3G91nCKpuxSt46fVu9/view?usp=sharing

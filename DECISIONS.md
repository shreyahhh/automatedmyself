# Decisions log

Judgment calls made while building, and why.

## Git
- The folder had no `.git` at all (not just "no commits"). Per the fallback rules: ran `git init -b main`, made no remote, will note the manual GitHub connection step in `MORNING_TODO.md`.
- Committed `.gitignore` + a short `README.md` as the first commit on `main`, then branched `feature/command-center-v1` for all further work, matching the spec's git hygiene section even though the actual starting state was "no repo" rather than "empty repo".

## Tech stack specifics
- Pinned `next` to `15.5.29` and `@playwright/test` to `1.65.2` instead of the slightly older versions I first tried, because npm flagged a known CVE in `next@15.1.6` and a peer-dependency conflict between `next` and an older Playwright. Stayed on the Next 15 line (not 16) to avoid unrelated breaking changes overnight.
- Hand-authored the `components/ui/*` primitives (button, card, badge, input, textarea, label, select, table, tabs, switch) in the shadcn/ui style (Tailwind + `class-variance-authority` + a `cn()` helper) instead of running the interactive `shadcn` CLI, since that CLI prompts interactively and refuses non-empty directories — both a bad fit for an unattended run. Same visual/API conventions, no Radix dependency.
- Left a handful of `npm audit` advisories (postcss via Next's bundled copy, uuid via googleapis, zod) unresolved because fixing them means major version bumps (Next 16, googleapis 191, zod 4) — logged in `MORNING_TODO.md` instead of risking breakage overnight.

## Jobs: company board list
- `data/companies.yaml` lists ~40 product/tech companies against Greenhouse/Lever/Ashby slugs I'm reasonably confident about, but **none were verified against the live APIs tonight**. Expect some 404s/empty responses until you prune the list — the refresh job isolates failures per company+source so one bad slug never breaks the page.

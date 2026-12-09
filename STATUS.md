# Status

Phase-by-phase checklist. Updated as work progresses.

- [x] Phase 1: Skeleton
- [x] Phase 2: Jobs
- [x] Phase 3: Application kit
- [x] Phase 4: GitHub project tracker
- [x] Phase 5: Email and calendar
- [x] Phase 6: Twitter/X post studio
- [x] Phase 7: Home dashboard
- [x] Phase 8: Quality pass

## Test results (final pass)

All green, run in this order from a clean `npm install`:

| Command | Result |
| --- | --- |
| `npm run lint` | ✅ no errors |
| `npm run typecheck` | ✅ no errors |
| `npm test` | ✅ 82/82 unit tests passing across 10 files (filters/24h-IST, dedupe, salary normalization + estimation, match scoring, GitHub activity/completion parsing, email priority ranking, LLM provider switch, kit templates/factual answers, post templates) |
| `npm run build` | ✅ production build succeeds, 20 routes |
| `npm run e2e` | ✅ 2/2 Playwright tests passing (builds + starts the app itself, in mock mode): every page loads without a client/server error, and a full job → generate mock cover letter → copy flow works end to end |

`npm run seed` was run repeatedly during the build to verify each phase's pipeline against real seeded data (not just unit tests) — see the `node -e` DB inspections referenced in the session, e.g. salary estimation correctly switching from baseline-table fallback to comparable-job-median once comparable listed-salary jobs exist, and email/calendar correctly cross-linking to a job once it has pipeline status.

## Known issues / scope not covered

- **Google OAuth (Gmail/Calendar) is unverified against a real account** — no OAuth client existed tonight to test against. The desktop-loopback flow, scopes, and API calls match the documented Gmail v1 / Calendar v3 REST shapes, but `npm run auth:google` and the live fetchers in `lib/google/` have only been typechecked and built, not run live. Test this first once you've done the Google Cloud Console setup in `SETUP.md`.
- **Adzuna, and the live (non-mock) Greenhouse/Lever/Ashby/Remotive/RemoteOK/HN fetchers** are similarly unverified end-to-end against mock-mode-off — the Greenhouse/Lever/Ashby *request shapes and company slugs* were verified live against the real APIs during Phase 2 (see DECISIONS.md), but the full `refreshJobs()` pipeline has only been exercised through the mock source.
- **GitHub live tracker** likewise untested beyond its request shapes (verified live against `octocat/Hello-World` and `vercel/next.js` during Phase 4) — needs `GITHUB_USERNAME` set and mock mode off to test against your real repos.
- Everything else in `MORNING_TODO.md` under "Nice-to-haves not built tonight" and "Dependency vulnerabilities".
- No automated test exercises the Playwright/e2e flow with mock mode *off* (live providers) — by design, since live credentials don't exist yet.

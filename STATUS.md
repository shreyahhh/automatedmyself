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
| `npm test` | ✅ 138/138 unit tests passing across 17 files (filters/24h-IST, dedupe, salary normalization + estimation, match scoring, GitHub activity/completion parsing, email priority ranking + sent-recipient extraction, LLM provider switch, kit templates/factual answers, post templates, job follow-up due logic, pipeline analytics/response stats, weekly digest, resume bullet provenance, documents PIN hashing + upload validation) |
| `npm run build` | ✅ production build succeeds, 23 routes |
| `npm run e2e` | ✅ 2/2 Playwright tests passing (builds + starts the app itself, in mock mode), now covering Analytics and Documents too: every page loads without a client/server error, and a full job → generate mock cover letter → copy flow works end to end. **Note:** the mock job fixtures' `postedAt` is computed relative to whenever `npm run seed`/`npm run refresh` last ran — in a long-lived dev session, jobs can age out of the default 24h filter and make this test (and the Jobs page) look empty. Re-run `npm run seed` if that happens; it's a mock-data artifact, not an app bug. |

## Post-launch additions (this session)

- **Auto-apply on cover letter approval**: approving a job's cover letter (`PATCH /api/kit/approve`) now moves that job from New/Interested to Applied automatically, with `statusUpdatedAt` set so follow-up tracking starts from the real approval moment. The job detail page's status dropdown refreshes to reflect it (`router.refresh()` + a `useEffect` sync in `StatusControl`). Deliberately tied to **Approve**, not **Copy** — copying a draft to re-read it isn't a reliable "I'm using this" signal, approving it is.
- **"Needs follow-up" flag on the Jobs table itself** (`lib/jobs/followUp.ts`, shared by `/api/jobs` and the dashboard): a job Applied 7+ days ago with no reply shows a "Follow up" badge inline, not just on the dashboard's separate list.
- **Gmail/Calendar now share the same DB-backed cache as the Jobs/GitHub fetchers** (`lib/cache/httpCache.ts`'s `cachedFetchJson` was split into a generic `cachedCall` so non-fetch calls, i.e. the `googleapis` SDK, can use it too). `listRecentMessages`, `listSentRecipients` and `listUpcomingEvents` are all cached and resilient to a transient failure (serve stale data instead of throwing).
- **Live "replied to this sender before" signal**: `listSentRecipients()` scans `in:sent` (last 90 days) via the Gmail API and feeds real addresses into `computeEmailPriority`'s existing signal, replacing the old always-`false` live-mode stub.
- **Analytics page** (`/analytics`, `lib/jobs/analytics.ts`): a pipeline funnel (count per status) plus response rate and median time-to-first-reply, computed from existing `jobs`/`emails` rows — no new tracking or schema change. Time-to-first-reply is deliberately scoped to jobs still in "Applied" status only, since there's no status-history log — once a job moves on to Interviewing/etc., its `statusUpdatedAt` no longer reflects when it was first applied to.
- **Weekly digest** (dashboard card, `lib/digest/weekly.ts`, `POST /api/digest`): one click builds a plain-text summary (new matches, follow-ups due, top emails, today's calendar, active projects, post ideas) and — in live mode — saves it as a Gmail draft addressed to your own `profile.yaml` email (never sent). In mock mode it just builds and shows the text, matching how every other Gmail-touching feature already behaves in mock mode.
- **Resume bullet provenance on cover letters** (`lib/kit/provenance.ts`): each cover letter now shows which resume bullets it appears to actually reference (verbatim phrase or 3+ shared distinctive words), computed at read time in `GET /api/kit/[jobId]` — a quick sanity check that a generated draft isn't citing a project or number that isn't really in your resume.
- **Documents vault** (`/documents`, new `documents` table + migration `drizzle/0001_bored_spectrum.sql`): upload ID cards, marksheets etc. to a private Supabase Storage bucket — only a filename/category/size/notes record lives in the local DB, the file bytes never touch this repo or get committed. Gated behind a `DOCUMENTS_PIN` passcode (asked once per browser session via an httpOnly cookie) since this is the one page in the app holding meaningfully sensitive documents while everything else here has no login at all. Downloads redirect through a 60-second signed URL, never a permanent link. See `SETUP.md` §5 for the Supabase project/bucket walkthrough — like Google OAuth, this is unverified against a real Supabase project (no credentials existed to test against), but is fully typechecked/built/unit-tested.
- **Match score now learns from your own decisions** (`lib/jobs/preferenceSignals.ts`): every Interested/Applied/Interviewing/Offer is a small positive signal for that job's skills and company, every Skipped a small negative one — "Rejected" is deliberately excluded since that's an outcome the employer imposed, not a preference. The adjustment is capped (±12 for skills, ±8 for company) and surfaces as an actual reason in the job's matches/gaps ("You've pursued jobs needing Figma before"), not a hidden score tweak. Computed once per refresh batch (not once per job) and threaded through `upsertJob`, used by both bulk refresh and manual import.
- **Skill-gap tracker on the Analytics page** (`lib/jobs/skillGaps.ts`): aggregates every skill that shows up in your tracked jobs but isn't in your resume, most-common first, as a "what to actually learn next" view — reuses the same deterministic skill-keyword matching as the match scorer, no new heuristic invented.

`npm run seed` was run repeatedly during the build to verify each phase's pipeline against real seeded data (not just unit tests) — see the `node -e` DB inspections referenced in the session, e.g. salary estimation correctly switching from baseline-table fallback to comparable-job-median once comparable listed-salary jobs exist, and email/calendar correctly cross-linking to a job once it has pipeline status.

## Known issues / scope not covered

- **Google OAuth (Gmail/Calendar) is unverified against a real account** — no OAuth client existed tonight to test against. The desktop-loopback flow, scopes, and API calls match the documented Gmail v1 / Calendar v3 REST shapes, but `npm run auth:google` and the live fetchers in `lib/google/` have only been typechecked and built, not run live. Test this first once you've done the Google Cloud Console setup in `SETUP.md`.
- **Adzuna, and the live (non-mock) Greenhouse/Lever/Ashby/Remotive/RemoteOK/HN fetchers** are similarly unverified end-to-end against mock-mode-off — the Greenhouse/Lever/Ashby *request shapes and company slugs* were verified live against the real APIs during Phase 2 (see DECISIONS.md), but the full `refreshJobs()` pipeline has only been exercised through the mock source.
- **GitHub live tracker** likewise untested beyond its request shapes (verified live against `octocat/Hello-World` and `vercel/next.js` during Phase 4) — needs `GITHUB_USERNAME` set and mock mode off to test against your real repos.
- Everything else in `MORNING_TODO.md` under "Nice-to-haves not built tonight" and "Dependency vulnerabilities".
- No automated test exercises the Playwright/e2e flow with mock mode *off* (live providers) — by design, since live credentials don't exist yet.

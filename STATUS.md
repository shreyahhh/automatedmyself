# Status

Phase-by-phase checklist. Updated as work progresses.

## Sidebar-scroll layout bug (this session, user-reported live)

Root layout wrapper (`app/layout.tsx`) was `min-h-screen` with no overflow constraint — once a
page's content grew taller than the viewport (started happening after today's Dashboard/Projects/
Calendar/Analytics additions), the whole page scrolled instead of just `<main>`, taking the
desktop sidebar (static-positioned, not fixed) with it — including the Search button, reported
missing for the same reason. Fixed by bounding the wrapper to `h-screen overflow-hidden` at `md+`
width so `<main>`'s own scroll is the only one, keeping the sidebar always visible; kept the
wrapper scrollable below `md` so the mobile top bar's sticky behavior is unchanged. Verified live
in the browser (scrolled a long Dashboard page to the bottom, sidebar stayed in place) and via
e2e's existing mobile-overflow checks (15/15 still green).

## Code review pass over this session's work (this session, branch `feature/ui-redesign`)

Ran `/code-review --level high` over every commit from the `.env` fix through the Analytics
breakdown — all of today's smart-email/question-bank/personalization work. Six real findings, all
fixed:

- **`lib/email/jobFromEmail.ts`**: a very common real sender format ("Careers at Zepto",
  "Recruiting at Google") produced the malformed company name "at Zepto" — the generic-word strip
  only removed the leading word, not the whole "Generic at " prefix. Fixed with a dedicated pattern
  checked first (and fixed a regex bug of my own along the way: nested `(team)?` groups were
  capturing groups, shifting the company-name group's index).
- **`lib/answers/questionBank.ts`**: `loadQuestionBank()` cached the parsed yaml in a module-level
  variable that never invalidated — directly contradicting the yaml file's own header comment
  ("safe to re-run after editing this file"). Removed the cache; it's not a hot path.
- **`lib/jobs/refresh.ts`'s `linkOrCreateAppliedJob`**: could silently merge a brand-new
  application into an existing same-company job that was already Rejected/Skipped/Offer — a
  concluded outcome of its own. Now only considers New/Interested/Applied/Interviewing jobs as link
  candidates. Also stopped matching on title words when the title is the "Role unspecified" filler
  placeholder, which risked false-positive links via generic words like "role"/"email". Verified
  live: a new application to a company whose only existing job is Rejected now correctly creates
  its own row instead of merging into the old one.
- **`lib/jobs/salaryLookup.ts`**: its `median()` returned the upper-middle value for an even number
  of parsed figures instead of averaging the two middle values, biasing every even-sample-count
  live salary estimate high. Fixed, and found the identical bug already present in
  `lib/jobs/salary.ts`'s `estimateFromComparables` (pre-existing, not from today, but caught by the
  same review and just as wrong) — fixed both.
- **`lib/answers/matchQuestion.ts`**: a single shared word between two very short questions (e.g.
  both reducing to just `{yourself}`) could clear the 0.5 similarity ratio and produce a confident-
  looking but wrong fuzzy match. Added a minimum-overlap-count requirement (2+ shared words) on top
  of the ratio.
- **`components/email/email-list.tsx`**: the "Job-related only" filter defaults to checked, but the
  new `jobRelated` column defaults to `false` for any email row synced before this feature shipped
  — they'd vanish from the list until the next refresh recomputed them. Filter predicate now also
  treats a linked job (`linkedJobId !== null`) as job-related, covering that gap.

`npm run typecheck`/`lint`/`test` (199/199)/`build`/`e2e` (15/15) all green after every fix.

## Analytics response-rate breakdown (this session, branch `feature/ui-redesign`)

The fifth idea from the personalization menu — not picked alongside the other four, built as a
natural follow-on. New `computeGroupedResponseStats` in `lib/jobs/analytics.ts` generalizes the
existing `computeResponseStats` eligibility/response logic across arbitrary groups instead of one
aggregate number. Two breakdowns on the Analytics page: response rate **by job source** (a job can
have more than one, so totals can exceed the overall applied count — documented, not a bug) and **by
role category**. Reuses `FunnelChart` as-is, same pattern already used for the skill-gaps chart.
Verified live against the real dev DB, including confirming the "email" source (from the earlier
job-from-email feature) shows up correctly in the breakdown.

`npm run typecheck`/`lint`/`test` (192/192)/`build`/`e2e` all green.

## Personalization pass across Dashboard/Projects/Calendar/Jobs (this session, branch `feature/ui-redesign`)

Four features, picked from a grounded menu (ideas tied to data the app already has, not generic
additions):

- **Dashboard personalized trends** (`lib/dashboard/trends.ts`, `components/dashboard/trends-strip.tsx`):
  a real time-of-day greeting with your first name from `profile.yaml`, a this-week-vs-last-week
  delta for applications/replies/new jobs tracked, and a "last application: Nd ago" nudge.
  "Applications this week" only counts jobs currently at exactly "Applied" status — same documented
  limitation as `computeResponseStats`' time-to-first-reply (no status-history log, so a job that's
  since moved to Interviewing no longer has a trustworthy "applied" timestamp).
- **Projects ↔ skill-gap cross-reference** (`matchProjectsToGaps` in `lib/jobs/skillGaps.ts`, new
  `GET /api/projects/skill-match`): cross-references Analytics' existing skill-gap computation
  against each project's detected GitHub languages — a project can demonstrate a skill your resume
  text doesn't mention. Surfaced as a "Skill match" callout on the Project card, same visual
  treatment as the existing "Next:" suggestion.
- **Calendar interview prep panel** (new `GET /api/calendar/prep/[jobId]`): a "Prep for this
  interview" button on any interview event with a linked job, expanding into that job's match
  reasons, resume bullets that look relevant to it (reusing `lib/kit/provenance.ts`'s existing
  bullet-matching, unchanged), and a count of ready Answer Bank answers with a link to review them.
- **Jobs quick-fill from the Answer Bank** (`lib/answers/matchQuestion.ts`, wired into the existing
  "Reuse from Answer Bank" button in `lib/kit/generate.ts`): paraphrase matching by significant-word
  overlap (same heuristic style as the resume-bullet provenance check) when there's no exact
  question-text match — e.g. "why are you interested in working at our company" now matches "why do
  you want to work at this company." Also fixed a real bug found while building this: saving an
  answer via the Answer Bank's edit form never set `approved`, so a seeded-then-filled-in question
  (from the question bank feature) could never actually be reused on a job page — fixed so saving a
  non-empty answer sets `approved: true` (and clearing it back to empty unsets it).

Verified live against the real dev DB (not just unit tests): dashboard trends/greeting, the
Projects↔gap matching, and the fuzzy answer matcher all checked directly against actual data.

`npm run typecheck`/`lint`/`test` (188/188)/`build` all green; `npm run e2e` run against the full
suite after these changes.

## Answer Bank question bank (this session, branch `feature/ui-redesign`)

A "Load common questions" button on the Answer Bank page (`components/answers/answer-bank-list.tsx`)
seeds 30 frequently-asked job-application questions (`data/question_bank.yaml` — general/motivation,
behavioral, product/PM-specific, closing) as blank entries for the user to fill in with their own
answers; never generated or guessed an answer on her behalf. Idempotent: re-clicking it (e.g. after
editing the yaml to add more) only adds genuinely new questions, matched case-insensitively and
whitespace-trimmed (`lib/answers/questionBank.ts`'s `questionsToAdd`, unit tested). Unanswered
questions get a "Needs an answer" badge and float to the top of the list. Verified live against the
real dev DB: first run added all 30, second run added 0, confirmed idempotent.

`npm run typecheck`/`lint`/`test` (170/170)/`build` all green.

## Smart email system + job-from-email + live salary (this session, branch `feature/ui-redesign`)

Built on top of the already-redesigned Email page rather than a fresh branch off `main` — see
`DECISIONS.md` for why. Four asks, all shipped:

- **Job-related + outcome classification** (`lib/email/priority.ts`): rejection detection didn't
  exist at all before this — only interview/offer were recognized. Added `classifyOutcome()`
  (rejected/offer/interviewing/applied/null, priority-ordered so a later "unfortunately" beats an
  earlier "interview" mention in the same thread) and `isJobRelated()` (company-pipeline match, any
  classified outcome, or a known ATS sending domain). The Email page now defaults to "Job-related
  only" (toggleable) and shows a colored outcome badge (destructive/success/warning) alongside the
  existing priority score.
- **Real bug found and fixed**: the pre-existing `isNewsletterOrPromo` heuristic hid any
  `noreply@`-sending email as promotional — which silently swallowed real ATS assessment/interview
  emails (confirmed live: CRED's mock assessment invite, sent from `noreply@cred.club`, was being
  discarded before this fix). Promo-detection now runs *after* computing the job-related signal, so
  a job-related email overrides the generic no-reply heuristic; Gmail's own category labels
  (Promotions/Social/Forums) still always win, since that's Gmail's own trustworthy classification.
- **Applications from email → Jobs page** (`lib/email/jobFromEmail.ts`, `linkOrCreateAppliedJob` in
  `lib/jobs/refresh.ts`): an application-confirmation email for a company with no existing tracked
  job now either bumps a same-company New/Interested job to Applied, or creates a new job row
  (status Applied, source "email") so it shows up on the Jobs page instead of sitting unseen in the
  inbox. Best-effort company/title extraction from the sender name and body — same caveat tier as
  the Gmail job-alerts source — returns null (skips auto-creation) rather than guessing when the
  sender is too generic ("Careers", "no-reply") and the body gives nothing either. Verified live
  end-to-end against the mock pipeline, including re-running it twice to confirm it doesn't create
  a duplicate job the second time.
- **Delete/hide emails** (`app/api/email/[id]/route.ts` DELETE, soft-hide via a new `hidden`
  column): the Gmail scope this app requests is read-only, so this can only hide an email from the
  Command Center view — it can never touch the real Gmail message. Confirmed via a `Modal` before
  removing, matching every other destructive action in the app.
- **Live, company-specific salary estimates** (`lib/jobs/salaryLookup.ts`): when a job has no
  listed salary, tries a live Google Custom Search query (`"{company} {title} salary India LPA"`)
  before falling back to the existing comparable-jobs median, then the static baseline table — in
  that priority order, since a company-specific number is the whole point over a generic
  role-category median. Only runs when `GOOGLE_SEARCH_API_KEY`/`GOOGLE_SEARCH_ENGINE_ID` are set
  **and** mock mode is off; returns `null` immediately otherwise, so every job still gets *some*
  estimate even without that key configured (confirmed live: the mock-mode Zepto job created above
  got its salary from the baseline table, since the search key isn't set up yet — see
  `MORNING_TODO.md`). Cached 30 days per company+title via the existing `httpCache` table, so a long
  job list doesn't burn through the API's 100-queries/day free tier.
- New migration `drizzle/0002_cheerful_tattoo.sql` (`emails.outcome`, `emails.jobRelated`,
  `emails.hidden`). New `tsx` scripts (`seed`/`refresh`/`db:migrate`/`auth:google`) now load `.env`
  via Node's `--env-file-if-exists` flag — found and fixed as a side effect of running
  `auth:google` for real for the first time; none of these scripts were reading `.env` at all
  before, only Next's own dev/build server does that automatically.
- `npm run typecheck`/`lint`/`test` (165/165)/`build` all green; `npm run e2e` run against the full
  suite after these changes.

## UI redesign (branch `feature/ui-redesign`) — complete, including deferred items

Full audit + proposal in `docs/ux-audit.md`, whose final before/after checklist is the source of truth for what's fixed vs. deferred. Every screen in the IA proposal has been migrated to the shared tokens/components:

- **Tokens/core components**: `--success`/`--warning` tokens (Badge no longer hardcodes emerald/amber), `ListItem`, `Skeleton`/`SkeletonList`/`SkeletonTable`, `Toast` (+ `ToastProvider` in the root layout), `Modal` (native `<dialog>`, no new dependency). Dialed back the animejs press-bounce on every `Button` to a plain CSS `active:scale`; kept the sidebar's sliding nav highlight. Fixed a real bug in `ThemeToggle` (it independently re-derived the theme via its own `matchMedia` read instead of checking what the anti-flash script already set on `<html>`, so the two could permanently disagree — confirmed live it previously never visibly switched themes, now round-trips correctly).
- **Dashboard**: replaced 6 equal-weight cards with one ranked "Needs you today" feed (interviews → overdue follow-ups → today's events → top emails), a 4-tile stat strip, and demoted Weekly digest/Post ideas to small secondary cards.
- **Jobs**: unified the two previously-stacked filter rows into one card with a "Saved filters" vs "This view only" split; table re-weighted from 9 to 7 columns; `SkeletonTable` during load and a real `EmptyState` for zero results (was a blank table with no loading indicator); failed status-change PATCH now reverts + toasts instead of silently showing the wrong value.
- **Application kit**: one primary (filled) action per draft state instead of 7 identical buttons; regenerating over unsaved edits now confirms via `Modal` instead of silently overwriting (also fixed the underlying bug making this detection possible — the draft textarea wasn't re-syncing once the async item fetch resolved); Copy/Save/Approve now give `Toast` feedback; clearer "Draft · vN" / "Approved · vN" badge + left-border accent; constrained textarea reading width.
- **Analytics**: fixed a real bug (zero-count funnel stages rendered a visible sliver of fill color); removed the count-up `AnimatedNumber` per the approved animation dial-back and deleted the now-unused component; skill-gaps empty state now uses the shared `EmptyState`.
- **Answer Bank**: delete now confirms via `Modal` (was instant, no undo); `SkeletonList` while loading; `Toast` on Save/Delete/Add; `htmlFor`/`id` on the add-answer form and per-item textareas.
- **Documents**: the "setup required" screen now uses `EmptyState` instead of raw unstyled text; `Toast` on Upload/Delete (including failures); `SkeletonList`; label association on the upload form.
- **Projects**: the "Next: …" suggestion now leads each card in a bordered callout instead of being one of ~10 equal-weight data points; `CommitHeatmap` reads the `--success` token and is `aria-hidden` (its one useful fact — last commit time — is already plain text next to it); `Skeleton` grid while loading.
- **Email**: priority score now drives visual weight — score ≥ 60 expands by default, everything else collapses to a `ListItem` row (keyboard-operable, not just mouse); `SkeletonList`; `Toast` on Copy/Save-draft/status actions.
- **Calendar**: events group under Today/Tomorrow/weekday headers instead of one flat list; `SkeletonList` while loading. (Investigated the audit's "Calendar/Dashboard disagree about today's events" finding — not reproducible; both read the same table. What's real is mock-fixture date staleness, same as Jobs' `postedAt`.)
- **Post studio**: `Modal` confirm before Delete (was instant); `SkeletonList` + `EmptyState` (empty queue vs. empty filter, worded differently); `Toast` on Save/Copy/Create/Generate; `htmlFor`/`id` on the compose form; fixed a no-op PATCH firing on every textarea blur even with no change.
- **Profile**: every Label/Input pair across all four tabs (Profile, Job preferences, Stories, Resume) now has a matching `htmlFor`/`id` — was visual-only association; per-section "Saved" captions replaced with `Toast`.
- **Settings**: added accessible (sr-only) labels to the LLM-provider and default-tone selects, which had none; left everything else as-is per the audit (no other issues found here).
- **Navigation**: flat 11-item sidebar regrouped per the IA proposal — Dashboard pinned, "Job search"/"Inbox"/"Build" groups, Documents/Profile/Settings ungrouped at the bottom (`lib/nav/links.ts`, shared by the sidebar and the command palette). Added a Cmd/Ctrl+K command palette (`components/nav/command-palette.tsx`, native `<dialog>`, no new dependency) to jump to any page by name.
- **Final accessibility pass**: added `focus-visible` rings to `Switch` and `TabsTrigger` (previously had none, unlike `Button`/`Input`/`Select`/`Textarea`); replaced Next's default 404 page with a themed `app/not-found.tsx` using the shared `EmptyState`.
- Resolved the three open questions from the Phase 2 proposal in the implementation rather than blocking on them (see `docs/ux-audit.md`'s "How the three open questions were resolved" note): Documents stays standalone in the nav, the theme-toggle bug was folded into the tokens/components commit, and the animation dial-back took the proposed default (keep the nav highlight, drop button-bounce and count-up numbers).
- `npm run typecheck` / `npm run lint` / `npm test` (145/145) / `npm run build` / `npm run e2e` all green after every commit. Fixed one stale e2e assertion along the way (`e2e/smoke.spec.ts` still matched the old literal "generated (mock)" toast text from before an earlier redesign pass changed it to "Generated a new draft (mock)" — confirmed this was pre-existing, not caused by this session's changes, by reproducing the failure on the commit before today's work started).

### Deferred items, now also done

- **Markdown preview** for the Profile editor's Resume/Stories tabs — a Write/Preview toggle (`components/ui/markdown-editor.tsx`). New dependency: `marked` (zero runtime deps, code-split to only `/profile`).
- **Keyboard shortcuts for main actions** — `r` (Jobs: refresh), `g`/`c`/`a` (Application kit: generate/copy/approve, cover letter & cold email tabs only), `g` (Post studio: generate), `/` and `?` globally (open command palette / shortcuts help). Scoped deliberately: skipped on tabs/screens where several items are visible at once (Screening answers, Custom Q&A, Email, Calendar, Projects, Answer Bank) since a bare key would have no single unambiguous target there. New shared hook `lib/hooks/use-hotkeys.ts` (ignores editable targets, modifier keys, and anything while a `<dialog>` is open) and a `?`-triggered help modal (`components/nav/shortcuts-help.tsx`) so the shortcuts are discoverable, not hidden.
- **Phone-width QA pass** — done as automated Playwright coverage (`e2e/mobile.spec.ts`, 390×844 viewport) rather than manual testing, since this environment couldn't keep a dev server running interactively for a live check: every page is checked for horizontal overflow, the hamburger/slide-over nav opens and auto-closes on navigation, and the command palette works at phone width.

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
| `npm test` | ✅ 145/145 unit tests passing across 18 files (filters/24h-IST, dedupe, salary normalization + estimation, match scoring, GitHub activity/completion parsing, email priority ranking + sent-recipient extraction, LLM provider switch, kit templates/factual answers + "sound like me" prompt builders, post templates, job follow-up due logic, pipeline analytics/response stats, weekly digest, resume bullet provenance, documents PIN hashing + upload validation, theme resolution) |
| `npm run build` | ✅ production build succeeds, 23 routes |
| `npm run e2e` | ✅ 2/2 Playwright tests passing (builds + starts the app itself, in mock mode): every page loads without a client/server error, and a full job → generate mock cover letter → copy flow works end to end. **Note:** the mock job fixtures' `postedAt` is computed relative to whenever `npm run seed`/`npm run refresh` last ran — in a long-lived dev session, jobs can age out of the default 24h filter and make this test (and the Jobs page) look empty. Re-run `npm run seed` if that happens; it's a mock-data artifact, not an app bug. |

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
- **"Sound like me" on the Application kit** (`components/kit/application-kit.tsx`, `lib/kit/generate.ts`, `lib/kit/prompts.ts`): a checkbox that feeds your own approved past drafts of the same kind (cover letter / cold email / answer) into the prompt as style examples — the same pattern the Post studio already used, now on cover letters/answers/cold emails too.
- **Dark mode**: a sidebar toggle (`components/theme/theme-toggle.tsx`) wired to the `.dark` CSS variables that already existed in `globals.css` but were never switched on — persisted per-browser, no flash of the wrong theme on load (anti-flash inline script in `app/layout.tsx`, pure logic in `lib/theme.ts`).
- **UI/UX pass**: a real brand accent color (was pure grayscale) defined in exactly one place (`app/globals.css`'s `--primary`), a shared `PageHeader` and `EmptyState` component applied across every page/list, an active-nav indicator, and a responsive slide-over sidebar for narrow screens.
- **Template conversion**: `APP_NAME`/`APP_TAGLINE` env vars drive the sidebar/title instead of a hardcoded string, an MIT `LICENSE` was added, and the README gained a "Using this as a template" section covering rebranding, re-skinning, swapping data, and the India-specific defaults that were deliberately left as-is rather than genericized. See DECISIONS.md for the full reasoning.
- **Two new job sources: Jooble and Careerjet** (`lib/jobs/sources/jooble.ts` / `careerjet.ts`, gated behind `JOOBLE_API_KEY`/`CAREERJET_AFFID`) — free job aggregators that cover most major Indian portals (Naukri, Shine, Monster, etc.) through their own legitimate agreements with those sites, as an alternative to scraping those sites directly (which would violate their Terms of Service — see DECISIONS.md). `cachedFetchJson` gained optional `method`/`body` support (still GET by default) since Jooble's API is POST-only. Same "unverified end-to-end" caveat as Adzuna — no key existed to test against, built against each provider's documented shape.
- **Jobs page gained view-only filters**: source, pipeline status, and a minimum match-score slider (`components/jobs/jobs-table.tsx`) — client-side over whatever's already loaded, not persisted to `job_preferences.yaml` like the existing role/location/salary filters. The salary range filter also moved from the collapsed "More filters" panel into the always-visible row.
- **Google Custom Search job source** (`lib/jobs/sources/googleSearch.ts`, gated behind `GOOGLE_SEARCH_API_KEY`/`GOOGLE_SEARCH_ENGINE_ID`) — Google's official free Custom Search API, not scraping Google's search pages, pointed at whichever job-posting sites you configure in Google's own Programmable Search Engine dashboard.
- **Gmail job-alerts source** (`lib/jobs/sources/gmailAlerts.ts`) — scans your inbox for LinkedIn/Naukri/Indeed/Internshala/Shine/Monster job-alert emails and pulls out job links, reusing the Gmail OAuth connection that already exists for email triage (no new permission). Best-effort anchor-text parsing of unstructured digest-email HTML, same caveat tier as the HN "Who is hiring" source.
- **Visual redesign using animejs.com as a reference** (new dependency: `animejs` v5, the one requested by name): deep near-black dark theme, bolder/larger page-header typography, monospace for data/stat numbers, a glow-on-primary utility used sparingly on active states. New `components/ui/animate-in.tsx` (generic fade/slide-in wrapper), `components/ui/animated-number.tsx` (count-up, used on Analytics' three stat cards and the job detail match score), an animated sliding highlight pill on the sidebar's active nav item, and a tactile press animation on every `Button`. Hit and fixed two real React Server Component bugs along the way: `PageHeader` can't receive a Lucide icon *component* as a prop once it's a Client Component (fixed by keeping `PageHeader` a server-renderable function and isolating the animation into the generic `AnimateIn` wrapper, which only ever receives already-rendered `children`), and `AnimatedNumber` can't receive a `format` *function* prop from a server page either — replaced with plain serializable `prefix`/`suffix`/`decimals` props. Both are real constraints of the server/client boundary, not caught by `tsc`, only by actually loading the page.

`npm run seed` was run repeatedly during the build to verify each phase's pipeline against real seeded data (not just unit tests) — see the `node -e` DB inspections referenced in the session, e.g. salary estimation correctly switching from baseline-table fallback to comparable-job-median once comparable listed-salary jobs exist, and email/calendar correctly cross-linking to a job once it has pipeline status.

## Known issues / scope not covered

- **Google OAuth (Gmail/Calendar) is unverified against a real account** — no OAuth client existed tonight to test against. The desktop-loopback flow, scopes, and API calls match the documented Gmail v1 / Calendar v3 REST shapes, but `npm run auth:google` and the live fetchers in `lib/google/` have only been typechecked and built, not run live. Test this first once you've done the Google Cloud Console setup in `SETUP.md`.
- **Adzuna, Jooble, Careerjet, Google Custom Search, Gmail job-alerts, and the live (non-mock) Greenhouse/Lever/Ashby/Remotive/RemoteOK/HN fetchers** are similarly unverified end-to-end against mock-mode-off — the Greenhouse/Lever/Ashby *request shapes and company slugs* were verified live against the real APIs during Phase 2 (see DECISIONS.md), but the full `refreshJobs()` pipeline has only been exercised through the mock source.
- **GitHub live tracker** likewise untested beyond its request shapes (verified live against `octocat/Hello-World` and `vercel/next.js` during Phase 4) — needs `GITHUB_USERNAME` set and mock mode off to test against your real repos.
- Everything else in `MORNING_TODO.md` under "Nice-to-haves not built tonight" and "Dependency vulnerabilities".
- No automated test exercises the Playwright/e2e flow with mock mode *off* (live providers) — by design, since live credentials don't exist yet.

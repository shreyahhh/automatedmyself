# Decisions log

Judgment calls made while building, and why.

## Analytics response-rate breakdown (this session)

- **A job counts toward every source it has, so per-source totals can sum to more than the overall
  applied count** — a job seen via both Greenhouse and LinkedIn genuinely belongs in both buckets
  for "where should I spend effort" purposes; forcing a single "primary" source per job would throw
  away real information for an arbitrary tie-break rule.
- **Sorted by sample size (largest group first), not by response rate** — a 100% response rate from
  one job is noise, not a signal; leading with sample size keeps the more trustworthy numbers (by
  volume) at the top instead of a flattering but meaningless 1-for-1 stat.
- **No minimum-sample-size cutoff that hides small groups** — at this app's realistic job-tracking
  volume (tens, not hundreds, of applications), most groups will be small for a while; hiding them
  would make the feature show nothing useful for months. Added a caption instead, noting small
  samples are barely a signal, and let the user judge.

## Personalization pass across Dashboard/Projects/Calendar/Jobs (this session)

- **Picked from a proposed menu rather than building every idea surveyed** — the user was asked to
  pick from Calendar prep, Dashboard trends, Projects↔gaps, Analytics source breakdown, and Jobs
  quick-fill; she picked four of the five. Analytics source/role breakdown wasn't built — not
  because it's a bad idea, just not chosen.
- **"Applications this week" only counts jobs at exactly "Applied" status** — same reasoning as
  `computeResponseStats`' time-to-first-reply: there's no status-history log, so `statusUpdatedAt`
  only reflects a job's *current* transition, and a job that's since moved to Interviewing/Offer/
  Rejected no longer has a trustworthy "applied" timestamp. Deliberately consistent with that
  existing, documented tradeoff rather than inventing a different approximation for a similar metric.
- **"New jobs tracked this week" counts every new job row by `createdAt`, no match-score filter** —
  kept deliberately simple (a volume signal: "how many new rows got added this week") rather than
  picking a score threshold to imply "good matches," which would be an arbitrary number dressed up
  as a judgment call.
- **Skill-gap↔project matching only looks at a project's detected `languages`, not its description
  or README** — languages are already structured data (from the GitHub API), so this stays
  deterministic and cheap; parsing descriptions for skill mentions would reintroduce the same
  false-positive risk `extractSkills`' keyword list already has to manage elsewhere, for a feature
  that's meant to be a quick nudge, not another full extraction pipeline.
- **Calendar prep panel shows an Answer Bank *count* with a link, not all ~30 answers inline** —
  the point is a one-glance prep sheet; a full answer dump for every interview event would bury the
  two things that actually are job-specific (match reasons, resume bullets) under answers you'd
  review in the Answer Bank itself anyway.
- **Answer-matching uses a word-overlap (Jaccard similarity) heuristic with light suffix-stripping
  ("working"→"work", "roles"→"role"), not a stemming library or embeddings** — consistent with
  this app's existing deterministic-first style (`lib/kit/provenance.ts` uses the same word-overlap
  idea for resume bullets). A 0.5 minimum-overlap threshold is loose enough to catch real
  paraphrases ("why are you interested in working at our company" ↔ "why do you want to work at
  this company," verified to score exactly 0.5) without matching two unrelated short questions that
  happen to share a word.
- **Found and fixed a real bug while wiring up the Jobs quick-fill feature**: saving an answer
  through the Answer Bank's inline edit form (`PATCH /api/answer-bank`) never set `approved`, so a
  question seeded blank by the question-bank feature and then filled in by the user could never
  actually be reused on a job page — `GenerateContent`'s reuse mode requires `approved: true` by
  design (a safety gate against reusing an unreviewed answer). Fixed: saving a non-empty answer now
  sets `approved: true`; clearing it back to empty unsets it.

## Answer Bank question bank (this session)

- **Seeds blank questions only, never a guessed answer** — the whole point of this ask was "I will
  have the answers ready," so inventing a plausible-sounding answer on her behalf would be actively
  wrong, not just unhelpful. `answer: ""`, `approved: false` until she writes and saves a real one.
- **Question list lives in `data/question_bank.yaml`, not hardcoded in `lib/`** — same pattern as
  `companies.yaml`/`salary_baselines.yaml`: this is personal reference data she should be able to
  add to or edit without touching code, not application logic.
- **A dedicated 30-question list, not a reuse of `lib/kit/questions.ts`'s `STANDARD_QUESTIONS`** —
  that list is tuned for the Application Kit's per-job auto-generation (it marks which questions are
  "factual" so they're answered straight from `profile.yaml` instead of the LLM, which doesn't apply
  to a personal reference bank), and is narrower (12 questions, mostly PM-specific) than what's
  actually asked across applications generally. Deliberately broader here: general/motivation,
  behavioral, product/PM-specific, and closing ("do you have questions for us").
- **"Load common questions" is a button, not something that runs automatically on seed/refresh** —
  unlike jobs/emails/projects (which are meant to always reflect current external state), this is a
  one-time personal reference list she chooses to populate, not something that should silently
  reappear or re-run on every `npm run seed`.

## Smart email system + job-from-email + live salary (this session)

- **Built on top of `feature/ui-redesign` rather than a fresh branch off `main`, even though PR #1
  (that branch's own redesign) isn't merged yet** — this is a real deviation from "one branch per
  logical unit of work." The reason: this feature's UI work is a direct continuation of the
  already-redesigned Email page (`Skeleton`/`Toast`/`Modal`/`ListItem`, the job-related filter, the
  outcome badges) — branching from `main` instead would mean rebuilding against the *old*
  pre-redesign email-list.tsx and either reintroducing the gaps that redesign just fixed or
  duplicating that work. Once PR #1 merges, this is cleanly rebasable onto `main` as its own PR;
  flagged here rather than decided silently since it affects how you'll want to review this.
- **Gmail "delete" is a local soft-hide, not a real delete** — the OAuth scope requested
  (`gmail.readonly` + `gmail.compose`, see SETUP.md §5) has no delete/trash/modify permission, and
  that's the right scope for this app to have: it has no business deleting your real email. A new
  `emails.hidden` column + a confirm `Modal` makes this explicit rather than silently reinterpreting
  "delete" as something it isn't.
- **Rejection detection takes priority over interview detection in `classifyOutcome`** — a thread
  that says "thank you for interviewing with us, unfortunately we're moving forward with other
  candidates" is a rejection, not an active interview invite. Checked in order rejected → offer →
  interviewing → applied, so a later, more final signal in the same email always wins over an
  earlier-stage keyword that happens to also appear.
- **`isJobRelated` includes a hardcoded list of common ATS sending domains** (Greenhouse, Lever,
  Workday, iCIMS, SmartRecruiters, BambooHR, AshbyHQ, Breezy, Jobvite, Taleo, SuccessFactors,
  LinkedIn, Naukri) as a fallback signal alongside the company-pipeline match and outcome
  classification — a plain confirmation email ("your application is being reviewed") often doesn't
  carry any of the keyword signals but reliably comes from one of these senders.
- **Found and fixed a real, pre-existing bug while wiring this up**: `isNewsletterOrPromo` treated
  any `noreply@`-style sender as promotional, which silently discarded genuine ATS emails (confirmed
  live — the mock CRED hiring-assessment fixture, sent from `noreply@cred.club`, was being hidden
  before this fix). Reordered `refreshEmails()` so priority/outcome is computed first and the
  no-reply heuristic is skipped when the email is already job-related; Gmail's own category labels
  (Promotions/Social/Forums) still always suppress regardless, since that's Gmail's own
  classification and isn't vulnerable to this specific false-positive.
- **Application-confirmation emails auto-create or link a Jobs-page row, not just a dashboard
  mention** — company/title extraction (`lib/email/jobFromEmail.ts`) is best-effort (same caveat
  tier as the Gmail job-alerts and google-search job sources) and deliberately returns `null`
  (skipping auto-creation) rather than guessing when the sender name is generic ("Careers",
  "no-reply") and the body gives no company either — a missed auto-create is recoverable (you can
  still add the job manually), a wrong one creates clutter you have to notice and clean up.
- **`linkOrCreateAppliedJob` never downgrades a job already at Applied or beyond** — only bumps an
  existing same-company job from New/Interested to Applied, never touches one already at
  Interviewing/Offer/Rejected/Skipped/Applied. A stale confirmation email arriving late (common —
  Gmail's "recent messages" window doesn't guarantee delivery order) shouldn't regress real pipeline
  progress you've since moved past.
- **Live salary lookup tries the Google Custom Search result first, before the existing
  comparable-jobs median or baseline table** — the whole point of fetching live is a
  company-specific number, which beats a same-role-category median from unrelated companies. It's
  gated behind `GOOGLE_SEARCH_API_KEY`/`GOOGLE_SEARCH_ENGINE_ID` (same free-tier key as the existing
  google-search job source) and mock mode being off, returns `null` immediately without either, and
  is cached 30 days per company+title via the existing `httpCache` table/`cachedFetchJson` helper —
  salary ranges don't meaningfully change day to day, and this keeps a long job list from burning
  through the API's 100-queries/day free tier on a single refresh.
- **Salary-figure parsing from search snippets takes the median of all (min, max) pairs found
  across results, not a global min/max across every individual number** — a single outlier snippet
  (wrong company matched, a typo, a number that isn't actually a salary) would otherwise skew a
  min/max approach much more than a median; same reasoning `estimateFromComparables` already uses.
- **Found and fixed a bug in my own new code before it shipped**: the title/company extraction
  regexes used the `i` (case-insensitive) flag together with an `[A-Z]`-anchored capture group,
  which doesn't do what it looks like — under `/i`, `[A-Z]` matches lowercase letters too, so
  "thank you for applying to the Backend Engineer position" captured "applying to the Backend
  Engineer" instead of just "Backend Engineer". Fixed by capturing loosely under `/i` and validating
  capitalization afterward with a separate, non-`i` check — caught by the test written alongside it,
  before any real email would have hit it.
- **None of the `tsx`-run scripts (`seed`/`refresh`/`db:migrate`/`auth:google`) were loading `.env`
  at all** — only Next's own dev/build server does that automatically; plain `tsx scriptname.ts`
  doesn't. Found this the hard way running `auth:google` for real (Google Client ID/Secret had just
  been added to `.env`, and the script reported them as unset). Fixed by adding Node's built-in
  `--env-file-if-exists=.env` flag to all four npm scripts — no new dependency, works because the
  installed Node (24.x) supports it natively.

## Git
- The folder had no `.git` at all (not just "no commits"). Per the fallback rules: ran `git init -b main`, made no remote, will note the manual GitHub connection step in `MORNING_TODO.md`.
- Committed `.gitignore` + a short `README.md` as the first commit on `main`, then branched `feature/command-center-v1` for all further work, matching the spec's git hygiene section even though the actual starting state was "no repo" rather than "empty repo".

## Tech stack specifics
- Pinned `next` to `15.5.29` and `@playwright/test` to `1.65.2` instead of the slightly older versions I first tried, because npm flagged a known CVE in `next@15.1.6` and a peer-dependency conflict between `next` and an older Playwright. Stayed on the Next 15 line (not 16) to avoid unrelated breaking changes overnight.
- Hand-authored the `components/ui/*` primitives (button, card, badge, input, textarea, label, select, table, tabs, switch) in the shadcn/ui style (Tailwind + `class-variance-authority` + a `cn()` helper) instead of running the interactive `shadcn` CLI, since that CLI prompts interactively and refuses non-empty directories — both a bad fit for an unattended run. Same visual/API conventions, no Radix dependency.
- Left a handful of `npm audit` advisories (postcss via Next's bundled copy, uuid via googleapis, zod) unresolved because fixing them means major version bumps (Next 16, googleapis 191, zod 4) — logged in `MORNING_TODO.md` instead of risking breakage overnight.

## Jobs: company board list
- Internet access turned out to be available in this environment, so instead of shipping unverified guesses, I live-checked every Greenhouse/Lever/Ashby slug against its real API (short-lived script, deleted after — not committed) and kept only the 27 that returned a real 200. ~25 guesses 404'd and were dropped rather than left in broken: Razorpay/CRED/Swiggy/Urban Company/Postman/BrowserStack/Chargebee/Hasura/Innovaccer/Gupshup/Khatabook/Clevertap/Retool/Rippling/Plaid/Niantic/Opendoor/Attentive(lever)/Classpass under their first-guess slugs, plus a second round of India-focused guesses (cult.fit, Licious, PhonePe, Unacademy, Vedantu, Delhivery, Apna, CARS24, Spinny, Rebel Foods, Dunzo, slice, Juspay, Darwinbox, Whatfix, MoEngage, Lenskart, ShareChat, Zepto) that also 404'd. A few were recovered under a different source/slug than my first guess (e.g. Razorpay is Greenhouse `razorpaysoftwareprivatelimited`, CRED/Freshworks/Meesho/Zeta are on Lever not Greenhouse, Notion and Ramp are on Ashby). `data/companies.yaml` documents this. This is a live snapshot (job counts will drift); the refresh job still isolates failures per company+source so a slug that stops working later never breaks the rest of the page.
- Mock mode stays the default per the spec regardless of this — live verification was just quality control for the data file, not a reason to default to live fetches.

## Jobs: architecture choices
- Filtering happens at **read time** (`GET /api/jobs`), not during refresh/ingest: every fetched+deduped job is stored in the DB with its computed fields (match score, salary estimate), and the active filter set (seeded from `job_preferences.yaml`, then edited from the UI and persisted as a `settings` row keyed `jobFilters`) is applied when the table is loaded. This is what makes filters "sticky and editable in the UI" without needing a re-fetch, and lets `npm run refresh` stay a dumb "go get everything" operation.
- Refresh never overwrites a job's `status`/`statusUpdatedAt` on re-ingest (matched via a stable `dedupeKey`), so your pipeline state (Applied/Interviewing/etc.) survives repeated refreshes.
- Salary fields (`salaryMin`/`salaryMax`) are always the **raw annual figure** in `salaryCurrency` (so $140,000 is stored as `140000`/`USD`, and ₹12 LPA is stored as `1200000`/`INR`) — never a pre-shortened "LPA" number — so currency conversion (`toInrLpa`) has one consistent rule. The manual-import heuristic's "₹12-18 LPA" regex multiplies by 100,000 to match.
- Salary estimation prefers a median of same-role-category/same-city-tier comparables already in the DB that list a real salary, falling back to the editable `data/salary_baselines.yaml` table. On a cold/empty DB (first run) almost everything falls back to the baseline table since there are no comparables yet — this is expected and self-improves as more listed-salary jobs accumulate across refreshes.
- HN "Who is hiring" parsing is a best-effort heuristic (first line split on `|`) since the thread is free text, not structured data — flagged in code comments rather than over-engineered, since most activity happens on the thread's first day or two, so the default 24h filter will often show few/no HN results outside that window.

## GitHub project tracker
- "Has tests" / "has CI" are detected heuristically from the repo's root directory listing only (a folder named test/tests/__tests__/spec, or a `.github` folder) rather than deeply inspecting file contents or parsing the actual workflow YAML — a reasonable signal for "this project has some testing/CI story" without an expensive per-repo crawl. Documented as a heuristic rather than treated as authoritative.
- The closed/open issue ratio used for completion scoring only looks at the most recent 100 open and 100 closed issues per repo (one API page each) — an approximation for very issue-heavy repos, acceptable for a personal project tracker.
- Manual status override (`Complete`/`Paused`/`Active`) is stored separately from the computed `activityStatus` and always takes precedence in the UI and in what cover-letter prompts treat as "active" — refresh never touches it.

## Email and calendar
- Google OAuth uses the desktop loopback flow (`npm run auth:google`): a short-lived local HTTP server on `127.0.0.1:53682` catches the redirect once, exchanges it for a token, and saves it to the gitignored `data/google-token.json`, then exits. This is a one-time setup script, not a running server — it only runs when you invoke it, and only until the callback arrives. I could not run or test this myself tonight (no real Google OAuth client exists yet), so it's unverified against a live Google account; the request/response shapes match the documented Gmail/Calendar v1/v3 REST APIs.
- Email priority scoring and the suggested-reply draft are fully deterministic (no LLM call during refresh) — company-pipeline match, interview/offer/assessment keywords, Gmail's `IMPORTANT` label, and prior-reply history, in that order. Newsletters/promotions are filtered out entirely (never stored), not merely down-ranked, per the spec. Live mode's "have I replied before" signal only checks Gmail category labels/no-reply patterns for the promo filter — a true "previously replied to this sender" lookup via `in:sent` scanning wasn't built out (mock mode hardcodes one example instead), logged in MORNING_TODO.md as a nice-to-have.
- Seeded one mock job into "Interviewing" status specifically so the email/calendar mock fixtures (which reference that interview) have something real to cross-link to — otherwise every freshly-seeded job starts as "New" and the pipeline-matching features would have nothing to demonstrate.

## Post-launch additions (this session)
- Auto-moving a job to Applied is triggered by **approving** its cover letter, not by clicking Copy. Copy has no server round-trip today and isn't a reliable signal (you might copy a draft just to re-read it); Approve is an explicit, already-tracked commitment, and it's the same action that saves screening answers to the Answer Bank.
- The "needs follow-up" check (`lib/jobs/followUp.ts`) was extracted out of `lib/dashboard/summary.ts` so `/api/jobs` could reuse the exact same rule for the Jobs-table badge — one function, two call sites, no drift between what the dashboard calls "needs follow-up" and what the table flags.
- Generalized `cachedFetchJson` into `cachedCall` (same DB-backed cache, now wraps any async function, not just `fetch`) rather than writing a second, parallel cache mechanism for the `googleapis` SDK calls — same TTL, same "serve stale on failure" behavior the Jobs/GitHub fetchers already rely on.
- `listSentRecipients` scans the last 90 days of `in:sent` (one `messages.list` + one `messages.get` per result, same shape as `listRecentMessages`) rather than paginating further back — a personal job-search inbox doesn't need more than that for "have I replied to this person recently", and it bounds the Gmail API calls per refresh.

## Dark mode, UI/UX pass, and template conversion (this session)
- **No new dependencies for theming.** Dark mode is a hand-rolled `localStorage` + `.dark` class toggle (`lib/theme.ts`, `components/theme/theme-toggle.tsx`), not `next-themes` — the app was already set up for Tailwind's `darkMode: "class"` with full `.dark` CSS variables defined but never wired to a toggle, so there was nothing a library would have added except a dependency.
- **Anti-flash script, not a client wrapper.** The initial theme (stored choice, else `prefers-color-scheme`) is applied via a tiny inline `<script>` in `app/layout.tsx`'s `<head>`, synchronously before paint — this needed `suppressHydrationWarning` on `<html>` since the class is set outside React's render. The actual decision logic (`resolveInitialTheme`) is a pure, unit-tested function in `lib/theme.ts`; the inline script re-implements the same precedence in plain JS because it has to run before any JS bundle loads, but both paths are kept in sync intentionally (see the test file's comment).
- **Brand color lives in exactly one place.** Re-skinning the whole app (buttons, links, active nav state, badges, focus rings) is a two-variable edit in `app/globals.css` (`--primary`/`--primary-foreground`, light and dark blocks) because every component already consumed semantic Tailwind tokens rather than hardcoded colors — confirmed by grepping for raw Tailwind color classes before touching anything (only 3 files used them, all already dark-mode-aware). Picked an indigo brand color (was pure grayscale before) specifically because it was the single highest-leverage, lowest-risk change available.
- **`PageHeader`/`EmptyState` instead of per-page polish.** Every page used the same ad-hoc `<h1>`/`<p>` header and ad-hoc "no items" text — extracted both into shared `components/ui/` primitives and swapped every page/list over, rather than hand-styling each one differently, to keep the app consistent (and so a template user styles once, not eleven times).
- **Sidebar becomes a slide-over drawer under `md:`**, not a second nav pattern (bottom tabs, icon rail, etc.) — smallest change that makes the app usable on a phone without redesigning navigation.
- **Template scope was deliberately kept to "rebrandable, same domain"**, not a generic dashboard framework: `APP_NAME`/`APP_TAGLINE` env vars plus the one-file color re-skin, with region-specific logic (IST timezone, INR/LPA formatting, India-specific job sources) called out in the README as "adjust these if you fork for another market" rather than abstracted — abstracting currency/timezone/locale properly is a different-sized project than a UI pass, and wasn't what was asked for.
- Added an MIT `LICENSE` since "a template anyone can use" implies forkability, and there wasn't one yet.

## More Jobs-page filters and real job coverage (this session)
- **Asked for "scrape the internet" for every site (Naukri, LinkedIn, Indeed, Internshala, etc.) — researched each before writing any scraper, per explicit instruction.** None have a free public API: Indeed's old Publisher/search API is retired (what exists now is for employers posting jobs, not third parties reading them); LinkedIn has no self-serve jobs API and its unofficial guest endpoint is against its ToS and aggressively rate-limited; Naukri and Internshala have no official API at all, only paid third-party scrapers. Scraping any of them would mean violating that site's Terms of Service and ongoing breakage risk (LinkedIn especially aggressively detects and blocks scrapers) — flagged this explicitly rather than building it quietly.
- **Found a legitimate alternative instead: job aggregators.** Jooble and Careerjet both offer free API keys and aggregate thousands of job sites — including most major Indian portals — under their own agreements with those sites. Added both as new sources (`lib/jobs/sources/jooble.ts`, `careerjet.ts`), gated behind `JOOBLE_API_KEY`/`CAREERJET_AFFID` exactly like the existing Adzuna source, so this gets much of the "every job portal" coverage that was asked for without scraping anything.
- **Generalized `cachedFetchJson` to support POST** (`method`/`body` options, defaulting to GET) rather than writing a second fetch-and-cache helper, since Jooble's API is POST-only and Careerjet's is GET — same pattern as the earlier `cachedFetchJson` → `cachedCall` generalization for the Google APIs.
- **New Jobs-page filters are client-side and unpersisted**, unlike the existing role/location/work-mode/salary filters (which persist to `job_preferences.yaml` via Settings/`job_preferences`). Source, pipeline status, and match-score threshold are table *view* filters — narrowing what's already loaded in the browser — not search-time preferences, so they reset on reload rather than being saved. This avoids growing the persisted `JobPreferences` schema for filters that are more "glance at a different slice of today's list" than "this is who I am as a candidate."
- The existing salary-range filter (already persisted) was moved out of the collapsed "More filters" panel into the always-visible row, per feedback that it was too buried to actually use.
- **Follow-up ask: "scrape it from Google search" and "pull from my Gmail job alerts."** Scraping Google's actual search-results pages has the same problem as LinkedIn — against Google's ToS, gets IPs blocked. Used Google's own official, free **Custom Search JSON API** instead (100 queries/day) — `lib/jobs/sources/googleSearch.ts`, gated behind `GOOGLE_SEARCH_API_KEY`/`GOOGLE_SEARCH_ENGINE_ID`. Which sites it searches is configured once in Google's own Programmable Search Engine dashboard, not hardcoded in this repo, so it's adjustable without a code change.
- **Gmail job alerts** (`lib/jobs/sources/gmailAlerts.ts`, parsing logic in `lib/google/gmail.ts`'s `listJobAlertCandidates`) reuses the Gmail OAuth connection and `gmail.readonly` scope that already exist for email triage — no new permission, no new setup beyond what Google OAuth setup already requires. Scans a short list of known job-alert sender domains (LinkedIn/Naukri/Indeed/Internshala/Shine/Monster) and extracts anchor links that look like job postings. This is parsing unstructured marketing-email HTML, so it's explicitly a best-effort heuristic (same tier as the HN "Who is hiring" parser) — titles/companies can be rough, and it only catches senders in that list.
- Both Google-Search snippets and Gmail-alert anchor text are unstructured, so `splitTitle`/anchor-text parsing guesses at a "Title - Company" or "Title at Company" split; when that fails it falls back to "Unknown company" rather than guessing wrong with high confidence.

## Visual redesign with anime.js (this session)
- **Asked to use animejs.com as the design reference** — actually opened and studied the site rather than guessing from its name: deep near-black backgrounds, bold oversized headline type, thin-bordered dark panels, monospace for technical/numeric readouts, color used only as a glowing accent on specific elements (not flat fills everywhere). Applied that treatment to the existing shadcn-style component set rather than restyling from scratch, since the underlying primitives (CVA variants, CSS-variable tokens) were already sound — see the earlier "Dark mode, UI/UX pass" section.
- **Installed `animejs` (v5) as a new dependency** — breaks the "no new deps unless needed" norm, but it was requested by name specifically because real motion (not just CSS transitions) was part of the ask.
- **Two real React Server Component bugs, not caught by `tsc`:** passing a Lucide icon (a component reference) or a `format` callback (a function) as a prop from a Server Component page into something that's now a Client Component violates the RSC serialization boundary — "only plain objects" — and only surfaces at runtime. Fixed by (1) keeping `PageHeader` itself a plain, server-renderable function that resolves the icon into JSX *before* handing off to the client, isolating all the client-only animation logic into a generic `AnimateIn` wrapper that only ever receives already-rendered `children`; (2) replacing `AnimatedNumber`'s `format` function prop with plain serializable `prefix`/`suffix`/`decimals` primitives. General lesson for this codebase going forward: a prop crossing from a server page into a "use client" component must be a plain, serializable value — never a component reference or a function — and `tsc`/ESLint won't catch it; only actually loading the page will.
- **Where the motion was added, deliberately bounded:** page-header entrance fade, count-up numbers on Analytics' three stat cards and the job-detail match score, a sliding highlight pill on the active sidebar item, and a tactile press animation on every button. Not added everywhere (e.g. table rows, badges) to avoid motion fatigue in data-dense list views — matches animejs.com's own restraint of using animation/color as an accent, not a constant.
- **Correction: the `.glow-primary` box-shadow (blurred ring behind the page-header icon chip and the sidebar's active-item pill) was called out as looking cheap — a blurry neon-sticker outline, not a refined glow — and removed entirely.** In hindsight this was a straight misread of the reference: animejs.com's glow is on a decorative background graphic (a large rotating ring), not stamped onto small functional UI chrome like a 40px icon box or a nav list item. Replaced with flat, crisp treatments instead — a thin `border-primary/20` on the icon chip, a solid `bg-primary/10` + crisp `border-l-2 border-primary` left accent on the sidebar highlight — no blur anywhere. Also swapped the `Vault` icon (Documents page/nav/empty state) for `FolderLock`, since `Vault` rendered as an unlabeled X-in-a-box that read as "error/delete" rather than "secure documents."

## Post-launch additions, round 2 (this session)
- **Time-to-first-reply** is only computed for jobs still sitting in "Applied" status, not every job that's ever reached it. There's no status-history table — `statusUpdatedAt` only remembers the *current* transition — so for a job now in Interviewing/Offer/Rejected, the original "applied" timestamp is already gone. Rather than add a history log (bigger change than this warranted) or silently compute a misleading number from the wrong timestamp, the metric just scopes itself to the jobs where the timestamp is still trustworthy, and says so in the UI. Response rate doesn't have this problem (it only needs "was there ever a linked email," which doesn't depend on timing), so it covers every Applied-or-further job.
- The weekly digest reuses `getDashboardData()` rather than re-querying — it's a text rendering of the same numbers already on the dashboard, so there's one source of truth for "what's new this week," not two.
- The digest is a manual "Generate" button, not an actual weekly cron — this app still doesn't run background jobs (same constraint as the original overnight build). It's meant to be clicked whenever you want a copy-pasteable or Gmail-draftable summary, not to fire on a schedule by itself.
- Resume-bullet provenance is computed at **read time** (`GET /api/kit/[jobId]`), not stored on `generatedContent` — same "filter/derive at read time, don't touch the schema for something recomputable" pattern already used for Jobs filtering. Avoids a migration for a value that's cheap to recompute from the resume + the saved content.
- The funnel chart is a single-series bar list using the app's existing `--primary`/`--muted` theme tokens (through `bg-primary`/`bg-muted`), not a new charting library or a multi-hue categorical palette — there's only one measure (job count) across ordered pipeline stages, so no legend or second color is needed, and it stays visually consistent with the rest of the (already themed, dark-mode-aware) UI.

## Documents vault (this session)
- Chose Supabase Storage purely as a file blob store, not Supabase Postgres/Auth — metadata (filename, category, size, notes) stays in the existing local SQLite DB via Drizzle, same as every other table, so there's exactly one source of truth for "what documents exist" and no second database to keep in sync. Supabase only ever sees opaque `{uuid}-{filename}` blobs.
- Used the **service role key** server-side only (never sent to the browser) instead of building Supabase Auth / Row Level Security policies for a single-user local app — this mirrors how the rest of the app already has zero multi-user auth (Gmail/Calendar/resume all assume "this machine, one person"). The bucket must be created **private** in the Supabase dashboard; SETUP.md calls that step out explicitly since it's the one manual step that actually determines whether files are protected.
- Added a lightweight PIN gate (`DOCUMENTS_PIN`, a session cookie holding `sha256("documents-pin:" + pin)`, compared with `timingSafeEqual`) specifically for this page, confirmed with the user first since it's a real trade-off only they could make (the rest of the app has zero login). Deliberately simple — no password hashing library, no user table, no "remember me" — proportional to "one passcode, one person, local machine."
- Downloads redirect to a Supabase **signed URL with a 60-second TTL** rather than the app proxying file bytes through its own server or handing out a permanent public link — short-lived enough that a stray browser-history/network-tab entry isn't a real exposure window, while avoiding holding large file buffers in Next.js server memory on every download.
- File type allowlist (PDF/JPEG/PNG/WebP/HEIC) and a 20MB size cap are enforced, matching the kind of documents this is actually for (scanned IDs, marksheets) rather than general file storage.
- No encryption layer on top of Supabase's own at-rest encryption — adding client-side encryption (a second passphrase, key derivation, Web Crypto) would meaningfully raise complexity and the risk of the user locking themselves out of their own ID documents, for a threat model (someone compromising a private bucket protected by a service-role key that's never left this machine) that's already small relative to that cost.

## Match score learning (this session)
- "Rejected" is deliberately excluded from the preference signal — it's the employer's decision, not yours, so treating it like a "Skipped" (a real signal that you didn't want the job) would teach the scorer the wrong lesson and could end up suppressing good matches just because one company passed on you.
- Signals are aggregated **once per refresh batch**, not recomputed per job inside the upsert loop — same pattern as `buildComparablesByGroup` for salary estimation. A single query over the jobs table, not N queries for N jobs.
- The adjustment is capped (±12 skills, ±8 company) rather than left to grow unbounded with history — a handful of applications shouldn't let one skill or company swing a job from a 50 to a 90; it nudges, it doesn't override the base keyword/role/location score.
- Known approximation: when refreshing an *existing* job that already has a real status (e.g. re-running refresh on a job you've marked Applied), that job's own skills/company contribute to the very signals used to recompute its own score — a small self-reinforcing loop. Not worth excluding the current job from its own batch's signals (would require per-job signal recomputation, undoing the point of batching), and the effect is bounded by the same cap as everything else, so left as-is rather than engineered around.

## Skill-gap tracker (this session)
- Counts gaps across **every** tracked job regardless of status, not just ones you've pursued — the point is "what does the market keep asking for that I don't have," which is informative even from jobs you skipped or that are still New.
- Reused the `FunnelChart` bar component as-is (passing skill name into its generically-named `status` field) rather than generalizing/renaming its prop for a second use case — it's an internal prop on a one-off chart component, not worth a rename churn across already-shipped, tested code for cosmetic generality.

## Post studio
- "Generate this week's calendar" always uses the no-LLM template path (not the configured LLM provider), since it creates 7 drafts in one click — doing that with live Ollama calls would be slow and, in copy-prompt mode, would require 7 separate copy/paste round trips. Individual posts can still be regenerated with the real LLM provider afterward.
- "Today's build update" pulls only real commit-count data already computed by the Phase 4 GitHub tracker (never invented numbers) and is deterministic even in "Generate" mode — the LLM is only asked to phrase it, with the actual commit activity given as the one source of truth in the prompt.

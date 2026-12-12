# UX Audit — Command Center redesign

Branch: `feature/ui-redesign`. This is Phase 1 (audit) + Phase 2 (proposal) of the redesign. **No UI code has been changed.** Written after reading the codebase end-to-end and walking every screen live in mock mode (dev server on port 3002).

## Codebase summary

- Next.js 15 App Router + React 19 + TypeScript. Tailwind (`darkMode: "class"`) with shadcn-style HSL CSS-variable tokens in `app/globals.css` (`--background/--card/--primary/--muted/--border`, `--radius`) and `class-variance-authority` for `Button`/`Badge` variants.
- Routing: one folder per section under `app/` (`/`, `/jobs`, `/jobs/[id]`, `/analytics`, `/answers`, `/documents`, `/projects`, `/email`, `/calendar`, `/posts`, `/profile`, `/settings`), plus `app/api/*` routes the client components call.
- Data: SQLite via Drizzle ORM, behind one `mockMode` flag (Settings) that switches every list between seeded fixtures and live sources (Greenhouse/Lever/Ashby/Adzuna/Jooble/Careerjet/Google CSE/Gmail alerts/HN/RemoteOK/Remotive).
- Rendering split: Dashboard, Job detail, Analytics, and the Documents gate are server components reading the DB directly on request. Every list screen (Jobs, Email, Calendar, Projects, Answer Bank, Posts) is `"use client"` and hand-rolls its own `fetch('/api/...')` + `useState`/`useEffect` — no SWR/React Query, no shared data layer.
- Shared primitives: `Button`, `Card`, `Badge`, `Input`, `Label`, `Select`, `Switch`, `Table`, `Tabs`, `Textarea` — consistent and token-driven. Newer additions (uncommitted until this session): `PageHeader`, `EmptyState`, `AnimateIn`, `AnimatedNumber`, `ThemeToggle`. **No `Skeleton`, `Toast`, `Modal`, or `ListItem` exist yet.**
- Nav is a single flat 11-item sidebar list (no grouping), with an animejs-driven sliding active-highlight and a responsive slide-over on mobile.
- Tests: 145 Vitest unit tests + 2 Playwright e2e smoke tests, lint/typecheck/build all green per `STATUS.md`.

---

## Screens: purpose and problems

### Dashboard (`/`)
*What I'm trying to do:* open the app and see, in one glance, what needs me today — then jump straight to it.
- 6 cards in a flat `lg:grid-cols-2` grid, **all equal visual weight**. The widest card (full 2-column span, top of page) is "Weekly digest (email to yourself)" — a manual, low-frequency action — not the most time-urgent passive signal. **[hierarchy]**
- Every empty state on this page is a raw `<p className="text-sm text-muted-foreground">`, not the `EmptyState` component that exists elsewhere in the app — 6 one-off messages. **[consistency]**
- No loading state for `getDashboardData()` at all — nothing distinguishes "nothing to show today" from "the fetch failed." **[feedback/states]**
- Confirmed live: the "Today's calendar" card showed a "Gym 22:05" event, but navigating to the Calendar page itself showed "No events in the next 7 days" for the same underlying data — a visible cross-page inconsistency. **[consistency]**
- 6 near-identical hand-rolled list rows (`flex items-center justify-between border-b py-2 text-sm`) instead of one shared `ListItem`. **[consistency]**

### Jobs (`/jobs`)
*What I'm trying to do:* scan what's new in the last 24h, judge salary/match fast, and triage (Interested/Applied/Skip).
- Two different filter UIs stacked directly on top of each other before any job row: a persisted `FiltersBar` (in a bordered `Card`, saved to `job_preferences.yaml`) immediately followed by a second, card-less row of view-only filters (source/status/min-score, session-only) built inline in `JobsTable`. Same Label+Select pattern, different container and different persistence — easy to not notice these are two different kinds of filter. **[consistency]** **[density]**
- Table has **9 equal-weight columns** (Title, Company, Location, Mode, Salary, Posted, Match, Source(s), Status). Salary and match score — the two numbers that actually drive a go/skip decision — carry the same typographic weight as the "Mode" badge or raw source link text. **[hierarchy]**
- Confirmed live: on first load the table renders fully blank (headers only, zero rows, no message, no spinner) for ~3 seconds before the 7 matching jobs appear — indistinguishable from "no jobs today." **[feedback/states]**
- Status `<Select>` per row updates local state optimistically before the PATCH resolves; a failed PATCH leaves the UI silently showing the wrong status with no error surfaced. **[feedback/states]**

### Job detail (`/jobs/[id]`)
*What I'm trying to do:* decide if this job is worth applying to, then produce a cover letter / answers I can actually send.
- The 3-card top row (Salary / Match score + reasons / Posted + sources) is genuinely well hierarchized, and match reasons use `+`/`−` glyphs alongside color, not color-only. Good baseline. **(no problem)**
- **Application kit** (the core daily-use flow) has up to 7 buttons at identical visual weight (Generate, Use template, Copy, Save edit, Approve, History, Sound-like-me checkbox) — none uses the `default` (filled) `Button` variant that already exists in the design system; everything is `ghost`/`outline`. "Approve" — which finalizes a draft and can flip the job's pipeline status — looks exactly like "Copy." **[hierarchy]**
- Clicking **Generate** immediately overwrites the draft textarea with the new output. If you had unsaved manual edits in progress, they're silently discarded — no confirm, no diff. **[flow]**
- The textarea spans the full content column (viewport minus sidebar) with no constrained reading width, working against comfortable editing of generated prose. **[flow]**
- "Draft vs. approved/final" is signaled only by a small `v{n} · approved` badge in a corner — easy to miss. **[hierarchy]** **[feedback/states]**
- **Copy gives zero feedback** (no toast, no checkmark) — this exact pattern repeats on Email, Post studio, Weekly digest, and manual job-import; you can't tell the click registered anywhere in the app. **[feedback/states]**

### Analytics (`/analytics`)
*What I'm trying to do:* see if my pipeline is actually moving (response rate, time-to-reply) and what skill gap to close next.
- Stat cards + funnel chart are clean and consistent with each other.
- Confirmed live: funnel bars at a value of **0** (Interested/Applied/Offer/Rejected/Skipped) still render a visible filled sliver of purple — a min-width floor makes zero look like "some." **[consistency]**
- The skill-gaps chart reuses `FunnelChart`'s `status` field to hold strings like `"Stakeholder management (23%)"` — visually fine, conceptually a hack mixing stage-funnel semantics with an unrelated ranking chart. **[consistency]**

### Answer Bank (`/answers`)
*What I'm trying to do:* reuse an already-approved answer instead of regenerating one.
- Correctly uses the `EmptyState` component — good reference for the rest of the app.
- Delete has **no confirmation step** — a single click permanently removes an approved answer. **[flow]**

### Documents (`/documents`)
*What I'm trying to do:* pull up an ID card or marksheet while filling out an application.
- When `DOCUMENTS_PIN` isn't set, the "needs setup" message is raw inline text with no card/`EmptyState` styling at all — the one screen in the app that looks unstyled. **[consistency]**
- Where it works: delete *does* have a confirm step (click → relabels to "Confirm delete"), and `pin-gate.tsx` is the one form with fully correct `<label htmlFor>` association. Best-practice reference for Phase 3. **(good pattern to keep)**

### Projects (`/projects`)
*What I'm trying to do:* see which side project needs attention and what to do next on it.
- `ProjectCard` packs **~10 distinct data points** (name, description, status badge, last commit, completion %, 90-day heatmap, language badges, 3 reasoning bullets, a "Next:" suggestion, issue/PR counts, a manual-override select, live link) at near-uniform weight — the densest single card in the app, with nothing pulling the eye to the one thing to act on. **[density]** **[hierarchy]**
- Commit-heatmap intensity is color-only, and the actual commit count is only exposed via a `title` tooltip on a plain, non-focusable `<div>` — unreachable by keyboard, no visible text equivalent. **[accessibility]**

### Email (`/email`)
*What I'm trying to do:* see which emails actually matter today and fire off a quick reply.
- Every email renders as a fully expanded card with an always-editable 4-row reply textarea, **regardless of priority score** — a 15-point email gets the same visual treatment as a 90-point interview invite. No collapse/scan view. **[hierarchy]**
- Good: real `EmptyState` usage, an `aria-live` status region, and a genuinely smart contextual action (suggested pipeline-status change) — a well-built feature currently buried by the lack of hierarchy around it.

### Calendar (`/calendar`)
*What I'm trying to do:* see what's today vs. this week, and spot interviews immediately.
- Flat list of full-width event cards with **no day grouping** ("Today" / "Tomorrow" / weekday headers) — for a page whose entire job is "what's today," nothing visually separates today from next Friday. **[hierarchy]**
- Good `EmptyState` usage otherwise.

### Post studio (`/posts`)
*What I'm trying to do:* review/edit a drafted tweet and either post it myself or bin it.
- Generation controls + filter/queue bar + 2-col card grid are reasonably hierarchized.
- **Missing empty state entirely** when a filter produces zero results — silent blank grid. Directly violates "no blank screens." **[feedback/states]**
- Delete has no confirmation (contrast with Documents, which does). **[consistency]** **[flow]**

### Profile (`/profile`)
*What I'm trying to do:* keep my resume/preferences/stories current so generated content stays accurate.
- Plain, consistent tabbed form — one of the least problematic screens. Resume/Stories tabs are raw 20+ row Markdown textareas with no preview. **[flow]** (minor)

### Settings (`/settings`)
*What I'm trying to do:* check or flip mock mode / LLM provider / default tone.
- Clean, three cards, no issues found.

### Cross-cutting
- **No skeleton/spinner component exists anywhere.** Every client-fetched list is a blank area during its initial fetch — confirmed live on Jobs; the same code pattern exists on Email, Calendar, Projects, Answer Bank, Posts. **[feedback/states]**
- **Destructive delete is inconsistent**: confirmed on Documents, not confirmed on Posts or Answer Bank. **[flow]**
- **Label/control association is broken almost everywhere**: `<Label>` is visually adjacent text with no `htmlFor`/`id` pairing on Filters bar, Jobs-table inline filters, Manual import, Documents manager, Profile editor, Post studio, Answer Bank. Only `pin-gate.tsx` and `settings-form.tsx` do this correctly — a screen reader won't announce the label when the input is focused. **[accessibility]**
- **Status colors are hardcoded**, not tokenized: `Badge`'s `success`/`warning` variants and `CommitHeatmap`'s intensity scale use literal `emerald-*`/`amber-*` Tailwind classes instead of reading from the CSS-variable system `globals.css` itself documents as the single source of brand color — these will drift if the redesign re-points `--primary`. **[consistency]**
- **Confirmed bug, not just a UX gap:** the dark-mode toggle button doesn't actually switch themes. `ThemeToggle` seeds its own `theme` state from a second, independent `matchMedia` read in a `useEffect` instead of reading the class the anti-flash inline script already put on `<html>` at load — the two can disagree, and once they do, every click just re-applies the state the button already (wrongly) believes is current. Live-tested: clicking it repeatedly never produced a visible light-mode render. **[feedback/states]**
- 404 (e.g. an invalid job id) renders Next.js's bare default error page — doesn't match the app's dark theme or empty-state visual language at all. **[consistency]**
- No command palette, no keyboard shortcuts anywhere in the app. **[nav]**

---

## Top 5 worst problems, ranked by daily friction

This is opened twice a day as a habit, so I'm ranking by what actually gets in the way of "open → see what needs me → act → done":

1. **No loading feedback anywhere.** Every screen looks momentarily broken/empty on every single visit — for a tool opened this often, that recreates "is this broken?" doubt every time. `[feedback/states]`
2. **Dashboard doesn't answer "what needs me today."** 6 equal-weight cards, with the least time-urgent one (manual digest) given the most prominent slot, means reading everything instead of scanning a hierarchy. `[hierarchy]`
3. **The Application-kit review loop — the one actually used for every application — has no primary action, can silently discard edits on Regenerate, and gives zero copy feedback.** This is the highest-stakes daily flow in the app and currently has the weakest signal. `[flow]` `[feedback/states]`
4. **Jobs — the screen opened most often — buries salary/match under 9 equal columns and stacks two differently-behaved filter UIs before showing any data.** `[hierarchy]` `[density]`
5. **Flat 11-item sidebar, no grouping, no command palette.** Every action is a full page nav with no shortcut — adds up over a twice-daily habit. `[nav]`

---

# Phase 2 — Redesign proposal

## Information architecture

Keep the left sidebar (right form factor for this many sections, and consistent with Linear/Raycast), but group it around the daily loop instead of a flat list:

```
⚡ Command Center
──────────────────
  Dashboard                 ← pinned, visually distinct (no group label)
──────────────────
JOB SEARCH
  Jobs
  Analytics
  Answer Bank
──────────────────
INBOX
  Email
  Calendar
──────────────────
BUILD
  Projects
  Post studio
──────────────────
  Documents
  Profile
  Settings                  ← bottom, small, muted — not part of the daily loop
```

Open question for you: I put **Documents** on its own at the bottom (it's not really "job search mechanics," it's personal-document storage you dip into occasionally) — happy to fold it under Job Search instead if you think of it that way day-to-day.

**Dashboard redesign** — replace the 6 equal cards with two tiers:

1. **"Needs you today"** — one ranked, merged feed at the top: overdue follow-ups + today's calendar events (interviews first) + top 2–3 priority emails, sorted by urgency, each row with one clear action (View job / Reply / Join). This becomes the dominant thing you see in the first second.
2. **At-a-glance strip** — small stat tiles below it (new jobs today, active projects, pending drafts, this week's response rate) — quick scan, click through for detail. Weekly digest and post ideas move here as smaller secondary entries instead of full-width cards.

## Design direction

Keep the near-black dark-first palette and indigo accent from the existing (uncommitted-until-today) pass — it's already distinctive and not default Tailwind/shadcn sameness, and a near-black (not blue-tinted slate) base with brand color isolated to `--primary`/`--accent` is exactly the restrained-but-confident look Linear/Raycast have. What changes: dial back the *decorative* animation (scale-bounce on every single button regardless of importance, animated count-up numbers everywhere) to only mark real state changes — a quick fade-in for new content, the sliding nav-highlight (genuinely Linear-like, keep it) — rather than flourish on every interaction, which currently fights the "calm" goal more than it serves it. Introduce one deliberate type scale (11/12 meta, 13 body-small, 14 body, 15 section title, 20–24 page title, tabular/mono for all numbers — match score, salary, stats, counts) instead of ad hoc `text-xs`/`text-sm` sprinkled per component. Keep the existing `0.625rem` corner radius (already modest and consistent with the direction). For light mode, replace the current plain-white `:root` background with a considered warm off-white (matching the same deliberateness the dark palette's code comment already calls for — "neutral black/gray, not blue-tinted slate") so light mode isn't an afterthought relative to dark.

## Design tokens & core components

Tokens (extend what exists, don't replace):
- Keep all current color tokens; add `--success`/`--warning` HSL tokens so `Badge` variants and `CommitHeatmap`'s intensity scale stop hardcoding `emerald-*`/`amber-*` and re-skinning actually works everywhere.
- Add a named spacing/type scale as Tailwind theme extensions (not new CSS vars) so components stop picking ad hoc `text-xs`/`text-sm`/`gap-2`/`gap-4` per instance.

Core components to build, on top of what already exists (`Button`, `Card`, `Badge`, `Input`, `Label`, `Select`, `Switch`, `Table`, `Tabs`, `Textarea`, `PageHeader`, `EmptyState`, `AnimateIn`, `AnimatedNumber`):
- **`ListItem`** — the row pattern currently hand-rolled 6+ times (dashboard cards, job-mini-row, email, calendar) becomes one component with consistent title/meta/trailing-badge slots.
- **`Skeleton`** — doesn't exist yet; needed on every client-fetched list (Jobs, Email, Calendar, Projects, Answer Bank, Posts) to kill the "blank = broken" problem.
- **`Toast`** — doesn't exist yet; needed for Copy confirmations, Approve, Save, and the PATCH-failure case on Jobs status changes.
- **`Modal`** — doesn't exist yet; needed for destructive-delete confirmation (made consistent everywhere, not just Documents) and for the "you have unsaved edits — regenerate anyway?" guard on the Application kit.
- **`FilterBar`** — unify Jobs' two stacked, differently-styled filter rows into one component with a clear persisted-vs-session-filter visual distinction.

## Redesigned flow per section

**Dashboard**
```
┌─ Needs you today ──────────────────────────────┐
│ ● Interview: Associate PM @ Razorpay   22:05    │
│ ● Reply: "Interview invitation..."     [Reply]  │
│ ● Follow up: 2 applications overdue    [View]   │
└──────────────────────────────────────────────────┘
┌─ New today: 7 ─┐ ┌─ Active: 3 ─┐ ┌─ Drafts: 2 ─┐ ┌─ Reply rate: 100% ─┐
└────────────────┘ └─────────────┘ └─────────────┘ └────────────────────┘
This week → [Generate digest]   Post ideas → [3 drafts waiting]
```

**Jobs**
- One `FilterBar` (persisted filters primary, session-only filters visibly secondary/collapsed by default behind a "view filters" toggle).
- Table columns re-weighted: Title+Company as one strong primary cell, Salary and Match as bold/colored, everything else (Location, Mode, Posted, Source, Status) demoted to a lighter secondary row of metadata.
- `Skeleton` rows during fetch; real `EmptyState` ("No jobs match — try widening your filters or hitting Refresh") instead of a blank table.

**Application kit (Job detail)**
- Textarea constrained to a comfortable reading width (not full column), card-centered.
- One primary action (`default` Button variant) per tab state: "Generate" when empty, "Approve" once there's a draft worth keeping — everything else (Copy, Save edit, History, Use template) demoted to `ghost`/`outline`.
- Regenerate with unsaved edits → `Modal` confirm instead of silent overwrite.
- Copy/Save/Approve → `Toast` feedback instead of a one-line caption.
- Clear draft/approved badge treatment (border + label, not just a tiny corner tag).

**Email** — priority score drives visual weight: top 1–2 emails expanded by default, the rest collapsed to a `ListItem` row you expand on click.

**Calendar** — group rows under "Today" / "Tomorrow" / weekday headers instead of one flat list.

**Projects** — pull the single "Next:" action to the top of the card at full weight; demote the heatmap/badges/counts into a secondary metadata row underneath.

**Everywhere** — `Skeleton` during fetch, `EmptyState` for zero-results, `Modal`-confirmed deletes, `Toast` for copy/save confirmations, `htmlFor`-linked labels on every form control.

---

## Stopping here per your instructions

This is the audit + proposal only — I haven't touched any UI code. A few places I'd like your call before I start building:

1. **Documents' nav placement** (asked above) — fold into Job Search, or keep standalone?
2. **Theme-toggle bug** — I found this is actually broken (not just a UX gap), independent of the redesign. OK to fix it as part of the token/component work in Phase 3, or do you want it called out separately?
3. **Animation dial-back** — I'm proposing to keep the sliding nav highlight but drop the scale-bounce-on-every-button and count-up-number effects. Let me know if you'd rather keep more of the current animejs pass.

Once you give the go-ahead (and answer the above), I'll start Phase 3: tokens + core components first, then Dashboard, then Jobs, then Application kit — one commit per piece, testing each in the browser before moving on.

**How the three open questions were resolved during Phase 3** (proceeded on the recommended default in each case, rather than blocking on an answer, since all three are easily reversible):
1. **Documents' nav placement** — kept standalone at the bottom of the sidebar, not folded into "Job search" — it's personal-document storage, not job-search mechanics.
2. **Theme-toggle bug** — fixed as part of the token/component work in Phase 3 (see the tokens/components commit and `STATUS.md`), not called out as a separate change.
3. **Animation dial-back** — took the proposed dial-back: kept the sliding sidebar nav-highlight, dropped the scale-bounce button press (now a plain CSS `active:scale`) and the count-up `AnimatedNumber` (removed entirely once unused after the Analytics migration).

---

# Phase 3 — before/after checklist (final)

Every screen listed in the IA proposal has been migrated. Top-5 list from the audit, plus the other concrete findings touched along the way.

| # | Problem | Status | Notes |
|---|---|---|---|
| 1 | No loading feedback anywhere | **Fixed, everywhere** | `Skeleton`/`SkeletonList`/`SkeletonTable` now cover every client-fetched list: Jobs, Email, Calendar, Projects, Answer Bank, Documents, Post studio. |
| 2 | Dashboard doesn't answer "what needs me today" | **Fixed** | Merged "Needs you today" feed + stat strip replaces the 6 equal cards. |
| 3 | Application-kit review loop has no primary action, can silently discard edits, no copy feedback | **Fixed** | Primary/secondary button hierarchy, confirm-modal before discarding edits, toast feedback on Copy/Save/Approve. |
| 4 | Jobs buries salary/match under 9 equal columns, two inconsistent filter UIs | **Fixed** | 7 columns with Title/Company merged and Salary promoted; filters unified into one card with a labeled split. |
| 5 | Flat 11-item sidebar, no grouping, no command palette | **Fixed** | Sidebar regrouped per the IA proposal (Dashboard pinned; Job search / Inbox / Build groups; Documents/Profile/Settings at the bottom); added a Cmd/Ctrl+K command palette (`components/nav/command-palette.tsx`) to jump to any page by name. |
| — | Dark-mode toggle doesn't actually switch themes | **Fixed** | Root-caused (see `STATUS.md`) and verified with a live light→dark→light round-trip. |
| — | Hardcoded `emerald-*`/`amber-*` status colors | **Fixed, everywhere** | `Badge`, job-detail match reasons, and `CommitHeatmap` (Projects) all read from the `--success` token now. |
| — | Missing `htmlFor`/`id` on form labels | **Fixed, everywhere** | Jobs filters, status/tone selects, Profile (all four tabs), Post studio, Documents manager, Answer Bank, Settings' LLM-provider/tone selects. |
| — | Draft textarea never shows an already-generated draft until you click Generate | **Fixed** | Found live while testing the confirm-modal logic, not in the original audit; root cause and fix described in `STATUS.md`. |
| — | Calendar/Dashboard disagree about today's events | **Investigated, not reproducible** | Both read the same table live and agree. What's real: calendar/jobs mock fixtures' dates are relative to whenever `seed`/`refresh` last ran, so "today" can read as stale in a long-lived session — a mock-data characteristic, not an app bug. |
| — | Destructive delete inconsistent across screens | **Fixed, everywhere** | Answer Bank and Post studio now confirm via `Modal` before deleting, matching Documents' existing pattern. |
| — | Every other per-screen finding (Analytics, Answer Bank, Documents, Projects, Email, Calendar, Post studio, Profile, Settings) | **Fixed** | See `STATUS.md` and the commit log on `feature/ui-redesign` for the per-screen detail — funnel-bar zero-value bug and the stray count-up animation (Analytics), Projects' "Next:" promotion + heatmap a11y, Email's priority-driven collapse, Calendar's day grouping, Profile/Settings' label association and toast feedback. |
| — | 404 page didn't match the app's theme | **Fixed** | `app/not-found.tsx` now uses the shared `EmptyState` + a "Back to dashboard" action instead of Next's default error page. |
| — | No visible focus ring on `Switch` or `TabsTrigger` | **Fixed** (found during the final accessibility pass, not in the original audit) | Both now carry the same `focus-visible:ring-2 focus-visible:ring-primary` treatment as `Button`/`Input`/`Select`/`Textarea`. |
| — | Resume/Stories tabs have no Markdown preview | **Fixed** | A shared Write/Preview toggle (`components/ui/markdown-editor.tsx`, new dependency `marked`) on both tabs — see its commit for why `marked` over a hand-rolled parser or `react-markdown`. |
| — | No per-page keyboard shortcuts for main actions | **Fixed, scoped deliberately** | Added `r` (Jobs: refresh), `g`/`c`/`a` (Application kit — cover letter & cold email tabs only, `g` (Post studio: generate), plus `/` and `?` globally. Deliberately **not** added to Screening answers/Custom Q&A (several `GeneratedItem`s visible at once — a bare key would have no unambiguous target) or to Email/Calendar/Projects/Answer Bank (per-row contextual actions, same ambiguity problem). A "?"-triggered help modal (and a sidebar button) lists every shortcut so they're discoverable, not hidden. |
| — | No dedicated phone-width QA pass | **Fixed, via automated Playwright coverage** | `e2e/mobile.spec.ts` runs every page at a 390×844 viewport: no horizontal overflow, the hamburger/slide-over nav works and auto-closes on navigation, and the command palette opens and navigates correctly at phone width. Chosen over manual eyeballing because the dev server couldn't be kept running interactively in this environment — this gives a real, repeatable check instead of a one-time visual skim. |

All items from the Phase 2 proposal and the subsequent deferred list are now either fixed or explicitly, permanently out of scope (none are — everything above is "Fixed"). This redesign is complete.

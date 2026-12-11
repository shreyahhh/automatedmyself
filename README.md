# Command Center

A personal career and productivity dashboard for a job search in product management / software engineering: job aggregation, an application kit (cover letters, screening answers, cold emails), a GitHub project tracker, email/calendar triage, and a content studio for job-search posts — all running on local mock data by default, switching to real free-tier data sources once you add credentials.

Everything here runs locally. Nothing is ever sent, posted or submitted automatically — the app only drafts; you copy, paste, approve or click "post" yourself.

## Quick start

```powershell
npm install
npm run seed      # applies the DB schema and seeds mock data
npm run dev        # http://localhost:3000
```

That's it — the app works fully on mock data with zero configuration. To switch any module to real data, see `SETUP.md`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the app locally |
| `npm run seed` | Applies DB migrations and seeds mock data (safe to re-run) |
| `npm run refresh` | Runs every data fetcher once (jobs, GitHub, email, calendar) |
| `npm run build` | Production build |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | Playwright smoke test (builds + starts the app itself) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run auth:google` | One-time Google OAuth setup for Gmail/Calendar (see `SETUP.md`) |

## Architecture

- **Next.js 15 (App Router) + TypeScript (strict) + Tailwind**, with hand-authored shadcn/ui-style components in `components/ui/`.
- **SQLite via `@libsql/client` + Drizzle ORM** (`data/app.db`, gitignored). Schema in `lib/db/schema.ts`, migrations in `drizzle/`.
- **Personal data** lives only in `data/profile/` (gitignored) and `.env` (gitignored). Sample/placeholder copies are committed under `data/profile.example/` and loaded automatically until you add your own.
- **Pluggable `LLMProvider`** (`lib/llm/`): `mock` (canned text, default), `ollama` (local, free), `copy-prompt` (builds a ready-to-paste prompt + a paste-back box, for using a chat subscription instead of an API). Every generated item also has a no-LLM fill-in-the-blank **template** fallback.
- **Modules**, one folder per domain under `lib/`: `jobs/` (sources, dedupe, filters, salary estimation, match scoring), `kit/` (application kit generation), `github/` (project tracker), `email/` + `google/` (Gmail/Calendar), `posts/` (content studio).
- **Mock mode** (`MOCK_MODE`, also toggleable in Settings) is a master switch: when on, every module reads from in-repo fixtures instead of the network, so the app is fully usable and testable offline.
- External calls are cached in a shared `http_cache` DB table for 1 hour and tagged with a descriptive User-Agent; each data source is isolated so one broken fetch never breaks the rest of a page.

See `PLAN.md` for the original file-structure/schema plan, `DECISIONS.md` for judgment calls made while building this, and `STATUS.md` for what's done and what's known to be incomplete.

## Using this as a template

This was built as one person's job-search dashboard, but the module/data/UI patterns are generic enough to fork for a different personal dashboard. To rebrand and adapt it:

1. **Name and tagline.** Set `APP_NAME` / `APP_TAGLINE` in `.env` — they drive the sidebar, the mobile header, and the page `<title>`. No code changes needed.
2. **Brand color and dark mode.** Every button, link, active nav item, badge, and focus ring reads from the CSS variables in `app/globals.css` (`--primary`, `--accent`, etc.) — change `--primary`/`--primary-foreground` in both the `:root` and `.dark` blocks to re-skin the whole app in one place. Dark mode itself (the `.dark` class, the toggle in the sidebar, the anti-flash `<script>` in `app/layout.tsx`) needs no changes — it already applies to whatever colors you put there.
3. **Your own data.** Copy `data/profile.example/` to `data/profile/` and replace the resume/stories/preferences with real ones (or use the in-app Profile page) — see `SETUP.md`.
4. **Swap or drop modules.** Each domain lives in its own `lib/<module>/` + `components/<module>/` + `app/<module>/page.tsx` + an entry in `components/nav/sidebar.tsx`'s `links` array. Deleting a module means removing those four things; adding one means copying that pattern from the closest existing module (e.g. `projects/` for a simple fetch-and-display module, `kit/` for one with LLM generation).
5. **Region-specific defaults.** This was built for an India-based job search, so currency formatting (`₹`/INR/LPA), `lib/time.ts`'s `Asia/Kolkata` timezone, `data/salary_baselines.yaml`, and the Adzuna/company-slug assumptions in `data/companies.yaml` are India-specific and were intentionally *not* genericized — adjust those directly if you're adapting this for another market.
6. **License.** MIT (see `LICENSE`) — fork freely, no attribution required, no warranty.

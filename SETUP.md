# Setup

The app works out of the box in mock mode. Everything below is optional, free, and needs no credit card. Do as much or as little of this as you want — each piece is independent.

1. Copy the env template:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Copy your real profile data in (or just use the Profile page in the app, which writes these files for you):
   ```powershell
   Copy-Item -Recurse data\profile.example data\profile
   ```
   Then edit `data/profile/profile.yaml`, `resume.md` (or drop in a `resume.pdf`), `stories.md`, and `job_preferences.yaml` with your real information.

## Turning off mock mode

Set `MOCK_MODE=false` in `.env` (or flip the toggle on the Settings page). Each module below only does anything once mock mode is off **and** its own credentials are set — everything else keeps using fixtures.

---

## 1. Ollama (free, local AI text generation)

1. Install Ollama from https://ollama.com (Windows installer).
2. Pull a model:
   ```powershell
   ollama pull llama3.1:8b
   ```
3. In `.env`, set:
   ```
   LLM_PROVIDER=ollama
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=llama3.1:8b
   ```
4. Or set the provider from the Settings page instead of `.env`.

If Ollama isn't reachable when you try to generate something, the app automatically falls back to copy-prompt mode for that one generation.

**Copy-prompt mode** needs no install at all: set `LLM_PROVIDER=copy-prompt` (or pick it in Settings). The app builds the full prompt, gives you a Copy button, and a box to paste the result back into — handy for using an existing claude.ai/ChatGPT subscription for free instead of an API key.

---

## 2. Adzuna (free developer account — adds Indian job listings)

1. Go to https://developer.adzuna.com/ and sign up for a free account (no card required).
2. Create an app to get an **App ID** and **App Key**.
3. In `.env`:
   ```
   ADZUNA_APP_ID=your-app-id
   ADZUNA_APP_KEY=your-app-key
   ```
4. The Adzuna source turns itself on automatically once both are set — nothing else to configure.

---

## 3. Jooble + Careerjet (free — job aggregators with broad Indian-portal coverage)

These two aggregate listings from thousands of job sites each (including most major Indian portals like Naukri/Shine/Monster) under their own agreements with those sites — a legitimate way to get that coverage without scraping those sites directly yourself.

**Jooble:**
1. Go to https://jooble.org/api/about and request a free API key (issued on request, reviewed per project).
2. In `.env`:
   ```
   JOOBLE_API_KEY=your-key
   ```

**Careerjet:**
1. Go to https://www.careerjet.com/partners/api and sign up for a free affiliate API key (non-commercial/personal use).
2. In `.env`:
   ```
   CAREERJET_AFFID=your-affid
   ```

Both turn themselves on automatically once their key is set. Neither has been run against a real key yet (built against each provider's documented request/response shape, same unverified-until-you-have-a-key caveat as Adzuna) — if a response field doesn't match what's documented here, check `lib/jobs/sources/jooble.ts` / `careerjet.ts` against whatever your account actually returns.

**Google Custom Search** (free, 100 queries/day — official API, not scraping Google's search pages):
1. Go to https://programmablesearchengine.google.com/, create a new search engine, and configure which sites it searches (e.g. add `naukri.com`, `linkedin.com/jobs`, `indeed.com`, `internshala.com`, or any job board you want covered) — this is where "which sites" is actually decided, not in code.
2. Copy its **Search engine ID**.
3. Go to https://console.cloud.google.com/apis/credentials, enable the **Custom Search API**, and create an API key.
4. In `.env`:
   ```
   GOOGLE_SEARCH_API_KEY=your-api-key
   GOOGLE_SEARCH_ENGINE_ID=your-search-engine-id
   ```
5. Search results are snippets, not structured job postings, so title/company/posted-date are a best-effort parse (same caveat as the HN source) — check `lib/jobs/sources/googleSearch.ts` if results look off.

---

## 4. GitHub token (optional — raises the API rate limit for the Projects tracker)

The GitHub REST API works unauthenticated (60 requests/hour), which is enough for a handful of repos. For more headroom:

1. Go to https://github.com/settings/personal-access-tokens/new (fine-grained tokens).
2. Give it a name like `command-center-readonly`, pick **Public repositories (read-only)** (or your specific repos), and leave every permission at its default **read-only**/none — this app never writes to GitHub.
3. Generate it and copy the token.
4. In `.env`:
   ```
   GITHUB_TOKEN=github_pat_...
   GITHUB_USERNAME=your-github-username
   ```

---

## 5. Google OAuth (Gmail readonly + drafts, Calendar readonly)

This uses the free "Desktop app" OAuth flow — no billing needed for personal use at this scale.

1. Go to https://console.cloud.google.com/, create a new project (or reuse one).
2. **APIs & Services → Library**: enable the **Gmail API** and the **Google Calendar API**.
3. **APIs & Services → OAuth consent screen**: choose **External**, fill in the required fields (app name, your email), and add yourself as a **test user**. You don't need to submit it for verification for personal use.
4. **APIs & Services → Credentials → Create Credentials → OAuth client ID**, application type **Desktop app**. Copy the **Client ID** and **Client Secret**.
5. In `.env`:
   ```
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   ```
6. Run the one-time auth flow:
   ```powershell
   npm run auth:google
   ```
   It prints a URL — open it, sign in, and approve access. A short-lived local server on `127.0.0.1:53682` catches the redirect and saves your token to `data/google-token.json` (gitignored), then the script exits on its own.
7. Turn off mock mode (Settings page, or `MOCK_MODE=false`) to start using real Gmail/Calendar data.

The app only ever **reads** Gmail/Calendar and **creates Gmail drafts** — it never sends email, and the `gmail.send` scope isn't even requested.

Once this is set up, the Jobs page also gets a **Gmail job alerts** source for free (`lib/jobs/sources/gmailAlerts.ts`) — it scans your inbox for job-alert digest emails (LinkedIn/Naukri/Indeed/Internshala/Shine/Monster) using the `gmail.readonly` scope you already granted above, and pulls out job links. No extra setup, no new permission. Digest emails are unstructured HTML, so titles/companies are a best-effort anchor-text parse (same caveat as the HN source) — it'll miss senders not in that list and occasionally get a title/company split wrong.

---

## 6. Supabase (free tier — private document storage for ID cards, marksheets, etc.)

This is the **Documents** page: a place to upload sensitive personal files that stays out of git entirely. The app never stores the file bytes locally or in this repo — only a filename/category/size record in your local DB; the actual file lives in a private bucket in your own Supabase project.

1. Go to https://supabase.com, sign up free (no card), and create a new project (pick any name/region/password — you won't need the DB password for this).
2. **Project Settings → Data API** (or **API** in older dashboards): copy the **Project URL**.
3. **Project Settings → API Keys**: copy the **service_role** key (not the `anon`/public one — the service role key is what lets the app's server-side code manage the bucket without building full user auth; it must never be put anywhere a browser can read it, which is why it only ever lives in `.env` and server-only route handlers).
4. **Storage** (left sidebar) → **New bucket** → name it `documents` (or anything, then match it below) → **leave "Public bucket" turned OFF**. This is the step that actually keeps your files private — double-check it after creating the bucket.
5. In `.env`:
   ```
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   SUPABASE_DOCUMENTS_BUCKET=documents
   ```
6. Pick a passcode and set it too:
   ```
   DOCUMENTS_PIN=some-passcode-only-you-know
   ```
   The Documents page stays locked behind this passcode (asked once per browser session) even though the rest of the app has no login at all — leave it unset and the page just stays permanently locked rather than defaulting to open.
7. That's it — no mock mode distinction here, since there's no sensible fixture for "your real ID documents." The page simply won't work until all three `SUPABASE_*` variables and `DOCUMENTS_PIN` are set.

Supported files: PDF, JPEG, PNG, WebP, HEIC, up to 20MB each. Downloads go through a signed URL that expires after 60 seconds — the app never hands out a permanent public link.

---

## Everything else

Greenhouse, Lever, Ashby, Remotive, RemoteOK and Hacker News "Who is hiring" need no setup or keys at all — they're on by default once mock mode is off. `data/companies.yaml` lists which companies the Greenhouse/Lever/Ashby adapters check; add, remove or fix slugs there (a 404 for one company only skips that company, it won't break the rest of the refresh).

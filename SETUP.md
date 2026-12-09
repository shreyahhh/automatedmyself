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

## 3. GitHub token (optional — raises the API rate limit for the Projects tracker)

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

## 4. Google OAuth (Gmail readonly + drafts, Calendar readonly)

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

---

## Everything else

Greenhouse, Lever, Ashby, Remotive, RemoteOK and Hacker News "Who is hiring" need no setup or keys at all — they're on by default once mock mode is off. `data/companies.yaml` lists which companies the Greenhouse/Lever/Ashby adapters check; add, remove or fix slugs there (a 404 for one company only skips that company, it won't break the rest of the refresh).

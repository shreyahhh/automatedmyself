# PLAN

## File structure

```
app/
  layout.tsx, page.tsx            # root layout + Home dashboard (Phase 7)
  jobs/page.tsx, jobs/[id]/page.tsx
  projects/page.tsx
  email/page.tsx
  calendar/page.tsx
  posts/page.tsx
  profile/page.tsx
  settings/page.tsx
  api/jobs/route.ts, api/jobs/[id]/route.ts, api/jobs/refresh/route.ts
  api/projects/route.ts, api/projects/refresh/route.ts
  api/email/route.ts, api/calendar/route.ts
  api/posts/route.ts
  api/llm/generate/route.ts
  api/profile/route.ts
  api/settings/route.ts
components/
  ui/            # shadcn/ui primitives
  nav/, jobs/, projects/, email/, posts/, dashboard/, profile/
lib/
  db/schema.ts, db/client.ts, db/seed.ts
  jobs/sources/{types,greenhouse,lever,ashby,remotive,remoteok,hn,adzuna,manual}.ts
  jobs/{dedupe,filters,salary,matchScore,refresh}.ts
  llm/{provider,ollama,copyPrompt,mock,index}.ts
  github/{client,activity,completion}.ts
  email/{gmail,priority}.ts
  calendar/google.ts
  posts/generator.ts
  cache/httpCache.ts
  time.ts, config.ts
data/
  profile.example/{resume.md,profile.yaml,stories.md,job_preferences.yaml}
  companies.yaml, salary_baselines.yaml, fx_rates.yaml
drizzle/            # generated migrations
tests/unit/*.test.ts
e2e/smoke.spec.ts
```

## DB schema (Drizzle + libsql, `data/app.db`)

- `jobs`: id, title, company, location, workMode, salaryMin/Max/Currency/Period, salaryEstimatedMin/Max, isSalaryEstimated, postedAt, dateUnknown, sources (json), applyUrl, description, requiredSkills (json), seniority, mentionsCoverLetter, mentionsScreeningQuestions, matchScore, matchReasons (json), status, dedupeKey, createdAt, updatedAt
- `generatedContent`: id, jobId (nullable, for posts not tied to a job), kind (cover_letter|answer|cold_email|custom_qa), tone, question (nullable), content, version, approved, createdAt
- `answerBank`: id, question, answer, source(jobId nullable), approved, createdAt
- `projects`: id, repoFullName, name, description, activityStatus, completionPct, completionReasoning (json), manualStatus (nullable), lastCommitAt, languages (json), openIssues, openPRs, hasTests, hasCI, deployUrl, commitHeatmap (json), nextSuggestion, updatedAt
- `emails`: id, gmailId, threadId, subject, fromAddr, snippet, priorityScore, priorityReason, linkedJobId, summary, suggestedReply, draftSaved, receivedAt
- `calendarEvents`: id, googleEventId, title, start, end, isInterview, linkedJobId
- `posts`: id, content, format, status, pillar, threadParts (json), createdAt, updatedAt
- `settings`: key (pk), value (json/text)
- `httpCache`: id, cacheKey (unique), source, fetchedAt, responseJson

## Core interfaces

`lib/jobs/sources/types.ts`
```ts
export type WorkMode = 'remote' | 'hybrid' | 'onsite' | 'unknown';
export interface NormalizedJob {
  dedupeKey: string; title: string; company: string; location: string | null;
  workMode: WorkMode;
  salaryMin?: number; salaryMax?: number; salaryCurrency?: string; salaryPeriod?: 'year' | 'month';
  postedAt: string | null; dateUnknown: boolean;
  source: string; sourceUrl: string; applyUrl: string;
  description: string; requiredSkills: string[]; seniority?: string;
  mentionsCoverLetter: boolean; mentionsScreeningQuestions: boolean;
}
export interface JobFilters { postedWithinHours: number; roles: string[]; locations: string[]; companies?: string[]; }
export interface JobSource { name: string; fetch(filters: JobFilters): Promise<NormalizedJob[]>; }
```

`lib/llm/provider.ts`
```ts
export interface LLMRequest { systemPrompt: string; userPrompt: string; }
export type LLMResult = { mode: 'direct'; text: string } | { mode: 'copy-prompt'; prompt: string };
export interface LLMProvider { name: string; generate(req: LLMRequest): Promise<LLMResult>; }
```

Provider chosen by `settings.llmProvider` (`mock` | `ollama` | `copy-prompt`), via `lib/llm/index.ts` factory. Mock mode (`settings.mockMode`) also forces all `JobSource`/GitHub/Gmail/Calendar clients to read from fixtures instead of the network.

## Work order

Phases 1-8 exactly as specified in `overnight_prompt.md` section 4, committing after each working step. `STATUS.md` tracks progress; `DECISIONS.md` and `MORNING_TODO.md` capture judgment calls and manual follow-ups as they come up.

import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const jobs = sqliteTable("jobs", {
  id: text("id").primaryKey(),
  dedupeKey: text("dedupe_key").notNull(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  location: text("location"),
  workMode: text("work_mode").notNull().default("unknown"), // remote|hybrid|onsite|unknown
  salaryMin: real("salary_min"),
  salaryMax: real("salary_max"),
  salaryCurrency: text("salary_currency"),
  salaryPeriod: text("salary_period"), // year|month
  isSalaryEstimated: integer("is_salary_estimated", { mode: "boolean" }).notNull().default(false),
  salaryEstimatedMinLpa: real("salary_estimated_min_lpa"),
  salaryEstimatedMaxLpa: real("salary_estimated_max_lpa"),
  salaryEstimationReason: text("salary_estimation_reason"),
  postedAt: text("posted_at"), // ISO
  dateUnknown: integer("date_unknown", { mode: "boolean" }).notNull().default(false),
  sources: text("sources", { mode: "json" }).$type<{ name: string; url: string }[]>().notNull(),
  applyUrl: text("apply_url").notNull(),
  description: text("description").notNull(),
  requiredSkills: text("required_skills", { mode: "json" }).$type<string[]>().notNull().default([]),
  seniority: text("seniority"),
  roleCategory: text("role_category"), // PM|APM|Engineer|Founder's Office|Analyst|Other
  mentionsCoverLetter: integer("mentions_cover_letter", { mode: "boolean" }).notNull().default(false),
  mentionsScreeningQuestions: integer("mentions_screening_questions", { mode: "boolean" }).notNull().default(false),
  matchScore: integer("match_score").notNull().default(0),
  matchReasons: text("match_reasons", { mode: "json" }).$type<{ matches: string[]; gaps: string[] }>(),
  status: text("status").notNull().default("New"), // New|Interested|Applied|Interviewing|Offer|Rejected|Skipped
  statusUpdatedAt: text("status_updated_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const generatedContent = sqliteTable("generated_content", {
  id: text("id").primaryKey(),
  jobId: text("job_id"),
  kind: text("kind").notNull(), // cover_letter|answer|cold_email|custom_qa|post
  tone: text("tone").notNull().default("concise"), // concise|warm|formal
  question: text("question"),
  content: text("content").notNull(),
  version: integer("version").notNull().default(1),
  approved: integer("approved", { mode: "boolean" }).notNull().default(false),
  providerUsed: text("provider_used"),
  createdAt: text("created_at").notNull(),
});

export const answerBank = sqliteTable("answer_bank", {
  id: text("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  sourceJobId: text("source_job_id"),
  approved: integer("approved", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
});

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  repoFullName: text("repo_full_name").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  activityStatus: text("activity_status").notNull(), // Active|Slowing|Dormant|Archived
  completionPct: integer("completion_pct").notNull().default(0),
  completionReasoning: text("completion_reasoning", { mode: "json" }).$type<string[]>().notNull().default([]),
  manualStatus: text("manual_status"), // Complete|Paused|Active|null
  lastCommitAt: text("last_commit_at"),
  languages: text("languages", { mode: "json" }).$type<string[]>().notNull().default([]),
  openIssues: integer("open_issues").notNull().default(0),
  openPRs: integer("open_prs").notNull().default(0),
  hasTests: integer("has_tests", { mode: "boolean" }).notNull().default(false),
  hasCI: integer("has_ci", { mode: "boolean" }).notNull().default(false),
  deployUrl: text("deploy_url"),
  commitHeatmap: text("commit_heatmap", { mode: "json" }).$type<{ date: string; count: number }[]>().notNull().default([]),
  nextSuggestion: text("next_suggestion"),
  updatedAt: text("updated_at").notNull(),
});

export const emails = sqliteTable("emails", {
  id: text("id").primaryKey(),
  gmailId: text("gmail_id").notNull(),
  threadId: text("thread_id").notNull(),
  subject: text("subject").notNull(),
  fromAddr: text("from_addr").notNull(),
  snippet: text("snippet").notNull(),
  priorityScore: integer("priority_score").notNull().default(0),
  priorityReason: text("priority_reason"),
  linkedJobId: text("linked_job_id"),
  summary: text("summary"),
  suggestedReply: text("suggested_reply"),
  draftSaved: integer("draft_saved", { mode: "boolean" }).notNull().default(false),
  receivedAt: text("received_at").notNull(),
  // null | applied | interviewing | offer | rejected — a hiring-decision classification,
  // distinct from priorityScore (which is about how urgent/important, not what happened).
  outcome: text("outcome"),
  jobRelated: integer("job_related", { mode: "boolean" }).notNull().default(false),
  // Soft-hide only — this app's Gmail scope is read-only, it can never delete/trash the
  // real message. "Delete" in the UI means "stop showing this here."
  hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
});

export const calendarEvents = sqliteTable("calendar_events", {
  id: text("id").primaryKey(),
  googleEventId: text("google_event_id").notNull(),
  title: text("title").notNull(),
  start: text("start").notNull(),
  end: text("end").notNull(),
  isInterview: integer("is_interview", { mode: "boolean" }).notNull().default(false),
  linkedJobId: text("linked_job_id"),
});

export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),
  content: text("content").notNull(),
  format: text("format").notNull().default("single"), // single|thread|build_update
  status: text("status").notNull().default("Draft"), // Draft|Approved|Posted
  pillar: text("pillar").notNull(),
  threadParts: text("thread_parts", { mode: "json" }).$type<string[]>(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  filename: text("filename").notNull(),
  category: text("category").notNull().default("Other"), // Identity|Education|Financial|Other
  notes: text("notes"),
  storagePath: text("storage_path").notNull(), // path inside the private Supabase Storage bucket
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  uploadedAt: text("uploaded_at").notNull(),
});

export const httpCache = sqliteTable("http_cache", {
  id: text("id").primaryKey(),
  cacheKey: text("cache_key").notNull().unique(),
  source: text("source").notNull(),
  fetchedAt: text("fetched_at").notNull(),
  responseJson: text("response_json", { mode: "json" }).notNull(),
});

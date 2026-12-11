import path from "node:path";

export const ROOT_DIR = process.cwd();
export const DATA_DIR = path.join(ROOT_DIR, "data");
export const PROFILE_DIR = path.join(DATA_DIR, "profile");
export const PROFILE_EXAMPLE_DIR = path.join(DATA_DIR, "profile.example");
export const DB_PATH = path.join(DATA_DIR, "app.db");

function boolEnv(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (v === undefined) return fallback;
  return v === "1" || v.toLowerCase() === "true";
}

export const config = {
  appName: process.env.APP_NAME ?? "Command Center",
  appTagline: process.env.APP_TAGLINE ?? "Personal career and productivity dashboard",
  mockMode: boolEnv("MOCK_MODE", true),
  llmProvider: (process.env.LLM_PROVIDER ?? "mock") as "mock" | "ollama" | "copy-prompt",
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
  ollamaModel: process.env.OLLAMA_MODEL ?? "llama3.1:8b",
  githubToken: process.env.GITHUB_TOKEN ?? "",
  githubUsername: process.env.GITHUB_USERNAME ?? "",
  adzunaAppId: process.env.ADZUNA_APP_ID ?? "",
  adzunaAppKey: process.env.ADZUNA_APP_KEY ?? "",
  joobleApiKey: process.env.JOOBLE_API_KEY ?? "",
  careerjetAffid: process.env.CAREERJET_AFFID ?? "",
  googleSearchApiKey: process.env.GOOGLE_SEARCH_API_KEY ?? "",
  googleSearchEngineId: process.env.GOOGLE_SEARCH_ENGINE_ID ?? "",
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  supabaseUrl: process.env.SUPABASE_URL ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  documentsBucket: process.env.SUPABASE_DOCUMENTS_BUCKET ?? "documents",
  documentsPin: process.env.DOCUMENTS_PIN ?? "",
  timezone: "Asia/Kolkata",
  cacheTtlMs: 60 * 60 * 1000,
};

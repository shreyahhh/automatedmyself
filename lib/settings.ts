import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { config } from "@/lib/config";

export interface AppSettings {
  mockMode: boolean;
  llmProvider: "mock" | "ollama" | "copy-prompt";
  ollamaModel: string;
  tone: "concise" | "warm" | "formal";
}

const DEFAULTS: AppSettings = {
  mockMode: config.mockMode,
  llmProvider: config.llmProvider,
  ollamaModel: config.ollamaModel,
  tone: "concise",
};

export async function getSettings(): Promise<AppSettings> {
  const rows = await db.select().from(settings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    mockMode: map.has("mockMode") ? map.get("mockMode") === "true" : DEFAULTS.mockMode,
    llmProvider: (map.get("llmProvider") as AppSettings["llmProvider"]) ?? DEFAULTS.llmProvider,
    ollamaModel: map.get("ollamaModel") ?? DEFAULTS.ollamaModel,
    tone: (map.get("tone") as AppSettings["tone"]) ?? DEFAULTS.tone,
  };
}

export async function updateSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
  for (const [key, value] of Object.entries(partial)) {
    if (value === undefined) continue;
    await db
      .insert(settings)
      .values({ key, value: String(value) })
      .onConflictDoUpdate({ target: settings.key, set: { value: String(value) } });
  }
  return getSettings();
}

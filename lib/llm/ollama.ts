import type { LLMProvider, LLMRequest, LLMResult } from "./provider";
import { CopyPromptProvider } from "./copyPrompt";
import { config } from "@/lib/config";

/** Calls a locally-running Ollama instance. Falls back to copy-prompt mode if it's unreachable. */
export class OllamaProvider implements LLMProvider {
  name = "ollama";
  private fallback = new CopyPromptProvider();

  constructor(
    private baseUrl: string = config.ollamaBaseUrl,
    private model: string = config.ollamaModel
  ) {}

  async generate(req: LLMRequest): Promise<LLMResult> {
    try {
      const res = await fetch(`${this.baseUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          prompt: `${req.systemPrompt}\n\n${req.userPrompt}`,
          stream: false,
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`Ollama responded ${res.status}`);
      const json = (await res.json()) as { response?: string };
      if (!json.response) throw new Error("Ollama returned no response field");
      return { mode: "direct", provider: this.name, text: json.response.trim() };
    } catch {
      const fallback = await this.fallback.generate(req);
      return { ...fallback, provider: `${this.name} (unreachable, fell back to copy-prompt)` };
    }
  }
}

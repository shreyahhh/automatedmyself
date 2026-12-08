import type { LLMProvider, LLMRequest, LLMResult } from "./provider";

/** Deterministic canned outputs, so tests and mock mode never need the network. */
export class MockProvider implements LLMProvider {
  name = "mock";

  async generate(req: LLMRequest): Promise<LLMResult> {
    const hint = req.userPrompt.slice(0, 160).replace(/\s+/g, " ").trim();
    return {
      mode: "direct",
      provider: this.name,
      text: `[Mock output based on: "${hint}${req.userPrompt.length > 160 ? "…" : ""}"]\n\nThis is a realistic placeholder response generated without calling any external model. Replace the provider with Ollama or Copy-prompt mode for real text.`,
    };
  }
}

import type { LLMProvider, LLMRequest, LLMResult } from "./provider";

/** Never calls a network; hands the UI a ready-to-paste prompt and expects a paste-back save. */
export class CopyPromptProvider implements LLMProvider {
  name = "copy-prompt";

  async generate(req: LLMRequest): Promise<LLMResult> {
    const prompt = `${req.systemPrompt}\n\n---\n\n${req.userPrompt}`;
    return { mode: "copy-prompt", provider: this.name, prompt };
  }
}

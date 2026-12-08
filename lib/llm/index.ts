import type { LLMProvider } from "./provider";
import { MockProvider } from "./mock";
import { CopyPromptProvider } from "./copyPrompt";
import { OllamaProvider } from "./ollama";

export type { LLMProvider, LLMRequest, LLMResult } from "./provider";

export function getLLMProvider(name: "mock" | "ollama" | "copy-prompt", mockMode: boolean): LLMProvider {
  if (mockMode) return new MockProvider();
  switch (name) {
    case "ollama":
      return new OllamaProvider();
    case "copy-prompt":
      return new CopyPromptProvider();
    case "mock":
    default:
      return new MockProvider();
  }
}

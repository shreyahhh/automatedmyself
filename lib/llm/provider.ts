export interface LLMRequest {
  systemPrompt: string;
  userPrompt: string;
}

export type LLMResult =
  | { mode: "direct"; text: string; provider: string }
  | { mode: "copy-prompt"; prompt: string; provider: string };

export interface LLMProvider {
  name: string;
  generate(req: LLMRequest): Promise<LLMResult>;
}

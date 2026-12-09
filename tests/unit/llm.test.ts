import { describe, it, expect } from "vitest";
import { getLLMProvider } from "@/lib/llm";
import { MockProvider } from "@/lib/llm/mock";
import { OllamaProvider } from "@/lib/llm/ollama";
import { CopyPromptProvider } from "@/lib/llm/copyPrompt";

describe("getLLMProvider (provider switch)", () => {
  it("always returns the mock provider when mockMode is on, regardless of the configured provider name", () => {
    expect(getLLMProvider("ollama", true)).toBeInstanceOf(MockProvider);
    expect(getLLMProvider("copy-prompt", true)).toBeInstanceOf(MockProvider);
    expect(getLLMProvider("mock", true)).toBeInstanceOf(MockProvider);
  });

  it("returns OllamaProvider when live and configured for ollama", () => {
    expect(getLLMProvider("ollama", false)).toBeInstanceOf(OllamaProvider);
  });

  it("returns CopyPromptProvider when live and configured for copy-prompt", () => {
    expect(getLLMProvider("copy-prompt", false)).toBeInstanceOf(CopyPromptProvider);
  });

  it("falls back to MockProvider for an unrecognized provider name even when live", () => {
    // @ts-expect-error intentionally invalid provider name to verify the fallback branch
    expect(getLLMProvider("something-else", false)).toBeInstanceOf(MockProvider);
  });
});

describe("MockProvider", () => {
  it("never calls the network and always returns a direct, non-empty result", async () => {
    const result = await new MockProvider().generate({ systemPrompt: "sys", userPrompt: "hello world" });
    expect(result.mode).toBe("direct");
    if (result.mode === "direct") expect(result.text.length).toBeGreaterThan(0);
  });
});

describe("CopyPromptProvider", () => {
  it("never calls the network and returns the combined prompt for copying", async () => {
    const result = await new CopyPromptProvider().generate({ systemPrompt: "sys", userPrompt: "hello" });
    expect(result.mode).toBe("copy-prompt");
    if (result.mode === "copy-prompt") {
      expect(result.prompt).toContain("sys");
      expect(result.prompt).toContain("hello");
    }
  });
});

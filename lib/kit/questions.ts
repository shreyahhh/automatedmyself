export interface StandardQuestion {
  id: string;
  text: string;
  factual: boolean;
  pmSpecific?: boolean;
}

/** The common screening questions from the spec. Factual ones are answered straight from profile.yaml, never the LLM. */
export const STANDARD_QUESTIONS: StandardQuestion[] = [
  { id: "why-company", text: "Why do you want to work at this company?", factual: false },
  { id: "why-role", text: "Why are you interested in this role?", factual: false },
  { id: "notice-period", text: "What is your notice period?", factual: true },
  { id: "expected-ctc", text: "What are your salary expectations?", factual: true },
  { id: "relocation", text: "Are you willing to relocate?", factual: true },
  { id: "years-experience", text: "How many years of relevant experience do you have?", factual: true },
  { id: "describe-project", text: "Describe a project you're proud of.", factual: false },
  { id: "tell-us-short", text: "Tell us about yourself (short version).", factual: false },
  { id: "tell-us-long", text: "Tell us about yourself (long version).", factual: false },
  { id: "product-love", text: "Name a product you love and how you'd improve it.", factual: false, pmSpecific: true },
  { id: "prioritize", text: "How do you prioritize when everything feels urgent?", factual: false, pmSpecific: true },
  { id: "metric", text: "What's a metric you'd track for this product, and why?", factual: false, pmSpecific: true },
];

export function findStandardQuestion(id: string): StandardQuestion | undefined {
  return STANDARD_QUESTIONS.find((q) => q.id === id);
}

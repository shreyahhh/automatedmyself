import { parseFromHeader } from "./priority";

export function summarize(subject: string, snippet: string): string {
  const text = snippet || subject;
  return text.length > 140 ? `${text.slice(0, 137)}…` : text;
}

/** No LLM needed — a genuinely usable, if generic, draft the user edits before saving. */
export function templateReply(fromAddr: string, subject: string, linkedCompany: string | null): string {
  const { name } = parseFromHeader(fromAddr);
  const firstName = name.split(" ")[0] || "there";
  const companyLine = linkedCompany ? ` I'm still very interested in the role at ${linkedCompany}.` : "";
  return `Hi ${firstName},

Thanks for reaching out regarding "${subject}".${companyLine} Happy to share any additional information or hop on a call — let me know what works best for you.

Best,
{{NAME}}`;
}

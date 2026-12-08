export interface PriorityInputs {
  subject: string;
  snippet: string;
  fromAddr: string;
  labelIds: string[];
  jobCompanies: string[];
  repliedToSenders: Set<string>;
}

const PROMO_LABELS = ["CATEGORY_PROMOTIONS", "CATEGORY_SOCIAL", "CATEGORY_FORUMS"];
const INTERVIEW_KEYWORDS = /interview|assessment|take-?home|offer letter|schedule a call|next steps|online test|coding challenge/i;

export function parseFromHeader(from: string): { name: string; email: string } {
  const match = from.match(/^(.*?)<(.+)>$/);
  if (match) return { name: match[1]!.trim().replace(/^"|"$/g, ""), email: match[2]!.trim() };
  return { name: from, email: from };
}

export function isNewsletterOrPromo(labelIds: string[], fromAddr: string, snippet: string): boolean {
  if (PROMO_LABELS.some((l) => labelIds.includes(l))) return true;
  if (/unsubscribe|no-?reply@|newsletter@/i.test(`${fromAddr} ${snippet}`)) return true;
  return false;
}

export interface PriorityResult {
  score: number;
  reason: string;
  linkedCompany: string | null;
}

export function computeEmailPriority(inputs: PriorityInputs): PriorityResult {
  const { name, email } = parseFromHeader(inputs.fromAddr);
  const haystack = `${inputs.subject} ${inputs.snippet}`;
  const reasons: string[] = [];
  let score = 0;
  let linkedCompany: string | null = null;

  const companyMatch = inputs.jobCompanies.find((c) => `${name} ${email}`.toLowerCase().includes(c.toLowerCase()));
  if (companyMatch) {
    score += 40;
    reasons.push(`From ${companyMatch}, a company in your Jobs pipeline`);
    linkedCompany = companyMatch;
  }

  if (INTERVIEW_KEYWORDS.test(haystack)) {
    score += 30;
    reasons.push("Mentions interview/offer/assessment");
  }

  if (inputs.labelIds.includes("IMPORTANT")) {
    score += 20;
    reasons.push("Marked important by Gmail");
  }

  if (inputs.repliedToSenders.has(email.toLowerCase())) {
    score += 15;
    reasons.push("You've replied to this sender before");
  }

  if (reasons.length === 0) reasons.push("No strong priority signal — shown by recency only");

  return { score: Math.min(100, score), reason: reasons.join("; "), linkedCompany };
}

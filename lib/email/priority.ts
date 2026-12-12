export interface PriorityInputs {
  subject: string;
  snippet: string;
  fromAddr: string;
  labelIds: string[];
  jobCompanies: string[];
  repliedToSenders: Set<string>;
}

const PROMO_LABELS = ["CATEGORY_PROMOTIONS", "CATEGORY_SOCIAL", "CATEGORY_FORUMS"];
const INTERVIEW_KEYWORDS = /interview|assessment|take-?home|schedule a call|next steps|online test|coding challenge/i;
const OFFER_KEYWORDS = /offer letter|we'?re excited to offer|pleased to offer|extend (you )?an offer|offer of employment/i;
const REJECTION_KEYWORDS =
  /unfortunately|not (be )?moving forward|will not be (proceeding|moving forward)|not (been )?selected|other candidates?|decided not to (proceed|move forward)|regret to inform|position has been filled|pursuing other candidates|not a (match|fit) at this time|thank you for your interest.{0,40}(however|but)/i;
const APPLICATION_RECEIVED_KEYWORDS =
  /thank you for applying|application (has been |was )?received|we('ve| have) received your application|your application (to|for)|successfully applied|application confirmation/i;

/** Common ATS (applicant tracking system) sending domains — a strong job-related signal even with no keyword match. */
const ATS_DOMAINS =
  /@(greenhouse\.io|lever\.co|myworkday\.com|workday\.com|icims\.com|smartrecruiters\.com|bamboohr\.com|ashbyhq\.com|breezy\.hr|jobvite\.com|taleo\.net|successfactors\.com|linkedin\.com|naukri\.com)/i;

export type EmailOutcome = "rejected" | "offer" | "interviewing" | "applied" | null;

/** Priority order matters: a later "unfortunately, after interviewing..." email is a rejection, not an interview invite. */
export function classifyOutcome(subject: string, snippet: string): EmailOutcome {
  const haystack = `${subject} ${snippet}`;
  if (REJECTION_KEYWORDS.test(haystack)) return "rejected";
  if (OFFER_KEYWORDS.test(haystack)) return "offer";
  if (INTERVIEW_KEYWORDS.test(haystack)) return "interviewing";
  if (APPLICATION_RECEIVED_KEYWORDS.test(haystack)) return "applied";
  return null;
}

export function isJobRelated(subject: string, snippet: string, fromAddr: string, hasCompanyMatch: boolean, outcome: EmailOutcome): boolean {
  if (hasCompanyMatch || outcome !== null) return true;
  return ATS_DOMAINS.test(fromAddr);
}

export function parseFromHeader(from: string): { name: string; email: string } {
  const match = from.match(/^(.*?)<(.+)>$/);
  if (match) return { name: match[1]!.trim().replace(/^"|"$/g, ""), email: match[2]!.trim() };
  return { name: from, email: from };
}

/**
 * `jobRelated` must come from `computeEmailPriority`'s result for this *same* email, computed
 * first. Gmail's own category labels always win (that's Gmail's own classification, trustworthy
 * either way), but the generic no-reply/unsubscribe/newsletter heuristic does not apply when the
 * email is job-related — ATS systems (Greenhouse, Workday, a company's own hiring inbox) routinely
 * send interview invites, assessments and rejections from a "noreply@" address, and that alone
 * isn't a reason to hide them.
 */
export function isNewsletterOrPromo(labelIds: string[], fromAddr: string, snippet: string, jobRelated: boolean): boolean {
  if (PROMO_LABELS.some((l) => labelIds.includes(l))) return true;
  if (jobRelated) return false;
  if (/unsubscribe|no-?reply@|newsletter@/i.test(`${fromAddr} ${snippet}`)) return true;
  return false;
}

export interface PriorityResult {
  score: number;
  reason: string;
  linkedCompany: string | null;
  outcome: EmailOutcome;
  jobRelated: boolean;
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

  const outcome = classifyOutcome(inputs.subject, inputs.snippet);
  if (outcome === "rejected") {
    score += 35;
    reasons.push("A hiring decision: rejected");
  } else if (outcome === "offer") {
    score += 45;
    reasons.push("A hiring decision: offer");
  } else if (outcome === "interviewing") {
    score += 30;
    reasons.push("Mentions interview/assessment");
  } else if (outcome === "applied") {
    score += 10;
    reasons.push("Application confirmation");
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

  const jobRelated = isJobRelated(inputs.subject, inputs.snippet, inputs.fromAddr, Boolean(companyMatch), outcome);

  return { score: Math.min(100, score), reason: reasons.join("; "), linkedCompany, outcome, jobRelated };
}

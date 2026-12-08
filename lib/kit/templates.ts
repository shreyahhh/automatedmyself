import type { Profile } from "@/lib/profile";

export interface TemplateJobContext {
  title: string;
  company: string;
  requiredSkills: string[];
}

function firstProjectLine(resumeText: string): string | null {
  const match = resumeText.match(/##\s*Projects[\s\S]*?\n-\s*\*\*(.+?)\*\*\s*—?\s*(.*)/i);
  if (match) return `${match[1]}${match[2] ? ` — ${match[2]}` : ""}`.trim();
  return null;
}

function firstStory(storiesText: string): string | null {
  const match = storiesText.match(/##\s*Story:\s*(.+)/);
  return match ? match[1]!.trim() : null;
}

/** No LLM involved — real fill-in-the-blank text built only from what's actually in the profile/resume/stories. */
export function templateCoverLetter(job: TemplateJobContext, profile: Profile, resumeText: string): string {
  const project = firstProjectLine(resumeText);
  const skillsLine = job.requiredSkills.length > 0 ? job.requiredSkills.slice(0, 4).join(", ") : "the core skills in the listing";

  return `Dear ${job.company} team,

I'm excited to apply for the ${job.title} role. ${
    profile.years_of_experience != null
      ? `With ${profile.years_of_experience} year${profile.years_of_experience === 1 ? "" : "s"} of experience across product and engineering,`
      : "Coming from a background that spans product and engineering,"
  } I've consistently focused on shipping things users actually need and learning fast from what doesn't work.

${project ? `One project I'd point to is ${project}.` : "I've worked on projects that required me to move between ambiguity and execution — scoping a problem, shipping something real, and iterating from feedback."} That experience lines up well with ${skillsLine}, which I understand matter for this role.

I'd love the chance to bring that same approach to ${job.company}. Happy to share more detail on any of the above.

Best,
{{NAME}}`;
}

export function templateColdEmail(job: TemplateJobContext, profile: Profile): string {
  return `Subject: Interested in ${job.title} at ${job.company}

Hi,

I'm ${profile.name || "{{NAME}}"}, and I just applied for the ${job.title} role at ${job.company}. I wanted to reach out directly because I'm genuinely excited about what you're building.

${profile.years_of_experience != null ? `I've spent ${profile.years_of_experience} year${profile.years_of_experience === 1 ? "" : "s"} working across product and engineering, ` : "I've spent my career working across product and engineering, "}and I'd love a chance to talk about how I could contribute to the team.

Would you be open to a short conversation?

Best,
${profile.name || "{{NAME}}"}
${profile.linkedin ?? ""}`;
}

const GENERIC_ANSWER_TEMPLATES: Record<string, (job: TemplateJobContext, profile: Profile, storyLine: string | null) => string> = {
  "why-company": (job) =>
    `I've been following ${job.company} and I'm drawn to the problem you're solving and the stage you're at. I want to work somewhere I can have real ownership, and this role looks like exactly that kind of opportunity. [Edit this with something specific you know about ${job.company}.]`,
  "why-role": (job) =>
    `The ${job.title} role is a strong match for where I want to grow — it sits right at the intersection of product thinking and execution, which is the direction I've been moving in. [Add a specific line about what in the JD excites you.]`,
  "describe-project": (_job, _profile, storyLine) =>
    storyLine
      ? `${storyLine}. [Expand with the Situation/Task/Action/Result detail from your Stories page.]`
      : "[Add a STAR story from your Profile > Stories tab here.]",
  "tell-us-short": (_job, profile) =>
    `I'm a ${profile.years_of_experience != null ? `${profile.years_of_experience}-year` : ""} software developer moving into product management, based in ${profile.location ?? "India"}. I care about shipping things that matter and understanding the 'why' behind what I build.`,
  "tell-us-long": (_job, profile) =>
    `I'm a software developer moving into product management${profile.location ? `, based in ${profile.location}` : ""}. ${
      profile.years_of_experience != null ? `I have ${profile.years_of_experience} years of experience across frontend and backend development, ` : ""
    }and I've increasingly taken on product-style responsibility — scoping features, talking to users, and making prioritization calls. I'm looking for a role where I can do that more formally. [Add 2-3 more sentences with specifics from your resume.]`,
  "product-love": () =>
    "[Name a product you genuinely use often, one thing it does well, and one specific improvement you'd make and why.]",
  prioritize: () =>
    "I prioritize by weighing impact against effort and checking alignment with the current goal, usually with a lightweight framework like RICE or now/next/later — then I stay willing to re-prioritize as new information comes in. [Add a specific example.]",
  metric: () =>
    "[Name the north-star or guardrail metric you'd track for this specific product, and why it's the right one.]",
};

export function templateAnswer(
  questionId: string,
  job: TemplateJobContext,
  profile: Profile,
  storiesText: string
): string {
  const storyLine = firstStory(storiesText);
  const fn = GENERIC_ANSWER_TEMPLATES[questionId];
  if (fn) return fn(job, profile, storyLine);
  return "[No template for this question yet — try Generate instead, or write it directly.]";
}

export function templateCustomAnswer(question: string, job: TemplateJobContext): string {
  return `[Template placeholder for: "${question}" — re: the ${job.title} role at ${job.company}. Try Generate for an LLM draft, or write this one directly.]`;
}

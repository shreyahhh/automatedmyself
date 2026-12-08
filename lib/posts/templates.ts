import type { Pillar } from "./pillars";
import type { BuildActivity } from "./buildUpdateContext";

const SINGLE_TEMPLATES: Record<string, string> = {
  "pm-lessons": "A PM lesson I keep relearning: [name the lesson]. Here's what it cost me the first time I ignored it — and what I do differently now.",
  "dev-to-pm": "Moving from engineering into product, the hardest shift wasn't the skills — it was [name the mental shift]. Still working on it.",
  "building-in-public": "Building in public update: this week I [describe what you shipped]. Next up: [what's next].",
  "product-teardown": "A product detail I keep thinking about: [name the product/feature]. What it gets right: [X]. What I'd change: [Y].",
  "technical-learning": "TIL: [the technical thing]. The part that surprised me: [surprising detail].",
  "job-search-insight": "Something I've noticed job-searching this month: [the insight]. Curious if others have seen the same.",
};

export function templateSinglePost(pillar: Pillar): string {
  return SINGLE_TEMPLATES[pillar.id] ?? `A thought on ${pillar.label.toLowerCase()}: [fill in].`;
}

export function templateThread(pillar: Pillar): string[] {
  return [
    `${pillar.label}: a thread. 🧵`,
    "[Set up the problem or context in 1-2 sentences.]",
    "[The core insight or lesson.]",
    "[A concrete example or story that backs it up.]",
    "[What you'd do differently next time.]",
    "[A takeaway the reader can use today.]",
  ];
}

export function templateBuildUpdate(activity: BuildActivity[]): string {
  if (activity.length === 0) {
    return "Quiet week on the commit front — back at it soon. #buildinpublic";
  }
  const top = activity[0]!;
  const rest = activity.slice(1, 3).map((a) => a.name);
  const others = rest.length > 0 ? ` Also pushed on ${rest.join(" and ")}.` : "";
  return `Build update: ${top.commitsThisWeek} commits on ${top.name} this week.${others} #buildinpublic`;
}

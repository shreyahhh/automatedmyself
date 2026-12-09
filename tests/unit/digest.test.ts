import { describe, it, expect } from "vitest";
import { buildWeeklyDigest } from "@/lib/digest/weekly";

const EMPTY_DATA = {
  topNewJobs: [],
  needsFollowUp: [],
  topEmails: [],
  todaysEvents: [],
  activeProjects: [],
  postIdeas: [],
} as unknown as Parameters<typeof buildWeeklyDigest>[0];

describe("buildWeeklyDigest", () => {
  it("includes a fallback line for every section when there's no data", () => {
    const { subject, body } = buildWeeklyDigest(EMPTY_DATA);
    expect(subject).toMatch(/Command Center digest/);
    expect(body).toMatch(/Nothing new/);
    expect(body).toMatch(/Nothing overdue/);
    expect(body).toMatch(/Nothing on the calendar today/);
    expect(body).toMatch(/No active projects/);
    expect(body).toMatch(/No draft ideas yet/);
  });

  it("lists real jobs, emails and follow-ups when present", () => {
    const data = {
      ...EMPTY_DATA,
      topNewJobs: [{ title: "APM", company: "Acme", matchScore: 82, applyUrl: "https://acme.example/apply" }],
      needsFollowUp: [{ title: "SWE", company: "Globex", statusUpdatedAt: new Date(Date.now() - 8 * 86400000).toISOString() }],
      topEmails: [{ subject: "Interview invite", priorityReason: "Mentions interview" }],
    } as unknown as Parameters<typeof buildWeeklyDigest>[0];

    const { body } = buildWeeklyDigest(data);
    expect(body).toContain("APM at Acme (match 82)");
    expect(body).toContain("SWE at Globex");
    expect(body).toContain("Interview invite (Mentions interview)");
  });
});

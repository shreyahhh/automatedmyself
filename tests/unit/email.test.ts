import { describe, it, expect } from "vitest";
import { computeEmailPriority, isNewsletterOrPromo, parseFromHeader, classifyOutcome, isJobRelated } from "@/lib/email/priority";
import { summarize, templateReply } from "@/lib/email/replyTemplate";
import { extractEmailAddresses } from "@/lib/google/gmail";
import { extractJobFromApplicationEmail } from "@/lib/email/jobFromEmail";

describe("parseFromHeader", () => {
  it("extracts name and email from a standard From header", () => {
    expect(parseFromHeader("Priya from Razorpay <talent@razorpay.com>")).toEqual({
      name: "Priya from Razorpay",
      email: "talent@razorpay.com",
    });
  });
  it("falls back to the raw string when there's no angle-bracket address", () => {
    expect(parseFromHeader("noreply@example.com")).toEqual({ name: "noreply@example.com", email: "noreply@example.com" });
  });
});

describe("isNewsletterOrPromo", () => {
  it("hides Gmail promo/social/forum categories even if they look job-related", () => {
    expect(isNewsletterOrPromo(["CATEGORY_PROMOTIONS"], "deals@shop.com", "", false)).toBe(true);
    expect(isNewsletterOrPromo(["CATEGORY_SOCIAL"], "linkedin@linkedin.com", "", true)).toBe(true);
  });
  it("hides obvious no-reply/newsletter senders that aren't job-related", () => {
    expect(isNewsletterOrPromo([], "no-reply@service.com", "", false)).toBe(true);
    expect(isNewsletterOrPromo([], "someone@company.com", "click here to unsubscribe", false)).toBe(true);
  });
  it("does NOT hide a job-related email just because it's sent from a noreply@ address", () => {
    // Regression: CRED's hiring-assessment mock fixture (noreply@cred.club) was being silently
    // discarded by this heuristic before the job-related signal was taken into account.
    expect(isNewsletterOrPromo([], "noreply@cred.club", "complete the online assessment", true)).toBe(false);
  });
  it("doesn't hide a normal email", () => {
    expect(isNewsletterOrPromo(["IMPORTANT"], "recruiter@company.com", "Let's schedule a call", true)).toBe(false);
  });
});

describe("computeEmailPriority", () => {
  const base = {
    subject: "Quick update",
    snippet: "Just checking in",
    fromAddr: "Someone <someone@example.com>",
    labelIds: [] as string[],
    jobCompanies: ["Razorpay", "CRED"],
    repliedToSenders: new Set<string>(),
  };

  it("scores highest for a pipeline company + interview keyword + important flag", () => {
    const result = computeEmailPriority({
      ...base,
      subject: "Interview invitation",
      snippet: "Can we schedule a call this week?",
      fromAddr: "Priya from Razorpay <talent@razorpay.com>",
      labelIds: ["IMPORTANT"],
    });
    expect(result.score).toBe(90);
    expect(result.linkedCompany).toBe("Razorpay");
  });

  it("gives a baseline reason with zero score for a generic email", () => {
    const result = computeEmailPriority(base);
    expect(result.score).toBe(0);
    expect(result.reason).toMatch(/no strong priority signal/i);
  });

  it("credits a prior reply relationship", () => {
    const result = computeEmailPriority({ ...base, fromAddr: "Friend <friend@example.com>", repliedToSenders: new Set(["friend@example.com"]) });
    expect(result.score).toBe(15);
  });
});

describe("classifyOutcome", () => {
  it("detects a rejection, even when the body also mentions an earlier interview", () => {
    expect(
      classifyOutcome(
        "Update on your application",
        "Thank you for interviewing with us. Unfortunately, we've decided to move forward with other candidates."
      )
    ).toBe("rejected");
  });

  it("detects an offer", () => {
    expect(classifyOutcome("Great news!", "We're excited to offer you the Associate PM position.")).toBe("offer");
  });

  it("detects an interview invite", () => {
    expect(classifyOutcome("Next steps", "Can we schedule a call for a technical interview?")).toBe("interviewing");
  });

  it("detects a plain application confirmation", () => {
    expect(classifyOutcome("Application received", "Thank you for applying to the Product Manager role.")).toBe("applied");
  });

  it("returns null for an unrelated email", () => {
    expect(classifyOutcome("Your weekly digest", "Here's what happened this week")).toBe(null);
  });
});

describe("isJobRelated", () => {
  it("is true for a pipeline-company match regardless of keywords", () => {
    expect(isJobRelated("Hi", "just checking in", "friend@razorpay.com", true, null)).toBe(true);
  });
  it("is true whenever an outcome was classified", () => {
    expect(isJobRelated("s", "b", "x@example.com", false, "rejected")).toBe(true);
  });
  it("is true for a known ATS sending domain even with no keyword/company match", () => {
    expect(isJobRelated("s", "b", "no-reply@greenhouse.io", false, null)).toBe(true);
  });
  it("is false for an unrelated email from an unrelated sender", () => {
    expect(isJobRelated("Weekly newsletter", "news", "digest@example.com", false, null)).toBe(false);
  });
});

describe("extractJobFromApplicationEmail", () => {
  it("extracts the company from a clean sender display name", () => {
    const result = extractJobFromApplicationEmail(
      "Application received",
      "Thank you for applying to the Backend Engineer position.",
      "Razorpay <careers@razorpay.com>"
    );
    expect(result).toEqual({ company: "Razorpay", title: "Backend Engineer" });
  });

  it("strips a generic recruiting-team suffix from the sender name", () => {
    const result = extractJobFromApplicationEmail(
      "Thanks for applying",
      "We've received your application.",
      "CRED Talent Acquisition Team <talent@cred.club>"
    );
    expect(result?.company).toBe("CRED");
  });

  it("falls back to extracting the company from the body when the sender name is generic", () => {
    const result = extractJobFromApplicationEmail(
      "Confirmation",
      "Your application to Zepto has been received.",
      "Careers <no-reply@smartrecruiters.com>"
    );
    expect(result?.company).toBe("Zepto");
  });

  it("returns null when neither the sender nor the body gives a confident company name", () => {
    const result = extractJobFromApplicationEmail("Thanks!", "We got it.", "no-reply@smartrecruiters.com");
    expect(result).toBe(null);
  });

  it("extracts the company from a 'Generic at Company' sender display name", () => {
    // Regression: the generic-word suffix strip alone left "at Zepto" (not "Zepto") for this very
    // common real sender format.
    const result = extractJobFromApplicationEmail(
      "Application received",
      "Thank you for applying.",
      "Careers at Zepto <careers@zepto.co.in>"
    );
    expect(result?.company).toBe("Zepto");
  });

  it("extracts the company from a 'Recruiting at Company' sender display name", () => {
    const result = extractJobFromApplicationEmail("Thanks", "We got your application.", "Recruiting at Google <jobs@google.com>");
    expect(result?.company).toBe("Google");
  });
});

describe("extractEmailAddresses", () => {
  it("pulls a single address out of a Name <email> header", () => {
    expect(extractEmailAddresses("Priya Sharma <priya@razorpay.com>")).toEqual(["priya@razorpay.com"]);
  });

  it("handles multiple comma-separated recipients and lowercases addresses", () => {
    expect(extractEmailAddresses("A <A@Example.com>, B <b@example.com>")).toEqual(["a@example.com", "b@example.com"]);
  });

  it("dedupes repeated addresses", () => {
    expect(extractEmailAddresses("a@example.com, a@example.com")).toEqual(["a@example.com"]);
  });

  it("returns an empty array when there's no address", () => {
    expect(extractEmailAddresses("")).toEqual([]);
  });
});

describe("summarize / templateReply", () => {
  it("truncates a long snippet to a one-line summary", () => {
    const long = "a".repeat(200);
    expect(summarize("subject", long).length).toBeLessThanOrEqual(140);
  });

  it("builds a reply that references the sender's first name and linked company", () => {
    const reply = templateReply("Priya Sharma <priya@razorpay.com>", "Interview invitation", "Razorpay");
    expect(reply).toContain("Priya");
    expect(reply).toContain("Razorpay");
  });

  it("never sends — it's just draft text (no API call happens in this function)", () => {
    expect(typeof templateReply("x@y.com", "s", null)).toBe("string");
  });
});

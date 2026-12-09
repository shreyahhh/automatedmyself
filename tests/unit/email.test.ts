import { describe, it, expect } from "vitest";
import { computeEmailPriority, isNewsletterOrPromo, parseFromHeader } from "@/lib/email/priority";
import { summarize, templateReply } from "@/lib/email/replyTemplate";
import { extractEmailAddresses } from "@/lib/google/gmail";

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
  it("hides Gmail promo/social/forum categories", () => {
    expect(isNewsletterOrPromo(["CATEGORY_PROMOTIONS"], "deals@shop.com", "")).toBe(true);
    expect(isNewsletterOrPromo(["CATEGORY_SOCIAL"], "linkedin@linkedin.com", "")).toBe(true);
  });
  it("hides obvious no-reply/newsletter senders even without a Gmail category label", () => {
    expect(isNewsletterOrPromo([], "no-reply@service.com", "")).toBe(true);
    expect(isNewsletterOrPromo([], "someone@company.com", "click here to unsubscribe")).toBe(true);
  });
  it("doesn't hide a normal email", () => {
    expect(isNewsletterOrPromo(["IMPORTANT"], "recruiter@company.com", "Let's schedule a call")).toBe(false);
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

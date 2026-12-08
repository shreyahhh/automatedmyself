import type { Profile } from "@/lib/profile";

/** These come straight from profile.yaml — never the LLM — per the spec. */
export function computeFactualAnswer(questionId: string, profile: Profile): string | null {
  switch (questionId) {
    case "notice-period":
      if (profile.notice_period_days == null) return "Notice period: not set in your profile yet.";
      if (profile.notice_period_days === 0) return "I can start immediately.";
      return `My notice period is ${profile.notice_period_days} days.`;

    case "expected-ctc":
      if (profile.expected_ctc_lpa == null) return "Expected CTC: not set in your profile yet — add it under Profile.";
      return `My expected CTC is around ₹${profile.expected_ctc_lpa} LPA, open to discussion based on the full offer.`;

    case "relocation":
      if (profile.willing_to_relocate == null) return "Relocation preference: not set in your profile yet.";
      if (!profile.willing_to_relocate) return "I'm not looking to relocate at the moment.";
      return profile.relocate_cities?.length
        ? `Yes, I'm open to relocating — particularly to ${profile.relocate_cities.join(", ")}.`
        : "Yes, I'm open to relocating.";

    case "years-experience":
      if (profile.years_of_experience == null) return "Years of experience: not set in your profile yet.";
      return `I have ${profile.years_of_experience} year${profile.years_of_experience === 1 ? "" : "s"} of relevant experience.`;

    default:
      return null;
  }
}

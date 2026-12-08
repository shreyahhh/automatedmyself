export interface MockEmail {
  gmailId: string;
  threadId: string;
  subject: string;
  from: string;
  snippet: string;
  labelIds: string[];
  hoursAgo: number;
}

export function hoursAgoIso(h: number): string {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

export const MOCK_EMAILS: MockEmail[] = [
  {
    gmailId: "m1",
    threadId: "t1",
    subject: "Interview invitation — Associate Product Manager",
    from: "Priya from Razorpay <talent@razorpay.com>",
    snippet: "We'd love to schedule a call for the next round — are you free this week?",
    labelIds: ["IMPORTANT"],
    hoursAgo: 4,
  },
  {
    gmailId: "m2",
    threadId: "t2",
    subject: "Your online assessment for Product Manager, Growth",
    from: "CRED Hiring <noreply@cred.club>",
    snippet: "Please complete the coding challenge within 48 hours.",
    labelIds: [],
    hoursAgo: 20,
  },
  {
    gmailId: "m3",
    threadId: "t3",
    subject: "Re: catching up soon?",
    from: "Arjun Mehta <arjun.mehta@example.com>",
    snippet: "Let's grab coffee next week, was great to see your post about the new role search.",
    labelIds: [],
    hoursAgo: 30,
  },
  {
    gmailId: "m4",
    threadId: "t4",
    subject: "50% off your next order!",
    from: "Deals Newsletter <newsletter@shopdeals.example.com>",
    snippet: "Unsubscribe anytime. Limited time offer just for you.",
    labelIds: ["CATEGORY_PROMOTIONS"],
    hoursAgo: 2,
  },
  {
    gmailId: "m5",
    threadId: "t5",
    subject: "Your weekly LinkedIn digest",
    from: "LinkedIn <no-reply@linkedin.com>",
    snippet: "See who viewed your profile this week.",
    labelIds: ["CATEGORY_SOCIAL"],
    hoursAgo: 10,
  },
  {
    gmailId: "m6",
    threadId: "t6",
    subject: "GitHub: your weekly digest",
    from: "GitHub <notifications@github.com>",
    snippet: "Activity summary for your repositories this week.",
    labelIds: [],
    hoursAgo: 15,
  },
];

export const MOCK_CALENDAR_EVENTS = [
  {
    googleEventId: "e1",
    title: "Interview: Razorpay — Associate Product Manager (Round 2)",
    start: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    end: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 45 * 60 * 1000).toISOString(),
    company: "Razorpay",
  },
  {
    googleEventId: "e2",
    title: "1:1 with mentor",
    start: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    end: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000).toISOString(),
    company: null,
  },
  {
    googleEventId: "e3",
    title: "Gym",
    start: new Date().toISOString(),
    end: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    company: null,
  },
];

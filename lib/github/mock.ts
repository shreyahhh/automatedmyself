export interface MockRepo {
  name: string;
  fullName: string;
  description: string;
  homepage: string | null;
  archived: boolean;
  daysSinceLastCommit: number;
  languages: string[];
  openIssues: number;
  closedIssues: number;
  openPRs: number;
  hasTests: boolean;
  hasCI: boolean;
  readmeText: string;
  commitDays: number[]; // days-ago values with at least one commit, for the heatmap
}

export const MOCK_REPOS: MockRepo[] = [
  {
    name: "command-center",
    fullName: "{{GITHUB_USERNAME}}/command-center",
    description: "Personal career and productivity dashboard.",
    homepage: null,
    archived: false,
    daysSinceLastCommit: 0,
    languages: ["TypeScript", "CSS"],
    openIssues: 2,
    closedIssues: 5,
    openPRs: 0,
    hasTests: true,
    hasCI: false,
    readmeText: "# Command Center\n\n## Roadmap\n- [x] Jobs module\n- [x] Application kit\n- [ ] Projects module\n- [ ] Posts module",
    commitDays: [0, 1, 1, 2, 3, 5, 6, 8],
  },
  {
    name: "price-tracker-cli",
    fullName: "{{GITHUB_USERNAME}}/price-tracker-cli",
    description: "A small CLI that tracks prices and alerts on drops.",
    homepage: "https://npmjs.com/package/price-tracker-cli",
    archived: false,
    daysSinceLastCommit: 9,
    languages: ["TypeScript"],
    openIssues: 0,
    closedIssues: 12,
    openPRs: 0,
    hasTests: true,
    hasCI: true,
    readmeText: "# price-tracker-cli\n\n## Features\n- [x] Watch URLs\n- [x] Email alerts\n- [x] Config file\n- [x] Tests\n- [x] CI\n- [x] Published to npm",
    commitDays: [9, 10, 15, 20],
  },
  {
    name: "recipe-sharer",
    fullName: "{{GITHUB_USERNAME}}/recipe-sharer",
    description: "A half-finished side project for sharing recipes with friends.",
    homepage: null,
    archived: false,
    daysSinceLastCommit: 40,
    languages: ["JavaScript", "HTML", "CSS"],
    openIssues: 4,
    closedIssues: 3,
    openPRs: 1,
    hasTests: false,
    hasCI: false,
    readmeText: "# Recipe Sharer\n\n## TODO\n- [x] Basic CRUD\n- [ ] Auth\n- [ ] Image upload\n- [ ] Deploy",
    commitDays: [40, 41, 55, 60],
  },
  {
    name: "old-portfolio-v1",
    fullName: "{{GITHUB_USERNAME}}/old-portfolio-v1",
    description: "First version of my personal portfolio site.",
    homepage: "https://old-portfolio-v1.vercel.app",
    archived: false,
    daysSinceLastCommit: 200,
    languages: ["JavaScript", "CSS"],
    openIssues: 0,
    closedIssues: 2,
    openPRs: 0,
    hasTests: false,
    hasCI: false,
    readmeText: "# Portfolio v1\n\nStatic site, no longer maintained.",
    commitDays: [200, 210],
  },
  {
    name: "college-dsa-notes",
    fullName: "{{GITHUB_USERNAME}}/college-dsa-notes",
    description: "Archived — notes from college DSA coursework.",
    homepage: null,
    archived: true,
    daysSinceLastCommit: 400,
    languages: ["Python"],
    openIssues: 0,
    closedIssues: 0,
    openPRs: 0,
    hasTests: false,
    hasCI: false,
    readmeText: "# DSA Notes\n\nArchived.",
    commitDays: [400],
  },
];

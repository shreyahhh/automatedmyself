export interface ShortcutEntry {
  keys: string;
  description: string;
  scope: string;
}

export const SHORTCUTS: ShortcutEntry[] = [
  { keys: "⌘K / Ctrl K", description: "Open the command palette", scope: "Everywhere" },
  { keys: "/", description: "Open the command palette", scope: "Everywhere" },
  { keys: "?", description: "Show this shortcuts list", scope: "Everywhere" },
  { keys: "r", description: "Refresh jobs", scope: "Jobs" },
  { keys: "g", description: "Generate a draft", scope: "Application kit (cover letter / cold email), Post studio" },
  { keys: "c", description: "Copy the current draft", scope: "Application kit (cover letter / cold email)" },
  { keys: "a", description: "Approve the current draft", scope: "Application kit (cover letter / cold email)" },
];

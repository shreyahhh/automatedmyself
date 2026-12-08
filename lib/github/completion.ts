export interface CompletionInputs {
  readmeText: string;
  hasTests: boolean;
  hasCI: boolean;
  hasDeployUrl: boolean;
  openIssues: number;
  closedIssues: number;
}

export interface CompletionEstimate {
  pct: number;
  reasoning: string[];
}

function checkboxCounts(readmeText: string): { checked: number; total: number } | null {
  const checked = (readmeText.match(/- \[x\]/gi) ?? []).length;
  const unchecked = (readmeText.match(/- \[ \]/g) ?? []).length;
  const total = checked + unchecked;
  if (total === 0) return null;
  return { checked, total };
}

/** Deterministic first, per the spec: README checkboxes, tests/CI/deploy presence, issue close ratio. */
export function computeCompletionEstimate(inputs: CompletionInputs): CompletionEstimate {
  const reasoning: string[] = [];
  const counts = checkboxCounts(inputs.readmeText);

  let score: number;
  if (counts != null) {
    const ratio = counts.checked / counts.total;
    score = ratio * 60;
    reasoning.push(`README roadmap: ${counts.checked}/${counts.total} items checked (${Math.round(ratio * 100)}%).`);
  } else {
    score = 30;
    reasoning.push("No README roadmap/TODO checklist found — starting from a neutral baseline.");
  }

  if (inputs.hasTests) {
    score += 10;
    reasoning.push("Has a test suite.");
  } else {
    reasoning.push("No test directory/files detected.");
  }

  if (inputs.hasCI) {
    score += 10;
    reasoning.push("Has CI configured (.github/workflows).");
  }

  if (inputs.hasDeployUrl) {
    score += 10;
    reasoning.push("Has a live deploy/homepage link.");
  }

  const totalIssues = inputs.openIssues + inputs.closedIssues;
  if (totalIssues > 0) {
    const issueRatio = inputs.closedIssues / totalIssues;
    score += issueRatio * 20;
    reasoning.push(`${inputs.closedIssues} closed / ${inputs.openIssues} open issue(s) (last 100).`);
  } else {
    score += 10;
  }

  return { pct: Math.max(0, Math.min(100, Math.round(score))), reasoning: reasoning.slice(0, 3) };
}

export function suggestNextStep(inputs: CompletionInputs, pct: number): string {
  if (inputs.openIssues > 0) return "Tackle the oldest open issue.";
  if (!inputs.hasTests) return "Add a test suite — even a few smoke tests raise confidence a lot.";
  if (!inputs.hasCI) return "Wire up CI (a basic GitHub Actions workflow) so tests run automatically.";
  if (!inputs.hasDeployUrl) return "Add a deploy link or demo so the project is easy to show off.";
  if (pct < 100) return "Work through the remaining roadmap items in the README.";
  return "Looks solid — maybe write a short changelog or demo video.";
}

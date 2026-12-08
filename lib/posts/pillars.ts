export interface Pillar {
  id: string;
  label: string;
  description: string;
}

export const PILLARS: Pillar[] = [
  { id: "pm-lessons", label: "PM lessons", description: "A lesson learned about product thinking or prioritization." },
  { id: "dev-to-pm", label: "Dev-to-PM transition", description: "Something about moving from engineering into product." },
  { id: "building-in-public", label: "Building in public", description: "What you shipped this week, from real GitHub activity." },
  { id: "product-teardown", label: "Product teardown", description: "A short teardown of a product feature you admire or would change." },
  { id: "technical-learning", label: "Technical learning", description: "Something technical you learned recently." },
  { id: "job-search-insight", label: "Job search insight", description: "An observation from your own job search process." },
];

export function findPillar(id: string): Pillar | undefined {
  return PILLARS.find((p) => p.id === id);
}

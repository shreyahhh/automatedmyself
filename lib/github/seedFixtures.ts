import { refreshProjects } from "@/lib/github/refresh";

export async function seedProjects(): Promise<void> {
  const result = await refreshProjects();
  console.log(`  projects: processed ${result.processed}`);
}

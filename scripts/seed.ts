import { migrate } from "drizzle-orm/libsql/migrator";
import { db, client } from "@/lib/db/client";
import { updateSettings } from "@/lib/settings";
import { seedJobs } from "@/lib/jobs/seedFixtures";
import { seedProjects } from "@/lib/github/seedFixtures";
import { seedEmailsAndCalendar } from "@/lib/email/seedFixtures";
import { seedPosts } from "@/lib/posts/seedFixtures";

async function main() {
  await migrate(db, { migrationsFolder: "./drizzle" });

  await updateSettings({ mockMode: true, llmProvider: "mock", tone: "concise" });

  await seedJobs();
  await seedProjects();
  await seedEmailsAndCalendar();
  await seedPosts();

  console.log("Seed complete.");
  client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

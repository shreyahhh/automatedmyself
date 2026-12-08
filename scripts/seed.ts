import { eq, and } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db, client } from "@/lib/db/client";
import { jobs } from "@/lib/db/schema";
import { updateSettings } from "@/lib/settings";
import { nowIso } from "@/lib/time";
import { seedJobs } from "@/lib/jobs/seedFixtures";
import { seedProjects } from "@/lib/github/seedFixtures";
import { seedEmailsAndCalendar } from "@/lib/email/seedFixtures";
import { seedPosts } from "@/lib/posts/seedFixtures";

/** Puts the Razorpay APM job "in pipeline" so the mock email/calendar fixtures (which reference
 * it as an interview) have something real to link against — otherwise every seeded job starts
 * as "New" and the cross-linking features would have nothing to demo. */
async function markOneJobInPipeline() {
  await db
    .update(jobs)
    .set({ status: "Interviewing", statusUpdatedAt: nowIso() })
    .where(and(eq(jobs.company, "Razorpay"), eq(jobs.title, "Associate Product Manager")));
}

async function main() {
  await migrate(db, { migrationsFolder: "./drizzle" });

  await updateSettings({ mockMode: true, llmProvider: "mock", tone: "concise" });

  await seedJobs();
  await markOneJobInPipeline();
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

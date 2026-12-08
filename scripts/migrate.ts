import { migrate } from "drizzle-orm/libsql/migrator";
import { db, client } from "@/lib/db/client";

async function main() {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrations applied.");
  client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

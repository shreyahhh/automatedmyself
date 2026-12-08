import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, DB_PATH } from "@/lib/config";
import * as schema from "./schema";

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const client = createClient({ url: `file:${DB_PATH.split(path.sep).join("/")}` });

export const db = drizzle(client, { schema });
export { client };

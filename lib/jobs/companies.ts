import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { DATA_DIR } from "@/lib/config";

export interface CompanyEntry {
  name: string;
  source: "greenhouse" | "lever" | "ashby";
  slug: string;
}

let cache: CompanyEntry[] | null = null;

export function getCompanies(): CompanyEntry[] {
  if (cache) return cache;
  const file = path.join(DATA_DIR, "companies.yaml");
  const doc = yaml.load(fs.readFileSync(file, "utf-8")) as { companies: CompanyEntry[] };
  cache = doc.companies;
  return cache;
}

export function companiesFor(source: CompanyEntry["source"]): CompanyEntry[] {
  return getCompanies().filter((c) => c.source === source);
}

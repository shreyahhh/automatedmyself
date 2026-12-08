import type { jobs } from "@/lib/db/schema";

type JobRow = typeof jobs.$inferSelect;

const COLUMNS: (keyof JobRow)[] = [
  "title",
  "company",
  "location",
  "workMode",
  "salaryMin",
  "salaryMax",
  "salaryCurrency",
  "isSalaryEstimated",
  "salaryEstimatedMinLpa",
  "salaryEstimatedMaxLpa",
  "postedAt",
  "matchScore",
  "status",
  "applyUrl",
];

function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function toCsv(rows: JobRow[]): string {
  const header = COLUMNS.join(",");
  const lines = rows.map((row) => COLUMNS.map((col) => escapeCsv(row[col])).join(","));
  return [header, ...lines].join("\n");
}

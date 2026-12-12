import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { DATA_DIR } from "@/lib/config";
import type { RoleCategory } from "./sources/types";

export interface FxRates {
  rates_to_inr: Record<string, number>;
}

let fxCache: Record<string, number> | null = null;

export function loadFxRates(): Record<string, number> {
  if (fxCache) return fxCache;
  const file = path.join(DATA_DIR, "fx_rates.yaml");
  const doc = yaml.load(fs.readFileSync(file, "utf-8")) as FxRates;
  fxCache = doc.rates_to_inr;
  return fxCache;
}

/** `amount` is always the raw annual (or monthly, see `period`) figure in `currency`. Returns INR LPA. */
export function toInrLpa(
  amount: number,
  currency: string,
  rates: Record<string, number>,
  period: "year" | "month" = "year"
): number {
  const annual = period === "month" ? amount * 12 : amount;
  const rate = rates[currency.toUpperCase()] ?? 1;
  return (annual * rate) / 100000;
}

interface SalaryBaselines {
  city_tiers: { tier1: string[]; remote_global: string[] };
  baselines: Record<string, Record<string, { tier1: [number, number]; tier2: [number, number]; remote_global: [number, number] }>>;
}

let baselinesCache: SalaryBaselines | null = null;

function loadBaselines(): SalaryBaselines {
  if (baselinesCache) return baselinesCache;
  const file = path.join(DATA_DIR, "salary_baselines.yaml");
  baselinesCache = yaml.load(fs.readFileSync(file, "utf-8")) as SalaryBaselines;
  return baselinesCache;
}

export function cityTierFor(location: string | null, workMode: string): "tier1" | "tier2" | "remote_global" {
  const baselines = loadBaselines();
  if (!location) return workMode === "remote" ? "remote_global" : "tier2";
  if (baselines.city_tiers.remote_global.some((c) => location.toLowerCase().includes(c.toLowerCase()))) return "remote_global";
  if (baselines.city_tiers.tier1.some((c) => location.toLowerCase().includes(c.toLowerCase()))) return "tier1";
  return "tier2";
}

export function experienceBandFor(yearsGuess: number | null): "0-1" | "1-3" | "3+" {
  if (yearsGuess == null) return "1-3";
  if (yearsGuess <= 1) return "0-1";
  if (yearsGuess <= 3) return "1-3";
  return "3+";
}

export interface SalaryEstimate {
  minLpa: number;
  maxLpa: number;
  reason: string;
}

/** Comparable jobs: same role category + city tier, that DO list a salary. */
export function estimateFromComparables(
  comparables: { minLpa: number; maxLpa: number }[]
): SalaryEstimate | null {
  if (comparables.length === 0) return null;
  const mins = comparables.map((c) => c.minLpa).sort((a, b) => a - b);
  const maxs = comparables.map((c) => c.maxLpa).sort((a, b) => a - b);
  const median = (arr: number[]) => {
    const mid = Math.floor(arr.length / 2);
    return arr.length % 2 === 1 ? arr[mid]! : (arr[mid - 1]! + arr[mid]!) / 2;
  };
  return {
    minLpa: Math.round(median(mins) * 10) / 10,
    maxLpa: Math.round(median(maxs) * 10) / 10,
    reason: `Median of ${comparables.length} comparable job(s) in the same role category and city tier that list a salary.`,
  };
}

export function estimateFromBaseline(
  roleCategory: RoleCategory | undefined,
  tier: "tier1" | "tier2" | "remote_global",
  band: "0-1" | "1-3" | "3+"
): SalaryEstimate {
  const baselines = loadBaselines();
  const key = (roleCategory && baselines.baselines[roleCategory] ? roleCategory : "Other") as string;
  const range = baselines.baselines[key]?.[band]?.[tier] ?? [6, 12];
  return {
    minLpa: range[0],
    maxLpa: range[1],
    reason: `Editable baseline table (data/salary_baselines.yaml) for ${key} / ${band} years / ${tier.replace("_", " ")}.`,
  };
}

import { toZonedTime, formatInTimeZone } from "date-fns-tz";
import { formatDistanceToNow } from "date-fns";

export const APP_TIMEZONE = "Asia/Kolkata";

/** Current time expressed as a Date (instant is timezone-independent; use for comparisons). */
export function now(): Date {
  return new Date();
}

/** Hours between an ISO timestamp and now, evaluated in Asia/Kolkata (DST-free, so this equals UTC diff, but kept explicit for clarity/tests). */
export function hoursSince(isoDate: string, reference: Date = now()): number {
  const then = toZonedTime(isoDate, APP_TIMEZONE);
  const ref = toZonedTime(reference, APP_TIMEZONE);
  return (ref.getTime() - then.getTime()) / (1000 * 60 * 60);
}

export function isWithinHours(isoDate: string | null, hours: number, reference: Date = now()): boolean {
  if (!isoDate) return false;
  return hoursSince(isoDate, reference) <= hours;
}

export function relativeTime(isoDate: string | null): string {
  if (!isoDate) return "date unknown";
  return formatDistanceToNow(new Date(isoDate), { addSuffix: true });
}

export function formatIST(isoDate: string, fmt = "dd MMM yyyy, HH:mm"): string {
  return formatInTimeZone(new Date(isoDate), APP_TIMEZONE, fmt);
}

export function nowIso(): string {
  return new Date().toISOString();
}

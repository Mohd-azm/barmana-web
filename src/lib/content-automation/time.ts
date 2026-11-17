import { CmsValidationError } from "@/lib/cms/document";
import { zones } from "./types";
import type { ArticleLanguage } from "@/lib/cms/types";
const formatters = new Map<string, Intl.DateTimeFormat>();
function parts(at: number, zone: string) {
  if (!Object.values(zones).includes(zone as (typeof zones)[ArticleLanguage]))
    throw new CmsValidationError("منطقه زمانی مجاز نیست.");
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(zone, formatter);
  }
  return Object.fromEntries(
    formatter.formatToParts(new Date(at)).map((p) => [p.type, p.value]),
  );
}
export function localDate(at: number, zone: string) {
  const p = parts(at, zone);
  return `${p.year}-${p.month}-${p.day}`;
}
export function validDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(date + "T12:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === date;
}
export function addDays(date: string, days = 1) {
  if (!validDate(date) || !Number.isInteger(days) || Math.abs(days) > 5000)
    throw new CmsValidationError("تاریخ معتبر نیست.");
  return new Date(Date.parse(date + "T12:00:00Z") + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function zonedTime(date: string, clock: string, zone: string): number {
  if (!validDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(clock))
    throw new CmsValidationError("تاریخ یا ساعت معتبر نیست.");
  const wall = Date.parse(`${date}T${clock}:00Z`),
    offsets = new Set<number>();
  for (const shift of [-86400000, 0, 86400000]) {
    const at = wall + shift,
      p = parts(at, zone);
    offsets.add(
      Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) -
        at,
    );
  }
  const candidates = [...offsets]
    .map((offset) => wall - offset)
    .filter((at) => {
      const p = parts(at, zone);
      return (
        `${p.year}-${p.month}-${p.day}` === date &&
        `${p.hour}:${p.minute}` === clock
      );
    })
    .sort((a, b) => a - b);
  if (!candidates.length)
    throw new CmsValidationError(
      "این ساعت در روز تغییر ساعت تابستانی وجود ندارد؛ ساعت دیگری انتخاب کنید.",
    );
  // If a local time occurs twice in autumn, choose its first occurrence once.
  return candidates[0];
}
export function nextSlot(now: number, clock: string, zone: string) {
  let day = localDate(now, zone),
    at = zonedTime(day, clock, zone);
  if (at <= now) {
    day = addDays(day);
    at = zonedTime(day, clock, zone);
  }
  return { day, at };
}

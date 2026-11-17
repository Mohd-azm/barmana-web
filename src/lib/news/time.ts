import { zonedTime } from "@/lib/content-automation/time";
export function newsGenerationWindow(now = Date.now()) {
  const protectedZones = ["Asia/Tehran", "Europe/London"].filter((zone) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(new Date(now))
        .map((p) => [p.type, p.value]),
    );
    const minute = Number(p.hour) * 60 + Number(p.minute);
    return minute >= 11 * 60 + 40 && minute <= 12 * 60 + 2;
  });
  return {
    allowed: protectedZones.length === 0,
    protectedZones,
    reason: protectedZones.length
      ? "Prioritize the owner's existing exact-noon article publication; news ingestion and durable queuing continue."
      : null,
  };
}
export function newsTimeInput(iso: string) {
  if (!iso || !Number.isFinite(Date.parse(iso))) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export function newsInputTime(value: string) {
  return value
    ? new Date(
        zonedTime(value.slice(0, 10), value.slice(11, 16), "Asia/Tehran"),
      ).toISOString()
    : "";
}

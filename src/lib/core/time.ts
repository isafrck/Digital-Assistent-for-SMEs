// Store ISO 8601 UTC; show Europe/Berlin in messages.

/** "YYYY-MM-DD" in the given timezone. */
export function localDate(d: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);
}

/** "Thursday 2026-12-10 13:55" in the given timezone (for prompts). */
export function localDateTime(d: Date, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    weekday: "long",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const v = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${v("weekday")} ${v("year")}-${v("month")}-${v("day")} ${v("hour")}:${v("minute")}`;
}

/** Interpret "YYYY-MM-DDTHH:mm" as wall-clock time in tz and return the real instant. */
export function zonedToDate(local: string, tz: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // Offset of tz at that moment = wall clock in tz minus wall clock in UTC.
  const fmt = (zone: string) => new Date(new Date(guess).toLocaleString("en-US", { timeZone: zone })).getTime();
  const offset = fmt(tz) - fmt("UTC");
  return new Date(guess - offset);
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86_400_000);
}

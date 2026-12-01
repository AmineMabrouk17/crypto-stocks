/**
 * US equity market session, computed in the market's own timezone so the label
 * is right regardless of where the viewer is.
 *
 * Deliberately calendar-free: holidays are not modelled, so a holiday reads as
 * "Market open". That is a smaller lie than calling a failed quote "LIVE", and
 * it is the same assumption Yahoo's own `regularMarket*` fields make.
 */

export type StockSession = "pre-market" | "open" | "after-hours" | "closed";

const NY_TIME_ZONE = "America/New_York";
const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** Minutes since midnight in New York, plus the weekday there. */
function newYorkClock(now: Date): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: NY_TIME_ZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const weekdayName = parts.find((part) => part.type === "weekday")?.value ?? "Sun";
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");

  return {
    weekday: WEEKDAY_INDEX[weekdayName] ?? 0,
    minutes: (Number.isFinite(hour) ? hour : 0) * 60 + (Number.isFinite(minute) ? minute : 0),
  };
}

export function stockSession(now: Date): StockSession {
  const { weekday, minutes } = newYorkClock(now);
  if (weekday === 0 || weekday === 6) return "closed";

  if (minutes < 4 * 60) return "closed";
  if (minutes < 9 * 60 + 30) return "pre-market";
  if (minutes < 16 * 60) return "open";
  if (minutes < 20 * 60) return "after-hours";
  return "closed";
}

const LABELS: Record<StockSession, string> = {
  "pre-market": "Pre-market",
  open: "Market open",
  "after-hours": "After hours",
  closed: "Market closed",
};

export function stockSessionLabel(session: StockSession): string {
  return LABELS[session];
}

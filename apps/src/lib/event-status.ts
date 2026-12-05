const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns true once the event's calendar date in Asia/Jakarta (WIB, UTC+7) has passed
 * (i.e. after 23:59:59.999 WIB on the event date).
 */
export function isEventEnded(eventDate: string | Date | null | undefined, nowMs = Date.now()): boolean {
  if (!eventDate) return false;
  const parsed = eventDate instanceof Date ? eventDate : new Date(eventDate);
  if (Number.isNaN(parsed.getTime())) return false;

  const wibDate = new Date(parsed.getTime() + WIB_OFFSET_MS);
  const startOfDayWibUtcMs =
    Date.UTC(wibDate.getUTCFullYear(), wibDate.getUTCMonth(), wibDate.getUTCDate()) -
    WIB_OFFSET_MS;
  const endOfDayWibMs = startOfDayWibUtcMs + ONE_DAY_MS - 1;

  return nowMs > endOfDayWibMs;
}

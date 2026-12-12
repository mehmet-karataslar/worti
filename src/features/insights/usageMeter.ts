/** Local calendar day of a timestamp, as `YYYY-MM-DD` (sorts chronologically). */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const date = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${date}`;
}

/** Start of the local day that contains `ms`. */
export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Start of the local day `offset` days away from the one containing `ms`. */
export function shiftDays(ms: number, offset: number): number {
  const d = new Date(startOfDay(ms));
  d.setDate(d.getDate() + offset);
  return d.getTime();
}

export interface UsageSlice {
  day: string;
  ms: number;
}

/** Splits a stretch of time at midnight so each day gets its own share. */
export function splitByDay(fromMs: number, toMs: number): UsageSlice[] {
  const slices: UsageSlice[] = [];
  let cursor = fromMs;
  while (cursor < toMs) {
    const nextMidnight = shiftDays(cursor, 1);
    const end = Math.min(toMs, nextMidnight);
    slices.push({ day: dayKey(cursor), ms: end - cursor });
    cursor = end;
  }
  return slices;
}

/** A stretch longer than this between two readings means the app was asleep. */
export const MAX_STRETCH_MS = 2 * 60 * 1000;

/**
 * Measures how long the app is open in the foreground. It only measures:
 * nothing is limited, and the numbers are shown to parents alone.
 */
export class UsageMeter {
  private since: number | null = null;

  constructor(private readonly now: () => number = Date.now) {}

  /** The app is in front. */
  resume(): void {
    if (this.since === null) this.since = this.now();
  }

  /** Time since the last reading; keeps counting when `keepRunning` is true. */
  collect(keepRunning: boolean): UsageSlice[] {
    if (this.since === null) return [];
    const end = this.now();
    // A frozen timer (screen off, process suspended) must not count as play time.
    const start = Math.max(this.since, end - MAX_STRETCH_MS);
    this.since = keepRunning ? end : null;
    return end > start ? splitByDay(start, end) : [];
  }
}

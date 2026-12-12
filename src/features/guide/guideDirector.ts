import { fillName, GUIDE_PHRASES, type GuidePool } from './phrases';

export type GuidePriority = 'essential' | 'ambient';

/** Default quiet time between two optional ("ambient") remarks. */
export const AMBIENT_MIN_GAP_MS = 22000;

/**
 * Decides *what* Worti says and *whether* it is a good moment to say it.
 *
 * - Lines come out of a shuffled bag per pool, so nothing repeats until the
 *   whole pool has been heard, and never twice in a row across a refill.
 * - Ambient remarks (praise while painting, etc.) are dropped while other
 *   audio is playing and rate-limited, so the guide never chatters.
 *
 * Pure logic with injectable clock and randomness — no audio in here.
 */
export class GuideDirector {
  private bags = new Map<GuidePool, string[]>();
  private lastLine = new Map<GuidePool, string>();
  private lastAmbientAt = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly rng: () => number = Math.random,
    private readonly now: () => number = Date.now,
  ) {}

  pick(pool: GuidePool, name: string): string {
    const lines = GUIDE_PHRASES[pool];
    let bag = this.bags.get(pool);
    if (!bag || bag.length === 0) {
      bag = this.shuffle(lines);
      const last = this.lastLine.get(pool);
      // Avoid hearing the same line back-to-back when the bag refills.
      if (bag.length > 1 && bag[bag.length - 1] === last) {
        [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
      this.bags.set(pool, bag);
    }
    const line = bag.pop() as string;
    this.lastLine.set(pool, line);
    return fillName(line, name);
  }

  /** True when an optional remark may be spoken now; records the moment if so. */
  allowAmbient(isAudioBusy: boolean, minGapMs: number = AMBIENT_MIN_GAP_MS): boolean {
    if (isAudioBusy) return false;
    const t = this.now();
    if (t - this.lastAmbientAt < minGapMs) return false;
    this.lastAmbientAt = t;
    return true;
  }

  private shuffle(items: readonly string[]): string[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const raw = this.rng();
      const safe = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
      const j = Math.floor(safe * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
}

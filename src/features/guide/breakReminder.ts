/** Continuous play time after which Worti gently offers a break. */
export const BREAK_AFTER_MS = 20 * 60 * 1000;
/** Being away this long counts as having taken a break. */
export const AWAY_RESET_MS = 3 * 60 * 1000;

/**
 * Tracks continuous play and says when a break may be *offered*.
 * It only ever suggests — nothing is locked and there is no countdown.
 */
export class BreakReminder {
  private playingSince: number;
  private leftAt: number | null = null;

  constructor(private readonly now: () => number = Date.now) {
    this.playingSince = this.now();
  }

  /** The app went to the background. */
  noteAway(): void {
    this.leftAt = this.now();
  }

  /** The app came back; a long enough absence restarts the clock. */
  noteBack(): void {
    if (this.leftAt !== null && this.now() - this.leftAt >= AWAY_RESET_MS) {
      this.playingSince = this.now();
    }
    this.leftAt = null;
  }

  /** True at most once per play stretch; asking restarts the stretch. */
  shouldSuggestBreak(): boolean {
    if (this.now() - this.playingSince < BREAK_AFTER_MS) return false;
    this.playingSince = this.now();
    return true;
  }
}

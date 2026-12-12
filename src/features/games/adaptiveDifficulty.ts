/**
 * Gentle, automatic difficulty for the mini games.
 *
 * The level climbs after two rounds solved on the first try in a row and
 * eases off after two rounds in a row that needed help. The child never sees
 * a score for it — the games simply stay in the "just right" zone.
 */
export interface DifficultyState {
  level: number;
  /** Consecutive first-try successes (positive) or assisted rounds (negative). */
  momentum: number;
}

export interface DifficultyBounds {
  min: number;
  max: number;
}

const STEP_AFTER = 2;

export function clampLevel(level: number, bounds: DifficultyBounds): number {
  return Math.max(bounds.min, Math.min(bounds.max, Math.round(level)));
}

/** Starts one step below the parent-chosen ceiling so the first rounds feel easy. */
export function startDifficulty(ceiling: number, bounds: DifficultyBounds): DifficultyState {
  return { level: clampLevel(ceiling - 1, bounds), momentum: 0 };
}

export function nextDifficulty(
  state: DifficultyState,
  solvedOnFirstTry: boolean,
  bounds: DifficultyBounds,
): DifficultyState {
  const momentum = solvedOnFirstTry
    ? Math.max(0, state.momentum) + 1
    : Math.min(0, state.momentum) - 1;

  if (momentum >= STEP_AFTER) {
    return { level: clampLevel(state.level + 1, bounds), momentum: 0 };
  }
  if (momentum <= -STEP_AFTER) {
    return { level: clampLevel(state.level - 1, bounds), momentum: 0 };
  }
  return { level: clampLevel(state.level, bounds), momentum };
}

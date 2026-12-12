import { useCallback, useEffect, useRef, useState } from 'react';
import type { MascotMood } from '../components/games';
import {
  nextDifficulty,
  startDifficulty,
  type DifficultyBounds,
  type DifficultyState,
} from '../features/games/adaptiveDifficulty';

interface GameSessionOptions {
  /** Stars to collect before the reward screen appears. */
  goal: number;
  /** Highest difficulty the parent allows (e.g. number of choices). */
  ceiling: number;
  bounds: DifficultyBounds;
  /** Pause between a solved round and the next one, so praise can be heard. */
  celebrateMs?: number;
}

/**
 * Shared flow of the mini games: collect stars round by round, celebrate,
 * adapt the difficulty quietly and show the reward screen at the end.
 * There is no timer, no score to lose and no penalty for wrong answers.
 */
export function useGameSession({ goal, ceiling, bounds, celebrateMs = 1900 }: GameSessionOptions) {
  const [stars, setStars] = useState(0);
  const [burst, setBurst] = useState(0);
  const [showReward, setShowReward] = useState(false);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [difficulty, setDifficulty] = useState<DifficultyState>(() =>
    startDifficulty(ceiling, bounds),
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  /** Call when a round is solved; `startNext` receives the level for the next round. */
  const completeRound = useCallback(
    (solvedOnFirstTry: boolean, startNext: (level: number) => void) => {
      const nextStars = stars + 1;
      const next = nextDifficulty(difficulty, solvedOnFirstTry, bounds);
      setStars(nextStars);
      setBurst((b) => b + 1);
      setMood('celebrate');
      setDifficulty(next);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (nextStars >= goal) {
          setShowReward(true);
        } else {
          setMood('idle');
          startNext(next.level);
        }
      }, celebrateMs);
    },
    [bounds, celebrateMs, difficulty, goal, stars],
  );

  const restart = useCallback(
    (startNext: (level: number) => void) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setShowReward(false);
      setStars(0);
      setMood('idle');
      startNext(difficulty.level);
    },
    [difficulty.level],
  );

  return {
    stars,
    burst,
    showReward,
    mood,
    setMood,
    level: difficulty.level,
    completeRound,
    restart,
  };
}

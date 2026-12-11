import type {
  BalloonItem,
  BalloonPopRound,
  GuessSoundRound,
  ListenAndFindRound,
  MatchPhotoCard,
  MatchPhotosRound,
  Word,
  WordAdventureQuestion,
  WordAdventureSession,
} from '../../types';

export type RngFn = () => number;

export function shuffleArray<T>(items: readonly T[], rng: RngFn = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickTarget(pool: readonly Word[], recentIds: readonly string[], rng: RngFn): Word {
  const recentSet = new Set(recentIds);
  const fresh = pool.filter((w) => !recentSet.has(w.id));
  const candidates = fresh.length > 0 ? fresh : pool;
  return candidates[Math.floor(rng() * candidates.length)];
}

function pickDistractors(
  target: Word,
  allPool: readonly Word[],
  count: number,
  rng: RngFn,
): Word[] {
  const sameCategory = allPool.filter(
    (w) =>
      w.id !== target.id &&
      w.categories.some((c) => target.categories.includes(c)),
  );
  const others = allPool.filter(
    (w) =>
      w.id !== target.id &&
      !w.categories.some((c) => target.categories.includes(c)),
  );

  const chosen: Word[] = [];
  const usedIds = new Set<string>([target.id]);

  for (const w of shuffleArray(sameCategory, rng)) {
    if (chosen.length >= count) break;
    if (!usedIds.has(w.id)) {
      usedIds.add(w.id);
      chosen.push(w);
    }
  }
  for (const w of shuffleArray(others, rng)) {
    if (chosen.length >= count) break;
    if (!usedIds.has(w.id)) {
      usedIds.add(w.id);
      chosen.push(w);
    }
  }
  return chosen;
}

export function generateListenAndFindRound(
  pool: readonly Word[],
  choiceCount = 4,
  recentIds: readonly string[] = [],
  rng: RngFn = Math.random,
): ListenAndFindRound | null {
  if (pool.length < 2) return null;
  const clampedChoices = Math.max(2, Math.min(choiceCount, pool.length));
  const target = pickTarget(pool, recentIds, rng);
  const distractors = pickDistractors(target, pool, clampedChoices - 1, rng);
  return {
    target,
    choices: shuffleArray([target, ...distractors], rng),
  };
}

export function generateGuessSoundRound(
  soundPool: readonly Word[],
  choiceCount = 3,
  recentIds: readonly string[] = [],
  rng: RngFn = Math.random,
  fallbackDistractorPool?: readonly Word[],
): GuessSoundRound | null {
  if (soundPool.length === 0) return null;
  const target = pickTarget(soundPool, recentIds, rng);
  const distractorSource =
    soundPool.length >= choiceCount
      ? soundPool
      : [...soundPool, ...(fallbackDistractorPool ?? [])];
  const uniqueMap = new Map<string, Word>();
  for (const w of distractorSource) {
    uniqueMap.set(w.id, w);
  }
  const combined = Array.from(uniqueMap.values());
  if (combined.length < 2) return null;

  const clampedChoices = Math.max(2, Math.min(choiceCount, combined.length));
  const distractors = pickDistractors(target, combined, clampedChoices - 1, rng);
  return {
    target,
    choices: shuffleArray([target, ...distractors], rng),
  };
}

export function generateMatchPhotosRound(
  altPool: readonly Word[],
  pairCount = 3,
  recentIds: readonly string[] = [],
  rng: RngFn = Math.random,
): MatchPhotosRound | null {
  if (altPool.length < 2) return null;
  const clampedPairs = Math.max(2, Math.min(pairCount, altPool.length));
  const recentSet = new Set(recentIds);
  const fresh = shuffleArray(
    altPool.filter((w) => !recentSet.has(w.id)),
    rng,
  );
  const rest = shuffleArray(
    altPool.filter((w) => recentSet.has(w.id)),
    rng,
  );
  const targets = [...fresh, ...rest].slice(0, clampedPairs);

  const cards: MatchPhotoCard[] = [];
  for (const w of targets) {
    cards.push({ cardId: `${w.id}__primary`, word: w, variant: 'primary' });
    cards.push({ cardId: `${w.id}__alt`, word: w, variant: 'alt' });
  }

  return {
    targets,
    cards: shuffleArray(cards, rng),
  };
}

/**
 * Builds a learn-first Word Adventure session: introduces less-practiced words first,
 * then tests recall on those exact taught words without repeating targets back-to-back.
 */
export function generateWordAdventureSession(
  pool: readonly Word[],
  progressMap: Record<string, { correctGameCount?: number }> = {},
  choiceCount = 3,
  recentIds: readonly string[] = [],
  rng: RngFn = Math.random,
  teachCount = 3,
  questionCount = 5,
): WordAdventureSession | null {
  if (pool.length < 2) return null;

  const actualTeachCount = Math.max(2, Math.min(teachCount, pool.length));
  const recentSet = new Set(recentIds);
  const sortByPractice = (items: readonly Word[]): Word[] =>
    shuffleArray(items, rng).sort(
      (a, b) =>
        (progressMap[a.id]?.correctGameCount ?? 0) -
        (progressMap[b.id]?.correctGameCount ?? 0),
    );

  const prioritized = [
    ...sortByPractice(pool.filter((w) => !recentSet.has(w.id))),
    ...sortByPractice(pool.filter((w) => recentSet.has(w.id))),
  ];
  const teachWords = prioritized.slice(0, actualTeachCount);

  const clampedChoices = Math.max(2, Math.min(choiceCount, pool.length));
  const actualQuestionCount = Math.max(actualTeachCount, questionCount);
  const questions: WordAdventureQuestion[] = [];
  let prevTargetId: string | null = null;

  for (let i = 0; i < actualQuestionCount; i += 1) {
    let target: Word;
    if (i < actualTeachCount) {
      target = teachWords[i];
    } else {
      const candidates = teachWords.filter((w) => w.id !== prevTargetId);
      const pickFrom = candidates.length > 0 ? candidates : teachWords;
      target = pickFrom[Math.floor(rng() * pickFrom.length)];
    }

    if (target.id === prevTargetId && teachWords.length >= 2) {
      target = teachWords.find((w) => w.id !== prevTargetId) ?? target;
    }
    prevTargetId = target.id;

    const teachDistractors = shuffleArray(
      teachWords.filter((w) => w.id !== target.id),
      rng,
    );
    const chosen: Word[] = [target];
    const usedIds = new Set<string>([target.id]);

    for (const w of teachDistractors) {
      if (chosen.length >= clampedChoices) break;
      usedIds.add(w.id);
      chosen.push(w);
    }

    if (chosen.length < clampedChoices) {
      const remainingPool = pool.filter((w) => !usedIds.has(w.id));
      const extra = pickDistractors(
        target,
        [target, ...remainingPool],
        clampedChoices - chosen.length,
        rng,
      );
      for (const w of extra) {
        if (!usedIds.has(w.id)) {
          usedIds.add(w.id);
          chosen.push(w);
        }
      }
    }

    questions.push({
      target,
      choices: shuffleArray(chosen, rng),
    });
  }

  return { teachWords, questions };
}

const BALLOON_COLORS = ['#5197D5', '#E99B45', '#DE8293', '#75AB68', '#A68BD0'] as const;

/**
 * Generates a round of Balloon-Pop with distinct vibrant balloon colors, lanes, and staggered bob timing.
 */
export function generateBalloonPopRound(
  pool: readonly Word[],
  choiceCount = 4,
  recentIds: readonly string[] = [],
  rng: RngFn = Math.random,
): BalloonPopRound | null {
  const base = generateListenAndFindRound(pool, choiceCount, recentIds, rng);
  if (!base) return null;
  const palette = shuffleArray(BALLOON_COLORS, rng);
  const balloons: BalloonItem[] = base.choices.map((word, idx) => ({
    word,
    color: palette[idx % palette.length],
    lane: idx,
    bobDuration: 2100 + idx * 320,
  }));
  return {
    target: base.target,
    balloons,
  };
}

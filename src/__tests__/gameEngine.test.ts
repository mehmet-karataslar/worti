import {
  generateBalloonPopRound,
  generateGuessSoundRound,
  generateListenAndFindRound,
  generateMatchPhotosRound,
  generateWordAdventureSession,
} from '../features/games/gameEngine';
import type { Word } from '../types';

function makeWord(id: string, cat: string, hasSound = false, hasAlt = true): Word {
  return {
    id,
    sortOrder: 1,
    type: 'animal',
    categories: [cat],
    german: { article: 'der', singular: id, plural: '', fullName: `der ${id}` },
    turkish: { name: id },
    media: {
      thumbnail: `${id}_thumb.webp`,
      image: `${id}.webp`,
      altThumbnail: hasAlt ? `${id}_alt_thumb.webp` : null,
      altImage: hasAlt ? `${id}_alt.webp` : null,
      pronunciation: `${id}.mp3`,
      naturalSound: hasSound ? `${id}_sound.mp3` : null,
    },
    difficulty: 1,
    hasNaturalSound: hasSound,
    licenseRefs: [],
  };
}

describe('gameEngine', () => {
  const pool: Word[] = [
    makeWord('cow', 'farm', true, true),
    makeWord('horse', 'farm', true, true),
    makeWord('sheep', 'farm', true, true),
    makeWord('pig', 'farm', true, true),
    makeWord('goat', 'farm', false, true),
  ];

  test('generateListenAndFindRound returns unique choices including target', () => {
    const round = generateListenAndFindRound(pool, 4, ['cow'], () => 0.25);
    expect(round).not.toBeNull();
    expect(round!.choices).toHaveLength(4);
    const ids = new Set(round!.choices.map((c) => c.id));
    expect(ids.size).toBe(4);
    expect(ids.has(round!.target.id)).toBe(true);
  });

  test('generateGuessSoundRound only targets words with natural sound', () => {
    const soundPool = pool.filter((w) => w.hasNaturalSound);
    const round = generateGuessSoundRound(soundPool, 3, [], () => 0.1, pool);
    expect(round).not.toBeNull();
    expect(round!.target.hasNaturalSound).toBe(true);
    expect(round!.choices).toHaveLength(3);
  });

  test('generateMatchPhotosRound emits primary and alt cards for each target', () => {
    const round = generateMatchPhotosRound(pool, 3, [], () => 0.4);
    expect(round).not.toBeNull();
    expect(round!.targets).toHaveLength(3);
    expect(round!.cards).toHaveLength(6);
    for (const target of round!.targets) {
      const pair = round!.cards.filter((c) => c.word.id === target.id);
      expect(pair).toHaveLength(2);
      expect(pair.map((p) => p.variant).sort()).toEqual(['alt', 'primary']);
    }
  });

  test('generateWordAdventureSession prioritizes less-practiced words and avoids consecutive repeats', () => {
    const progress = {
      cow: { correctGameCount: 5 },
      horse: { correctGameCount: 4 },
      sheep: { correctGameCount: 0 },
      pig: { correctGameCount: 1 },
      goat: { correctGameCount: 0 },
    };
    const session = generateWordAdventureSession(pool, progress, 3, [], () => 0.35, 3, 5);
    expect(session).not.toBeNull();
    expect(session!.teachWords).toHaveLength(3);
    expect(session!.questions).toHaveLength(5);

    const taughtIds = new Set(session!.teachWords.map((w) => w.id));
    expect(taughtIds.has('sheep')).toBe(true);
    expect(taughtIds.has('goat')).toBe(true);
    expect(taughtIds.has('pig')).toBe(true);

    const askedIds = new Set(session!.questions.map((q) => q.target.id));
    for (const id of taughtIds) {
      expect(askedIds.has(id)).toBe(true);
    }

    for (let i = 0; i < session!.questions.length; i += 1) {
      const q = session!.questions[i];
      expect(q.choices).toHaveLength(3);
      expect(new Set(q.choices.map((c) => c.id)).size).toBe(3);
      expect(q.choices.some((c) => c.id === q.target.id)).toBe(true);
      if (i > 0) {
        expect(q.target.id).not.toBe(session!.questions[i - 1].target.id);
      }
    }
  });

  test('generateWordAdventureSession handles minimal 2-word pool gracefully', () => {
    const tinyPool = pool.slice(0, 2);
    const session = generateWordAdventureSession(tinyPool, {}, 4, [], () => 0.2, 3, 5);
    expect(session).not.toBeNull();
    expect(session!.teachWords).toHaveLength(2);
    expect(session!.questions).toHaveLength(5);
    for (const q of session!.questions) {
      expect(q.choices).toHaveLength(2);
    }
  });

  test('generateBalloonPopRound creates unique photo balloons with colors and lanes', () => {
    const round = generateBalloonPopRound(pool, 4, ['cow'], () => 0.3);
    expect(round).not.toBeNull();
    expect(round!.balloons).toHaveLength(4);
    expect(round!.balloons.some((b) => b.word.id === round!.target.id)).toBe(true);
    const wordIds = new Set(round!.balloons.map((b) => b.word.id));
    const colors = new Set(round!.balloons.map((b) => b.color));
    const lanes = round!.balloons.map((b) => b.lane);
    expect(wordIds.size).toBe(4);
    expect(colors.size).toBe(4);
    expect(lanes).toEqual([0, 1, 2, 3]);
  });
});

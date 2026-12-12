import {
  buildParentReport,
  formatDuration,
  formatWhen,
  type ReportCatalog,
  type ReportInput,
} from '../features/insights/parentReport';
import { dayKey, MAX_STRETCH_MS, splitByDay, UsageMeter } from '../features/insights/usageMeter';
import type { GameResultRecord, WordProgress } from '../types';

const NOW = new Date(2026, 11, 12, 15, 0, 0).getTime();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const CATALOG: ReportCatalog = {
  words: [
    { id: 'cat', categoryIds: ['pets'] },
    { id: 'dog', categoryIds: ['pets'] },
    { id: 'cow', categoryIds: ['farm'] },
    { id: 'apple', categoryIds: ['fruit'] },
    { id: 'pear', categoryIds: ['fruit'] },
  ],
  worlds: [
    { id: 'animals', categoryIds: ['pets', 'farm'] },
    { id: 'market', categoryIds: ['fruit'] },
  ],
};

function seen(wordId: string, listens: number, at: number, correct = 0): WordProgress {
  return { wordId, listenCount: listens, detailOpenCount: 0, correctGameCount: correct, lastSeenAt: at };
}

function round(
  gameType: GameResultRecord['gameType'],
  wordId: string,
  at: number,
  correct = true,
): GameResultRecord {
  return { gameType, targetWordId: wordId, categoryId: null, correct, playedAt: at };
}

function input(partial: Partial<ReportInput>): ReportInput {
  return { now: NOW, progress: {}, favorites: [], results: [], usage: [], artworks: [], ...partial };
}

describe('usage meter', () => {
  test('splits a stretch at midnight', () => {
    const start = new Date(2026, 11, 11, 23, 59, 0).getTime();
    const slices = splitByDay(start, start + 3 * 60 * 1000);
    expect(slices).toEqual([
      { day: '2026-12-11', ms: 60 * 1000 },
      { day: '2026-12-12', ms: 2 * 60 * 1000 },
    ]);
  });

  test('counts foreground time and stops when paused', () => {
    let t = NOW;
    const meter = new UsageMeter(() => t);
    expect(meter.collect(true)).toEqual([]);
    meter.resume();
    t += 30 * 1000;
    expect(meter.collect(true)).toEqual([{ day: dayKey(NOW), ms: 30 * 1000 }]);
    t += 20 * 1000;
    expect(meter.collect(false)).toEqual([{ day: dayKey(NOW), ms: 20 * 1000 }]);
    t += 60 * 1000;
    expect(meter.collect(true)).toEqual([]);
  });

  test('a frozen timer never counts as hours of play', () => {
    let t = NOW;
    const meter = new UsageMeter(() => t);
    meter.resume();
    t += 5 * HOUR;
    const total = meter.collect(true).reduce((sum, s) => sum + s.ms, 0);
    expect(total).toBe(MAX_STRETCH_MS);
  });
});

describe('parent report', () => {
  test('an untouched app reports no activity', () => {
    const report = buildParentReport(input({}), CATALOG);
    expect(report.hasAnyActivity).toBe(false);
    expect(report.totals.firstTryPct).toBeNull();
    expect(report.favoriteGame).toBeNull();
    expect(report.favoriteWorldId).toBeNull();
    expect(report.week.days).toHaveLength(7);
    expect(report.week.days[6].day).toBe(dayKey(NOW));
    expect(report.worlds.every((w) => w.stage === 'not_started')).toBe(true);
  });

  test('today and the week are counted per local day', () => {
    const report = buildParentReport(
      input({
        progress: {
          cat: seen('cat', 3, NOW - HOUR),
          cow: seen('cow', 1, NOW - 2 * DAY),
        },
        results: [
          round('listen_find', 'cow', NOW - 2 * DAY),
          round('listen_find', 'cat', NOW - HOUR),
          round('listen_find', 'cat', NOW - HOUR + 1000),
          round('balloon_pop', 'cat', NOW - 9 * DAY),
        ],
        usage: [
          { day: dayKey(NOW), activeMs: 12 * 60 * 1000 },
          { day: dayKey(NOW - 2 * DAY), activeMs: 5 * 60 * 1000 },
          { day: dayKey(NOW - 20 * DAY), activeMs: 60 * 60 * 1000 },
        ],
        artworks: [{ templateId: 'sun', updatedAt: NOW - 30 * 60 * 1000 }],
      }),
      CATALOG,
    );
    expect(report.today).toEqual({
      activeMs: 12 * 60 * 1000,
      rounds: 2,
      wordsPracticed: 1,
      paintings: 1,
    });
    expect(report.week.activeDays).toBe(2);
    expect(report.week.rounds).toBe(3);
    expect(report.week.activeMs).toBe(17 * 60 * 1000);
    expect(report.totals.activeMs).toBe(77 * 60 * 1000);
    expect(report.totals.rounds).toBe(4);
  });

  test('games: completed rounds, first-try share and the favourite', () => {
    const report = buildParentReport(
      input({
        results: [
          // An old favourite, long ago.
          ...Array.from({ length: 6 }, (_, i) => round('balloon_pop', 'cat', NOW - 60 * DAY + i)),
          // Recently: four rounds, one of them after a slip.
          round('color_match', 'apple', NOW - 3 * HOUR, false),
          ...Array.from({ length: 4 }, (_, i) => round('color_match', 'apple', NOW - 3 * HOUR + i)),
        ],
      }),
      CATALOG,
    );
    expect(report.games.map((g) => g.gameType)).toEqual(['balloon_pop', 'color_match']);
    const colors = report.games[1];
    expect(colors.rounds).toBe(4);
    expect(colors.firstTry).toBe(3);
    expect(colors.firstTryPct).toBe(75);
    // What is played now counts more than what was played months ago.
    expect(report.favoriteGame).toBe('color_match');
    expect(report.totals.firstTryPct).toBe(90);
    expect(report.skills.find((s) => s.skill === 'colors')?.rounds).toBe(4);
    expect(report.skills.find((s) => s.skill === 'listening')?.rounds).toBe(6);
  });

  test('worlds: stage, share explored and the best liked one', () => {
    const report = buildParentReport(
      input({
        progress: {
          cat: seen('cat', 9, NOW - HOUR, 2),
          apple: seen('apple', 1, NOW - DAY),
          pear: seen('pear', 1, NOW - DAY),
          // Picture ids from the colouring games are not vocabulary.
          sun_template: seen('sun_template', 4, NOW),
        },
      }),
      CATALOG,
    );
    const animals = report.worlds.find((w) => w.worldId === 'animals');
    const market = report.worlds.find((w) => w.worldId === 'market');
    expect(animals).toMatchObject({ explored: 1, total: 3, pct: 33, stage: 'halfway' });
    expect(market).toMatchObject({ explored: 2, total: 2, pct: 100, stage: 'complete' });
    expect(report.favoriteWorldId).toBe('animals');
    expect(report.totals.wordsDiscovered).toBe(3);
    expect(report.totals.wordsTotal).toBe(5);
    expect(report.categories.pets).toEqual({ explored: 1, total: 2 });
    expect(report.topWords[0].wordId).toBe('cat');
    expect(report.recentWordIds[0]).toBe('cat');
  });

  test('words worth repeating need more than one slip', () => {
    const report = buildParentReport(
      input({
        progress: { dog: seen('dog', 1, NOW, 1) },
        results: [
          round('listen_find', 'dog', NOW - 3 * DAY, false),
          round('listen_find', 'dog', NOW - 2 * DAY, false),
          round('listen_find', 'cow', NOW - DAY, false),
          round('shadow_match', 'not_a_word', NOW - DAY, false),
          round('shadow_match', 'not_a_word', NOW - DAY + 1, false),
        ],
      }),
      CATALOG,
    );
    expect(report.practiceWords).toEqual([{ wordId: 'dog', slips: 2, solved: 1 }]);
  });

  test('recent activity groups a sitting and mixes in paintings', () => {
    const report = buildParentReport(
      input({
        results: [
          round('photo_puzzle', 'cat', NOW - 5 * HOUR),
          round('photo_puzzle', 'dog', NOW - 5 * HOUR + 60 * 1000),
          round('photo_puzzle', 'cow', NOW - 2 * HOUR),
          round('count_fruits', 'apple', NOW - HOUR),
        ],
        artworks: [{ templateId: 'unicorn', updatedAt: NOW - 90 * 60 * 1000 }],
      }),
      CATALOG,
    );
    expect(report.recent).toEqual([
      { kind: 'game', gameType: 'count_fruits', at: NOW - HOUR, rounds: 1 },
      { kind: 'painting', templateId: 'unicorn', at: NOW - 90 * 60 * 1000 },
      { kind: 'game', gameType: 'photo_puzzle', at: NOW - 2 * HOUR, rounds: 1 },
      { kind: 'game', gameType: 'photo_puzzle', at: NOW - 5 * HOUR + 60 * 1000, rounds: 2 },
    ]);
    expect(report.lastPaintedTemplateIds).toEqual(['unicorn']);
  });

  test('durations and dates read naturally', () => {
    expect(formatDuration(0)).toBe('0 dk');
    expect(formatDuration(20 * 1000)).toBe("1 dk'dan az");
    expect(formatDuration(12 * 60 * 1000)).toBe('12 dk');
    expect(formatDuration(65 * 60 * 1000)).toBe('1 sa 5 dk');
    expect(formatWhen(NOW - HOUR, NOW)).toBe('bugün');
    expect(formatWhen(NOW - 20 * HOUR, NOW)).toBe('dün');
    expect(formatWhen(NOW - 3 * DAY, NOW)).toBe('3 gün önce');
  });
});

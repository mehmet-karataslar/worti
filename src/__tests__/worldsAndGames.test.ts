import { getCategories } from '../core/content/repository';
import {
  clampLevel,
  nextDifficulty,
  startDifficulty,
} from '../features/games/adaptiveDifficulty';
import {
  generatePickRound,
  isPuzzleSolved,
  puzzleGridForLevel,
  shufflePuzzle,
  swapPuzzleSlots,
} from '../features/games/gameEngine';
import { WORLDS, getWorld, getWorldForCategory, starsForProgress } from '../features/worlds/worldsData';
import { GAME_TYPES, createEmptyGameStats } from '../types';

describe('adventure worlds', () => {
  it('place every existing category in exactly one world', () => {
    const owners = new Map<string, number>();
    for (const world of WORLDS) {
      for (const id of world.categoryIds ?? []) owners.set(id, (owners.get(id) ?? 0) + 1);
    }
    for (const cat of getCategories()) {
      expect([cat.id, owners.get(cat.id)]).toEqual([cat.id, 1]);
      expect(getWorldForCategory(cat.id)).toBeDefined();
    }
    expect(owners.size).toBe(getCategories().length);
  });

  it('are either a category world or a direct route', () => {
    const ids = WORLDS.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const world of WORLDS) {
      const hasCategories = (world.categoryIds?.length ?? 0) > 0;
      expect(hasCategories || Boolean(world.route)).toBe(true);
      expect(getWorld(world.id)).toBe(world);
    }
    expect(WORLDS.some((w) => w.route === '/atelier')).toBe(true);
  });

  it('turn progress into zero to three stars', () => {
    expect(starsForProgress(0, 20)).toBe(0);
    expect(starsForProgress(1, 20)).toBe(1);
    expect(starsForProgress(20, 20)).toBe(3);
    expect(starsForProgress(5, 0)).toBe(0);
  });
});

describe('game statistics', () => {
  it('know every game type, including the new ones', () => {
    const stats = createEmptyGameStats();
    for (const type of GAME_TYPES) {
      expect(stats.byGame[type]).toEqual({ total: 0, correct: 0 });
    }
    expect(GAME_TYPES).toEqual(expect.arrayContaining(['color_match', 'shadow_match', 'photo_puzzle']));
  });
});

describe('adaptive difficulty', () => {
  const bounds = { min: 2, max: 4 };

  it('starts gently below the ceiling', () => {
    expect(startDifficulty(4, bounds).level).toBe(3);
    expect(startDifficulty(2, bounds).level).toBe(2);
    expect(clampLevel(9, bounds)).toBe(4);
  });

  it('steps up after two first-try rounds and down after two assisted ones', () => {
    let state = startDifficulty(3, bounds);
    expect(state.level).toBe(2);
    state = nextDifficulty(state, true, bounds);
    expect(state.level).toBe(2);
    state = nextDifficulty(state, true, bounds);
    expect(state.level).toBe(3);
    state = nextDifficulty(state, false, bounds);
    expect(state.level).toBe(3);
    state = nextDifficulty(state, true, bounds);
    expect(state.level).toBe(3);
    state = nextDifficulty(state, false, bounds);
    state = nextDifficulty(state, false, bounds);
    expect(state.level).toBe(2);
    state = nextDifficulty(nextDifficulty(state, false, bounds), false, bounds);
    expect(state.level).toBe(2);
  });
});

describe('pick rounds and puzzles', () => {
  const pool = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));

  it('always includes the target once and avoids recent targets', () => {
    for (let i = 0; i < 50; i += 1) {
      const round = generatePickRound(pool, 3, ['a', 'b']);
      expect(round).not.toBeNull();
      if (!round) return;
      expect(round.choices).toHaveLength(3);
      expect(round.choices.filter((c) => c.id === round.target.id)).toHaveLength(1);
      expect(new Set(round.choices.map((c) => c.id)).size).toBe(3);
      expect(['a', 'b']).not.toContain(round.target.id);
    }
    expect(generatePickRound([{ id: 'x' }], 3)).toBeNull();
    expect(generatePickRound(pool.slice(0, 2), 4)?.choices).toHaveLength(2);
  });

  it('builds puzzles that are never solved at the start', () => {
    expect(puzzleGridForLevel(2)).toEqual({ cols: 2, rows: 2 });
    expect(puzzleGridForLevel(3)).toEqual({ cols: 3, rows: 2 });
    expect(puzzleGridForLevel(4)).toEqual({ cols: 3, rows: 3 });
    for (let i = 0; i < 40; i += 1) {
      const order = shufflePuzzle(4);
      expect([...order].sort()).toEqual([0, 1, 2, 3]);
      expect(isPuzzleSolved(order)).toBe(false);
    }
    // Even a random source that never shuffles must not hand out a solved puzzle.
    expect(isPuzzleSolved(shufflePuzzle(4, () => 0.999999))).toBe(false);
  });

  it('swaps two slots without touching the original', () => {
    const order = [1, 0, 2, 3];
    const swapped = swapPuzzleSlots(order, 0, 1);
    expect(swapped).toEqual([0, 1, 2, 3]);
    expect(isPuzzleSolved(swapped)).toBe(true);
    expect(order).toEqual([1, 0, 2, 3]);
    expect(swapPuzzleSlots(order, 0, 9)).toEqual(order);
  });
});

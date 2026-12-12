import { GAME_TYPES } from '../../types';
import type { DailyUsage, GameResultRecord, GameType, WordProgress } from '../../types';
import { GAME_INFO, SKILL_ORDER, type SkillId } from './gameCatalog';
import { dayKey, shiftDays, startOfDay } from './usageMeter';

/** The content the report is measured against; passed in so the maths stays pure. */
export interface ReportCatalog {
  words: ReadonlyArray<{ id: string; categoryIds: readonly string[] }>;
  /** Vocabulary worlds only (worlds that open a screen of their own have no word list). */
  worlds: ReadonlyArray<{ id: string; categoryIds: readonly string[] }>;
}

export interface ReportInput {
  now: number;
  progress: Record<string, WordProgress>;
  favorites: readonly string[];
  /** Oldest first. `correct: false` is stored at most once per round (the first slip). */
  results: readonly GameResultRecord[];
  usage: readonly DailyUsage[];
  artworks: ReadonlyArray<{ templateId: string; updatedAt: number }>;
}

export interface DayActivity {
  day: string;
  /** Start of that local day. */
  startsAt: number;
  activeMs: number;
  rounds: number;
}

export interface GameSummary {
  gameType: GameType;
  /** Completed rounds. */
  rounds: number;
  /** Rounds solved without a wrong try first. */
  firstTry: number;
  firstTryPct: number;
  lastPlayedAt: number;
}

export type WorldStage = 'not_started' | 'started' | 'halfway' | 'mostly' | 'complete';

export interface WorldSummary {
  worldId: string;
  explored: number;
  total: number;
  pct: number;
  stage: WorldStage;
  /** Listens, opened cards and solved rounds in this world: how much it is liked. */
  engagement: number;
  lastSeenAt: number;
}

export interface WordSummary {
  wordId: string;
  listens: number;
  opens: number;
  correct: number;
}

export interface PracticeWord {
  wordId: string;
  /** Rounds in which the first answer was wrong. */
  slips: number;
  /** Rounds solved in the end. */
  solved: number;
}

export type RecentActivity =
  | { kind: 'game'; gameType: GameType; at: number; rounds: number }
  | { kind: 'painting'; templateId: string; at: number };

export interface ParentReport {
  hasAnyActivity: boolean;
  today: { activeMs: number; rounds: number; wordsPracticed: number; paintings: number };
  /** The last seven days, oldest first, today last. */
  week: { days: DayActivity[]; activeDays: number; activeMs: number; rounds: number };
  totals: {
    wordsDiscovered: number;
    wordsTotal: number;
    listens: number;
    rounds: number;
    firstTryPct: number | null;
    favorites: number;
    paintings: number;
    activeMs: number;
  };
  /** Played games only, most played first. */
  games: GameSummary[];
  /** Most played in the last 30 days, else of all time. */
  favoriteGame: GameType | null;
  skills: Array<{ skill: SkillId; rounds: number }>;
  worlds: WorldSummary[];
  favoriteWorldId: string | null;
  /** Explored words per vocabulary category. */
  categories: Record<string, { explored: number; total: number }>;
  topWords: WordSummary[];
  practiceWords: PracticeWord[];
  recentWordIds: string[];
  lastPaintedTemplateIds: string[];
  recent: RecentActivity[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Rounds of one game closer together than this belong to the same sitting. */
const SITTING_GAP_MS = 10 * 60 * 1000;

function stageFor(explored: number, total: number): WorldStage {
  if (total <= 0 || explored <= 0) return 'not_started';
  if (explored >= total) return 'complete';
  const ratio = explored / total;
  if (ratio >= 0.6) return 'mostly';
  if (ratio >= 0.25) return 'halfway';
  return 'started';
}

function pct(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

export function buildParentReport(input: ReportInput, catalog: ReportCatalog): ParentReport {
  const { now, progress, results, usage, artworks } = input;
  const todayStart = startOfDay(now);
  const weekStart = shiftDays(now, -6);
  const monthStart = now - 30 * DAY_MS;

  const solved = results.filter((r) => r.correct);
  const slips = results.filter((r) => !r.correct);

  // ---- days ----
  const usageByDay = new Map(usage.map((u) => [u.day, u.activeMs]));
  const roundsByDay = new Map<string, number>();
  for (const r of solved) {
    const key = dayKey(r.playedAt);
    roundsByDay.set(key, (roundsByDay.get(key) ?? 0) + 1);
  }
  const days: DayActivity[] = [];
  for (let i = 0; i < 7; i += 1) {
    const startsAt = shiftDays(weekStart, i);
    const key = dayKey(startsAt);
    days.push({
      day: key,
      startsAt,
      activeMs: usageByDay.get(key) ?? 0,
      rounds: roundsByDay.get(key) ?? 0,
    });
  }
  const todayKey = dayKey(now);

  // ---- games ----
  const perGame = new Map<GameType, { rounds: number; slips: number; last: number; recent: number }>();
  const bucket = (type: GameType) => {
    let entry = perGame.get(type);
    if (!entry) {
      entry = { rounds: 0, slips: 0, last: 0, recent: 0 };
      perGame.set(type, entry);
    }
    return entry;
  };
  for (const r of results) {
    if (!GAME_TYPES.includes(r.gameType)) continue;
    const entry = bucket(r.gameType);
    if (r.correct) {
      entry.rounds += 1;
      if (r.playedAt >= monthStart) entry.recent += 1;
    } else {
      entry.slips += 1;
    }
    entry.last = Math.max(entry.last, r.playedAt);
  }
  const games: GameSummary[] = [...perGame.entries()]
    .filter(([, g]) => g.rounds > 0)
    .map(([gameType, g]) => {
      const firstTry = Math.max(0, g.rounds - g.slips);
      return {
        gameType,
        rounds: g.rounds,
        firstTry,
        firstTryPct: pct(firstTry, g.rounds),
        lastPlayedAt: g.last,
      };
    })
    .sort((a, b) => b.rounds - a.rounds || b.lastPlayedAt - a.lastPlayedAt);

  let favoriteGame: GameType | null = null;
  let bestRecent = 0;
  for (const [type, g] of perGame) {
    if (g.recent > bestRecent) {
      bestRecent = g.recent;
      favoriteGame = type;
    }
  }
  if (!favoriteGame && games.length > 0) favoriteGame = games[0].gameType;

  const skillRounds = new Map<SkillId, number>();
  for (const g of games) {
    const skill = GAME_INFO[g.gameType].skill;
    skillRounds.set(skill, (skillRounds.get(skill) ?? 0) + g.rounds);
  }
  const skills = SKILL_ORDER.map((skill) => ({ skill, rounds: skillRounds.get(skill) ?? 0 }));

  // ---- words, categories, worlds ----
  const wordCategories = new Map(catalog.words.map((w) => [w.id, w.categoryIds]));
  const categories: ParentReport['categories'] = {};
  const categoryEngagement = new Map<string, number>();
  const categoryLastSeen = new Map<string, number>();
  for (const word of catalog.words) {
    const seen = progress[word.id];
    for (const catId of word.categoryIds) {
      const entry = (categories[catId] ??= { explored: 0, total: 0 });
      entry.total += 1;
      if (!seen) continue;
      entry.explored += 1;
      categoryEngagement.set(
        catId,
        (categoryEngagement.get(catId) ?? 0) +
          seen.listenCount +
          seen.detailOpenCount +
          seen.correctGameCount,
      );
      categoryLastSeen.set(catId, Math.max(categoryLastSeen.get(catId) ?? 0, seen.lastSeenAt));
    }
  }

  const worlds: WorldSummary[] = catalog.worlds.map((world) => {
    let explored = 0;
    let total = 0;
    let engagement = 0;
    let lastSeenAt = 0;
    for (const catId of world.categoryIds) {
      explored += categories[catId]?.explored ?? 0;
      total += categories[catId]?.total ?? 0;
      engagement += categoryEngagement.get(catId) ?? 0;
      lastSeenAt = Math.max(lastSeenAt, categoryLastSeen.get(catId) ?? 0);
    }
    return {
      worldId: world.id,
      explored,
      total,
      pct: pct(explored, total),
      stage: stageFor(explored, total),
      engagement,
      lastSeenAt,
    };
  });
  const likedWorld = [...worlds].sort((a, b) => b.engagement - a.engagement)[0];
  const favoriteWorldId = likedWorld && likedWorld.engagement > 0 ? likedWorld.worldId : null;

  const known = Object.values(progress).filter((p) => wordCategories.has(p.wordId));
  const topWords: WordSummary[] = known
    .filter((p) => p.listenCount + p.detailOpenCount > 0)
    .sort(
      (a, b) =>
        b.listenCount + b.detailOpenCount - (a.listenCount + a.detailOpenCount) ||
        b.lastSeenAt - a.lastSeenAt,
    )
    .slice(0, 5)
    .map((p) => ({
      wordId: p.wordId,
      listens: p.listenCount,
      opens: p.detailOpenCount,
      correct: p.correctGameCount,
    }));

  const slipCount = new Map<string, number>();
  for (const r of slips) {
    if (!wordCategories.has(r.targetWordId)) continue;
    slipCount.set(r.targetWordId, (slipCount.get(r.targetWordId) ?? 0) + 1);
  }
  const practiceWords: PracticeWord[] = [...slipCount.entries()]
    .map(([wordId, count]) => ({
      wordId,
      slips: count,
      solved: progress[wordId]?.correctGameCount ?? 0,
    }))
    // One slip is chance; two or more on the same word is worth a look together.
    .filter((w) => w.slips >= 2)
    .sort((a, b) => b.slips - a.slips || a.solved - b.solved)
    .slice(0, 5);

  const recentWordIds = [...known]
    .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
    .slice(0, 8)
    .map((p) => p.wordId);

  // ---- recent activity ----
  const sittings: Array<{ kind: 'game'; gameType: GameType; at: number; rounds: number }> = [];
  for (const r of solved) {
    const last = sittings[sittings.length - 1];
    if (last && last.gameType === r.gameType && r.playedAt - last.at <= SITTING_GAP_MS) {
      last.rounds += 1;
      last.at = r.playedAt;
    } else {
      sittings.push({ kind: 'game', gameType: r.gameType, at: r.playedAt, rounds: 1 });
    }
  }
  const paintings: RecentActivity[] = artworks.map((a) => ({
    kind: 'painting',
    templateId: a.templateId,
    at: a.updatedAt,
  }));
  const recent = [...sittings, ...paintings].sort((a, b) => b.at - a.at).slice(0, 6);

  const totalRounds = solved.length;
  const totalFirstTry = games.reduce((sum, g) => sum + g.firstTry, 0);
  const wordsDiscovered = known.length;
  const totalActiveMs = usage.reduce((sum, u) => sum + u.activeMs, 0);

  return {
    hasAnyActivity:
      wordsDiscovered > 0 || totalRounds > 0 || artworks.length > 0 || totalActiveMs > 0,
    today: {
      activeMs: usageByDay.get(todayKey) ?? 0,
      rounds: roundsByDay.get(todayKey) ?? 0,
      wordsPracticed: known.filter((p) => p.lastSeenAt >= todayStart).length,
      paintings: artworks.filter((a) => a.updatedAt >= todayStart).length,
    },
    week: {
      days,
      activeDays: days.filter((d) => d.activeMs > 0 || d.rounds > 0).length,
      activeMs: days.reduce((sum, d) => sum + d.activeMs, 0),
      rounds: days.reduce((sum, d) => sum + d.rounds, 0),
    },
    totals: {
      wordsDiscovered,
      wordsTotal: catalog.words.length,
      listens: known.reduce((sum, p) => sum + p.listenCount, 0),
      rounds: totalRounds,
      firstTryPct: totalRounds > 0 ? pct(totalFirstTry, totalRounds) : null,
      favorites: input.favorites.length,
      paintings: artworks.length,
      activeMs: totalActiveMs,
    },
    games,
    favoriteGame,
    skills,
    worlds,
    favoriteWorldId,
    categories,
    topWords,
    practiceWords,
    recentWordIds,
    lastPaintedTemplateIds: [...artworks]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 4)
      .map((a) => a.templateId),
    recent,
  };
}

/** "12 dk", "1 sa 5 dk"; under a minute reads as "1 dk'dan az". */
export function formatDuration(ms: number): string {
  if (ms <= 0) return '0 dk';
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return "1 dk'dan az";
  if (minutes < 60) return `${minutes} dk`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours} sa ${rest} dk` : `${hours} sa`;
}

/** "bugün", "dün", "3 gün önce", then a plain date. */
export function formatWhen(at: number, now: number): string {
  if (!at) return '';
  const diffDays = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  if (diffDays <= 0) return 'bugün';
  if (diffDays === 1) return 'dün';
  if (diffDays < 7) return `${diffDays} gün önce`;
  const d = new Date(at);
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

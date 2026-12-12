import type {
  AppSettings,
  DailyUsage,
  GameResultRecord,
  GameStatsSummary,
  GameType,
  StoredArtwork,
  WordProgress,
} from '../../types';

export interface IWortiDatabase {
  init(): Promise<void>;
  getFavorites(): Promise<string[]>;
  toggleFavorite(wordId: string): Promise<boolean>;
  recordWordExposure(wordId: string, kind: 'listen' | 'detail' | 'game_correct'): Promise<WordProgress>;
  getAllProgress(): Promise<Record<string, WordProgress>>;
  recordGameResult(gameType: GameType, targetWordId: string, categoryId: string | null, correct: boolean): Promise<void>;
  getGameStats(): Promise<GameStatsSummary>;
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
  resetAllProgress(): Promise<void>;
  /** Every answered round since `sinceMs` (all of them when omitted), oldest first. */
  listGameResults(sinceMs?: number): Promise<GameResultRecord[]>;
  /** Adds open-app time to a calendar day (`YYYY-MM-DD`). */
  addUsage(day: string, deltaMs: number): Promise<void>;
  /** Open-app time per day, from `sinceDay` on (inclusive), oldest first. */
  listUsage(sinceDay?: string): Promise<DailyUsage[]>;
  /** Saved paintings, newest first. Deliberately untouched by resetAllProgress. */
  listArtworks(): Promise<StoredArtwork[]>;
  saveArtwork(artwork: StoredArtwork): Promise<void>;
  deleteArtwork(id: string): Promise<void>;
}

export const DEFAULT_SETTINGS: AppSettings = {
  showTurkishSubtitle: false,
  autoPlayNaturalSound: true,
  audioSpeed: 1.0,
  gameChoices: 4,
  speechEngine: 'device',
  childName: 'Hivda',
};

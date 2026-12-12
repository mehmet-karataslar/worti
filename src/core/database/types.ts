import type {
  AppSettings,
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

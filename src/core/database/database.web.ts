import { createEmptyGameStats } from '../../types';
import type {
  AppSettings,
  DailyUsage,
  GameResultRecord,
  GameStatsSummary,
  GameType,
  StoredArtwork,
  WordProgress,
} from '../../types';
import { DEFAULT_SETTINGS, type IWortiDatabase } from './types';

const STORAGE_KEY = 'worti_db_v1';
const ARTWORKS_KEY = 'worti_artworks_v1';

interface WebDbPayload {
  favorites: string[];
  progress: Record<string, WordProgress>;
  gameResults: GameResultRecord[];
  usage: Record<string, number>;
  settings: AppSettings;
}

function emptyPayload(): WebDbPayload {
  return {
    favorites: [],
    progress: {},
    gameResults: [],
    usage: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

class WebWortiDatabase implements IWortiDatabase {
  private memoryFallback: WebDbPayload = emptyPayload();

  private read(): WebDbPayload {
    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        const raw = globalThis.localStorage.getItem(STORAGE_KEY);
        if (!raw) return emptyPayload();
        const parsed = JSON.parse(raw) as Partial<WebDbPayload>;
        return {
          favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
          progress: parsed.progress ?? {},
          gameResults: Array.isArray(parsed.gameResults) ? parsed.gameResults : [],
          usage: parsed.usage && typeof parsed.usage === 'object' ? parsed.usage : {},
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        };
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
    return this.memoryFallback;
  }

  private write(data: WebDbPayload): void {
    this.memoryFallback = data;
    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch {
      // Ignore quota errors
    }
  }

  async init(): Promise<void> {
    // Synchronous localStorage needs no async initialization
  }

  async getFavorites(): Promise<string[]> {
    return [...this.read().favorites];
  }

  async toggleFavorite(wordId: string): Promise<boolean> {
    const data = this.read();
    const idx = data.favorites.indexOf(wordId);
    let isFav: boolean;
    if (idx >= 0) {
      data.favorites.splice(idx, 1);
      isFav = false;
    } else {
      data.favorites.unshift(wordId);
      isFav = true;
    }
    this.write(data);
    return isFav;
  }

  async recordWordExposure(
    wordId: string,
    kind: 'listen' | 'detail' | 'game_correct',
  ): Promise<WordProgress> {
    const data = this.read();
    const existing = data.progress[wordId] ?? {
      wordId,
      listenCount: 0,
      detailOpenCount: 0,
      correctGameCount: 0,
      lastSeenAt: 0,
    };
    const updated: WordProgress = {
      wordId,
      listenCount: existing.listenCount + (kind === 'listen' ? 1 : 0),
      detailOpenCount: existing.detailOpenCount + (kind === 'detail' ? 1 : 0),
      correctGameCount: existing.correctGameCount + (kind === 'game_correct' ? 1 : 0),
      lastSeenAt: Date.now(),
    };
    data.progress[wordId] = updated;
    this.write(data);
    return updated;
  }

  async getAllProgress(): Promise<Record<string, WordProgress>> {
    return { ...this.read().progress };
  }

  async recordGameResult(
    gameType: GameType,
    targetWordId: string,
    categoryId: string | null,
    correct: boolean,
  ): Promise<void> {
    const data = this.read();
    data.gameResults.push({
      gameType,
      targetWordId,
      categoryId,
      correct,
      playedAt: Date.now(),
    });
    this.write(data);
  }

  async getGameStats(): Promise<GameStatsSummary> {
    const data = this.read();
    const summary: GameStatsSummary = createEmptyGameStats();
    for (const r of data.gameResults) {
      summary.totalRounds += 1;
      if (r.correct) summary.correctRounds += 1;
      const bucket = summary.byGame[r.gameType];
      if (bucket) {
        bucket.total += 1;
        if (r.correct) bucket.correct += 1;
      }
    }
    return summary;
  }

  async getSettings(): Promise<AppSettings> {
    return { ...this.read().settings };
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    const data = this.read();
    data.settings = { ...settings };
    this.write(data);
  }

  async resetAllProgress(): Promise<void> {
    const data = this.read();
    this.write({
      favorites: [],
      progress: {},
      gameResults: [],
      usage: {},
      settings: data.settings,
    });
  }

  async listGameResults(sinceMs: number = 0): Promise<GameResultRecord[]> {
    return this.read()
      .gameResults.filter((r) => r.playedAt >= sinceMs)
      .sort((a, b) => a.playedAt - b.playedAt);
  }

  async addUsage(day: string, deltaMs: number): Promise<void> {
    if (!(deltaMs > 0)) return;
    const data = this.read();
    data.usage[day] = (data.usage[day] ?? 0) + Math.round(deltaMs);
    this.write(data);
  }

  async listUsage(sinceDay: string = ''): Promise<DailyUsage[]> {
    return Object.entries(this.read().usage)
      .filter(([day]) => day >= sinceDay)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([day, activeMs]) => ({ day, activeMs }));
  }

  private artworksFallback: StoredArtwork[] = [];

  private readArtworks(): StoredArtwork[] {
    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        const raw = globalThis.localStorage.getItem(ARTWORKS_KEY);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as StoredArtwork[]) : [];
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
    return this.artworksFallback;
  }

  private writeArtworks(list: StoredArtwork[]): void {
    this.artworksFallback = list;
    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        globalThis.localStorage.setItem(ARTWORKS_KEY, JSON.stringify(list));
      }
    } catch {
      // Ignore quota errors
    }
  }

  async listArtworks(): Promise<StoredArtwork[]> {
    return [...this.readArtworks()].sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async saveArtwork(artwork: StoredArtwork): Promise<void> {
    const rest = this.readArtworks().filter((a) => a.id !== artwork.id);
    this.writeArtworks([{ ...artwork }, ...rest]);
  }

  async deleteArtwork(id: string): Promise<void> {
    this.writeArtworks(this.readArtworks().filter((a) => a.id !== id));
  }
}

export const database: IWortiDatabase = new WebWortiDatabase();

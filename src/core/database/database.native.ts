import * as SQLite from 'expo-sqlite';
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
import { WORTI_DB_SCHEMA } from './schema';
import { DEFAULT_SETTINGS, type IWortiDatabase } from './types';

class NativeWortiDatabase implements IWortiDatabase {
  private db: SQLite.SQLiteDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.db) return;
    if (!this.initPromise) {
      this.initPromise = (async () => {
        const db = await SQLite.openDatabaseAsync('worti.db');
        await db.execAsync(WORTI_DB_SCHEMA);
        this.db = db;
      })();
    }
    return this.initPromise;
  }

  private async ensureDb(): Promise<SQLite.SQLiteDatabase> {
    await this.init();
    if (!this.db) throw new Error('Worti SQLite database failed to initialize.');
    return this.db;
  }

  async getFavorites(): Promise<string[]> {
    const db = await this.ensureDb();
    const rows = await db.getAllAsync<{ word_id: string }>(
      'SELECT word_id FROM favorites ORDER BY created_at DESC',
    );
    return rows.map((r) => r.word_id);
  }

  async toggleFavorite(wordId: string): Promise<boolean> {
    const db = await this.ensureDb();
    const existing = await db.getFirstAsync<{ word_id: string }>(
      'SELECT word_id FROM favorites WHERE word_id = ?',
      [wordId],
    );
    if (existing) {
      await db.runAsync('DELETE FROM favorites WHERE word_id = ?', [wordId]);
      return false;
    }
    await db.runAsync('INSERT INTO favorites (word_id, created_at) VALUES (?, ?)', [
      wordId,
      Date.now(),
    ]);
    return true;
  }

  async recordWordExposure(
    wordId: string,
    kind: 'listen' | 'detail' | 'game_correct',
  ): Promise<WordProgress> {
    const db = await this.ensureDb();
    const now = Date.now();
    const listenInc = kind === 'listen' ? 1 : 0;
    const detailInc = kind === 'detail' ? 1 : 0;
    const gameInc = kind === 'game_correct' ? 1 : 0;

    await db.runAsync(
      `INSERT INTO word_progress (word_id, listen_count, detail_open_count, correct_game_count, last_seen_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(word_id) DO UPDATE SET
         listen_count = listen_count + excluded.listen_count,
         detail_open_count = detail_open_count + excluded.detail_open_count,
         correct_game_count = correct_game_count + excluded.correct_game_count,
         last_seen_at = excluded.last_seen_at`,
      [wordId, listenInc, detailInc, gameInc, now],
    );

    const row = await db.getFirstAsync<{
      word_id: string;
      listen_count: number;
      detail_open_count: number;
      correct_game_count: number;
      last_seen_at: number;
    }>('SELECT * FROM word_progress WHERE word_id = ?', [wordId]);

    return {
      wordId,
      listenCount: row?.listen_count ?? listenInc,
      detailOpenCount: row?.detail_open_count ?? detailInc,
      correctGameCount: row?.correct_game_count ?? gameInc,
      lastSeenAt: row?.last_seen_at ?? now,
    };
  }

  async getAllProgress(): Promise<Record<string, WordProgress>> {
    const db = await this.ensureDb();
    const rows = await db.getAllAsync<{
      word_id: string;
      listen_count: number;
      detail_open_count: number;
      correct_game_count: number;
      last_seen_at: number;
    }>('SELECT * FROM word_progress');

    const map: Record<string, WordProgress> = {};
    for (const r of rows) {
      map[r.word_id] = {
        wordId: r.word_id,
        listenCount: r.listen_count,
        detailOpenCount: r.detail_open_count,
        correctGameCount: r.correct_game_count,
        lastSeenAt: r.last_seen_at,
      };
    }
    return map;
  }

  async recordGameResult(
    gameType: GameType,
    targetWordId: string,
    categoryId: string | null,
    correct: boolean,
  ): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync(
      'INSERT INTO game_results (game_type, target_word_id, category_id, correct, played_at) VALUES (?, ?, ?, ?, ?)',
      [gameType, targetWordId, categoryId, correct ? 1 : 0, Date.now()],
    );
  }

  async getGameStats(): Promise<GameStatsSummary> {
    const db = await this.ensureDb();
    const rows = await db.getAllAsync<{
      game_type: GameType;
      total: number;
      correct: number;
    }>(
      'SELECT game_type, COUNT(*) as total, SUM(correct) as correct FROM game_results GROUP BY game_type',
    );

    const summary: GameStatsSummary = createEmptyGameStats();

    for (const r of rows) {
      const total = Number(r.total || 0);
      const correct = Number(r.correct || 0);
      summary.totalRounds += total;
      summary.correctRounds += correct;
      if (summary.byGame[r.game_type]) {
        summary.byGame[r.game_type] = { total, correct };
      }
    }
    return summary;
  }

  async getSettings(): Promise<AppSettings> {
    const db = await this.ensureDb();
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM app_settings WHERE key = 'settings'",
    );
    if (!row) return { ...DEFAULT_SETTINGS };
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(row.value) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync(
      "INSERT INTO app_settings (key, value) VALUES ('settings', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      [JSON.stringify(settings)],
    );
  }

  async resetAllProgress(): Promise<void> {
    const db = await this.ensureDb();
    await db.execAsync(
      'DELETE FROM favorites; DELETE FROM word_progress; DELETE FROM game_results; DELETE FROM daily_usage;',
    );
  }

  async listGameResults(sinceMs: number = 0): Promise<GameResultRecord[]> {
    const db = await this.ensureDb();
    const rows = await db.getAllAsync<{
      game_type: string;
      target_word_id: string;
      category_id: string | null;
      correct: number;
      played_at: number;
    }>(
      'SELECT game_type, target_word_id, category_id, correct, played_at FROM game_results WHERE played_at >= ? ORDER BY played_at ASC',
      [sinceMs],
    );
    return rows.map((r) => ({
      gameType: r.game_type as GameType,
      targetWordId: r.target_word_id,
      categoryId: r.category_id,
      correct: r.correct === 1,
      playedAt: r.played_at,
    }));
  }

  async addUsage(day: string, deltaMs: number): Promise<void> {
    if (!(deltaMs > 0)) return;
    const db = await this.ensureDb();
    await db.runAsync(
      `INSERT INTO daily_usage (day, active_ms) VALUES (?, ?)
       ON CONFLICT(day) DO UPDATE SET active_ms = active_ms + excluded.active_ms`,
      [day, Math.round(deltaMs)],
    );
  }

  async listUsage(sinceDay: string = ''): Promise<DailyUsage[]> {
    const db = await this.ensureDb();
    const rows = await db.getAllAsync<{ day: string; active_ms: number }>(
      'SELECT day, active_ms FROM daily_usage WHERE day >= ? ORDER BY day ASC',
      [sinceDay],
    );
    return rows.map((r) => ({ day: r.day, activeMs: r.active_ms }));
  }

  async listArtworks(): Promise<StoredArtwork[]> {
    const db = await this.ensureDb();
    const rows = await db.getAllAsync<{
      id: string;
      template_id: string;
      data: string;
      created_at: number;
      updated_at: number;
    }>('SELECT * FROM artworks ORDER BY updated_at DESC');
    return rows.map((r) => ({
      id: r.id,
      templateId: r.template_id,
      data: r.data,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  async saveArtwork(artwork: StoredArtwork): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync(
      `INSERT INTO artworks (id, template_id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         template_id = excluded.template_id,
         data = excluded.data,
         updated_at = excluded.updated_at`,
      [artwork.id, artwork.templateId, artwork.data, artwork.createdAt, artwork.updatedAt],
    );
  }

  async deleteArtwork(id: string): Promise<void> {
    const db = await this.ensureDb();
    await db.runAsync('DELETE FROM artworks WHERE id = ?', [id]);
  }
}

export const database: IWortiDatabase = new NativeWortiDatabase();

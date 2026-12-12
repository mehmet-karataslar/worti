import * as SQLite from 'expo-sqlite';
import type { AppSettings, GameStatsSummary, GameType, WordProgress } from '../../types';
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

    const summary: GameStatsSummary = {
      totalRounds: 0,
      correctRounds: 0,
      byGame: {
        balloon_pop: { total: 0, correct: 0 },
        word_adventure: { total: 0, correct: 0 },
        listen_find: { total: 0, correct: 0 },
        guess_sound: { total: 0, correct: 0 },
        match_photos: { total: 0, correct: 0 },
        fruit_basket: { total: 0, correct: 0 },
        count_fruits: { total: 0, correct: 0 },
        letter_hunt: { total: 0, correct: 0 },
        calendar_quiz: { total: 0, correct: 0 },
      },
    };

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
    await db.execAsync('DELETE FROM favorites; DELETE FROM word_progress; DELETE FROM game_results;');
  }
}

export const database: IWortiDatabase = new NativeWortiDatabase();

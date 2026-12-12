export const WORTI_DB_SCHEMA = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS favorites (
  word_id TEXT PRIMARY KEY NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS word_progress (
  word_id TEXT PRIMARY KEY NOT NULL,
  listen_count INTEGER NOT NULL DEFAULT 0,
  detail_open_count INTEGER NOT NULL DEFAULT 0,
  correct_game_count INTEGER NOT NULL DEFAULT 0,
  last_seen_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS game_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_type TEXT NOT NULL,
  target_word_id TEXT NOT NULL,
  category_id TEXT,
  correct INTEGER NOT NULL,
  played_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS artworks (
  id TEXT PRIMARY KEY NOT NULL,
  template_id TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_usage (
  day TEXT PRIMARY KEY NOT NULL,
  active_ms INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

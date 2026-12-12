export type WordType = 'animal' | 'object' | 'concept' | 'color' | 'shape' | string;

export interface Category {
  id: string;
  order: number;
  germanName: string;
  germanArticle: string;
  germanTitle: string;
  turkishName: string;
  targetCount: number;
  accentColor: string;
  coverImage: string;
  audioPronunciation: string;
  licenseRef?: string;
}

export interface WordGerman {
  article: string;
  singular: string;
  plural: string;
  fullName: string;
  number?: string;
}

export interface WordMedia {
  thumbnail: string;
  image: string;
  altThumbnail: string | null;
  altImage: string | null;
  pronunciation: string;
  naturalSound: string | null;
}

export interface Word {
  id: string;
  sortOrder: number;
  type: WordType;
  categories: string[];
  german: WordGerman;
  turkish: {
    name: string;
  };
  media: WordMedia;
  difficulty: number;
  hasNaturalSound: boolean;
  licenseRefs: string[];
}

export interface LicenseRecord {
  id: string;
  mediaType: 'photo' | 'sound' | 'voice' | string;
  title: string;
  license: string;
  licenseUrl: string;
  author: string;
  sourceUrl: string;
  provider: string;
}

export interface WordProgress {
  wordId: string;
  listenCount: number;
  detailOpenCount: number;
  correctGameCount: number;
  lastSeenAt: number;
}

export const GAME_TYPES = [
  'balloon_pop',
  'word_adventure',
  'listen_find',
  'guess_sound',
  'match_photos',
  'fruit_basket',
  'count_fruits',
  'letter_hunt',
  'calendar_quiz',
  'color_match',
  'shadow_match',
  'photo_puzzle',
] as const;

export type GameType = (typeof GAME_TYPES)[number];

export interface GameStatsSummary {
  totalRounds: number;
  correctRounds: number;
  byGame: Record<GameType, { total: number; correct: number }>;
}

/** Fresh zeroed stats; the single source of truth for every storage backend. */
export function createEmptyGameStats(): GameStatsSummary {
  const byGame = {} as GameStatsSummary['byGame'];
  for (const type of GAME_TYPES) byGame[type] = { total: 0, correct: 0 };
  return { totalRounds: 0, correctRounds: 0, byGame };
}

/** One answered game round, as stored. */
export interface GameResultRecord {
  gameType: GameType;
  targetWordId: string;
  categoryId: string | null;
  correct: boolean;
  playedAt: number;
}

/** Time the app was open on one calendar day (local time, `YYYY-MM-DD`). */
export interface DailyUsage {
  day: string;
  activeMs: number;
}

/** A saved painting, stored as replayable vector data (no bitmap, no file access). */
export interface StoredArtwork {
  id: string;
  templateId: string;
  /** JSON-encoded list of drawing actions. */
  data: string;
  createdAt: number;
  updatedAt: number;
}

export type SpeechEngine = 'device' | 'bundled';

export interface AppSettings {
  showTurkishSubtitle: boolean;
  autoPlayNaturalSound: boolean;
  audioSpeed: 0.85 | 1.0;
  gameChoices: 2 | 3 | 4;
  speechEngine: SpeechEngine;
  childName: string;
  lastActiveAt?: number;
  /** Letters and numbers the child has traced completely, e.g. "A", "Ö", "12". */
  tracedGlyphs?: string[];
}

export interface ListenAndFindRound {
  target: Word;
  choices: Word[];
}

export interface GuessSoundRound {
  target: Word;
  choices: Word[];
}

export interface MatchPhotoCard {
  cardId: string;
  word: Word;
  variant: 'primary' | 'alt';
}

export interface MatchPhotosRound {
  targets: Word[];
  cards: MatchPhotoCard[];
}

export interface WordAdventureQuestion {
  target: Word;
  choices: Word[];
}

export interface WordAdventureSession {
  teachWords: Word[];
  questions: WordAdventureQuestion[];
}

export interface BalloonItem {
  word: Word;
  color: string;
  lane: number;
  bobDuration: number;
}

export interface BalloonPopRound {
  target: Word;
  balloons: BalloonItem[];
}

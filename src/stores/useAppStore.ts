import { create } from 'zustand';
import { audioManager, hasGermanDeviceVoice, type PlayStep } from '../core/audio';
import {
  formatGermanDisplay,
  getCategoryById,
  getCategoryMedia,
  getInstructionAudio,
  getWordById,
  getWordMedia,
  type InstructionKey,
} from '../core/content/repository';
import { database, DEFAULT_SETTINGS } from '../core/database';
import {
  DEFAULT_CHILD_NAME,
  getPraisePhrase,
  getTryAgainPhrase,
  getWelcomeGreeting,
  normalizeChildName,
} from '../features/companion';
import { createEmptyGameStats } from '../types';
import type { AppSettings, GameStatsSummary, GameType, Word, WordProgress } from '../types';

const INSTRUCTION_TEXT: Partial<Record<InstructionKey, string>> = {
  greeting: 'Hallo! Was entdecken wir heute?',
  wo_ist: 'Wo ist',
  guess_sound_prompt: 'Welches Geräusch hörst du?',
  match_photos_prompt: 'Finde die gleichen Bilder!',
  bravo_1: 'Super!',
  bravo_2: 'Richtig!',
  bravo_3: 'Toll gemacht!',
  try_again: 'Versuch es nochmal!',
  favorites_empty: 'Tippe auf das Herz, um deine Lieblingswörter zu speichern.',
};

interface AppState {
  initialized: boolean;
  favorites: string[];
  progressMap: Record<string, WordProgress>;
  gameStats: GameStatsSummary;
  settings: AppSettings;
  currentlyPlayingTag: string | null;
  germanDeviceVoiceAvailable: boolean | null;
  welcomeGreeting: string;
  /** True when the child has been away for a while ("I missed you"). */
  welcomeIsMissYou: boolean;
  hasSpokenSessionWelcome: boolean;

  initialize: () => Promise<void>;
  toggleFavorite: (wordId: string) => Promise<boolean>;
  isFavorite: (wordId: string) => boolean;
  playCategoryAudio: (categoryId: string) => Promise<void>;
  playWordPronunciation: (word: Word, options?: { includeNaturalSound?: boolean; tag?: string }) => Promise<void>;
  playWordNaturalSound: (word: Word) => Promise<void>;
  playInstruction: (key: InstructionKey, tag?: string) => Promise<void>;
  playSteps: (steps: PlayStep[], tag?: string) => Promise<void>;
  speakCompanionLine: (text: string, tag?: string) => Promise<void>;
  markSessionWelcomeSpoken: () => void;
  stopAudio: () => void;
  recordDetailView: (wordId: string) => Promise<void>;
  recordGameOutcome: (
    gameType: GameType,
    targetWordId: string,
    categoryId: string | null,
    correct: boolean,
  ) => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  /** Remembers that a letter or number was traced completely (shown as a star). */
  markGlyphTraced: (glyph: string) => Promise<void>;
  resetProgress: () => Promise<void>;
}

const EMPTY_GAME_STATS: GameStatsSummary = createEmptyGameStats();

let audioListenerBound = false;

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  favorites: [],
  progressMap: {},
  gameStats: EMPTY_GAME_STATS,
  settings: { ...DEFAULT_SETTINGS },
  currentlyPlayingTag: null,
  germanDeviceVoiceAvailable: null,
  welcomeGreeting: `Hallo ${DEFAULT_CHILD_NAME}! Los geht's!`,
  welcomeIsMissYou: false,
  hasSpokenSessionWelcome: false,

  initialize: async () => {
    if (!audioListenerBound) {
      audioListenerBound = true;
      audioManager.subscribe((activeTag) => {
        set({ currentlyPlayingTag: activeTag });
      });
    }
    if (get().initialized) return;

    await database.init();
    const [favorites, progressMap, gameStats, rawSettings, hasVoice] = await Promise.all([
      database.getFavorites(),
      database.getAllProgress(),
      database.getGameStats(),
      database.getSettings(),
      hasGermanDeviceVoice(),
    ]);

    const now = Date.now();
    const childName = normalizeChildName(rawSettings.childName);
    const welcome = getWelcomeGreeting(childName, rawSettings.lastActiveAt, now);
    const settings: AppSettings = {
      ...rawSettings,
      childName,
      lastActiveAt: now,
    };

    set({
      initialized: true,
      favorites,
      progressMap,
      gameStats,
      settings,
      germanDeviceVoiceAvailable: hasVoice,
      welcomeGreeting: welcome.text,
      welcomeIsMissYou: welcome.isMissYou,
    });

    void database.saveSettings(settings);
  },

  toggleFavorite: async (wordId: string) => {
    const prev = get().favorites;
    const exists = prev.includes(wordId);
    const optimistic = exists ? prev.filter((id) => id !== wordId) : [wordId, ...prev];
    set({ favorites: optimistic });
    const result = await database.toggleFavorite(wordId);
    return result;
  },

  isFavorite: (wordId: string) => get().favorites.includes(wordId),

  playCategoryAudio: async (categoryId: string) => {
    const cat = getCategoryById(categoryId);
    const { audio } = getCategoryMedia(categoryId);
    const { settings } = get();
    await audioManager.playSteps(
      [
        {
          kind: 'speech',
          text: cat?.germanTitle ?? categoryId,
          fallbackAudio: audio,
        },
      ],
      {
        speechEngine: settings.speechEngine,
        rate: settings.audioSpeed,
        tag: `cat:${categoryId}`,
      },
    );
  },

  playWordPronunciation: async (word: Word, options) => {
    const media = getWordMedia(word.id);
    const { settings } = get();
    const includeNatural =
      options?.includeNaturalSound ?? (word.hasNaturalSound && settings.autoPlayNaturalSound);

    const steps: PlayStep[] = [
      {
        kind: 'speech',
        text: formatGermanDisplay(word.german.fullName),
        fallbackAudio: media.pronunciation,
      },
    ];

    if (includeNatural && media.naturalSound) {
      steps.push({ kind: 'audio', source: media.naturalSound, rate: 1.0 });
    }

    const updated = await database.recordWordExposure(word.id, 'listen');
    set((state) => ({
      progressMap: { ...state.progressMap, [word.id]: updated },
    }));

    await audioManager.playSteps(steps, {
      speechEngine: settings.speechEngine,
      rate: settings.audioSpeed,
      tag: options?.tag ?? `word:${word.id}`,
    });
  },

  playWordNaturalSound: async (word: Word) => {
    if (!word.hasNaturalSound) return;
    const media = getWordMedia(word.id);
    if (!media.naturalSound) return;
    await audioManager.playSteps(
      [{ kind: 'audio', source: media.naturalSound, rate: 1.0 }],
      { tag: `sound:${word.id}` },
    );
  },

  playInstruction: async (key: InstructionKey, tag?: string) => {
    const src = getInstructionAudio(key);
    const { settings, welcomeGreeting } = get();
    const childName = normalizeChildName(settings.childName);

    let text = INSTRUCTION_TEXT[key];
    if (key === 'greeting') {
      text = welcomeGreeting || getWelcomeGreeting(childName).text;
    } else if (key === 'bravo_1' || key === 'bravo_2' || key === 'bravo_3') {
      text = getPraisePhrase(childName);
    } else if (key === 'try_again') {
      text = getTryAgainPhrase(childName);
    }

    const steps: PlayStep[] = text
      ? [{ kind: 'speech', text, fallbackAudio: src }]
      : [{ kind: 'audio', source: src, rate: 1.0 }];
    await audioManager.playSteps(steps, {
      speechEngine: settings.speechEngine,
      rate: settings.audioSpeed,
      tag: tag ?? `instr:${key}`,
    });
  },

  playSteps: async (steps: PlayStep[], tag?: string) => {
    const { settings } = get();
    await audioManager.playSteps(steps, {
      speechEngine: settings.speechEngine,
      rate: settings.audioSpeed,
      tag,
    });
  },

  speakCompanionLine: async (text: string, tag?: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const { settings } = get();
    await audioManager.playSteps([{ kind: 'speech', text: trimmed }], {
      speechEngine: settings.speechEngine,
      rate: settings.audioSpeed,
      tag: tag ?? 'companion',
    });
  },

  markSessionWelcomeSpoken: () => {
    set({ hasSpokenSessionWelcome: true });
  },

  stopAudio: () => {
    audioManager.stopAll();
  },

  recordDetailView: async (wordId: string) => {
    const updated = await database.recordWordExposure(wordId, 'detail');
    set((state) => ({
      progressMap: { ...state.progressMap, [wordId]: updated },
    }));
  },

  recordGameOutcome: async (gameType, targetWordId, categoryId, correct) => {
    await database.recordGameResult(gameType, targetWordId, categoryId, correct);
    // Only real vocabulary counts as learned words (some games use picture ids instead).
    if (correct && getWordById(targetWordId)) {
      const updated = await database.recordWordExposure(targetWordId, 'game_correct');
      set((state) => ({
        progressMap: { ...state.progressMap, [targetWordId]: updated },
      }));
    }
    const gameStats = await database.getGameStats();
    set({ gameStats });
  },

  updateSettings: async (partial) => {
    const next = { ...get().settings, ...partial };
    set({ settings: next });
    await database.saveSettings(next);
  },

  markGlyphTraced: async (glyph) => {
    const traced = get().settings.tracedGlyphs ?? [];
    if (traced.includes(glyph)) return;
    await get().updateSettings({ tracedGlyphs: [...traced, glyph] });
  },

  resetProgress: async () => {
    await database.resetAllProgress();
    set({
      favorites: [],
      progressMap: {},
      gameStats: EMPTY_GAME_STATS,
    });
    await get().updateSettings({ tracedGlyphs: [] });
  },
}));

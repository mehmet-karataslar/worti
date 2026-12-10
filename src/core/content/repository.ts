import categoriesJson from '../../../content/categories.json';
import licensesJson from '../../../content/licenses.json';
import wordsJson from '../../../content/words.json';
import {
  CATEGORY_AUDIO,
  CATEGORY_COVERS,
  INSTRUCTION_AUDIO,
  WORD_ALT_IMAGES,
  WORD_ALT_THUMBNAILS,
  WORD_EFFECTS,
  WORD_IMAGES,
  WORD_PRONUNCIATIONS,
  WORD_THUMBNAILS,
} from '../../../content/asset-registry';
import type { Category, LicenseRecord, Word } from '../../types';

const categories: Category[] = [...(categoriesJson as Category[])].sort(
  (a, b) => a.order - b.order,
);
const words: Word[] = [...(wordsJson as Word[])];
const licenses: Record<string, LicenseRecord> = licensesJson as Record<string, LicenseRecord>;

const categoryMap = new Map<string, Category>(categories.map((c) => [c.id, c]));
const wordMap = new Map<string, Word>(words.map((w) => [w.id, w]));

export function formatGermanDisplay(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function getCategories(): Category[] {
  return categories;
}

export function getCategoryById(id: string): Category | undefined {
  return categoryMap.get(id);
}

export function getAllWords(): Word[] {
  return words;
}

export function getWordById(id: string): Word | undefined {
  return wordMap.get(id);
}

export function getWordsByCategory(categoryId: string): Word[] {
  return words
    .filter((w) => w.categories.includes(categoryId))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getWordsWithNaturalSound(categoryId?: string | null): Word[] {
  const pool = categoryId ? getWordsByCategory(categoryId) : words;
  return pool.filter((w) => w.hasNaturalSound && Boolean(WORD_EFFECTS[w.id]));
}

export function getWordsWithAltImage(categoryId?: string | null): Word[] {
  const pool = categoryId ? getWordsByCategory(categoryId) : words;
  return pool.filter(
    (w) => Boolean(w.media.altImage) && Boolean(WORD_ALT_IMAGES[w.id]) && Boolean(WORD_IMAGES[w.id]),
  );
}

export function getCategoryMedia(categoryId: string): {
  cover: number | undefined;
  audio: number | undefined;
} {
  return {
    cover: CATEGORY_COVERS[categoryId],
    audio: CATEGORY_AUDIO[categoryId],
  };
}

export function getWordMedia(wordId: string): {
  thumbnail: number | undefined;
  image: number | undefined;
  altThumbnail: number | undefined;
  altImage: number | undefined;
  pronunciation: number | undefined;
  naturalSound: number | undefined;
} {
  return {
    thumbnail: WORD_THUMBNAILS[wordId],
    image: WORD_IMAGES[wordId],
    altThumbnail: WORD_ALT_THUMBNAILS[wordId],
    altImage: WORD_ALT_IMAGES[wordId],
    pronunciation: WORD_PRONUNCIATIONS[wordId],
    naturalSound: WORD_EFFECTS[wordId],
  };
}

export type InstructionKey =
  | 'greeting'
  | 'wo_ist'
  | 'guess_sound_prompt'
  | 'match_photos_prompt'
  | 'bravo_1'
  | 'bravo_2'
  | 'bravo_3'
  | 'try_again'
  | 'favorites_empty'
  | 'chime_success'
  | 'chime_soft';

export function getInstructionAudio(key: InstructionKey): number | undefined {
  return INSTRUCTION_AUDIO[key];
}

export function getLicensesForWord(wordId: string): LicenseRecord[] {
  const w = wordMap.get(wordId);
  if (!w) return [];
  return w.licenseRefs
    .map((ref) => licenses[ref])
    .filter((rec): rec is LicenseRecord => Boolean(rec));
}

export function getAllLicenses(): LicenseRecord[] {
  return Object.values(licenses).sort((a, b) => a.id.localeCompare(b.id));
}

export function getContentStats(): {
  categoryCount: number;
  wordCount: number;
  naturalSoundCount: number;
  altPhotoCount: number;
  licenseCount: number;
} {
  return {
    categoryCount: categories.length,
    wordCount: words.length,
    naturalSoundCount: getWordsWithNaturalSound().length,
    altPhotoCount: getWordsWithAltImage().length,
    licenseCount: Object.keys(licenses).length,
  };
}

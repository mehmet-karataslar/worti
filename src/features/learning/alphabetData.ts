import type { Ionicons } from '@expo/vector-icons';
import { shuffleArray, type RngFn } from '../games/gameEngine';
import { Colors } from '../../theme';
import type { Word } from '../../types';

export type AlphabetKind = 'vowel' | 'consonant' | 'umlaut';

export interface AlphabetFallbackExample {
  german: string;
  turkish: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export interface AlphabetLetter {
  letter: string;
  lowercase: string;
  display: string;
  kind: AlphabetKind;
  color: string;
  speakName: string;
  featuredWordId: string | null;
  fallbackExample?: AlphabetFallbackExample;
}

const CONSONANT_COLORS = [Colors.blue, Colors.orange, Colors.green] as const;

export const GERMAN_ALPHABET: AlphabetLetter[] = [
  { letter: 'A', lowercase: 'a', display: 'A a', kind: 'vowel', color: Colors.pink, speakName: 'A', featuredWordId: 'fruit_01' },
  { letter: 'B', lowercase: 'b', display: 'B b', kind: 'consonant', color: CONSONANT_COLORS[0], speakName: 'B', featuredWordId: 'forest_01' },
  { letter: 'C', lowercase: 'c', display: 'C c', kind: 'consonant', color: CONSONANT_COLORS[1], speakName: 'C', featuredWordId: 'ocean_19' },
  { letter: 'D', lowercase: 'd', display: 'D d', kind: 'consonant', color: CONSONANT_COLORS[2], speakName: 'D', featuredWordId: 'ocean_02' },
  { letter: 'E', lowercase: 'e', display: 'E e', kind: 'vowel', color: Colors.pink, speakName: 'E', featuredWordId: 'farm_08' },
  { letter: 'F', lowercase: 'f', display: 'F f', kind: 'consonant', color: CONSONANT_COLORS[0], speakName: 'F', featuredWordId: 'forest_16' },
  { letter: 'G', lowercase: 'g', display: 'G g', kind: 'consonant', color: CONSONANT_COLORS[1], speakName: 'G', featuredWordId: 'zoo_03' },
  { letter: 'H', lowercase: 'h', display: 'H h', kind: 'consonant', color: CONSONANT_COLORS[2], speakName: 'H', featuredWordId: 'pets_01' },
  { letter: 'I', lowercase: 'i', display: 'I i', kind: 'vowel', color: Colors.pink, speakName: 'I', featuredWordId: 'forest_09' },
  { letter: 'J', lowercase: 'j', display: 'J j', kind: 'consonant', color: CONSONANT_COLORS[0], speakName: 'J', featuredWordId: 'toys_21' },
  { letter: 'K', lowercase: 'k', display: 'K k', kind: 'consonant', color: CONSONANT_COLORS[1], speakName: 'K', featuredWordId: 'farm_01' },
  { letter: 'L', lowercase: 'l', display: 'L l', kind: 'consonant', color: CONSONANT_COLORS[2], speakName: 'L', featuredWordId: 'zoo_01' },
  { letter: 'M', lowercase: 'm', display: 'M m', kind: 'consonant', color: CONSONANT_COLORS[0], speakName: 'M', featuredWordId: 'fruit_05' },
  { letter: 'N', lowercase: 'n', display: 'N n', kind: 'consonant', color: CONSONANT_COLORS[1], speakName: 'N', featuredWordId: 'zoo_09' },
  { letter: 'O', lowercase: 'o', display: 'O o', kind: 'vowel', color: Colors.pink, speakName: 'O', featuredWordId: 'ocean_04' },
  { letter: 'P', lowercase: 'p', display: 'P p', kind: 'consonant', color: CONSONANT_COLORS[2], speakName: 'P', featuredWordId: 'farm_02' },
  { letter: 'Q', lowercase: 'q', display: 'Q q', kind: 'consonant', color: CONSONANT_COLORS[0], speakName: 'Q', featuredWordId: 'ocean_05' },
  { letter: 'R', lowercase: 'r', display: 'R r', kind: 'consonant', color: CONSONANT_COLORS[1], speakName: 'R', featuredWordId: 'ocean_15' },
  { letter: 'S', lowercase: 's', display: 'S s', kind: 'consonant', color: CONSONANT_COLORS[2], speakName: 'S', featuredWordId: 'farm_03' },
  { letter: 'T', lowercase: 't', display: 'T t', kind: 'consonant', color: CONSONANT_COLORS[0], speakName: 'T', featuredWordId: 'farm_16' },
  { letter: 'U', lowercase: 'u', display: 'U u', kind: 'vowel', color: Colors.pink, speakName: 'U', featuredWordId: 'furniture_21' },
  { letter: 'V', lowercase: 'v', display: 'V v', kind: 'consonant', color: CONSONANT_COLORS[1], speakName: 'V', featuredWordId: 'birds_01' },
  { letter: 'W', lowercase: 'w', display: 'W w', kind: 'consonant', color: CONSONANT_COLORS[2], speakName: 'W', featuredWordId: 'forest_03' },
  { letter: 'X', lowercase: 'x', display: 'X x', kind: 'consonant', color: CONSONANT_COLORS[0], speakName: 'X', featuredWordId: 'music_11' },
  {
    letter: 'Y',
    lowercase: 'y',
    display: 'Y y',
    kind: 'consonant',
    color: CONSONANT_COLORS[1],
    speakName: 'Ypsilon',
    featuredWordId: null,
    fallbackExample: { german: 'das Yak', turkish: 'Yak öküzü', icon: 'paw' },
  },
  { letter: 'Z', lowercase: 'z', display: 'Z z', kind: 'consonant', color: CONSONANT_COLORS[2], speakName: 'Zett', featuredWordId: 'farm_06' },
  { letter: 'Ä', lowercase: 'ä', display: 'Ä ä', kind: 'umlaut', color: Colors.purple, speakName: 'Ä', featuredWordId: 'jobs_02' },
  { letter: 'Ö', lowercase: 'ö', display: 'Ö ö', kind: 'umlaut', color: Colors.purple, speakName: 'Ö', featuredWordId: 'food_22' },
  {
    letter: 'Ü',
    lowercase: 'ü',
    display: 'Ü ü',
    kind: 'umlaut',
    color: Colors.purple,
    speakName: 'Ü',
    featuredWordId: null,
    fallbackExample: { german: 'die Überraschung', turkish: 'Sürpriz', icon: 'gift' },
  },
  { letter: 'ß', lowercase: 'ß', display: 'ß', kind: 'umlaut', color: Colors.purple, speakName: 'Eszett', featuredWordId: 'birds_19' },
];

export function wordMatchesAlphabetLetter(word: Word, letter: string): boolean {
  const noun = (word.german.singular || word.german.fullName).trim();
  if (!noun) return false;
  if (letter === 'ß') {
    return noun.includes('ß');
  }
  return noun.charAt(0).toLocaleUpperCase('de-DE') === letter.toLocaleUpperCase('de-DE');
}

export function getAlphabetWordsForLetter(
  letter: string,
  allWords: readonly Word[],
  max = 6,
): Word[] {
  const entry = GERMAN_ALPHABET.find((a) => a.letter === letter);
  const matching = allWords.filter((w) => wordMatchesAlphabetLetter(w, letter));
  if (matching.length === 0) return [];

  const featuredId = entry?.featuredWordId;
  const sorted = [...matching].sort((a, b) => {
    if (featuredId && a.id === featuredId) return -1;
    if (featuredId && b.id === featuredId) return 1;
    return a.difficulty - b.difficulty || a.sortOrder - b.sortOrder;
  });

  return sorted.slice(0, max);
}

export interface LetterHuntRound {
  mode: 'find_word' | 'find_letter';
  targetLetter: AlphabetLetter;
  targetWord: Word;
  wordChoices: Word[];
  letterChoices: AlphabetLetter[];
}

export function generateLetterHuntRound(
  allWords: readonly Word[],
  choiceCount = 3,
  recentLetters: readonly string[] = [],
  rng: RngFn = Math.random,
  forcedMode?: 'find_word' | 'find_letter',
): LetterHuntRound | null {
  const eligible = GERMAN_ALPHABET.map((item) => ({
    item,
    words: getAlphabetWordsForLetter(item.letter, allWords, 6),
  })).filter((entry) => entry.words.length > 0 && entry.item.letter !== 'ß');

  if (eligible.length < 2) return null;

  const recentSet = new Set(recentLetters);
  const fresh = eligible.filter((e) => !recentSet.has(e.item.letter));
  const pool = fresh.length > 0 ? fresh : eligible;
  const targetEntry = pool[Math.floor(rng() * pool.length)];
  const targetWord = targetEntry.words[Math.floor(rng() * Math.min(3, targetEntry.words.length))];

  const clampedChoices = Math.max(2, Math.min(choiceCount, eligible.length));
  const otherEntries = shuffleArray(
    eligible.filter((e) => e.item.letter !== targetEntry.item.letter),
    rng,
  ).slice(0, clampedChoices - 1);

  const wordChoices = shuffleArray(
    [targetWord, ...otherEntries.map((e) => e.words[0])],
    rng,
  );
  const letterChoices = shuffleArray(
    [targetEntry.item, ...otherEntries.map((e) => e.item)],
    rng,
  );

  const mode: 'find_word' | 'find_letter' =
    forcedMode ?? (rng() < 0.55 ? 'find_word' : 'find_letter');

  return {
    mode,
    targetLetter: targetEntry.item,
    targetWord,
    wordChoices,
    letterChoices,
  };
}

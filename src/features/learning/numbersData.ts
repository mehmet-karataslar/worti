import { shuffleArray, type RngFn } from '../games/gameEngine';
import { Colors, PALETTE_CYCLE } from '../../theme';

export interface CountingItem {
  id: string;
  wordId: string;
  germanLabel: string;
  singularPhrase: string;
  plural: string;
  turkish: string;
  accentColor: string;
}

export const COUNTING_ITEMS: CountingItem[] = [
  { id: 'apfel', wordId: 'fruit_01', germanLabel: 'Apfel', singularPhrase: 'ein Apfel', plural: 'Äpfel', turkish: 'elma', accentColor: Colors.green },
  { id: 'erdbeere', wordId: 'fruit_07', germanLabel: 'Erdbeere', singularPhrase: 'eine Erdbeere', plural: 'Erdbeeren', turkish: 'çilek', accentColor: Colors.pink },
  { id: 'banane', wordId: 'fruit_03', germanLabel: 'Banane', singularPhrase: 'eine Banane', plural: 'Bananen', turkish: 'muz', accentColor: Colors.orange },
  { id: 'orange', wordId: 'fruit_04', germanLabel: 'Orange', singularPhrase: 'eine Orange', plural: 'Orangen', turkish: 'portakal', accentColor: Colors.orange },
  { id: 'kirsche', wordId: 'fruit_08', germanLabel: 'Kirsche', singularPhrase: 'eine Kirsche', plural: 'Kirschen', turkish: 'kiraz', accentColor: Colors.pink },
  { id: 'birne', wordId: 'fruit_02', germanLabel: 'Birne', singularPhrase: 'eine Birne', plural: 'Birnen', turkish: 'armut', accentColor: Colors.green },
  { id: 'katze', wordId: 'pets_02', germanLabel: 'Katze', singularPhrase: 'eine Katze', plural: 'Katzen', turkish: 'kedi', accentColor: Colors.purple },
  { id: 'kuh', wordId: 'farm_01', germanLabel: 'Kuh', singularPhrase: 'eine Kuh', plural: 'Kühe', turkish: 'inek', accentColor: Colors.blue },
];

export const EXTRA_FRUITS_FOR_DEFAULTS: Record<string, CountingItem> = {
  zitrone: { id: 'zitrone', wordId: 'fruit_06', germanLabel: 'Zitrone', singularPhrase: 'eine Zitrone', plural: 'Zitronen', turkish: 'limon', accentColor: Colors.orange },
  pflaume: { id: 'pflaume', wordId: 'fruit_09', germanLabel: 'Pflaume', singularPhrase: 'eine Pflaume', plural: 'Pflaumen', turkish: 'erik', accentColor: Colors.purple },
  pfirsich: { id: 'pfirsich', wordId: 'fruit_10', germanLabel: 'Pfirsich', singularPhrase: 'ein Pfirsich', plural: 'Pfirsiche', turkish: 'şeftali', accentColor: Colors.orange },
  ananas: { id: 'ananas', wordId: 'fruit_15', germanLabel: 'Ananas', singularPhrase: 'eine Ananas', plural: 'Ananas', turkish: 'ananas', accentColor: Colors.orange },
};

export interface GermanNumberItem {
  value: number;
  german: string;
  turkish: string;
  color: string;
  defaultItemId: string;
}

const NUMBER_SPECS: Array<[number, string, string, string]> = [
  [0, 'null', 'Sıfır', 'apfel'],
  [1, 'eins', 'Bir', 'banane'],
  [2, 'zwei', 'İki', 'apfel'],
  [3, 'drei', 'Üç', 'birne'],
  [4, 'vier', 'Dört', 'orange'],
  [5, 'fünf', 'Beş', 'erdbeere'],
  [6, 'sechs', 'Altı', 'kirsche'],
  [7, 'sieben', 'Yedi', 'zitrone'],
  [8, 'acht', 'Sekiz', 'pflaume'],
  [9, 'neun', 'Dokuz', 'pfirsich'],
  [10, 'zehn', 'On', 'ananas'],
  [11, 'elf', 'On bir', 'apfel'],
  [12, 'zwölf', 'On iki', 'erdbeere'],
  [13, 'dreizehn', 'On üç', 'banane'],
  [14, 'vierzehn', 'On dört', 'orange'],
  [15, 'fünfzehn', 'On beş', 'kirsche'],
  [16, 'sechzehn', 'On altı', 'birne'],
  [17, 'siebzehn', 'On yedi', 'apfel'],
  [18, 'achtzehn', 'On sekiz', 'erdbeere'],
  [19, 'neunzehn', 'On dokuz', 'orange'],
  [20, 'zwanzig', 'Yirmi', 'banane'],
];

export const GERMAN_NUMBERS: GermanNumberItem[] = NUMBER_SPECS.map(
  ([value, german, turkish, defaultItemId], idx) => ({
    value,
    german,
    turkish,
    color: PALETTE_CYCLE[idx % PALETTE_CYCLE.length],
    defaultItemId,
  }),
);

export function getCountingItemById(id: string): CountingItem {
  return (
    COUNTING_ITEMS.find((item) => item.id === id) ??
    EXTRA_FRUITS_FOR_DEFAULTS[id] ??
    COUNTING_ITEMS[0]
  );
}

export function formatCountPhrase(count: number, item: CountingItem): string {
  if (count <= 0) return `null ${item.plural}`;
  if (count === 1) return item.singularPhrase;
  const numWord = GERMAN_NUMBERS[count]?.german ?? String(count);
  return `${numWord} ${item.plural}`;
}

export interface CountGameRound {
  target: GermanNumberItem;
  item: CountingItem;
  choices: GermanNumberItem[];
}

export function generateCountGameRound(
  maxNumber = 10,
  choiceCount = 3,
  recentValues: readonly number[] = [],
  rng: RngFn = Math.random,
  fruitOnly = true,
): CountGameRound | null {
  const safeMax = Math.max(2, Math.min(20, maxNumber));
  const numberPool = GERMAN_NUMBERS.filter((n) => n.value >= 1 && n.value <= safeMax);
  if (numberPool.length < 2) return null;

  const recentSet = new Set(recentValues);
  const fresh = numberPool.filter((n) => !recentSet.has(n.value));
  const candidates = fresh.length > 0 ? fresh : numberPool;
  const target = candidates[Math.floor(rng() * candidates.length)];

  const selectableItems = fruitOnly ? COUNTING_ITEMS.slice(0, 6) : COUNTING_ITEMS;
  const item = selectableItems[Math.floor(rng() * selectableItems.length)];

  const clampedChoices = Math.max(2, Math.min(choiceCount, numberPool.length));
  const nearbyDistractors = numberPool
    .filter((n) => n.value !== target.value)
    .sort((a, b) => Math.abs(a.value - target.value) - Math.abs(b.value - target.value));

  const distractors = shuffleArray(nearbyDistractors.slice(0, Math.min(5, nearbyDistractors.length)), rng).slice(
    0,
    clampedChoices - 1,
  );

  return {
    target,
    item,
    choices: shuffleArray([target, ...distractors], rng),
  };
}

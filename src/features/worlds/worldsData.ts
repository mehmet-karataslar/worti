/**
 * The adventure map: every learning area is a "world" with its own look,
 * a one-sentence story Worti tells on arrival, and a few quests (mini games).
 *
 * To add a world, append an entry here. A world either opens an existing
 * screen (`route`) or shows the vocabulary categories listed in `categoryIds`.
 */
export type WorldBackdrop = 'sky' | 'sunset' | 'meadow' | 'magic';

export interface WorldQuest {
  /** Game route, launched with one of the world's categories. */
  route: string;
  german: string;
  icon: string;
  color: string;
}

export interface World {
  id: string;
  /** Spoken name, with article. */
  german: string;
  /** Short label under the island. */
  label: string;
  /** What Worti says when the child arrives. `{name}` is the child's name. */
  story: string;
  icon: string;
  /** Small decorations floating around the island. */
  decor: [string, string];
  color: string;
  colorDark: string;
  backdrop: WorldBackdrop;
  route?: string;
  categoryIds?: string[];
  quests?: WorldQuest[];
}

const QUEST = {
  listen: { route: '/games/listen-and-find', german: 'Hör zu und finde', icon: 'ear', color: '#5197D5' },
  sounds: { route: '/games/guess-the-sound', german: 'Geräusche raten', icon: 'musical-notes', color: '#E99B45' },
  memory: { route: '/games/match-photos', german: 'Foto-Memory', icon: 'images', color: '#75AB68' },
  balloon: { route: '/games/balloon-pop', german: 'Ballon-Pop', icon: 'balloon', color: '#5197D5' },
  puzzle: { route: '/games/photo-puzzle', german: 'Foto-Puzzle', icon: 'extension-puzzle', color: '#A68BD0' },
  shadow: { route: '/games/shadow-match', german: 'Schatten-Rätsel', icon: 'moon', color: '#5B6779' },
  colors: { route: '/games/color-match', german: 'Farben-Blumen', icon: 'color-palette', color: '#DE8293' },
  box: { route: '/games/word-adventure', german: 'Zauber-Kiste', icon: 'gift', color: '#A68BD0' },
  count: { route: '/games/count-fruits', german: 'Zähl mit', icon: 'calculator', color: '#E99B45' },
} satisfies Record<string, WorldQuest>;

export const WORLDS: readonly World[] = [
  {
    id: 'alphabet',
    german: 'der Alphabet-Wald',
    label: 'Alphabet-Wald',
    story: 'Willkommen im Alphabet-Wald, {name}! Hier wohnen die Buchstaben.',
    icon: 'leaf',
    decor: ['text', 'sparkles'],
    color: '#75AB68',
    colorDark: '#5B8F4F',
    backdrop: 'meadow',
    route: '/alphabet',
  },
  {
    id: 'numbers',
    german: 'die Zahlen-Insel',
    label: 'Zahlen-Insel',
    story: 'Ahoi, {name}! Auf der Zahlen-Insel zählen wir Früchte.',
    icon: 'boat',
    decor: ['nutrition', 'water'],
    color: '#E99B45',
    colorDark: '#CC7F2B',
    backdrop: 'sunset',
    route: '/numbers',
  },
  {
    id: 'animals',
    german: 'die Tierwelt',
    label: 'Tierwelt',
    story: 'Willkommen in der Tierwelt, {name}! Welche Tiere entdecken wir heute?',
    icon: 'paw',
    decor: ['fish', 'bug'],
    color: '#5197D5',
    colorDark: '#3A7EC2',
    backdrop: 'meadow',
    categoryIds: ['farm', 'forest', 'ocean', 'zoo', 'pets', 'birds', 'insects'],
    quests: [QUEST.sounds, QUEST.listen, QUEST.puzzle, QUEST.memory],
  },
  {
    id: 'house',
    german: 'das Entdecker-Haus',
    label: 'Entdecker-Haus',
    story: 'Komm herein, {name}! Im Entdecker-Haus gibt es so viel zu sehen.',
    icon: 'home',
    decor: ['bed', 'shirt'],
    color: '#DE8293',
    colorDark: '#C6667A',
    backdrop: 'sunset',
    categoryIds: ['furniture', 'appliances', 'kitchen', 'bathroom', 'toys', 'clothes', 'family', 'body'],
    quests: [QUEST.box, QUEST.listen, QUEST.puzzle, QUEST.balloon],
  },
  {
    id: 'market',
    german: 'der Lecker-Markt',
    label: 'Lecker-Markt',
    story: 'Hmm, lecker! Auf dem Markt gibt es Obst und Gemüse, {name}.',
    icon: 'basket',
    decor: ['nutrition', 'pizza'],
    color: '#E5484D',
    colorDark: '#C6373C',
    backdrop: 'sunset',
    categoryIds: ['fruit', 'vegetables', 'food', 'drinks'],
    quests: [QUEST.count, QUEST.listen, QUEST.puzzle, QUEST.memory],
  },
  {
    id: 'city',
    german: 'die große Stadt',
    label: 'Große Stadt',
    story: 'Brumm, brumm! In der Stadt fahren Autos und Busse, {name}.',
    icon: 'bus',
    decor: ['car-sport', 'business'],
    color: '#3CC3C0',
    colorDark: '#2AA3A0',
    backdrop: 'sky',
    categoryIds: ['vehicles', 'construction', 'city', 'jobs', 'school', 'music'],
    quests: [QUEST.balloon, QUEST.listen, QUEST.puzzle, QUEST.sounds],
  },
  {
    id: 'garden',
    german: 'der Farben-Garten',
    label: 'Farben-Garten',
    story: 'Schau mal, {name}! Im Farben-Garten blüht alles bunt.',
    icon: 'flower',
    decor: ['color-palette', 'sunny'],
    color: '#A68BD0',
    colorDark: '#8A6DBB',
    backdrop: 'magic',
    categoryIds: ['colors', 'shapes', 'nature', 'weather', 'space'],
    quests: [QUEST.colors, QUEST.shadow, QUEST.listen, QUEST.puzzle],
  },
  {
    id: 'calendar',
    german: 'der Kalender-Turm',
    label: 'Kalender-Turm',
    story: 'Tick, tack, {name}! Im Kalender-Turm lernen wir Tage und Monate.',
    icon: 'calendar',
    decor: ['time', 'moon'],
    color: '#5B8FD6',
    colorDark: '#4374B8',
    backdrop: 'sky',
    route: '/calendar',
  },
  {
    id: 'atelier',
    german: 'das Mal-Atelier',
    label: 'Mal-Atelier',
    story: 'Willkommen im Mal-Atelier, {name}!',
    icon: 'brush',
    decor: ['color-palette', 'star'],
    color: '#F28DB2',
    colorDark: '#D96F96',
    backdrop: 'magic',
    route: '/atelier',
  },
  {
    id: 'playground',
    german: 'der Spielplatz',
    label: 'Spielplatz',
    story: 'Juhu, {name}! Auf dem Spielplatz warten viele Spiele.',
    icon: 'game-controller',
    decor: ['balloon', 'trophy'],
    color: '#F2994A',
    colorDark: '#D97F2E',
    backdrop: 'sky',
    route: '/games',
  },
];

const worldMap = new Map(WORLDS.map((w) => [w.id, w]));

export function getWorld(id: string | undefined | null): World | undefined {
  return id ? worldMap.get(id) : undefined;
}

export function getWorldForCategory(categoryId: string): World | undefined {
  return WORLDS.find((w) => w.categoryIds?.includes(categoryId));
}

/** 0–3 stars for how much of a world has been explored — a keepsake, never a requirement. */
export function starsForProgress(explored: number, total: number): 0 | 1 | 2 | 3 {
  if (total <= 0 || explored <= 0) return 0;
  const ratio = explored / total;
  if (ratio >= 0.6) return 3;
  if (ratio >= 0.25) return 2;
  return 1;
}

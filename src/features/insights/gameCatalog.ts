import type { GameType } from '../../types';

/** What a parent should know about each game: its name in the app and what it trains. */
export type SkillId = 'listening' | 'memory' | 'numbers' | 'letters' | 'colors' | 'calendar';

export interface GameInfo {
  /** Name as the child sees it in the app. */
  german: string;
  /** One line for parents: what the child does in this game. */
  turkish: string;
  icon: string;
  color: string;
  skill: SkillId;
}

export const GAME_INFO: Record<GameType, GameInfo> = {
  balloon_pop: {
    german: 'Ballon-Pop',
    turkish: 'Duyduğu kelimenin balonunu patlatır',
    icon: 'balloon',
    color: '#5197D5',
    skill: 'listening',
  },
  word_adventure: {
    german: 'Zauber-Kiste',
    turkish: 'Sihirli kutudan çıkan kelimeyi bulur',
    icon: 'gift',
    color: '#A68BD0',
    skill: 'listening',
  },
  listen_find: {
    german: 'Hör zu & finde',
    turkish: 'Dinlediği kelimenin fotoğrafını seçer',
    icon: 'ear',
    color: '#5197D5',
    skill: 'listening',
  },
  guess_sound: {
    german: 'Geräusche-Konzert',
    turkish: 'Sesi dinler, kime ait olduğunu bulur',
    icon: 'musical-notes',
    color: '#E99B45',
    skill: 'listening',
  },
  match_photos: {
    german: 'Foto-Memory',
    turkish: 'Aynı fotoğraf çiftlerini eşleştirir',
    icon: 'images',
    color: '#75AB68',
    skill: 'memory',
  },
  photo_puzzle: {
    german: 'Foto-Puzzle',
    turkish: 'Parçaların yerini değiştirip fotoğrafı tamamlar',
    icon: 'extension-puzzle',
    color: '#A68BD0',
    skill: 'memory',
  },
  shadow_match: {
    german: 'Schatten-Rätsel',
    turkish: 'Gölgenin hangi resme ait olduğunu bulur',
    icon: 'moon',
    color: '#5B6779',
    skill: 'memory',
  },
  fruit_basket: {
    german: 'Früchte-Korb',
    turkish: 'Meyveleri sayarak sepete koyar',
    icon: 'basket',
    color: '#E99B45',
    skill: 'numbers',
  },
  count_fruits: {
    german: 'Zähl mit!',
    turkish: 'Meyveleri sayar, doğru sayıyı seçer',
    icon: 'calculator',
    color: '#E99B45',
    skill: 'numbers',
  },
  letter_hunt: {
    german: 'Buchstaben-Jagd',
    turkish: 'Kelimenin baş harfini bulur',
    icon: 'text',
    color: '#75AB68',
    skill: 'letters',
  },
  color_match: {
    german: 'Farben-Blumen',
    turkish: 'Kelebeği doğru renkteki çiçeğe götürür',
    icon: 'color-palette',
    color: '#DE8293',
    skill: 'colors',
  },
  calendar_quiz: {
    german: 'Kalender-Spiel',
    turkish: 'Günleri, ayları ve mevsimleri tanır',
    icon: 'calendar',
    color: '#5197D5',
    skill: 'calendar',
  },
};

export const SKILL_INFO: Record<SkillId, { turkish: string; icon: string; color: string }> = {
  listening: { turkish: 'Dinleme ve kelime', icon: 'ear', color: '#5197D5' },
  memory: { turkish: 'Hafıza ve dikkat', icon: 'extension-puzzle', color: '#A68BD0' },
  numbers: { turkish: 'Sayılar', icon: 'calculator', color: '#E99B45' },
  letters: { turkish: 'Harfler', icon: 'text', color: '#75AB68' },
  colors: { turkish: 'Renkler', icon: 'color-palette', color: '#DE8293' },
  calendar: { turkish: 'Takvim', icon: 'calendar', color: '#3CC3C0' },
};

export const SKILL_ORDER: readonly SkillId[] = [
  'listening',
  'memory',
  'numbers',
  'letters',
  'colors',
  'calendar',
];

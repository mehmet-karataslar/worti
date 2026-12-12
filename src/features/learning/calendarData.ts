import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type SeasonId = 'fruehling' | 'sommer' | 'herbst' | 'winter';

export interface SeasonEntry {
  id: SeasonId;
  german: string;
  article: string;
  turkish: string;
  color: string;
  bgTint: string;
  icon: IoniconName;
  monthIds: string[];
  funFactDe: string;
}

export interface WeekdayEntry {
  id: string;
  order: number;
  german: string;
  germanOrdinalWord: string;
  short: string;
  turkish: string;
  color: string;
  icon: IoniconName;
  isWeekend: boolean;
  funActivityDe: string;
  spokenLine: string;
}

export interface MonthEntry {
  id: string;
  order: number;
  german: string;
  short: string;
  turkish: string;
  seasonId: SeasonId;
  color: string;
  icon: IoniconName;
  daysCount: string;
  funFactDe: string;
  spokenLine: string;
}

export interface WeekConceptEntry {
  id: string;
  german: string;
  turkish: string;
  badge: string;
  detailDe: string;
  spokenDe: string;
  color: string;
  icon: IoniconName;
  unitCount: number;
}

export const GERMAN_SEASONS: SeasonEntry[] = [
  {
    id: 'fruehling',
    german: 'Frühling',
    article: 'der',
    turkish: 'İlkbahar',
    color: '#2FB36D',
    bgTint: '#E9F8EF',
    icon: 'flower',
    monthIds: ['march', 'april', 'may'],
    funFactDe: 'Im Frühling blühen bunte Blumen und Vögel singen!',
  },
  {
    id: 'sommer',
    german: 'Sommer',
    article: 'der',
    turkish: 'Yaz',
    color: '#FF9F43',
    bgTint: '#FFF4E2',
    icon: 'sunny',
    monthIds: ['june', 'july', 'august'],
    funFactDe: 'Im Sommer scheint die Sonne warm und wir essen Eis!',
  },
  {
    id: 'herbst',
    german: 'Herbst',
    article: 'der',
    turkish: 'Sonbahar',
    color: '#E67E22',
    bgTint: '#FDECE2',
    icon: 'leaf',
    monthIds: ['september', 'october', 'november'],
    funFactDe: 'Im Herbst tanzen bunte Blätter im Wind!',
  },
  {
    id: 'winter',
    german: 'Winter',
    article: 'der',
    turkish: 'Kış',
    color: '#4A90E2',
    bgTint: '#EAF3FC',
    icon: 'snow',
    monthIds: ['december', 'january', 'february'],
    funFactDe: 'Im Winter fällt weißer Schnee und wir bauen einen Schneemann!',
  },
];

export const GERMAN_WEEKDAYS: WeekdayEntry[] = [
  {
    id: 'monday',
    order: 1,
    german: 'Montag',
    germanOrdinalWord: 'eins',
    short: 'Mo',
    turkish: 'Pazartesi',
    color: '#4A90E2',
    icon: 'rocket',
    isWeekend: false,
    funActivityDe: 'Am Montag starten wir fröhlich in die neue Woche!',
    spokenLine: 'Montag! Am Montag starten wir fröhlich in die neue Woche!',
  },
  {
    id: 'tuesday',
    order: 2,
    german: 'Dienstag',
    germanOrdinalWord: 'zwei',
    short: 'Di',
    turkish: 'Salı',
    color: '#9B59B6',
    icon: 'book',
    isWeekend: false,
    funActivityDe: 'Am Dienstag entdecken wir spannende Bilderbücher!',
    spokenLine: 'Dienstag! Am Dienstag entdecken wir spannende Bilderbücher!',
  },
  {
    id: 'wednesday',
    order: 3,
    german: 'Mittwoch',
    germanOrdinalWord: 'drei',
    short: 'Mi',
    turkish: 'Çarşamba',
    color: '#2FB36D',
    icon: 'bicycle',
    isWeekend: false,
    funActivityDe: 'Mittwoch ist die Mitte der Woche — Zeit zum Spielen!',
    spokenLine: 'Mittwoch! Mittwoch ist genau die Mitte der Woche!',
  },
  {
    id: 'thursday',
    order: 4,
    german: 'Donnerstag',
    germanOrdinalWord: 'vier',
    short: 'Do',
    turkish: 'Perşembe',
    color: '#FF9F43',
    icon: 'musical-notes',
    isWeekend: false,
    funActivityDe: 'Am Donnerstag singen wir zusammen lustige Lieder!',
    spokenLine: 'Donnerstag! Am Donnerstag singen wir zusammen lustige Lieder!',
  },
  {
    id: 'friday',
    order: 5,
    german: 'Freitag',
    germanOrdinalWord: 'fünf',
    short: 'Fr',
    turkish: 'Cuma',
    color: '#1ABC9C',
    icon: 'sparkles',
    isWeekend: false,
    funActivityDe: 'Am Freitag freuen wir uns schon auf das Wochenende!',
    spokenLine: 'Freitag! Am Freitag freuen wir uns auf das Wochenende!',
  },
  {
    id: 'saturday',
    order: 6,
    german: 'Samstag',
    germanOrdinalWord: 'sechs',
    short: 'Sa',
    turkish: 'Cumartesi',
    color: '#FF6B8B',
    icon: 'balloon',
    isWeekend: true,
    funActivityDe: 'Samstag ist Wochenende! Heute spielen wir ganz viel!',
    spokenLine: 'Samstag! Samstag ist Wochenende!',
  },
  {
    id: 'sunday',
    order: 7,
    german: 'Sonntag',
    germanOrdinalWord: 'sieben',
    short: 'So',
    turkish: 'Pazar',
    color: '#F39C12',
    icon: 'sunny',
    isWeekend: true,
    funActivityDe: 'Am Sonntag kuscheln wir und machen einen Ausflug!',
    spokenLine: 'Sonntag! Am Sonntag verbringen wir Zeit mit der Familie!',
  },
];

export const GERMAN_MONTHS: MonthEntry[] = [
  {
    id: 'january',
    order: 1,
    german: 'Januar',
    short: 'Jan',
    turkish: 'Ocak',
    seasonId: 'winter',
    color: '#4A90E2',
    icon: 'snow',
    daysCount: '31 Tage',
    funFactDe: 'Im Januar beginnt das neue Jahr mit Schneeflocken.',
    spokenLine: 'Januar! Der erste Monat im Winter!',
  },
  {
    id: 'february',
    order: 2,
    german: 'Februar',
    short: 'Feb',
    turkish: 'Şubat',
    seasonId: 'winter',
    color: '#5DADE2',
    icon: 'sparkles',
    daysCount: '28/29 Tage',
    funFactDe: 'Der Februar ist der kürzeste Monat im Jahr!',
    spokenLine: 'Februar! Der zweite Monat im Jahr!',
  },
  {
    id: 'march',
    order: 3,
    german: 'März',
    short: 'Mär',
    turkish: 'Mart',
    seasonId: 'fruehling',
    color: '#2FB36D',
    icon: 'flower',
    daysCount: '31 Tage',
    funFactDe: 'Im März wachen die ersten bunten Frühlingsblumen auf.',
    spokenLine: 'März! Im März beginnt der Frühling!',
  },
  {
    id: 'april',
    order: 4,
    german: 'April',
    short: 'Apr',
    turkish: 'Nisan',
    seasonId: 'fruehling',
    color: '#27AE60',
    icon: 'rainy',
    daysCount: '30 Tage',
    funFactDe: 'Im April wechseln sich Sonne und kleine Regenschauer ab!',
    spokenLine: 'April! Im April gibt es Sonne und Regen!',
  },
  {
    id: 'may',
    order: 5,
    german: 'Mai',
    short: 'Mai',
    turkish: 'Mayıs',
    seasonId: 'fruehling',
    color: '#1ABC9C',
    icon: 'partly-sunny',
    daysCount: '31 Tage',
    funFactDe: 'Im Mai ist die ganze Wiese voller bunter Blumen!',
    spokenLine: 'Mai! Im Mai blühen die Blumen!',
  },
  {
    id: 'june',
    order: 6,
    german: 'Juni',
    short: 'Jun',
    turkish: 'Haziran',
    seasonId: 'sommer',
    color: '#FF9F43',
    icon: 'sunny',
    daysCount: '30 Tage',
    funFactDe: 'Im Juni startet der warme Sommer mit langen Tagen.',
    spokenLine: 'Juni! Im Juni beginnt der Sommer!',
  },
  {
    id: 'july',
    order: 7,
    german: 'Juli',
    short: 'Jul',
    turkish: 'Temmuz',
    seasonId: 'sommer',
    color: '#F39C12',
    icon: 'ice-cream',
    daysCount: '31 Tage',
    funFactDe: 'Im Juli schlecken wir leckeres Eis in der Sonne!',
    spokenLine: 'Juli! Im Juli essen wir leckeres Eis!',
  },
  {
    id: 'august',
    order: 8,
    german: 'August',
    short: 'Aug',
    turkish: 'Ağustos',
    seasonId: 'sommer',
    color: '#E74C3C',
    icon: 'balloon',
    daysCount: '31 Tage',
    funFactDe: 'Im August spielen wir draußen bis in den Abend!',
    spokenLine: 'August! Ein warmer Sommermonat!',
  },
  {
    id: 'september',
    order: 9,
    german: 'September',
    short: 'Sep',
    turkish: 'Eylül',
    seasonId: 'herbst',
    color: '#E67E22',
    icon: 'school',
    daysCount: '30 Tage',
    funFactDe: 'Im September beginnt der Herbst und der Kindergarten!',
    spokenLine: 'September! Im September fängt der Herbst an!',
  },
  {
    id: 'october',
    order: 10,
    german: 'Oktober',
    short: 'Okt',
    turkish: 'Ekim',
    seasonId: 'herbst',
    color: '#D35400',
    icon: 'leaf',
    daysCount: '31 Tage',
    funFactDe: 'Im Oktober fliegen bunte Drachen hoch in den Himmel.',
    spokenLine: 'Oktober! Im Oktober fallen die bunten Blätter!',
  },
  {
    id: 'november',
    order: 11,
    german: 'November',
    short: 'Nov',
    turkish: 'Kasım',
    seasonId: 'herbst',
    color: '#9B59B6',
    icon: 'umbrella',
    daysCount: '30 Tage',
    funFactDe: 'Im November kuscheln wir uns mit warmen Socken ein.',
    spokenLine: 'November! Im November wird es gemütlich und kühl!',
  },
  {
    id: 'december',
    order: 12,
    german: 'Dezember',
    short: 'Dez',
    turkish: 'Aralık',
    seasonId: 'winter',
    color: '#3B82F6',
    icon: 'gift',
    daysCount: '31 Tage',
    funFactDe: 'Im Dezember leuchten bunte Lichter und das Jahr endet.',
    spokenLine: 'Dezember! Der zwölfte und letzte Monat im Jahr!',
  },
];

export const GERMAN_WEEK_CONCEPTS: WeekConceptEntry[] = [
  {
    id: 'one_week',
    german: 'Eine Woche',
    turkish: 'Bir hafta (7 gün)',
    badge: '7 Tage',
    detailDe: 'Montag bis Sonntag ergeben zusammen eine ganze Woche.',
    spokenDe: 'Eine Woche hat sieben Tage: Montag, Dienstag, Mittwoch, Donnerstag, Freitag, Samstag und Sonntag!',
    color: '#4A90E2',
    icon: 'calendar',
    unitCount: 7,
  },
  {
    id: 'two_weeks',
    german: 'Zwei Wochen',
    turkish: 'İki hafta (14 gün)',
    badge: '14 Tage',
    detailDe: 'Zwei Wochen hintereinander sind genau 14 Tage.',
    spokenDe: 'Zwei Wochen haben vierzehn Tage!',
    color: '#9B59B6',
    icon: 'time',
    unitCount: 14,
  },
  {
    id: 'weekend',
    german: 'Das Wochenende',
    turkish: 'Hafta sonu (2 gün)',
    badge: 'Sa + So',
    detailDe: 'Samstag und Sonntag sind unsere freien Spieltage!',
    spokenDe: 'Das Wochenende hat zwei Tage: Samstag und Sonntag!',
    color: '#FF6B8B',
    icon: 'balloon',
    unitCount: 2,
  },
  {
    id: 'four_weeks',
    german: 'Vier Wochen',
    turkish: 'Dört hafta (~1 ay)',
    badge: '≈ 1 Monat',
    detailDe: 'Ungefähr vier Wochen bilden zusammen einen Monat.',
    spokenDe: 'Vier Wochen sind ungefähr ein ganzer Monat!',
    color: '#2FB36D',
    icon: 'flower',
    unitCount: 4,
  },
  {
    id: 'one_year',
    german: 'Ein Jahr',
    turkish: 'Bir yıl (52 hafta / 12 ay)',
    badge: '12 Monate',
    detailDe: 'Ein ganzes Jahr hat 12 Monate und 52 Wochen!',
    spokenDe: 'Ein Jahr hat zwölf Monate und zweiundfünfzig Wochen!',
    color: '#FF9F43',
    icon: 'sunny',
    unitCount: 12,
  },
];

export interface TodayCalendarInfo {
  weekday: WeekdayEntry;
  yesterday: WeekdayEntry;
  tomorrow: WeekdayEntry;
  month: MonthEntry;
  season: SeasonEntry;
}

export function getSeasonById(id: SeasonId): SeasonEntry {
  return GERMAN_SEASONS.find((s) => s.id === id) ?? GERMAN_SEASONS[0];
}

export function getTodayCalendarInfo(date: Date = new Date()): TodayCalendarInfo {
  // JS getDay(): 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const jsDay = date.getDay();
  const weekdayIdx = jsDay === 0 ? 6 : jsDay - 1;
  const weekday = GERMAN_WEEKDAYS[weekdayIdx];
  const yesterday = GERMAN_WEEKDAYS[(weekdayIdx + 6) % 7];
  const tomorrow = GERMAN_WEEKDAYS[(weekdayIdx + 1) % 7];

  const monthIdx = Math.min(11, Math.max(0, date.getMonth()));
  const month = GERMAN_MONTHS[monthIdx];
  const season = getSeasonById(month.seasonId);

  return { weekday, yesterday, tomorrow, month, season };
}

export interface CalendarQuizItem {
  id: string;
  kind: 'weekday' | 'month';
  order: number;
  german: string;
  short: string;
  turkish: string;
  color: string;
  icon: IoniconName;
  badgeText: string;
}

export interface CalendarQuizRound {
  target: CalendarQuizItem;
  choices: CalendarQuizItem[];
  promptDe: string;
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const raw = rng();
    const safe = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
    const j = Math.floor(safe * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toQuizItems(kind: 'weekday' | 'month'): CalendarQuizItem[] {
  if (kind === 'weekday') {
    return GERMAN_WEEKDAYS.map((d) => ({
      id: d.id,
      kind: 'weekday',
      order: d.order,
      german: d.german,
      short: d.short,
      turkish: d.turkish,
      color: d.color,
      icon: d.icon,
      badgeText: `Tag ${d.order}`,
    }));
  }
  return GERMAN_MONTHS.map((m) => ({
    id: m.id,
    kind: 'month',
    order: m.order,
    german: m.german,
    short: m.short,
    turkish: m.turkish,
    color: m.color,
    icon: m.icon,
    badgeText: `Monat ${m.order}`,
  }));
}

export function generateCalendarQuizRound(
  mode: 'weekday' | 'month' | 'mixed',
  choiceCount: number,
  recentIds: string[],
  rng: () => number = Math.random,
): CalendarQuizRound {
  const chosenKind: 'weekday' | 'month' =
    mode === 'mixed' ? (rng() < 0.5 ? 'weekday' : 'month') : mode;

  const groupItems = toQuizItems(chosenKind);
  const safeCount = Math.min(Math.max(2, choiceCount), groupItems.length);
  const recentSet = new Set(recentIds);
  const available = groupItems.filter((item) => !recentSet.has(item.id));
  const targetPool = available.length > 0 ? available : groupItems;

  const raw = rng();
  const safeIdx = Math.floor((Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0) * targetPool.length);
  const target = targetPool[safeIdx];

  const distractors = shuffleWithRng(
    groupItems.filter((item) => item.id !== target.id),
    rng,
  ).slice(0, safeCount - 1);

  const choices = shuffleWithRng([target, ...distractors], rng);
  const promptDe =
    chosenKind === 'weekday'
      ? `Wo ist der ${target.german}?`
      : `Wo ist der Monat ${target.german}?`;

  return {
    target,
    choices,
    promptDe,
  };
}

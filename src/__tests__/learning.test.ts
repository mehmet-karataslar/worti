import { getAllWords } from '../core/content/repository';
import {
  GERMAN_ALPHABET,
  GERMAN_MONTHS,
  GERMAN_NUMBERS,
  GERMAN_SEASONS,
  GERMAN_WEEKDAYS,
  GERMAN_WEEK_CONCEPTS,
  formatCountPhrase,
  generateCalendarQuizRound,
  generateCountGameRound,
  generateLetterHuntRound,
  getAlphabetWordsForLetter,
  getCountingItemById,
  getTodayCalendarInfo,
} from '../features/learning';

describe('learning engines (alphabet & numbers)', () => {
  const allWords = getAllWords();

  test('GERMAN_ALPHABET defines all 30 German letters with valid featured words', () => {
    expect(GERMAN_ALPHABET).toHaveLength(30);
    const wordSet = new Set(allWords.map((w) => w.id));
    for (const entry of GERMAN_ALPHABET) {
      if (entry.featuredWordId) {
        expect(wordSet.has(entry.featuredWordId)).toBe(true);
      } else {
        expect(entry.fallbackExample).toBeDefined();
      }
    }
  });

  test('getAlphabetWordsForLetter matches words starting with letter and puts featured first', () => {
    const aWords = getAlphabetWordsForLetter('A', allWords, 5);
    expect(aWords.length).toBeGreaterThanOrEqual(2);
    expect(aWords[0].id).toBe('fruit_01');
  });

  test('GERMAN_NUMBERS covers 0..20 and formatCountPhrase formats quantities properly', () => {
    expect(GERMAN_NUMBERS).toHaveLength(21);
    expect(GERMAN_NUMBERS[0].value).toBe(0);
    expect(GERMAN_NUMBERS[20].value).toBe(20);

    const apfel = getCountingItemById('apfel');
    const erdbeere = getCountingItemById('erdbeere');
    expect(formatCountPhrase(1, apfel)).toBe('ein Apfel');
    expect(formatCountPhrase(2, apfel)).toBe('zwei Äpfel');
    expect(formatCountPhrase(5, erdbeere)).toBe('fünf Erdbeeren');
  });

  test('generateLetterHuntRound generates valid word & letter choices', () => {
    const r1 = generateLetterHuntRound(allWords, 3, ['A'], () => 0.2, 'find_word');
    expect(r1).not.toBeNull();
    expect(r1!.wordChoices).toHaveLength(3);
    expect(r1!.wordChoices.some((w) => w.id === r1!.targetWord.id)).toBe(true);

    const r2 = generateLetterHuntRound(allWords, 4, [], () => 0.4, 'find_letter');
    expect(r2).not.toBeNull();
    expect(r2!.letterChoices).toHaveLength(4);
    expect(r2!.letterChoices.some((l) => l.letter === r2!.targetLetter.letter)).toBe(true);
  });

  test('generateCountGameRound returns unique number choices including target', () => {
    const round = generateCountGameRound(10, 4, [2], () => 0.35);
    expect(round).not.toBeNull();
    expect(round!.choices).toHaveLength(4);
    expect(new Set(round!.choices.map((c) => c.value)).size).toBe(4);
    expect(round!.choices.some((c) => c.value === round!.target.value)).toBe(true);
  });

  test('calendar data defines 7 weekdays, 12 months, 4 seasons, and week concepts', () => {
    expect(GERMAN_WEEKDAYS).toHaveLength(7);
    expect(GERMAN_WEEKDAYS[0].german).toBe('Montag');
    expect(GERMAN_WEEKDAYS[6].german).toBe('Sonntag');

    expect(GERMAN_MONTHS).toHaveLength(12);
    expect(GERMAN_MONTHS[0].german).toBe('Januar');
    expect(GERMAN_MONTHS[11].german).toBe('Dezember');

    expect(GERMAN_SEASONS).toHaveLength(4);
    expect(GERMAN_WEEK_CONCEPTS.length).toBeGreaterThanOrEqual(4);
  });

  test('getTodayCalendarInfo wraps Sunday and Monday boundaries properly', () => {
    // 2026-12-13 is a Sunday (getDay() === 0)
    const sunday = new Date(2026, 11, 13);
    const sunInfo = getTodayCalendarInfo(sunday);
    expect(sunInfo.weekday.german).toBe('Sonntag');
    expect(sunInfo.yesterday.german).toBe('Samstag');
    expect(sunInfo.tomorrow.german).toBe('Montag');
    expect(sunInfo.month.german).toBe('Dezember');
    expect(sunInfo.season.id).toBe('winter');

    // 2026-12-14 is a Monday (getDay() === 1)
    const monday = new Date(2026, 11, 14);
    const monInfo = getTodayCalendarInfo(monday);
    expect(monInfo.weekday.german).toBe('Montag');
    expect(monInfo.yesterday.german).toBe('Sonntag');
    expect(monInfo.tomorrow.german).toBe('Dienstag');
  });

  test('generateCalendarQuizRound generates distinct same-kind choices including target', () => {
    const dayRound = generateCalendarQuizRound('weekday', 4, ['monday'], () => 0.25);
    expect(dayRound.target.kind).toBe('weekday');
    expect(dayRound.choices).toHaveLength(4);
    expect(new Set(dayRound.choices.map((c) => c.id)).size).toBe(4);
    expect(dayRound.choices.some((c) => c.id === dayRound.target.id)).toBe(true);
    expect(dayRound.choices.every((c) => c.kind === 'weekday')).toBe(true);

    const monthRound = generateCalendarQuizRound('month', 3, ['january'], () => 0.45);
    expect(monthRound.target.kind).toBe('month');
    expect(monthRound.choices).toHaveLength(3);
    expect(monthRound.choices.every((c) => c.kind === 'month')).toBe(true);
  });
});

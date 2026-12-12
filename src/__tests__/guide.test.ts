import { AWAY_RESET_MS, BREAK_AFTER_MS, BreakReminder } from '../features/guide/breakReminder';
import { AMBIENT_MIN_GAP_MS, GuideDirector } from '../features/guide/guideDirector';
import { GUIDE_PHRASES, fillName, type GuidePool } from '../features/guide/phrases';

describe('guide phrases', () => {
  it('address the child by name and contain the requested German lines', () => {
    expect(fillName('Hallo, {name}!', 'Hivda')).toBe('Hallo, Hivda!');
    const all = Object.values(GUIDE_PHRASES).flat() as string[];
    for (const line of [
      'Das machst du toll, {name}!',
      'Super, weiter so!',
      'Du malst wunderschön!',
      'Welche Farbe möchtest du?',
      'Möchtest du noch ein Bild ausmalen?',
      'Das hast du wunderbar gemacht!',
      'Versuch es noch einmal!',
      'Bist du bereit für ein neues Abenteuer?',
      'Möchtest du eine kleine Pause machen?',
    ]) {
      expect(all).toContain(line);
    }
    for (const pool of Object.keys(GUIDE_PHRASES) as GuidePool[]) {
      expect(GUIDE_PHRASES[pool].length).toBeGreaterThan(0);
    }
  });
});

describe('GuideDirector', () => {
  it('never says the same line twice in a row and uses the whole pool', () => {
    const director = new GuideDirector();
    const size = GUIDE_PHRASES.praise.length;
    const heard: string[] = [];
    for (let i = 0; i < size * 6; i += 1) heard.push(director.pick('praise', 'Hivda'));
    for (let i = 1; i < heard.length; i += 1) expect(heard[i]).not.toBe(heard[i - 1]);
    expect(new Set(heard.slice(0, size)).size).toBe(size);
    expect(heard.some((l) => l.includes('Hivda'))).toBe(true);
    expect(heard.every((l) => !l.includes('{name}'))).toBe(true);
  });

  it('keeps optional remarks rare and silent while something is playing', () => {
    let now = 1000;
    const director = new GuideDirector(Math.random, () => now);
    expect(director.allowAmbient(true)).toBe(false);
    expect(director.allowAmbient(false)).toBe(true);
    now += AMBIENT_MIN_GAP_MS - 1;
    expect(director.allowAmbient(false)).toBe(false);
    now += 2;
    expect(director.allowAmbient(false)).toBe(true);
  });
});

describe('BreakReminder', () => {
  it('offers a break once after long play and starts over afterwards', () => {
    let now = 0;
    const reminder = new BreakReminder(() => now);
    now = BREAK_AFTER_MS - 1;
    expect(reminder.shouldSuggestBreak()).toBe(false);
    now = BREAK_AFTER_MS;
    expect(reminder.shouldSuggestBreak()).toBe(true);
    expect(reminder.shouldSuggestBreak()).toBe(false);
  });

  it('counts a long absence as a break, a short one not', () => {
    let now = 0;
    const reminder = new BreakReminder(() => now);
    now = BREAK_AFTER_MS - 1000;
    reminder.noteAway();
    now += AWAY_RESET_MS;
    reminder.noteBack();
    now += 2000;
    expect(reminder.shouldSuggestBreak()).toBe(false);

    reminder.noteAway();
    now += 1000;
    reminder.noteBack();
    now += BREAK_AFTER_MS;
    expect(reminder.shouldSuggestBreak()).toBe(true);
  });
});

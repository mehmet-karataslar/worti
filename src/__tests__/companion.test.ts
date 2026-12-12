import {
  DEFAULT_CHILD_NAME,
  MISS_YOU_THRESHOLD_MS,
  getGamesHubGreeting,
  getIdleNudge,
  getOpeningScene,
  getPraisePhrase,
  getSessionCelebration,
  getTapChatLine,
  getTryAgainPhrase,
  getWelcomeGreeting,
  normalizeChildName,
} from '../features/companion';

describe('hivdaCompanion personalization', () => {
  test('normalizeChildName defaults to Hivda when empty or missing', () => {
    expect(DEFAULT_CHILD_NAME).toBe('Hivda');
    expect(normalizeChildName(undefined)).toBe('Hivda');
    expect(normalizeChildName('   ')).toBe('Hivda');
    expect(normalizeChildName(' Hivda ')).toBe('Hivda');
  });

  test('getWelcomeGreeting switches to miss-you phrase after inactivity threshold', () => {
    const now = 1_700_000_000_000;
    const recent = getWelcomeGreeting('Hivda', now - 60_000, now, () => 0.1);
    expect(recent.isMissYou).toBe(false);
    expect(recent.text).toContain('Hivda');

    const returning = getWelcomeGreeting('Hivda', now - MISS_YOU_THRESHOLD_MS - 1000, now, () => 0.1);
    expect(returning.isMissYou).toBe(true);
    expect(returning.text).toContain('Hivda');
    expect(returning.text.toLowerCase()).toContain('vermisst');
  });

  test('tap chat, idle nudge, praise, retry, hub, and session celebration always include child name', () => {
    expect(getTapChatLine('Hivda', 0)).toContain('Hivda');
    expect(getTapChatLine('Hivda', 2)).toContain('Hivda');
    expect(getIdleNudge('Hivda', () => 0.4)).toContain('Hivda');
    expect(getPraisePhrase('Hivda', () => 0.0)).toContain('Hivda');
    expect(getPraisePhrase('Hivda', () => 0.5)).toContain('Hivda');
    expect(getTryAgainPhrase('Hivda', () => 0.2)).toContain('Hivda');
    expect(getGamesHubGreeting('Hivda', 1)).toContain('Hivda');

    const cel = getSessionCelebration('Hivda', () => 0.1);
    expect(cel.title).toContain('Hivda');
    expect(cel.spoken).toContain('Hivda');
  });

  test('the opening scene waves hello by name, opens the arms, then cheers', () => {
    const scene = getOpeningScene('Hivda', false, () => 0);
    expect(scene.map((l) => l.gesture)).toEqual(['wave', 'open', 'cheer']);
    expect(scene[0].text).toBe('Hallo Hivda!');
    expect(scene[1].text.toLowerCase()).not.toContain('vermisst');
    for (const line of scene) expect(line.text.trim().length).toBeGreaterThan(0);
  });

  test('after a longer break the opening scene says she missed the child', () => {
    const scene = getOpeningScene('', true, () => 0);
    expect(scene[0].text).toBe('Hallo Hivda!');
    expect(scene[1].text.toLowerCase()).toContain('vermisst');
    expect(scene[1].text).toContain('Wo warst du');
  });
});

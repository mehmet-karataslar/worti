import { database } from '../core/database/database.web';

describe('WebWortiDatabase', () => {
  beforeEach(async () => {
    await database.init();
    await database.resetAllProgress();
  });

  test('toggles favorites and persists state', async () => {
    expect(await database.getFavorites()).toEqual([]);
    expect(await database.toggleFavorite('farm_01')).toBe(true);
    expect(await database.getFavorites()).toEqual(['farm_01']);
    expect(await database.toggleFavorite('farm_01')).toBe(false);
    expect(await database.getFavorites()).toEqual([]);
  });

  test('records word exposures and game results accurately', async () => {
    const p1 = await database.recordWordExposure('farm_01', 'listen');
    expect(p1.listenCount).toBe(1);
    const p2 = await database.recordWordExposure('farm_01', 'detail');
    expect(p2.listenCount).toBe(1);
    expect(p2.detailOpenCount).toBe(1);

    await database.recordGameResult('listen_find', 'farm_01', 'farm', true);
    await database.recordGameResult('guess_sound', 'farm_02', 'farm', false);

    const stats = await database.getGameStats();
    expect(stats.totalRounds).toBe(2);
    expect(stats.correctRounds).toBe(1);
    expect(stats.byGame.listen_find).toEqual({ total: 1, correct: 1 });
    expect(stats.byGame.guess_sound).toEqual({ total: 1, correct: 0 });
  });

  test('saves and loads settings', async () => {
    const current = await database.getSettings();
    expect(current.showTurkishSubtitle).toBe(false);
    expect(current.speechEngine).toBe('device');
    await database.saveSettings({
      ...current,
      showTurkishSubtitle: true,
      audioSpeed: 0.85,
      speechEngine: 'bundled',
    });
    const updated = await database.getSettings();
    expect(updated.showTurkishSubtitle).toBe(true);
    expect(updated.audioSpeed).toBe(0.85);
    expect(updated.speechEngine).toBe('bundled');
  });
});

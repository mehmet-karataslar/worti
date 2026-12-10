import { checkForUpdate, compareSemver } from '../core/updater/githubUpdater';

describe('githubUpdater', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('compareSemver orders versions accurately', () => {
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('v1.2.0', '1.0.9')).toBe(1);
    expect(compareSemver('1.0.1', '1.0.0')).toBe(1);
    expect(compareSemver('0.9.9', '1.0.0')).toBe(-1);
  });

  test('checkForUpdate reports update_available when GitHub release has newer APK', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        tag_name: 'v1.2.0',
        name: 'Worti v1.2.0',
        body: '- Yeni hayvan sesleri\n- Hata düzeltmeleri',
        published_at: '2026-12-15T10:00:00Z',
        assets: [
          {
            name: 'worti-release.apk',
            size: 145000000,
            browser_download_url: 'https://github.com/mehmet-karataslar/worti/releases/download/v1.2.0/worti-release.apk',
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const result = await checkForUpdate('1.0.0');
    expect(result.status).toBe('update_available');
    expect(result.latestVersion).toBe('1.2.0');
    expect(result.source).toBe('github_release');
    expect(result.apkUrl).toContain('worti-release.apk');
    expect(result.releaseNotes).toEqual(['Yeni hayvan sesleri', 'Hata düzeltmeleri']);
  });

  test('checkForUpdate reports up_to_date when versions match', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        tag_name: 'v1.0.0',
        body: '- İlk sürüm',
        assets: [
          {
            name: 'worti-release.apk',
            size: 140000000,
            browser_download_url: 'https://example.com/worti-release.apk',
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const result = await checkForUpdate('1.0.0');
    expect(result.status).toBe('up_to_date');
    expect(result.latestVersion).toBe('1.0.0');
  });

  test('checkForUpdate falls back to version.json when GitHub releases API returns 404', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          version: '1.1.0',
          apkUrl: 'https://github.com/mehmet-karataslar/worti/releases/latest/download/worti-release.apk',
          releaseDate: '2026-12-12',
          notes: ['Otomatik güncelleme testi'],
        }),
      }) as unknown as typeof fetch;

    const result = await checkForUpdate('1.0.0');
    expect(result.status).toBe('update_available');
    expect(result.source).toBe('version_json');
    expect(result.latestVersion).toBe('1.1.0');
    expect(result.releaseNotes).toEqual(['Otomatik güncelleme testi']);
  });
});

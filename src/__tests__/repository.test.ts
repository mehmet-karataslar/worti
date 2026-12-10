import {
  formatGermanDisplay,
  getAllLicenses,
  getAllWords,
  getCategories,
  getCategoryById,
  getWordById,
  getWordsByCategory,
} from '../core/content/repository';

describe('content repository', () => {
  test('loads all 30 categories and 709 words', () => {
    const categories = getCategories();
    const words = getAllWords();
    expect(categories).toHaveLength(30);
    expect(words).toHaveLength(709);
  });

  test('category target counts match words per category and maintain domain purity', () => {
    for (const cat of getCategories()) {
      const catWords = getWordsByCategory(cat.id);
      expect(catWords.length).toBe(cat.targetCount);
    }

    const zooWords = getWordsByCategory('zoo');
    expect(zooWords).toHaveLength(35);
    expect(zooWords.every((w) => w.type === 'animal')).toBe(true);

    const oceanWords = getWordsByCategory('ocean');
    expect(oceanWords).toHaveLength(30);
    expect(oceanWords.every((w) => w.type === 'animal')).toBe(true);

    const applianceWords = getWordsByCategory('appliances');
    expect(applianceWords).toHaveLength(20);
    expect(applianceWords.every((w) => w.type === 'object')).toBe(true);
  });

  test('lookup helpers return expected items and format German capitalization', () => {
    const farm = getCategoryById('farm');
    expect(farm?.germanTitle).toBe('Der Bauernhof');

    const cow = getWordById('farm_01');
    expect(cow?.german.fullName).toBe('die Kuh');
    expect(formatGermanDisplay(cow?.german.fullName ?? '')).toBe('Die Kuh');
  });

  test('license registry is non-empty and valid', () => {
    const licenses = getAllLicenses();
    expect(licenses.length).toBeGreaterThan(0);
    for (const lic of licenses) {
      expect(lic.license).toBeTruthy();
      expect(lic.sourceUrl).toBeTruthy();
    }
  });
});

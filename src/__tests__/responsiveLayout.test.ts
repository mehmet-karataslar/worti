import { computeResponsiveLayout } from '../hooks/useResponsiveLayout';

describe('computeResponsiveLayout', () => {
  test('compact mobile (360x780) uses 2 columns and compact spacing', () => {
    const l = computeResponsiveLayout(360, 780);
    expect(l.isCompactMobile).toBe(true);
    expect(l.isMobile).toBe(true);
    expect(l.categoryColumns).toBe(2);
    expect(l.wordColumns).toBe(2);
    expect(l.matchColumns).toBe(2);
    expect(l.categoryCardWidth).toBeGreaterThan(140);
    expect(l.categoryCardWidth).toBeLessThan(180);
    expect(l.wordCardWidth).toBe(l.categoryCardWidth);
  });

  test('standard mobile (412x915) uses 2 columns and fits 2x2 game cards cleanly', () => {
    const l = computeResponsiveLayout(412, 915);
    expect(l.isCompactMobile).toBe(false);
    expect(l.isMobile).toBe(true);
    expect(l.categoryColumns).toBe(2);
    expect(l.wordColumns).toBe(2);
    expect(l.gameCardSize).toBeGreaterThanOrEqual(160);
    expect(l.gameCardSize).toBeLessThanOrEqual(240);
  });

  test('tablet (768x1024) scales to 3 columns and 3-column match board', () => {
    const l = computeResponsiveLayout(768, 1024);
    expect(l.isTablet).toBe(true);
    expect(l.categoryColumns).toBe(3);
    expect(l.wordColumns).toBe(3);
    expect(l.matchColumns).toBe(3);
  });

  test('desktop web (1440x900) caps container width and uses compact multi-column cards', () => {
    const l = computeResponsiveLayout(1440, 900);
    expect(l.isDesktop).toBe(true);
    expect(l.isWideRow).toBe(true);
    expect(l.containerMaxWidth).toBe(1180);
    expect(l.categoryColumns).toBe(5);
    expect(l.wordColumns).toBe(4);
    expect(l.categoryCardWidth).toBeLessThanOrEqual(230);
    expect(l.wordCardWidth).toBeLessThanOrEqual(290);
    expect(l.gameCardSize).toBeLessThanOrEqual(240);
    expect(l.matchCardSize).toBeLessThanOrEqual(220);
  });
});

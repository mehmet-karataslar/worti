import { getWordById } from '../core/content/repository';
import {
  ATELIER_CATEGORIES,
  BACKGROUND_REGION_ID,
  COLORING_TEMPLATES,
  PAINT_COLORS,
  circle,
  coloredRatio,
  containsPoint,
  deriveRenderState,
  flattenPath,
  getNextTemplate,
  getShadowTemplates,
  getTemplate,
  getTemplatesByCategory,
  hasVisiblePaint,
  isSupportedPath,
  parseActions,
  rect,
  regionAt,
  serializeActions,
  transformPath,
  undoLast,
  type DrawAction,
} from '../features/atelier';

describe('atelier geometry', () => {
  it('hit-tests a rectangle and a circle', () => {
    const box = flattenPath(rect(10, 10, 100, 50));
    expect(containsPoint(box, 50, 30)).toBe(true);
    expect(containsPoint(box, 5, 30)).toBe(false);
    expect(containsPoint(box, 50, 70)).toBe(false);

    const disc = flattenPath(circle(200, 200, 40));
    expect(containsPoint(disc, 200, 200)).toBe(true);
    expect(containsPoint(disc, 228, 228)).toBe(true);
    expect(containsPoint(disc, 232, 232)).toBe(false);
  });

  it('treats several sub-paths as one shape', () => {
    const two = flattenPath(circle(50, 50, 20) + circle(150, 50, 20));
    expect(containsPoint(two, 50, 50)).toBe(true);
    expect(containsPoint(two, 150, 50)).toBe(true);
    expect(containsPoint(two, 100, 50)).toBe(false);
  });

  it('moves, scales and rotates paths', () => {
    const moved = flattenPath(transformPath(rect(0, 0, 10, 10), { scale: 2, dx: 100, dy: 50 }));
    expect(containsPoint(moved, 110, 60)).toBe(true);
    expect(containsPoint(moved, 125, 60)).toBe(false);

    // A wide bar turned by 90° becomes a tall bar.
    const turned = flattenPath(transformPath(rect(-40, -5, 80, 10), { rotate: 90, dx: 100, dy: 100 }));
    expect(containsPoint(turned, 100, 130)).toBe(true);
    expect(containsPoint(turned, 130, 100)).toBe(false);
  });
});

describe('coloring templates', () => {
  it('have unique ids and only use the supported path commands', () => {
    const ids = COLORING_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of COLORING_TEMPLATES) {
      const regionIds = t.regions.map((r) => r.id);
      expect(new Set(regionIds).size).toBe(regionIds.length);
      expect(regionIds).not.toContain(BACKGROUND_REGION_ID);
      for (const d of [...t.regions.map((r) => r.d), ...t.lines, ...t.dots]) {
        expect(isSupportedPath(d)).toBe(true);
        expect(d).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it('fill every category and point at real words', () => {
    for (const cat of ATELIER_CATEGORIES) {
      expect(getTemplatesByCategory(cat.id).length).toBeGreaterThan(0);
    }
    for (const t of COLORING_TEMPLATES) {
      if (t.wordId) expect(getWordById(t.wordId)).toBeDefined();
    }
    for (const c of PAINT_COLORS) {
      expect(getWordById(c.wordId)).toBeDefined();
    }
  });

  it('offer rich storybook pages with many colourable areas', () => {
    const stories = getTemplatesByCategory('stories');
    expect(stories.length).toBeGreaterThanOrEqual(3);
    for (const id of ['happyCat', 'basketCat', 'unicorn', 'readingChild', 'bearBalloons']) {
      expect(getTemplate(id)?.regions.length).toBeGreaterThanOrEqual(15);
    }
  });

  it('let every region be reached by a tap somewhere', () => {
    // Sample the page on a grid; each region must own at least one grid point
    // unless it is tiny (then it must at least contain its own first point).
    for (const t of COLORING_TEMPLATES) {
      const seen = new Set<string>();
      for (let x = 2; x < 400; x += 3) {
        for (let y = 2; y < 400; y += 3) seen.add(regionAt(t, x, y));
      }
      const hidden = t.regions.filter((r) => !seen.has(r.id)).map((r) => `${t.id}.${r.id}`);
      expect(hidden).toEqual([]);
    }
  });

  it('walks to the next template and never returns the free canvas as shadow', () => {
    const first = COLORING_TEMPLATES[0];
    const next = getNextTemplate(first.id);
    expect(next.id).not.toBe(first.id);
    expect(getShadowTemplates().every((t) => t.category !== 'free')).toBe(true);
    expect(getShadowTemplates().length).toBeGreaterThanOrEqual(4);
  });
});

describe('drawing model', () => {
  const cat = getTemplate('cat');
  const stroke: DrawAction = { t: 'stroke', region: null, color: '#000', width: 10, d: 'M0 0L5 5' };

  it('replays fills, strokes and clears in order', () => {
    const actions: DrawAction[] = [
      { t: 'fill', region: 'a', color: 'red' },
      { t: 'stroke', region: 'a', color: 'blue', width: 8, d: 'M0 0L1 1' },
      { t: 'fill', region: 'a', color: 'green' },
      stroke,
    ];
    const state = deriveRenderState(actions);
    expect(state.fills.a).toBe('green');
    // A new fill covers the strokes that were painted inside the region before it.
    expect(state.regionStrokes.a ?? []).toHaveLength(0);
    expect(state.freeStrokes).toHaveLength(1);

    const cleared = deriveRenderState([...actions, { t: 'clear' }]);
    expect(cleared.fills).toEqual({});
    expect(cleared.freeStrokes).toHaveLength(0);
  });

  it('undoes one step at a time, including a clear', () => {
    const actions: DrawAction[] = [{ t: 'fill', region: 'a', color: 'red' }, { t: 'clear' }];
    expect(hasVisiblePaint(actions)).toBe(false);
    const undone = undoLast(actions);
    expect(undone).toHaveLength(1);
    expect(hasVisiblePaint(undone)).toBe(true);
    expect(undoLast([])).toEqual([]);
  });

  it('finds the tapped region and falls back to the paper', () => {
    expect(cat).toBeDefined();
    if (!cat) return;
    expect(regionAt(cat, 1, 1)).toBe(BACKGROUND_REGION_ID);
    const ids = new Set(cat.regions.map((r) => r.id));
    expect(ids.has(regionAt(cat, 200, 200))).toBe(true);
  });

  it('measures how much of a picture is coloured', () => {
    if (!cat) return;
    expect(coloredRatio(cat, [])).toBe(0);
    const all: DrawAction[] = cat.regions.map((r) => ({ t: 'fill', region: r.id, color: 'red' }));
    expect(coloredRatio(cat, all)).toBe(1);
  });

  it('survives a save/load round trip and rejects broken data', () => {
    const actions: DrawAction[] = [{ t: 'fill', region: 'a', color: 'red' }, stroke, { t: 'clear' }];
    expect(parseActions(serializeActions(actions))).toEqual(actions);
    expect(parseActions('not json')).toEqual([]);
    expect(parseActions('[{"t":"fill"},{"t":"boom"},42]')).toEqual([]);
  });
});

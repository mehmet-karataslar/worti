import { GERMAN_ALPHABET } from '../features/learning/alphabetData';
import { GERMAN_NUMBERS } from '../features/learning/numbersData';
import {
  emptyCoverage,
  getTraceShape,
  isTraceComplete,
  markTrace,
  nextTraceTarget,
  resample,
  traceProgress,
  type TraceCoverage,
  type TraceShape,
} from '../features/learning/tracingGlyphs';

function shapeOf(text: string): TraceShape {
  const shape = getTraceShape(text);
  if (!shape) throw new Error(`no shape for ${text}`);
  return shape;
}

/** A finger that runs exactly over the given strokes. */
function traceStrokes(shape: TraceShape, strokeIndexes: number[]): TraceCoverage {
  let coverage = emptyCoverage(shape);
  for (const s of strokeIndexes) {
    for (const p of shape.strokes[s]) coverage = markTrace(shape, coverage, p.x, p.y);
  }
  return coverage;
}

describe('tracing shapes', () => {
  test('every letter of the alphabet and every number can be traced', () => {
    for (const entry of GERMAN_ALPHABET) {
      const shape = getTraceShape(entry.letter);
      expect(shape).not.toBeNull();
      expect(shape!.strokes.length).toBeGreaterThan(0);
    }
    for (const number of GERMAN_NUMBERS) {
      expect(getTraceShape(String(number.value))).not.toBeNull();
    }
    expect(getTraceShape('?')).toBeNull();
    expect(getTraceShape('')).toBeNull();
  });

  test('shapes stay inside their box', () => {
    for (const text of [...GERMAN_ALPHABET.map((l) => l.letter), '0', '7', '10', '20']) {
      const shape = shapeOf(text);
      for (const stroke of shape.strokes) {
        for (const p of stroke) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x).toBeLessThanOrEqual(shape.width);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.y).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  test('two-digit numbers stand side by side', () => {
    const twelve = shapeOf('12');
    expect(twelve.strokes).toHaveLength(shapeOf('1').strokes.length + shapeOf('2').strokes.length);
    expect(twelve.width).toBeGreaterThan(shapeOf('1').width + shapeOf('2').width);
  });

  test('umlauts are the base letter plus two dots', () => {
    const ae = shapeOf('Ä');
    expect(ae.strokes).toHaveLength(shapeOf('A').strokes.length + 2);
    expect(ae.strokes.slice(-2).every((stroke) => stroke.length === 1)).toBe(true);
  });

  test('check points are evenly spaced and keep both ends', () => {
    const points = resample([{ x: 0, y: 0 }, { x: 0, y: 30 }], 6);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[points.length - 1]).toEqual({ x: 0, y: 30 });
    expect(points).toHaveLength(6);
  });
});

describe('tracing is only done when the whole shape is traced', () => {
  test('nothing drawn is not done', () => {
    const shape = shapeOf('A');
    expect(isTraceComplete(emptyCoverage(shape))).toBe(false);
    expect(traceProgress(emptyCoverage(shape))).toBe(0);
  });

  test('a scribble beside the letter never completes it', () => {
    const shape = shapeOf('L');
    let coverage = emptyCoverage(shape);
    // Lots of paint in the empty top-right corner (the old check accepted this).
    for (let i = 0; i < 400; i += 1) {
      coverage = markTrace(shape, coverage, 40 + (i % 12), 12 + (i % 30));
    }
    expect(traceProgress(coverage)).toBeLessThan(0.3);
    expect(isTraceComplete(coverage)).toBe(false);
  });

  test('half a letter is not done', () => {
    const shape = shapeOf('A');
    // Both legs, but not the bar across.
    const coverage = traceStrokes(shape, [0, 1]);
    expect(traceProgress(coverage)).toBeGreaterThan(0.6);
    expect(isTraceComplete(coverage)).toBe(false);
    expect(nextTraceTarget(shape, coverage)?.stroke).toBe(2);
  });

  test('one stroke of E is not the whole E', () => {
    const shape = shapeOf('E');
    expect(isTraceComplete(traceStrokes(shape, [0]))).toBe(false);
    expect(isTraceComplete(traceStrokes(shape, [0, 1, 2]))).toBe(false);
    expect(isTraceComplete(traceStrokes(shape, [0, 1, 2, 3]))).toBe(true);
  });

  test('an umlaut needs its dots', () => {
    const shape = shapeOf('Ö');
    expect(isTraceComplete(traceStrokes(shape, [0]))).toBe(false);
    expect(isTraceComplete(traceStrokes(shape, [0, 1]))).toBe(false);
    expect(isTraceComplete(traceStrokes(shape, [0, 1, 2]))).toBe(true);
  });

  test('both digits of a number have to be written', () => {
    const shape = shapeOf('10');
    expect(isTraceComplete(traceStrokes(shape, [0]))).toBe(false);
    expect(isTraceComplete(traceStrokes(shape, [0, 1]))).toBe(true);
  });

  test('tracing every stroke completes every glyph, in any order', () => {
    for (const text of [...GERMAN_ALPHABET.map((l) => l.letter), ...GERMAN_NUMBERS.map((n) => String(n.value))]) {
      const shape = shapeOf(text);
      const backwards = shape.strokes.map((_, i) => i).reverse();
      const coverage = traceStrokes(shape, backwards);
      expect(isTraceComplete(coverage)).toBe(true);
      expect(nextTraceTarget(shape, coverage)).toBeNull();
    }
  });

  test('a slightly wobbly finger still counts', () => {
    const shape = shapeOf('S');
    let coverage = emptyCoverage(shape);
    shape.strokes[0].forEach((p, i) => {
      coverage = markTrace(shape, coverage, p.x + (i % 2 === 0 ? 5 : -5), p.y + 4);
    });
    expect(isTraceComplete(coverage)).toBe(true);
  });

  test('the next target follows the writing order', () => {
    const shape = shapeOf('T');
    const start = nextTraceTarget(shape, emptyCoverage(shape));
    expect(start).toEqual({ stroke: 0, point: shape.strokes[0][0] });
    expect(nextTraceTarget(shape, traceStrokes(shape, [0]))?.stroke).toBe(1);
  });
});

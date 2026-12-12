/**
 * Stroke skeletons for tracing: every capital letter, ÄÖÜ, ß and the digits,
 * drawn the way a child writes them (one path per pen stroke, in writing order).
 *
 * A glyph lives in a box 100 units tall (top line y=10, base line y=90) and
 * `width` units wide. Paths use only M, L and Q with absolute coordinates.
 * The same skeleton draws the guide on screen and decides when the tracing is
 * finished, so "done" always means "the whole shape was traced".
 */
export type TracePoint = { x: number; y: number };

interface GlyphDef {
  width: number;
  strokes: string[];
}

const O_PATH = 'M36 10 Q8 10 8 50 Q8 90 36 90 Q64 90 64 50 Q64 10 36 10';
const P_BOWL = 'M12 10 L36 10 Q58 10 58 31 Q58 52 36 52 L12 52';

const GLYPHS: Record<string, GlyphDef> = {
  A: { width: 70, strokes: ['M35 10 L8 90', 'M35 10 L62 90', 'M18 62 L52 62'] },
  B: {
    width: 66,
    strokes: [
      'M12 10 L12 90',
      'M12 10 L36 10 Q56 10 56 30 Q56 50 36 50 L12 50',
      'M12 50 L38 50 Q60 50 60 70 Q60 90 38 90 L12 90',
    ],
  },
  C: { width: 68, strokes: ['M60 26 Q50 10 36 10 Q10 10 10 50 Q10 90 36 90 Q50 90 60 74'] },
  D: { width: 68, strokes: ['M12 10 L12 90', 'M12 10 L30 10 Q60 10 60 50 Q60 90 30 90 L12 90'] },
  E: { width: 60, strokes: ['M12 10 L12 90', 'M12 10 L52 10', 'M12 50 L44 50', 'M12 90 L52 90'] },
  F: { width: 58, strokes: ['M12 10 L12 90', 'M12 10 L52 10', 'M12 50 L42 50'] },
  G: { width: 72, strokes: ['M60 26 Q50 10 36 10 Q10 10 10 50 Q10 90 36 90 Q60 90 62 54 L40 54'] },
  H: { width: 68, strokes: ['M12 10 L12 90', 'M56 10 L56 90', 'M12 50 L56 50'] },
  I: { width: 28, strokes: ['M14 10 L14 90'] },
  J: { width: 54, strokes: ['M40 10 L40 68 Q40 90 24 90 Q10 90 8 72'] },
  K: { width: 66, strokes: ['M12 10 L12 90', 'M56 10 L12 54', 'M26 42 L58 90'] },
  L: { width: 56, strokes: ['M12 10 L12 90 L50 90'] },
  M: { width: 84, strokes: ['M10 90 L10 10 L42 62 L74 10 L74 90'] },
  N: { width: 68, strokes: ['M10 90 L10 10 L58 90 L58 10'] },
  O: { width: 72, strokes: [O_PATH] },
  P: { width: 64, strokes: ['M12 10 L12 90', P_BOWL] },
  Q: { width: 74, strokes: [O_PATH, 'M44 68 L66 92'] },
  R: { width: 66, strokes: ['M12 10 L12 90', P_BOWL, 'M32 52 L58 90'] },
  S: {
    width: 62,
    strokes: ['M52 24 Q46 10 30 10 Q10 10 10 29 Q10 46 30 50 Q52 54 52 72 Q52 90 30 90 Q12 90 8 76'],
  },
  T: { width: 60, strokes: ['M6 10 L54 10', 'M30 10 L30 90'] },
  U: { width: 66, strokes: ['M10 10 L10 62 Q10 90 33 90 Q56 90 56 62 L56 10'] },
  V: { width: 68, strokes: ['M8 10 L34 90 L60 10'] },
  W: { width: 92, strokes: ['M6 10 L24 90 L46 30 L68 90 L86 10'] },
  X: { width: 64, strokes: ['M8 10 L56 90', 'M56 10 L8 90'] },
  Y: { width: 64, strokes: ['M8 10 L32 50', 'M56 10 L32 50 L32 90'] },
  Z: { width: 62, strokes: ['M8 10 L54 10 L8 90 L54 90'] },
  ß: {
    width: 62,
    strokes: ['M12 90 L12 30 Q12 10 30 10 Q48 10 48 26 Q48 40 34 46 Q54 52 54 70 Q54 90 34 90 L26 90'],
  },
  '0': { width: 60, strokes: ['M30 10 Q8 10 8 50 Q8 90 30 90 Q52 90 52 50 Q52 10 30 10'] },
  '1': { width: 48, strokes: ['M12 32 L32 10 L32 90'] },
  '2': { width: 62, strokes: ['M10 28 Q12 10 30 10 Q52 10 52 30 Q52 46 10 90 L54 90'] },
  '3': {
    width: 60,
    strokes: ['M10 22 Q16 10 30 10 Q50 10 50 29 Q50 48 28 48 Q52 48 52 69 Q52 90 30 90 Q14 90 8 78'],
  },
  '4': { width: 64, strokes: ['M38 10 L8 62 L56 62', 'M42 30 L42 90'] },
  '5': {
    width: 62,
    strokes: ['M50 10 L16 10 L12 46 Q20 40 32 40 Q54 40 54 65 Q54 90 30 90 Q14 90 8 78'],
  },
  '6': {
    width: 62,
    strokes: ['M48 14 Q40 10 32 10 Q8 10 8 55 Q8 90 31 90 Q54 90 54 68 Q54 48 32 48 Q14 48 9 62'],
  },
  '7': { width: 60, strokes: ['M8 10 L54 10 L24 90'] },
  '8': {
    width: 60,
    strokes: [
      'M30 48 Q10 44 10 28 Q10 10 30 10 Q50 10 50 28 Q50 44 30 48 Q8 54 8 70 Q8 90 30 90 Q52 90 52 70 Q52 54 30 48',
    ],
  },
  '9': {
    width: 60,
    strokes: ['M52 38 Q46 52 30 52 Q8 52 8 31 Q8 10 30 10 Q52 10 52 34 Q52 90 28 90 Q16 90 10 82'],
  },
};

/** Letters with two dots on top are the base letter, a little shorter, plus the dots. */
const UMLAUT_BASE: Record<string, string> = { Ä: 'A', Ö: 'O', Ü: 'U' };

/** Units between two check points along a stroke. */
export const WAYPOINT_SPACING = 6;
/**
 * How close (in glyph units) the finger must pass to a check point. Wide enough
 * for a small child's finger, narrow enough that tracing the legs of an "A"
 * does not also count as its bar.
 */
export const HIT_RADIUS = 10;
/** Share of all check points that must be passed… */
export const COMPLETE_TOTAL_SHARE = 0.9;
/** …and of every single stroke, so no bar, bowl or dot is skipped. */
export const COMPLETE_STROKE_SHARE = 0.75;

function parsePath(d: string): TracePoint[] {
  const tokens = d.match(/[MLQ]|-?\d+(?:\.\d+)?/g) ?? [];
  const points: TracePoint[] = [];
  let i = 0;
  let cmd = 'M';
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const token = tokens[i];
    if (token === 'M' || token === 'L' || token === 'Q') {
      cmd = token;
      i += 1;
      continue;
    }
    if (cmd === 'Q') {
      const from = points[points.length - 1];
      const cx = num();
      const cy = num();
      const x = num();
      const y = num();
      for (let step = 1; step <= 12; step += 1) {
        const t = step / 12;
        const u = 1 - t;
        points.push({
          x: u * u * from.x + 2 * u * t * cx + t * t * x,
          y: u * u * from.y + 2 * u * t * cy + t * t * y,
        });
      }
    } else {
      points.push({ x: num(), y: num() });
    }
  }
  return points;
}

/** Evenly spaced points along a polyline; always keeps both ends. */
export function resample(points: TracePoint[], spacing: number = WAYPOINT_SPACING): TracePoint[] {
  if (points.length === 0) return [];
  const out: TracePoint[] = [points[0]];
  let carried = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    let at = spacing - carried;
    while (at <= length) {
      const t = at / length;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      at += spacing;
    }
    carried = (carried + length) % spacing;
  }
  const last = points[points.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > spacing * 0.4) out.push(last);
  return out;
}

function glyphStrokes(char: string): { width: number; strokes: TracePoint[][] } | null {
  const base = UMLAUT_BASE[char];
  if (base) {
    const def = GLYPHS[base];
    const squash = (p: TracePoint): TracePoint => ({ x: p.x, y: 28 + (p.y - 10) * 0.775 });
    const center = def.width / 2;
    return {
      width: def.width,
      strokes: [
        ...def.strokes.map((d) => parsePath(d).map(squash)),
        // The dots: tiny strokes of their own, so both have to be touched.
        [{ x: center - 13, y: 10 }, { x: center - 13, y: 11 }],
        [{ x: center + 13, y: 10 }, { x: center + 13, y: 11 }],
      ],
    };
  }
  const def = GLYPHS[char];
  return def ? { width: def.width, strokes: def.strokes.map(parsePath) } : null;
}

export interface TraceShape {
  /** Box size in glyph units; the height is always 100. */
  width: number;
  height: number;
  /** Check points of every stroke, in writing order. */
  strokes: TracePoint[][];
}

const GLYPH_GAP = 10;

/** The skeleton for a letter or a number such as "12"; null when it cannot be traced. */
export function getTraceShape(text: string): TraceShape | null {
  const chars = [...text.trim()].map((c) => (c === 'ß' ? c : c.toUpperCase()));
  if (chars.length === 0) return null;
  const strokes: TracePoint[][] = [];
  let cursor = 0;
  for (const char of chars) {
    const glyph = glyphStrokes(char);
    if (!glyph) return null;
    const offset = cursor;
    for (const stroke of glyph.strokes) {
      const shifted = stroke.map((p) => ({ x: p.x + offset, y: p.y }));
      // A dot keeps its single point; everything else is sampled evenly.
      const isDot = Math.hypot(shifted[shifted.length - 1].x - shifted[0].x, shifted[shifted.length - 1].y - shifted[0].y) < 2 && shifted.length === 2;
      strokes.push(isDot ? [shifted[0]] : resample(shifted));
    }
    cursor += glyph.width + GLYPH_GAP;
  }
  return { width: cursor - GLYPH_GAP, height: 100, strokes };
}

/** Which check points have been passed, per stroke. */
export type TraceCoverage = boolean[][];

export function emptyCoverage(shape: TraceShape): TraceCoverage {
  return shape.strokes.map((stroke) => stroke.map(() => false));
}

/**
 * Marks the check points near a finger position (in glyph units).
 * Returns the same object when nothing new was reached.
 */
export function markTrace(
  shape: TraceShape,
  coverage: TraceCoverage,
  x: number,
  y: number,
  radius: number = HIT_RADIUS,
): TraceCoverage {
  let next: TraceCoverage | null = null;
  for (let s = 0; s < shape.strokes.length; s += 1) {
    const stroke = shape.strokes[s];
    for (let i = 0; i < stroke.length; i += 1) {
      if (coverage[s][i]) continue;
      if (Math.hypot(stroke[i].x - x, stroke[i].y - y) > radius) continue;
      if (!next) next = coverage.map((row) => [...row]);
      next[s][i] = true;
    }
  }
  return next ?? coverage;
}

/** 0–1: how much of the whole shape has been traced. */
export function traceProgress(coverage: TraceCoverage): number {
  let hit = 0;
  let total = 0;
  for (const row of coverage) {
    total += row.length;
    for (const done of row) if (done) hit += 1;
  }
  return total > 0 ? hit / total : 0;
}

function strokeShare(row: boolean[]): number {
  return row.length > 0 ? row.filter(Boolean).length / row.length : 1;
}

/** True only when the whole shape was traced: nearly every point, and no stroke left out. */
export function isTraceComplete(coverage: TraceCoverage): boolean {
  if (coverage.length === 0) return false;
  return (
    traceProgress(coverage) >= COMPLETE_TOTAL_SHARE &&
    coverage.every((row) => strokeShare(row) >= COMPLETE_STROKE_SHARE)
  );
}

/** Where to go next: the first open point of the first unfinished stroke. */
export function nextTraceTarget(
  shape: TraceShape,
  coverage: TraceCoverage,
): { stroke: number; point: TracePoint } | null {
  for (let s = 0; s < shape.strokes.length; s += 1) {
    if (strokeShare(coverage[s]) >= COMPLETE_TOTAL_SHARE) continue;
    const index = coverage[s].findIndex((done) => !done);
    if (index >= 0) return { stroke: s, point: shape.strokes[s][index] };
  }
  return null;
}

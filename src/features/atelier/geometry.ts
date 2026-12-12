import type { Pt } from './shapes';

/** A path flattened to closed polygons (one per sub-path) plus its bounding box. */
export interface FlatPath {
  polygons: Pt[][];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const COMMAND_RE = /([MLCQZ])([^MLCQZ]*)/g;
const NUMBER_RE = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
const CUBIC_STEPS = 12;
const QUAD_STEPS = 8;

/** True when the path only uses the absolute commands the toolkit understands. */
export function isSupportedPath(d: string): boolean {
  return /^[MLCQZ\d\s.,eE+-]*$/.test(d) && /^\s*M/.test(d);
}

/**
 * Flattens a path made of absolute M / L / C / Q / Z commands into polygons.
 * Curves are sampled finely enough that hit-testing matches what is drawn.
 */
export function flattenPath(d: string): FlatPath {
  const polygons: Pt[][] = [];
  let current: Pt[] = [];
  let cx = 0;
  let cy = 0;

  const closeCurrent = () => {
    if (current.length >= 3) polygons.push(current);
    current = [];
  };

  COMMAND_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = COMMAND_RE.exec(d)) !== null) {
    const cmd = match[1];
    const nums = (match[2].match(NUMBER_RE) ?? []).map(Number);
    if (cmd === 'M') {
      closeCurrent();
      for (let i = 0; i + 1 < nums.length; i += 2) {
        cx = nums[i];
        cy = nums[i + 1];
        current.push([cx, cy]);
      }
    } else if (cmd === 'L') {
      for (let i = 0; i + 1 < nums.length; i += 2) {
        cx = nums[i];
        cy = nums[i + 1];
        current.push([cx, cy]);
      }
    } else if (cmd === 'C') {
      for (let i = 0; i + 5 < nums.length; i += 6) {
        const [x1, y1, x2, y2, x3, y3] = nums.slice(i, i + 6);
        for (let s = 1; s <= CUBIC_STEPS; s += 1) {
          const t = s / CUBIC_STEPS;
          const u = 1 - t;
          current.push([
            u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
            u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
          ]);
        }
        cx = x3;
        cy = y3;
      }
    } else if (cmd === 'Q') {
      for (let i = 0; i + 3 < nums.length; i += 4) {
        const [x1, y1, x2, y2] = nums.slice(i, i + 4);
        for (let s = 1; s <= QUAD_STEPS; s += 1) {
          const t = s / QUAD_STEPS;
          const u = 1 - t;
          current.push([
            u * u * cx + 2 * u * t * x1 + t * t * x2,
            u * u * cy + 2 * u * t * y1 + t * t * y2,
          ]);
        }
        cx = x2;
        cy = y2;
      }
    } else {
      closeCurrent();
    }
  }
  closeCurrent();

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const polygonPts of polygons) {
    for (const [x, y] of polygonPts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return { polygons, minX, minY, maxX, maxY };
}

/** Non-zero winding test, matching SVG's default fill rule. */
export function containsPoint(flat: FlatPath, x: number, y: number): boolean {
  if (x < flat.minX || x > flat.maxX || y < flat.minY || y > flat.maxY) return false;
  let winding = 0;
  for (const pts of flat.polygons) {
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
      const [x1, y1] = pts[j];
      const [x2, y2] = pts[i];
      if (y1 <= y) {
        if (y2 > y && (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1) > 0) winding += 1;
      } else if (y2 <= y && (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1) < 0) {
        winding -= 1;
      }
    }
  }
  return winding !== 0;
}

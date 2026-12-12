import { containsPoint, flattenPath, type FlatPath } from './geometry';
import type { Pt } from './shapes';
import { BACKGROUND_REGION_ID, type ColoringTemplate } from './templates';

/**
 * A painting is an ordered list of small actions. Rendering, undo, saving and
 * the gallery all work from this list, so no bitmap is ever stored.
 */
export interface FillAction {
  t: 'fill';
  region: string;
  color: string;
}

export interface StrokeAction {
  t: 'stroke';
  /** Region the stroke is confined to ("magic pen"), or null for free drawing. */
  region: string | null;
  color: string;
  width: number;
  d: string;
}

export interface ClearAction {
  t: 'clear';
}

export type DrawAction = FillAction | StrokeAction | ClearAction;

export interface RenderState {
  fills: Record<string, string>;
  regionStrokes: Record<string, StrokeAction[]>;
  freeStrokes: StrokeAction[];
}

const EMPTY_STROKES: StrokeAction[] = [];

export function emptyStrokes(): StrokeAction[] {
  return EMPTY_STROKES;
}

/** Replays the action list into what should currently be on the paper. */
export function deriveRenderState(actions: readonly DrawAction[]): RenderState {
  let fills: Record<string, string> = {};
  let regionStrokes: Record<string, StrokeAction[]> = {};
  let freeStrokes: StrokeAction[] = [];

  for (const action of actions) {
    if (action.t === 'clear') {
      fills = {};
      regionStrokes = {};
      freeStrokes = [];
    } else if (action.t === 'fill') {
      fills[action.region] = action.color;
      // A fresh bucket of paint covers the pen marks made inside that region.
      delete regionStrokes[action.region];
    } else if (action.region === null) {
      freeStrokes.push(action);
    } else {
      (regionStrokes[action.region] ??= []).push(action);
    }
  }
  return { fills, regionStrokes, freeStrokes };
}

/** Undo simply drops the latest action — "clear" included, so nothing is ever lost by accident. */
export function undoLast(actions: readonly DrawAction[]): DrawAction[] {
  return actions.slice(0, -1);
}

/** True when there is something visible on the paper. */
export function hasVisiblePaint(actions: readonly DrawAction[]): boolean {
  const state = deriveRenderState(actions);
  return (
    Object.keys(state.fills).length > 0 ||
    Object.keys(state.regionStrokes).length > 0 ||
    state.freeStrokes.length > 0
  );
}

/** Share of the picture's regions (paper excluded) that carry some colour. */
export function coloredRatio(template: ColoringTemplate, actions: readonly DrawAction[]): number {
  if (template.regions.length === 0) return hasVisiblePaint(actions) ? 1 : 0;
  const state = deriveRenderState(actions);
  let touched = 0;
  for (const region of template.regions) {
    if (state.fills[region.id] || state.regionStrokes[region.id]) touched += 1;
  }
  return touched / template.regions.length;
}

const round1 = (v: number): number => Math.round(v * 10) / 10;

/** Finger trail → compact path string. A single tap becomes a round dot. */
export function pointsToPath(points: readonly Pt[]): string {
  if (points.length === 0) return '';
  const [x0, y0] = points[0];
  if (points.length === 1) {
    return `M${round1(x0)} ${round1(y0)}L${round1(x0 + 0.1)} ${round1(y0)}`;
  }
  let d = `M${round1(x0)} ${round1(y0)}`;
  for (let i = 1; i < points.length; i += 1) {
    d += `L${round1(points[i][0])} ${round1(points[i][1])}`;
  }
  return d;
}

// ───────────── Hit testing ─────────────

interface HitRegion {
  id: string;
  flat: FlatPath;
}

const hitCache = new Map<string, HitRegion[]>();

function getHitRegions(template: ColoringTemplate): HitRegion[] {
  let cached = hitCache.get(template.id);
  if (!cached) {
    cached = template.regions.map((r) => ({ id: r.id, flat: flattenPath(r.d) }));
    hitCache.set(template.id, cached);
  }
  return cached;
}

/** Topmost region under a point; the paper itself when nothing else is hit. */
export function regionAt(template: ColoringTemplate, x: number, y: number): string {
  const regions = getHitRegions(template);
  for (let i = regions.length - 1; i >= 0; i -= 1) {
    if (containsPoint(regions[i].flat, x, y)) return regions[i].id;
  }
  return BACKGROUND_REGION_ID;
}

// ───────────── Persistence ─────────────

export function serializeActions(actions: readonly DrawAction[]): string {
  return JSON.stringify(actions);
}

export function parseActions(data: string): DrawAction[] {
  try {
    const parsed: unknown = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((a): a is DrawAction => {
      if (typeof a !== 'object' || a === null) return false;
      const action = a as {
        t?: unknown;
        region?: unknown;
        color?: unknown;
        width?: unknown;
        d?: unknown;
      };
      if (action.t === 'clear') return true;
      if (action.t === 'fill') {
        return typeof action.region === 'string' && typeof action.color === 'string';
      }
      return (
        action.t === 'stroke' &&
        typeof action.d === 'string' &&
        typeof action.color === 'string' &&
        typeof action.width === 'number'
      );
    });
  } catch {
    return [];
  }
}

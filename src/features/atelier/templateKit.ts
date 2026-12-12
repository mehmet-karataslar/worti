import { CANVAS_SIZE, rect } from './shapes';
import type { AtelierCategoryId } from './templates';

/**
 * Shared building blocks for colouring templates: the template shape, the
 * `template(...)` constructor and the preview colours.
 */
export interface ColoringRegion {
  id: string;
  d: string;
  /** Preview colour (shadow game, coloured thumbnails). */
  sample: string;
  /** Background decoration (sun, water, grass) — left out of silhouettes. */
  scenery?: boolean;
}

export interface ColoringTemplate {
  id: string;
  category: AtelierCategoryId;
  /** Spoken German name, with article where it is a noun. */
  german: string;
  /** Vocabulary word whose recording is the offline fallback for the name. */
  wordId?: string;
  regions: ColoringRegion[];
  lines: string[];
  dots: string[];
}

/** Implicit bottom region of every template: the paper itself. */
export const BACKGROUND_REGION_ID = '__bg';
export const BACKGROUND_PATH = rect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

export const RED = '#E5484D';
export const ORANGE = '#F2994A';
export const YELLOW = '#F7D046';
export const GREEN = '#5DB85B';
export const TEAL = '#3CC3C0';
export const BLUE = '#4A90E2';
export const PURPLE = '#9B6DD6';
export const PINK = '#F28DB2';
export const BROWN = '#9A6A44';
export const BLACK = '#2B2B2B';
export const GREY = '#A9B0B8';
export const WHITE = '#FFFFFF';
export const SKY = '#BFE3FA';
export const CREAM = '#FFF1D6';

export type RegionSpec = [id: string, d: string, sample: string, scenery?: 'scenery'];

export function template(
  id: string,
  category: AtelierCategoryId,
  german: string,
  wordId: string | undefined,
  regions: RegionSpec[],
  lines: string[] = [],
  dots: string[] = [],
): ColoringTemplate {
  return {
    id,
    category,
    german,
    wordId,
    regions: regions.map(([rid, d, sample, scenery]) => ({
      id: rid,
      d,
      sample,
      ...(scenery ? { scenery: true } : null),
    })),
    lines,
    dots,
  };
}


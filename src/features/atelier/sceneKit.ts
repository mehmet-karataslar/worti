import { circle, curvePoints, ellipse, poly, rotEllipse, thickLine, transformPath } from './shapes';
import {
  BROWN,
  CREAM,
  GREEN,
  PINK,
  template,
  YELLOW,
  type ColoringTemplate,
  type RegionSpec,
} from './templateKit';

/**
 * Building blocks for storybook colouring pages: friendly characters with
 * faces, set in little scenes with flowers, clouds and butterflies.
 *
 * A page is assembled from "parts". Reusable parts (butterfly, daisy) are
 * drawn once around the origin and stamped wherever a scene needs them.
 */
export interface Part {
  regions: RegionSpec[];
  lines?: string[];
  dots?: string[];
}

export const SKIN = '#FFD9B8';
export const WICKER = '#C08A5A';

export const at = (d: string, cx: number, cy: number, scale = 1, rotate = 0): string =>
  transformPath(d, { scale, rotate, dx: cx, dy: cy });

export function scene(
  id: string,
  category: ColoringTemplate['category'],
  german: string,
  wordId: string | undefined,
  parts: Part[],
): ColoringTemplate {
  return template(
    id,
    category,
    german,
    wordId,
    parts.flatMap((p) => p.regions),
    parts.flatMap((p) => p.lines ?? []),
    parts.flatMap((p) => p.dots ?? []),
  );
}

export function butterfly(
  id: string,
  cx: number,
  cy: number,
  scale: number,
  rotate: number,
  upper: string,
  lower: string,
): Part {
  const p = (d: string) => at(d, cx, cy, scale, rotate);
  return {
    regions: [
      [`${id}UpL`, p(ellipse(-27, -12, 25, 21)), upper],
      [`${id}UpR`, p(ellipse(27, -12, 25, 21)), upper],
      [`${id}LoL`, p(ellipse(-20, 19, 17, 15)), lower],
      [`${id}LoR`, p(ellipse(20, 19, 17, 15)), lower],
      [`${id}Body`, p(ellipse(0, 2, 6, 27)), BROWN],
    ],
    lines: [p('M-3 -22Q-10 -38 -19 -41'), p('M3 -22Q10 -38 19 -41')],
  };
}

/** A daisy head; with `groundY` it also grows a stem and a leaf. */
export function daisy(
  id: string,
  cx: number,
  cy: number,
  r: number,
  color: string,
  groundY?: number,
): Part {
  let petals = '';
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    petals += circle(cx + r * 0.62 * Math.cos(a), cy + r * 0.62 * Math.sin(a), r * 0.42);
  }
  const regions: RegionSpec[] = [];
  if (groundY !== undefined) {
    regions.push([`${id}Stem`, thickLine([[cx, cy + r * 0.6], [cx + 3, groundY]], 9), GREEN]);
    regions.push([
      `${id}Leaf`,
      at('M0 0Q16 -22 36 -12Q20 8 0 0Z', cx + 3, (cy + r + groundY) / 2 + 6, r / 26),
      GREEN,
    ]);
  }
  regions.push([`${id}Petals`, petals, color], [`${id}Center`, circle(cx, cy, r * 0.36), YELLOW]);
  return { regions };
}

export function snowflake(cx: number, cy: number, r: number): string[] {
  const k = r * 0.7;
  return [
    `M${cx} ${cy - r}L${cx} ${cy + r}`,
    `M${cx - r} ${cy}L${cx + r} ${cy}`,
    `M${cx - k} ${cy - k}L${cx + k} ${cy + k}`,
    `M${cx + k} ${cy - k}L${cx - k} ${cy + k}`,
  ];
}


export type CritterKind = 'bear' | 'bunny' | 'dog' | 'cat' | 'mouse';

export interface CritterOptions {
  kind: CritterKind;
  fur: string;
  /** Raises the right arm, e.g. to hold a balloon string or wave. */
  wave?: boolean;
}

/**
 * A round, friendly animal standing upright. Local size at scale 1: about
 * 150 wide, head centre at (cx, cy), feet about 165 below it.
 */
export function critter(
  id: string,
  cx: number,
  cy: number,
  scale: number,
  { kind, fur, wave = false }: CritterOptions,
): Part {
  const p = (d: string) => at(d, cx, cy, scale);
  const r = (name: string, d: string, sample: string): RegionSpec => [`${id}${name}`, p(d), sample];
  const regions: RegionSpec[] = [];

  if (kind === 'bunny') regions.push(r('Tail', circle(50, 132, 15), CREAM));
  if (kind === 'cat') {
    regions.push(r('Tail', thickLine(curvePoints([40, 134], [90, 130], [88, 84]), 18), fur));
  }
  if (kind === 'dog') {
    regions.push(r('Tail', thickLine(curvePoints([40, 128], [82, 120], [82, 78]), 16), fur));
  }

  regions.push(
    r('FootL', ellipse(-26, 152, 24, 16), fur),
    r('FootR', ellipse(26, 152, 24, 16), fur),
    r('Body', ellipse(0, 100, 52, 58), fur),
    r('Belly', ellipse(0, 108, 32, 38), CREAM),
    r('ArmL', rotEllipse(-52, 86, 13, 32, 25), fur),
    r('ArmR', wave ? rotEllipse(58, 54, 13, 34, 42) : rotEllipse(52, 86, 13, 32, -25), fur),
  );

  if (kind === 'bear') {
    regions.push(
      r('EarL', circle(-50, -44, 23), fur),
      r('EarR', circle(50, -44, 23), fur),
      r('InnerL', circle(-50, -44, 11), PINK),
      r('InnerR', circle(50, -44, 11), PINK),
    );
  } else if (kind === 'mouse') {
    regions.push(
      r('EarL', circle(-56, -44, 32), fur),
      r('EarR', circle(56, -44, 32), fur),
      r('InnerL', circle(-56, -44, 18), PINK),
      r('InnerR', circle(56, -44, 18), PINK),
    );
  } else if (kind === 'bunny') {
    regions.push(
      r('EarL', rotEllipse(-28, -92, 17, 50, -8), fur),
      r('EarR', rotEllipse(28, -92, 17, 50, 8), fur),
      r('InnerL', rotEllipse(-28, -88, 7, 32, -8), PINK),
      r('InnerR', rotEllipse(28, -88, 7, 32, 8), PINK),
    );
  } else if (kind === 'cat') {
    regions.push(
      r('EarL', poly(-62, -22, -56, -84, -12, -52), fur),
      r('EarR', poly(62, -22, 56, -84, 12, -52), fur),
      r('InnerL', poly(-52, -36, -49, -66, -26, -50), PINK),
      r('InnerR', poly(52, -36, 49, -66, 26, -50), PINK),
    );
  }

  regions.push(r('Head', ellipse(0, 0, 68, 60), fur));

  if (kind === 'dog') {
    regions.push(
      r('EarL', rotEllipse(-66, -4, 19, 44, 12), BROWN),
      r('EarR', rotEllipse(66, -4, 19, 44, -12), BROWN),
      r('Patch', ellipse(26, -8, 22, 24), CREAM),
    );
  }
  if (kind !== 'cat') regions.push(r('Muzzle', ellipse(0, 24, 27, 19), CREAM));
  regions.push(r('CheekL', circle(-45, 18, 9), PINK), r('CheekR', circle(45, 18, 9), PINK));

  const lines = [p('M0 22Q-8 34 -18 28'), p('M0 22Q8 34 18 28')];
  if (kind === 'cat' || kind === 'mouse' || kind === 'bunny') {
    lines.push(p('M-34 22L-74 14'), p('M-34 30L-74 36'), p('M34 22L74 14'), p('M34 30L74 36'));
  }
  return {
    regions,
    lines,
    dots: [p(ellipse(-26, -6, 6, 9)), p(ellipse(26, -6, 6, 9)), p(ellipse(0, 15, 9, 6))],
  };
}

/** A balloon with its knot; the string is a separate line in the scene. */
export function balloon(id: string, cx: number, cy: number, r: number, color: string): Part {
  return {
    regions: [
      [`${id}Knot`, poly(cx - 6, cy + r * 1.22, cx + 6, cy + r * 1.22, cx, cy + r * 1.02), color],
      [id, ellipse(cx, cy, r * 0.86, r * 1.08), color],
    ],
    lines: [`M${cx - r * 0.42} ${cy - r * 0.5}Q${cx - r * 0.56} ${cy - r * 0.16} ${cx - r * 0.44} ${cy + r * 0.12}`],
  };
}

/** A little smiling face: two eyes and a smile around (cx, cy). */
export function smile(cx: number, cy: number, s = 1): Pick<Part, 'lines' | 'dots'> {
  return {
    lines: [`M${cx - 12 * s} ${cy + 8 * s}Q${cx} ${cy + 22 * s} ${cx + 12 * s} ${cy + 8 * s}`],
    dots: [ellipse(cx - 15 * s, cy - 6 * s, 4.5 * s, 6.5 * s), ellipse(cx + 15 * s, cy - 6 * s, 4.5 * s, 6.5 * s)],
  };
}

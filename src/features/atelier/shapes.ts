/**
 * Tiny path-building toolkit for colouring templates.
 *
 * Every helper returns an SVG path string in a 400×400 drawing space, using
 * only absolute M / L / C / Q / Z commands. That restriction is what lets
 * `geometry.ts` hit-test regions in plain TypeScript on every platform.
 */
export const CANVAS_SIZE = 400;

export type Pt = [number, number];

const n = (v: number): string => String(Math.round(v * 10) / 10);
const rad = (deg: number): number => (deg * Math.PI) / 180;
const KAPPA = 0.5523;

export function ellipse(cx: number, cy: number, rx: number, ry: number = rx): string {
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  return (
    `M${n(cx)} ${n(cy - ry)}` +
    `C${n(cx + kx)} ${n(cy - ry)} ${n(cx + rx)} ${n(cy - ky)} ${n(cx + rx)} ${n(cy)}` +
    `C${n(cx + rx)} ${n(cy + ky)} ${n(cx + kx)} ${n(cy + ry)} ${n(cx)} ${n(cy + ry)}` +
    `C${n(cx - kx)} ${n(cy + ry)} ${n(cx - rx)} ${n(cy + ky)} ${n(cx - rx)} ${n(cy)}` +
    `C${n(cx - rx)} ${n(cy - ky)} ${n(cx - kx)} ${n(cy - ry)} ${n(cx)} ${n(cy - ry)}Z`
  );
}

export const circle = (cx: number, cy: number, r: number): string => ellipse(cx, cy, r, r);

export function rect(x: number, y: number, w: number, h: number, r = 0): string {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rr === 0) {
    return `M${n(x)} ${n(y)}L${n(x + w)} ${n(y)}L${n(x + w)} ${n(y + h)}L${n(x)} ${n(y + h)}Z`;
  }
  return (
    `M${n(x + rr)} ${n(y)}L${n(x + w - rr)} ${n(y)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + rr)}` +
    `L${n(x + w)} ${n(y + h - rr)}Q${n(x + w)} ${n(y + h)} ${n(x + w - rr)} ${n(y + h)}` +
    `L${n(x + rr)} ${n(y + h)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - rr)}` +
    `L${n(x)} ${n(y + rr)}Q${n(x)} ${n(y)} ${n(x + rr)} ${n(y)}Z`
  );
}

export function polygon(points: readonly Pt[]): string {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${n(x)} ${n(y)}`).join('') + 'Z';
}

/** Polygon from a flat list: poly(x1, y1, x2, y2, …). */
export function poly(...coords: number[]): string {
  const pts: Pt[] = [];
  for (let i = 0; i + 1 < coords.length; i += 2) pts.push([coords[i], coords[i + 1]]);
  return polygon(pts);
}

/** Points along a circle arc. Angles in degrees, 0° = right, growing clockwise on screen. */
export function arcPoints(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
  stepDeg = 6,
): Pt[] {
  const pts: Pt[] = [];
  const span = endDeg - startDeg;
  const steps = Math.max(1, Math.ceil(Math.abs(span) / stepDeg));
  for (let i = 0; i <= steps; i += 1) {
    const a = rad(startDeg + (span * i) / steps);
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

/** Points along a quadratic curve from `from` to `to`, bending towards `control`. */
export function curvePoints(from: Pt, control: Pt, to: Pt, steps = 10): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    pts.push([
      u * u * from[0] + 2 * u * t * control[0] + t * t * to[0],
      u * u * from[1] + 2 * u * t * control[1] + t * t * to[1],
    ]);
  }
  return pts;
}

/** A curved band (rainbow stripe, cup handle, the bows of a "3"). */
export function arcBand(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startDeg: number,
  endDeg: number,
): string {
  const outer = arcPoints(cx, cy, rOuter, startDeg, endDeg);
  const inner = arcPoints(cx, cy, rInner, endDeg, startDeg);
  return polygon([...outer, ...inner]);
}

/** A pie slice (beach-ball segment, umbrella panel). */
export function sector(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  return polygon([[cx, cy], ...arcPoints(cx, cy, r, startDeg, endDeg)]);
}

export function star(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  points = 5,
  rotationDeg = -90,
): string {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = rad(rotationDeg + (i * 180) / points);
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return polygon(pts);
}

export function heart(cx: number, cy: number, s: number): string {
  return (
    `M${n(cx)} ${n(cy + 0.9 * s)}` +
    `C${n(cx - 1.3 * s)} ${n(cy + 0.1 * s)} ${n(cx - 0.9 * s)} ${n(cy - 0.9 * s)} ${n(cx)} ${n(cy - 0.3 * s)}` +
    `C${n(cx + 0.9 * s)} ${n(cy - 0.9 * s)} ${n(cx + 1.3 * s)} ${n(cy + 0.1 * s)} ${n(cx)} ${n(cy + 0.9 * s)}Z`
  );
}

/** A soft cloud whose flat base is `w` wide, centred on (cx, cy). */
export function cloud(cx: number, cy: number, w: number): string {
  const s = w / 160;
  const x = (v: number) => n(cx + (v - 80) * s);
  const y = (v: number) => n(cy + (v - 50) * s);
  return (
    `M${x(28)} ${y(92)}Q${x(-4)} ${y(92)} ${x(2)} ${y(62)}Q${x(8)} ${y(34)} ${x(42)} ${y(38)}` +
    `Q${x(52)} ${y(2)} ${x(92)} ${y(12)}Q${x(128)} ${y(8)} ${x(132)} ${y(44)}` +
    `Q${x(168)} ${y(48)} ${x(160)} ${y(74)}Q${x(154)} ${y(94)} ${x(128)} ${y(92)}Z`
  );
}

/**
 * Turns a centre line into a filled shape of the given width — handy for
 * stems, tails, handles and digits. Corners are mitred (capped) so the
 * outline stays a single clean polygon.
 */
export function thickLine(points: readonly Pt[], width: number): string {
  if (points.length < 2) return '';
  const half = width / 2;
  const left: Pt[] = [];
  const right: Pt[] = [];

  const segNormal = (a: Pt, b: Pt): Pt => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  };

  for (let i = 0; i < points.length; i += 1) {
    const prev = i > 0 ? segNormal(points[i - 1], points[i]) : null;
    const next = i < points.length - 1 ? segNormal(points[i], points[i + 1]) : null;
    let nx: number;
    let ny: number;
    let scale = 1;
    if (prev && next) {
      const sx = prev[0] + next[0];
      const sy = prev[1] + next[1];
      const len = Math.hypot(sx, sy);
      if (len < 1e-6) {
        [nx, ny] = prev;
      } else {
        nx = sx / len;
        ny = sy / len;
        const cosHalf = nx * prev[0] + ny * prev[1];
        scale = Math.min(2, 1 / Math.max(cosHalf, 1e-3));
      }
    } else {
      [nx, ny] = (prev ?? next) as Pt;
    }
    const [px, py] = points[i];
    left.push([px + nx * half * scale, py + ny * half * scale]);
    right.push([px - nx * half * scale, py - ny * half * scale]);
  }
  return polygon([...left, ...right.reverse()]);
}

const PATH_SEGMENT_RE = /([MLCQ])([^MLCQZ]*)/g;
const PATH_NUMBER_RE = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;

export interface PathTransform {
  scale?: number;
  /** Degrees, clockwise on screen. */
  rotate?: number;
  dx?: number;
  dy?: number;
}

/**
 * Scales, then rotates, then moves a path. Draw a little picture around the
 * origin once (a butterfly, a daisy) and stamp it anywhere on a page.
 */
export function transformPath(d: string, t: PathTransform): string {
  const s = t.scale ?? 1;
  const a = rad(t.rotate ?? 0);
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const dx = t.dx ?? 0;
  const dy = t.dy ?? 0;
  return d.replace(PATH_SEGMENT_RE, (_match, cmd: string, args: string) => {
    const nums = (args.match(PATH_NUMBER_RE) ?? []).map(Number);
    let out = cmd;
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = nums[i] * s;
      const y = nums[i + 1] * s;
      out += `${i > 0 ? ' ' : ''}${n(x * cos - y * sin + dx)} ${n(x * sin + y * cos + dy)}`;
    }
    return out;
  });
}

/** An ellipse tilted by `deg` degrees around its own centre. */
export function rotEllipse(cx: number, cy: number, rx: number, ry: number, deg: number): string {
  return transformPath(ellipse(0, 0, rx, ry), { rotate: deg, dx: cx, dy: cy });
}

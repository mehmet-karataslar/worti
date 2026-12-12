/**
 * The crayon box. Each colour maps to its vocabulary word so that tapping a
 * crayon teaches the German colour name (with the bundled recording as a
 * fallback when the device has no German voice).
 */
export interface PaintColor {
  id: string;
  hex: string;
  german: string;
  wordId: string;
}

export const PAINT_COLORS: readonly PaintColor[] = [
  { id: 'rot', hex: '#E5484D', german: 'Rot', wordId: 'colors_01' },
  { id: 'orange', hex: '#F2994A', german: 'Orange', wordId: 'colors_05' },
  { id: 'gelb', hex: '#F7D046', german: 'Gelb', wordId: 'colors_03' },
  { id: 'gruen', hex: '#5DB85B', german: 'Grün', wordId: 'colors_04' },
  { id: 'tuerkis', hex: '#3CC3C0', german: 'Türkis', wordId: 'colors_12' },
  { id: 'blau', hex: '#4A90E2', german: 'Blau', wordId: 'colors_02' },
  { id: 'lila', hex: '#9B6DD6', german: 'Lila', wordId: 'colors_07' },
  { id: 'rosa', hex: '#F28DB2', german: 'Rosa', wordId: 'colors_06' },
  { id: 'braun', hex: '#9A6A44', german: 'Braun', wordId: 'colors_08' },
  { id: 'schwarz', hex: '#2B2B2B', german: 'Schwarz', wordId: 'colors_09' },
  { id: 'grau', hex: '#A9B0B8', german: 'Grau', wordId: 'colors_11' },
  { id: 'weiss', hex: '#FFFFFF', german: 'Weiß', wordId: 'colors_10' },
];

export const PAPER_COLOR = '#FFFFFF';
export const OUTLINE_COLOR = '#2B2B2B';

/** Brush widths in drawing units (the canvas is 400 units wide). */
export const BRUSH_SIZES = [10, 20, 36] as const;

export function getPaintColor(id: string): PaintColor | undefined {
  return PAINT_COLORS.find((c) => c.id === id);
}

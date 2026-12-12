import {
  arcBand,
  arcPoints,
  circle,
  cloud,
  curvePoints,
  ellipse,
  heart,
  poly,
  rect,
  sector,
  star,
  thickLine,
} from './shapes';
import { FRIEND_SCENES } from './friendTemplates';
import { STORY_SCENES } from './storyTemplates';
import {
  BLACK,
  BLUE,
  BROWN,
  CREAM,
  GREEN,
  GREY,
  ORANGE,
  PINK,
  PURPLE,
  RED,
  SKY,
  TEAL,
  template,
  WHITE,
  YELLOW,
  type ColoringTemplate,
  type RegionSpec,
} from './templateKit';

export * from './templateKit';

/**
 * Colouring templates.
 *
 * To add a picture: append one `template(...)` call below. Regions are listed
 * back-to-front; each is an independently colourable area. `lines` are extra
 * decorative strokes (whiskers, smiles) and `dots` are small solid marks
 * (pupils, seeds) — neither can be coloured. `sample` colours are only used
 * for previews and the shadow game, never forced onto the child's painting.
 */
export type AtelierCategoryId =
  | 'stories'
  | 'animals'
  | 'houses'
  | 'food'
  | 'vehicles'
  | 'nature'
  | 'things'
  | 'letters'
  | 'shapes'
  | 'free';

export interface AtelierCategory {
  id: AtelierCategoryId;
  german: string;
  icon: string;
  color: string;
}

export const ATELIER_CATEGORIES: readonly AtelierCategory[] = [
  { id: 'stories', german: 'Geschichten', icon: 'book', color: '#9B6DD6' },
  { id: 'animals', german: 'Tiere', icon: 'paw', color: '#E99B45' },
  { id: 'houses', german: 'Häuser', icon: 'home', color: '#5197D5' },
  { id: 'food', german: 'Obst und Gemüse', icon: 'nutrition', color: '#E5484D' },
  { id: 'vehicles', german: 'Fahrzeuge', icon: 'car-sport', color: '#75AB68' },
  { id: 'nature', german: 'Natur', icon: 'flower', color: '#DE8293' },
  { id: 'things', german: 'Dinge', icon: 'umbrella', color: '#3CC3C0' },
  { id: 'letters', german: 'Buchstaben und Zahlen', icon: 'text', color: '#A68BD0' },
  { id: 'shapes', german: 'Formen', icon: 'shapes', color: '#F2994A' },
  { id: 'free', german: 'Freies Malen', icon: 'brush', color: '#4A90E2' },
];

const petals = [0, 60, 120, 180, 240, 300].map((deg, i): RegionSpec => {
  const a = (deg * Math.PI) / 180;
  return [`petal${i + 1}`, circle(200 + 62 * Math.cos(a), 150 + 62 * Math.sin(a), 42), PINK];
});

const sunRays = [0, 45, 90, 135, 180, 225, 270, 315].map((deg, i): RegionSpec => {
  const a = (deg * Math.PI) / 180;
  const b = ((deg - 13) * Math.PI) / 180;
  const c = ((deg + 13) * Math.PI) / 180;
  return [
    `ray${i + 1}`,
    poly(
      200 + 180 * Math.cos(a),
      200 + 180 * Math.sin(a),
      200 + 105 * Math.cos(b),
      200 + 105 * Math.sin(b),
      200 + 105 * Math.cos(c),
      200 + 105 * Math.sin(c),
    ),
    ORANGE,
  ];
});

const ballColors = [RED, YELLOW, BLUE, GREEN, ORANGE, PURPLE];
const ballSlices = ballColors.map(
  (color, i): RegionSpec => [`slice${i + 1}`, sector(200, 200, 150, -90 + i * 60, -30 + i * 60), color],
);

const umbrellaColors = [RED, YELLOW, BLUE, GREEN];
const umbrellaPanels = umbrellaColors.map(
  (color, i): RegionSpec => [`panel${i + 1}`, sector(200, 205, 165, 180 + i * 45, 225 + i * 45), color],
);

/** Simple, bold pictures with few large areas — ideal for the youngest painters. */
const SIMPLE_TEMPLATES: readonly ColoringTemplate[] = [
  // ───────────── Tiere ─────────────
  template(
    'cat',
    'animals',
    'die Katze',
    'pets_02',
    [
      ['tail', thickLine(curvePoints([272, 345], [372, 330], [326, 206]), 28), ORANGE],
      ['body', ellipse(200, 285, 95, 85), ORANGE],
      ['belly', ellipse(200, 305, 50, 55), CREAM],
      ['earL', poly(120, 100, 128, 25, 188, 68), ORANGE],
      ['earR', poly(280, 100, 272, 25, 212, 68), ORANGE],
      ['head', circle(200, 140, 85), ORANGE],
      ['eyeL', ellipse(168, 130, 15, 19), GREEN],
      ['eyeR', ellipse(232, 130, 15, 19), GREEN],
      ['nose', poly(187, 158, 213, 158, 200, 174), PINK],
    ],
    [
      'M200 174Q186 196 170 184',
      'M200 174Q214 196 230 184',
      'M150 164L96 154',
      'M150 176L96 186',
      'M250 164L304 154',
      'M250 176L304 186',
    ],
    [ellipse(168, 132, 5, 10), ellipse(232, 132, 5, 10)],
  ),
  template(
    'fish',
    'animals',
    'der Fisch',
    undefined,
    [
      ['tail', poly(295, 200, 372, 135, 372, 265), RED],
      ['finTop', poly(145, 128, 205, 62, 248, 128), RED],
      ['finBottom', poly(165, 272, 212, 332, 240, 270), RED],
      ['body', ellipse(190, 200, 130, 85), ORANGE],
      ['stripe', 'M190 115Q212 200 190 285L226 282Q248 200 226 118Z', YELLOW],
      ['eye', circle(112, 180, 18), WHITE],
    ],
    ['M68 216Q84 228 96 214'],
    [circle(108, 182, 7)],
  ),
  template(
    'butterfly',
    'animals',
    'der Schmetterling',
    'insects_01',
    [
      ['wingTL', ellipse(122, 140, 82, 72), PINK],
      ['wingTR', ellipse(278, 140, 82, 72), PINK],
      ['wingBL', ellipse(138, 268, 62, 56), PURPLE],
      ['wingBR', ellipse(262, 268, 62, 56), PURPLE],
      ['spotL', circle(118, 140, 30), YELLOW],
      ['spotR', circle(282, 140, 30), YELLOW],
      ['body', ellipse(200, 210, 22, 100), BROWN],
      ['head', circle(200, 100, 28), BROWN],
    ],
    ['M190 76Q174 42 152 38', 'M210 76Q226 42 248 38'],
    [circle(152, 38, 6), circle(248, 38, 6)],
  ),
  template(
    'ladybug',
    'animals',
    'der Marienkäfer',
    'insects_04',
    [
      ['head', circle(200, 108, 58), BLACK],
      ['body', circle(200, 225, 125), RED],
      ['spot1', circle(148, 185, 24), BLACK],
      ['spot2', circle(252, 185, 24), BLACK],
      ['spot3', circle(152, 275, 22), BLACK],
      ['spot4', circle(248, 275, 22), BLACK],
      ['eyeL', circle(178, 88, 12), WHITE],
      ['eyeR', circle(222, 88, 12), WHITE],
    ],
    ['M200 100L200 350', 'M182 56Q170 30 150 26', 'M218 56Q230 30 250 26'],
    [circle(178, 90, 5), circle(222, 90, 5)],
  ),

  // ───────────── Häuser ─────────────
  template(
    'house',
    'houses',
    'das Haus',
    'city_01',
    [
      ['sun', circle(68, 68, 34), YELLOW, 'scenery'],
      ['chimney', rect(268, 72, 38, 80), GREY],
      ['roof', poly(55, 182, 200, 58, 345, 182), RED],
      ['wall', rect(85, 182, 230, 170), YELLOW],
      ['door', rect(172, 248, 58, 104, 10), BROWN],
      ['windowL', rect(106, 208, 52, 52, 6), SKY],
      ['windowR', rect(244, 208, 52, 52, 6), SKY],
    ],
    ['M132 208L132 260', 'M106 234L158 234', 'M270 208L270 260', 'M244 234L296 234'],
    [circle(218, 302, 5)],
  ),
  template(
    'castle',
    'houses',
    'das Schloss',
    'city_18',
    [
      ['towerL', rect(60, 132, 72, 220), GREY],
      ['towerR', rect(268, 132, 72, 220), GREY],
      ['roofL', poly(48, 132, 96, 52, 144, 132), PURPLE],
      ['roofR', poly(256, 132, 304, 52, 352, 132), PURPLE],
      ['merlons', rect(132, 166, 30, 26) + rect(185, 166, 30, 26) + rect(238, 166, 30, 26), GREY],
      ['wall', rect(132, 192, 136, 160), '#D5DAE0'],
      ['gate', 'M168 352L168 290Q168 252 200 252Q232 252 232 290L232 352Z', BROWN],
      ['windowL', rect(83, 190, 26, 44, 13), SKY],
      ['windowR', rect(291, 190, 26, 44, 13), SKY],
      ['flag', poly(200, 96, 200, 132, 246, 114), RED],
    ],
    ['M200 166L200 92'],
  ),

  // ───────────── Obst und Gemüse ─────────────
  template(
    'apple',
    'food',
    'der Apfel',
    'fruit_01',
    [
      ['leaf', 'M206 98Q250 44 304 74Q258 128 206 98Z', GREEN],
      ['stem', thickLine([[200, 122], [194, 66]], 14), BROWN],
      [
        'apple',
        'M200 122C150 86 68 110 68 206C68 292 130 352 200 336C270 352 332 292 332 206C332 110 250 86 200 122Z',
        RED,
      ],
      ['shine', ellipse(122, 195, 16, 32), WHITE],
    ],
  ),
  template(
    'carrot',
    'food',
    'die Karotte',
    'vegetables_01',
    [
      ['leafL', 'M186 122Q118 92 108 30Q172 50 198 116Z', GREEN],
      ['leafM', 'M198 118Q178 52 206 14Q238 56 216 118Z', GREEN],
      ['leafR', 'M214 122Q250 50 304 40Q292 102 226 126Z', GREEN],
      ['carrot', 'M138 126Q200 96 266 126Q252 272 206 378Q150 272 138 126Z', ORANGE],
    ],
    ['M162 182L204 188', 'M240 222L202 230', 'M178 268L214 274'],
  ),
  template(
    'cherry',
    'food',
    'die Kirsche',
    'fruit_08',
    [
      ['leaf', 'M200 70Q250 28 312 54Q262 108 200 70Z', GREEN],
      ['cherryL', circle(132, 272, 64), RED],
      ['cherryR', circle(266, 288, 64), RED],
      ['shineL', ellipse(108, 250, 10, 18), WHITE],
      ['shineR', ellipse(242, 266, 10, 18), WHITE],
    ],
    ['M200 70Q150 130 138 208', 'M200 70Q250 140 262 224'],
  ),
  template(
    'strawberry',
    'food',
    'die Erdbeere',
    'fruit_07',
    [
      [
        'berry',
        'M200 362C120 312 74 222 94 152C110 106 160 96 200 108C240 96 290 106 306 152C326 222 280 312 200 362Z',
        RED,
      ],
      ['crown', star(200, 104, 78, 30, 6, -90), GREEN],
    ],
    [],
    [
      ellipse(150, 190, 5, 8),
      ellipse(200, 178, 5, 8),
      ellipse(250, 190, 5, 8),
      ellipse(172, 242, 5, 8),
      ellipse(228, 242, 5, 8),
      ellipse(200, 296, 5, 8),
    ],
  ),

  // ───────────── Fahrzeuge ─────────────
  template(
    'car',
    'vehicles',
    'das Auto',
    'vehicles_01',
    [
      ['cabin', 'M104 208L130 146Q138 130 158 130L246 130Q264 130 273 146L306 208Z', RED],
      ['body', rect(34, 200, 332, 92, 30), RED],
      ['windowL', 'M134 200L152 154L194 154L194 200Z', SKY],
      ['windowR', 'M210 200L210 154L250 154L276 200Z', SKY],
      ['light', ellipse(350, 236, 12, 17), YELLOW],
      ['wheelL', circle(114, 292, 44), BLACK],
      ['wheelR', circle(286, 292, 44), BLACK],
      ['hubL', circle(114, 292, 19), GREY],
      ['hubR', circle(286, 292, 19), GREY],
    ],
    ['M202 212L202 280'],
  ),
  template(
    'ship',
    'vehicles',
    'das Schiff',
    'vehicles_23',
    [
      ['sun', circle(336, 70, 36), YELLOW, 'scenery'],
      ['sailL', poly(186, 82, 186, 238, 84, 238), WHITE],
      ['sailR', poly(214, 104, 214, 238, 312, 238), YELLOW],
      ['mast', rect(194, 58, 12, 204), BROWN],
      ['flag', poly(206, 58, 252, 72, 206, 90), RED],
      ['hull', poly(66, 262, 334, 262, 292, 340, 108, 340), BROWN],
      [
        'water',
        'M0 322Q50 300 100 322Q150 344 200 322Q250 300 300 322Q350 344 400 322L400 400L0 400Z',
        BLUE,
        'scenery',
      ],
    ],
  ),
  template(
    'rocket',
    'vehicles',
    'die Rakete',
    'space_17',
    [
      ['star1', star(72, 92, 26, 11), YELLOW, 'scenery'],
      ['star2', star(332, 152, 22, 9), YELLOW, 'scenery'],
      ['flame', poly(164, 314, 200, 392, 236, 314), ORANGE],
      ['finL', poly(152, 238, 96, 326, 152, 302), RED],
      ['finR', poly(248, 238, 304, 326, 248, 302), RED],
      ['body', 'M200 28C262 90 256 220 250 316L150 316C144 220 138 90 200 28Z', '#E8ECF1'],
      ['nose', 'M200 28C226 54 240 86 247 122L153 122C160 86 174 54 200 28Z', RED],
      ['window', circle(200, 184, 34), SKY],
    ],
    ['M152 262L248 262'],
  ),

  // ───────────── Natur ─────────────
  template(
    'flower',
    'nature',
    'die Blume',
    'nature_21',
    [
      ['stem', rect(192, 220, 16, 162), GREEN],
      ['leafL', 'M194 322Q138 302 118 250Q176 260 194 310Z', GREEN],
      ['leafR', 'M206 302Q262 282 286 234Q226 240 206 290Z', GREEN],
      ...petals,
      ['center', circle(200, 150, 40), YELLOW],
    ],
  ),
  template(
    'tree',
    'nature',
    'der Baum',
    'forest_22',
    [
      ['grass', 'M0 368Q200 338 400 368L400 400L0 400Z', GREEN, 'scenery'],
      ['trunk', poly(172, 372, 182, 240, 218, 240, 228, 372), BROWN],
      ['crownL', circle(136, 196, 72), GREEN],
      ['crownR', circle(264, 196, 72), GREEN],
      ['crownT', circle(200, 122, 82), '#7BC96F'],
      ['apple1', circle(146, 190, 15), RED],
      ['apple2', circle(250, 208, 15), RED],
      ['apple3', circle(204, 112, 15), RED],
    ],
  ),
  template(
    'rainbow',
    'nature',
    'der Regenbogen',
    'weather_07',
    [
      ['sun', circle(336, 70, 38), YELLOW, 'scenery'],
      ['band1', arcBand(200, 310, 185, 155, 180, 360), RED],
      ['band2', arcBand(200, 310, 155, 125, 180, 360), ORANGE],
      ['band3', arcBand(200, 310, 125, 95, 180, 360), YELLOW],
      ['band4', arcBand(200, 310, 95, 65, 180, 360), GREEN],
      ['band5', arcBand(200, 310, 65, 35, 180, 360), BLUE],
      ['cloudL', cloud(70, 310, 150), WHITE],
      ['cloudR', cloud(330, 310, 150), WHITE],
    ],
  ),
  template(
    'sun',
    'nature',
    'die Sonne',
    'weather_01',
    [...sunRays, ['face', circle(200, 200, 90), YELLOW], ['cheekL', circle(150, 222, 14), PINK], ['cheekR', circle(250, 222, 14), PINK]],
    ['M165 230Q200 268 235 230'],
    [circle(172, 185, 8), circle(228, 185, 8)],
  ),

  // ───────────── Dinge ─────────────
  template(
    'ball',
    'things',
    'der Ball',
    'toys_01',
    [...ballSlices, ['cap', circle(200, 200, 32), WHITE]],
  ),
  template(
    'cup',
    'things',
    'die Tasse',
    'kitchen_03',
    [
      ['saucer', ellipse(195, 342, 152, 24), BLUE],
      ['handle', arcBand(288, 216, 62, 36, -90, 90), TEAL],
      ['cup', 'M95 130L295 130L276 300Q271 326 246 326L144 326Q119 326 114 300Z', TEAL],
      ['band', 'M100 176L290 176L285 216L105 216Z', YELLOW],
      ['heart', heart(195, 268, 24), RED],
    ],
    ['M160 104Q144 84 160 64Q176 44 160 24', 'M228 104Q212 84 228 64Q244 44 228 24'],
  ),
  template(
    'umbrella',
    'things',
    'der Regenschirm',
    undefined,
    [
      ['tip', rect(194, 20, 12, 26, 5), BROWN],
      ['handle', thickLine([[200, 200], [200, 322], ...arcPoints(228, 322, 28, 180, 20, 20)], 13), BROWN],
      ...umbrellaPanels,
    ],
  ),

  // ───────────── Buchstaben und Zahlen ─────────────
  template('letterA', 'letters', 'A', undefined, [
    ['letter', poly(200, 40, 332, 360, 264, 360, 240, 292, 160, 292, 136, 360, 68, 360), RED],
    ['inside', poly(200, 132, 226, 236, 174, 236), YELLOW],
  ]),
  template('letterB', 'letters', 'B', undefined, [
    [
      'letter',
      'M90 40L215 40Q300 40 300 116Q300 176 252 196Q316 216 316 286Q316 360 226 360L90 360Z',
      BLUE,
    ],
    ['insideTop', rect(152, 96, 80, 60, 28), YELLOW],
    ['insideBottom', rect(152, 236, 96, 70, 32), YELLOW],
  ]),
  template('letterH', 'letters', 'H', undefined, [
    [
      'letter',
      poly(80, 40, 146, 40, 146, 166, 254, 166, 254, 40, 320, 40, 320, 360, 254, 360, 254, 232, 146, 232, 146, 360, 80, 360),
      PURPLE,
    ],
  ]),
  template('number1', 'letters', 'eins', undefined, [
    [
      'digit',
      poly(138, 128, 214, 40, 256, 40, 256, 300, 306, 300, 306, 360, 124, 360, 124, 300, 190, 300, 190, 138, 170, 162),
      GREEN,
    ],
  ]),
  template('number2', 'letters', 'zwei', undefined, [
    [
      'digit',
      thickLine([...arcPoints(200, 135, 72, 185, 385, 10), [128, 330], [292, 330]], 52),
      ORANGE,
    ],
  ]),
  template('number3', 'letters', 'drei', undefined, [
    ['top', arcBand(190, 122, 96, 44, 205, 450), PINK],
    ['bottom', arcBand(190, 268, 100, 48, 270, 515), PINK],
  ]),

  // ───────────── Formen ─────────────
  template('shapesMix', 'shapes', 'die Formen', undefined, [
    ['circle', circle(110, 118, 76), RED],
    ['square', rect(216, 46, 144, 144), BLUE],
    ['triangle', poly(104, 222, 192, 362, 16, 362), GREEN],
    ['star', star(288, 292, 82, 36), YELLOW],
  ]),
  template('bigStar', 'shapes', 'der Stern', 'shapes_07', [
    ['star', star(200, 212, 178, 78), YELLOW],
    ['inner', star(200, 212, 92, 42), ORANGE],
    ['dot', circle(200, 212, 22), RED],
  ]),
  template('bigHeart', 'shapes', 'das Herz', 'shapes_08', [
    ['heart', heart(200, 196, 172), RED],
    ['inner', heart(200, 196, 96), PINK],
  ]),

  // ───────────── Freies Malen ─────────────
  template('free', 'free', 'Freies Malen', undefined, []),
];

/** Storybook scenes come first in every category, the simple pictures after them. */
export const COLORING_TEMPLATES: readonly ColoringTemplate[] = [
  ...STORY_SCENES,
  ...FRIEND_SCENES,
  ...SIMPLE_TEMPLATES,
];

const templateMap = new Map(COLORING_TEMPLATES.map((t) => [t.id, t]));

export function getTemplate(id: string | undefined | null): ColoringTemplate | undefined {
  return id ? templateMap.get(id) : undefined;
}

const STORYBOOK_TEMPLATES: readonly ColoringTemplate[] = [...STORY_SCENES, ...FRIEND_SCENES];

/**
 * Templates of one category. "Geschichten" is the storybook shelf: it shows
 * every storybook scene, including those that also live in another category.
 */
export function getTemplatesByCategory(category: AtelierCategoryId): ColoringTemplate[] {
  if (category === 'stories') return [...STORYBOOK_TEMPLATES];
  return COLORING_TEMPLATES.filter((t) => t.category === category);
}

/** A different picture to offer after one is finished — same theme first. */
export function getNextTemplate(
  currentId: string,
  rng: () => number = Math.random,
): ColoringTemplate {
  const current = templateMap.get(currentId);
  const siblings = COLORING_TEMPLATES.filter(
    (t) => t.id !== currentId && t.id !== 'free' && t.category === current?.category,
  );
  const others = COLORING_TEMPLATES.filter((t) => t.id !== currentId && t.id !== 'free');
  const pool = siblings.length > 0 ? siblings : others;
  const raw = rng();
  const safe = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
  return pool[Math.floor(safe * pool.length)];
}

/** Pictures that make sense as "who is hiding?" silhouettes. */
export function getShadowTemplates(): ColoringTemplate[] {
  return SIMPLE_TEMPLATES.filter(
    (t) => t.category !== 'free' && t.category !== 'letters' && t.id !== 'shapesMix',
  );
}

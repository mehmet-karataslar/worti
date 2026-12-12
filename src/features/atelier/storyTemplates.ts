import {
  arcBand,
  circle,
  cloud,
  curvePoints,
  ellipse,
  poly,
  rect,
  rotEllipse,
  star,
  thickLine,
} from './shapes';
import { butterfly, daisy, scene, SKIN, snowflake, WICKER } from './sceneKit';
import {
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
  WHITE,
  YELLOW,
  type ColoringTemplate,
  type RegionSpec,
} from './templateKit';

/** Storybook pages drawn by hand: children, cats, a unicorn, a laughing flower. */

// ───────────── Die lachende Blume ─────────────

const flowerPetals: RegionSpec[] = [];
const flowerCreases: string[] = [];
for (let i = 0; i < 5; i += 1) {
  const deg = -90 + i * 72;
  const a = (deg * Math.PI) / 180;
  flowerPetals.push([
    `petal${i + 1}`,
    rotEllipse(200 + 80 * Math.cos(a), 150 + 80 * Math.sin(a), 50, 36, deg),
    PINK,
  ]);
  flowerCreases.push(
    `M${Math.round(200 + 62 * Math.cos(a))} ${Math.round(150 + 62 * Math.sin(a))}` +
      `L${Math.round(200 + 88 * Math.cos(a))} ${Math.round(150 + 88 * Math.sin(a))}`,
  );
}

const happyFlower = scene('happyFlower', 'nature', 'die Blume', 'nature_21', [
  {
    regions: [
      ['ground', 'M0 372Q200 348 400 372L400 400L0 400Z', GREEN, 'scenery'],
      ['cloud1', cloud(74, 64, 116), WHITE, 'scenery'],
      ['cloud2', cloud(336, 300, 96), WHITE, 'scenery'],
      ['stem', thickLine(curvePoints([203, 205], [240, 290], [204, 364]), 16), GREEN],
      ['leafL', 'M210 332Q160 320 138 276Q190 280 214 320Z', GREEN],
      ['leafR', 'M214 306Q262 292 282 250Q232 256 212 294Z', GREEN],
      ['grass', 'M148 380L162 330L181 358L200 318L219 358L238 330L252 380Z', GREEN],
      ...flowerPetals,
      ['face', circle(200, 150, 56), YELLOW],
      ['cheekL', circle(169, 166, 9), PINK],
      ['cheekR', circle(231, 166, 9), PINK],
    ],
    lines: ['M184 166Q200 184 216 166', ...flowerCreases],
    dots: [ellipse(181, 142, 6, 9), ellipse(219, 142, 6, 9)],
  },
  butterfly('fly', 338, 150, 0.8, 18, BLUE, PURPLE),
]);

// ───────────── Die fröhliche Katze ─────────────

const happyCat = scene('happyCat', 'animals', 'die Katze', 'pets_02', [
  {
    regions: [['hill', 'M0 322Q200 268 400 322L400 400L0 400Z', GREEN, 'scenery']],
    lines: [
      'M108 352L116 330L124 352',
      'M262 358L270 336L278 358',
      'M300 348L308 326L316 348',
      'M70 370L78 348L86 370',
    ],
  },
  butterfly('fly1', 60, 76, 0.95, -18, PINK, PURPLE),
  butterfly('fly2', 340, 68, 0.95, 16, BLUE, TEAL),
  butterfly('fly3', 338, 196, 0.78, 26, YELLOW, ORANGE),
  butterfly('fly4', 58, 190, 0.78, -12, PURPLE, PINK),
  daisy('daisy1', 44, 292, 24, RED, 346),
  daisy('daisy2', 356, 288, 24, BLUE, 344),
  {
    regions: [
      ['tail', thickLine(curvePoints([158, 300], [90, 320], [98, 238]), 22), ORANGE],
      ['legL', ellipse(172, 338, 24, 30), ORANGE],
      ['legR', ellipse(228, 338, 24, 30), ORANGE],
      ['body', ellipse(200, 268, 64, 74), ORANGE],
      ['belly', ellipse(200, 286, 38, 46), CREAM],
      ['armL', rotEllipse(144, 262, 15, 36, 24), ORANGE],
      ['armR', rotEllipse(258, 212, 15, 42, 35), ORANGE],
      ['paw', circle(283, 172, 18), CREAM],
      ['earL', poly(140, 112, 146, 50, 192, 84), ORANGE],
      ['earR', poly(260, 112, 254, 50, 208, 84), ORANGE],
      ['innerL', poly(152, 98, 155, 68, 180, 88), PINK],
      ['innerR', poly(248, 98, 245, 68, 220, 88), PINK],
      ['head', ellipse(200, 140, 74, 62), ORANGE],
      ['cheekL', circle(157, 160, 10), PINK],
      ['cheekR', circle(243, 160, 10), PINK],
      ['mouth', 'M181 163Q200 172 219 163Q216 192 200 192Q184 192 181 163Z', RED],
      ['nose', poly(192, 150, 208, 150, 200, 160), PINK],
    ],
    lines: [
      'M163 136Q175 121 187 136',
      'M213 136Q225 121 237 136',
      'M148 150L102 142',
      'M148 162L102 170',
      'M252 150L298 142',
      'M252 162L298 170',
      'M200 80L200 98',
      'M184 83L188 99',
      'M216 83L212 99',
      'M308 150L324 138',
      'M312 174L332 172',
    ],
  },
]);

// ───────────── Die Katze im Korb ─────────────

const basketCat = scene('basketCat', 'animals', 'die Katze im Korb', 'pets_02', [
  {
    regions: [
      ['cloud1', cloud(84, 46, 116), WHITE, 'scenery'],
      ['cloud2', cloud(318, 52, 104), WHITE, 'scenery'],
      ['ground', 'M0 362Q200 346 400 362L400 400L0 400Z', GREEN, 'scenery'],
    ],
  },
  daisy('float1', 44, 150, 20, PINK),
  daisy('float2', 358, 158, 20, BLUE),
  {
    regions: [
      ['tail', thickLine(curvePoints([118, 300], [50, 298], [70, 222]), 28), ORANGE],
      ['tailTip', circle(70, 216, 17), CREAM],
      ['body', ellipse(200, 262, 70, 50), ORANGE],
      ['earL', poly(112, 118, 116, 34, 180, 78), ORANGE],
      ['earR', poly(288, 118, 284, 34, 220, 78), ORANGE],
      ['innerL', poly(126, 102, 128, 58, 165, 84), PINK],
      ['innerR', poly(274, 102, 272, 58, 235, 84), PINK],
      ['head', ellipse(200, 150, 98, 82), ORANGE],
      ['eyeL', circle(162, 152, 24), WHITE],
      ['eyeR', circle(238, 152, 24), WHITE],
      ['pupilL', circle(164, 154, 15), GREEN],
      ['pupilR', circle(236, 154, 15), GREEN],
      ['cheekL', circle(126, 184, 11), PINK],
      ['cheekR', circle(274, 184, 11), PINK],
      ['nose', poly(191, 180, 209, 180, 200, 191), PINK],
      ['band1', poly(104, 272, 296, 272, 288.4, 306, 111.6, 306), BROWN],
      ['band2', poly(111.6, 306, 288.4, 306, 280.8, 340, 119.2, 340), WICKER],
      ['band3', 'M119.2 340L280.8 340L275 366Q273 376 262 376L138 376Q127 376 125 366Z', BROWN],
      ['rim', rect(92, 250, 216, 26, 13), WICKER],
      ['pawL', ellipse(160, 250, 24, 17), CREAM],
      ['pawR', ellipse(240, 250, 24, 17), CREAM],
      ['yarn', circle(50, 350, 34), RED],
      ['mouseEarL', circle(322, 324, 13), PINK],
      ['mouse', ellipse(342, 352, 36, 24), GREY],
      ['mouseEarR', circle(348, 328, 13), PINK],
    ],
    lines: [
      'M200 191Q190 204 178 196',
      'M200 191Q210 204 222 196',
      'M132 166L84 158',
      'M132 178L84 188',
      'M268 166L316 158',
      'M268 178L316 188',
      'M200 72L200 98',
      'M180 76L185 100',
      'M220 76L215 100',
      'M152 244L152 258',
      'M168 244L168 258',
      'M232 244L232 258',
      'M248 244L248 258',
      'M150 272L152 306',
      'M200 272L200 306',
      'M250 272L248 306',
      'M175 306L176 340',
      'M225 306L224 340',
      'M152 340L154 374',
      'M200 340L200 376',
      'M248 340L246 374',
      'M24 338Q50 322 78 340',
      'M18 356Q50 340 84 358',
      'M28 374Q52 360 74 376',
      'M82 366Q118 396 158 388',
      'M377 352Q398 340 388 312',
      'M56 262L84 270',
      'M54 240L82 240',
    ],
    dots: [circle(166, 156, 8), circle(234, 156, 8), circle(354, 348, 3.5), circle(377, 354, 4)],
  },
]);

// ───────────── Das Kind liest ein Buch ─────────────

let curls = '';
for (let deg = 170; deg <= 370; deg += 25) {
  const a = (deg * Math.PI) / 180;
  curls += circle(200 + 56 * Math.cos(a), 130 + 56 * Math.sin(a), 30);
}

const readingChild = scene('readingChild', 'stories', 'das Kind liest ein Buch', 'family_12', [
  {
    regions: [
      ['bench', rect(64, 306, 272, 66, 12), '#D9B38C'],
      [
        'pants',
        'M132 262Q200 244 268 262L282 332Q246 346 208 334L200 300L192 334Q154 346 118 332Z',
        BLUE,
      ],
      ['shoeL', ellipse(146, 352, 36, 19), RED],
      ['shoeR', ellipse(254, 352, 36, 19), RED],
      ['hair', curls, BROWN],
      ['shirt', 'M126 200Q200 172 274 200L284 280Q200 296 116 280Z', YELLOW],
      ['armL', rotEllipse(124, 244, 17, 44, 18), YELLOW],
      ['armR', rotEllipse(276, 244, 17, 44, -18), YELLOW],
      ['cover', 'M130 214L200 230L270 214L270 298L200 316L130 298Z', RED],
      ['pageL', 'M200 236L140 224L140 290L200 306Z', WHITE],
      ['pageR', 'M200 236L260 224L260 290L200 306Z', WHITE],
      ['handL', circle(138, 290, 15), SKIN],
      ['handR', circle(262, 290, 15), SKIN],
      ['head', circle(200, 132, 60), SKIN],
      [
        'fringe',
        'M142 118Q150 66 200 64Q250 66 258 118Q232 96 206 102L199 118L193 101Q166 98 142 118Z',
        BROWN,
      ],
      ['cheekL', circle(166, 154, 9), PINK],
      ['cheekR', circle(234, 154, 9), PINK],
    ],
    lines: [
      'M191 166Q200 174 209 166',
      'M152 244L188 251',
      'M152 260L188 267',
      'M212 251L248 244',
      'M212 267L248 260',
    ],
    dots: [ellipse(180, 138, 6, 8), ellipse(220, 138, 6, 8)],
  },
]);

// ───────────── Das Einhorn ─────────────

const unicorn = scene('unicorn', 'stories', 'das Einhorn', undefined, [
  {
    regions: [
      ['star1', star(44, 60, 20, 9), YELLOW, 'scenery'],
      ['star2', star(224, 40, 16, 7), YELLOW, 'scenery'],
      ['star3', star(40, 232, 13, 6), YELLOW, 'scenery'],
      ['star4', star(366, 190, 14, 6), YELLOW, 'scenery'],
      ['cloudTop', cloud(342, 60, 104), WHITE, 'scenery'],
      ['band1', arcBand(200, 404, 192, 168, 180, 360), RED, 'scenery'],
      ['band2', arcBand(200, 404, 168, 144, 180, 360), YELLOW, 'scenery'],
      ['band3', arcBand(200, 404, 144, 120, 180, 360), GREEN, 'scenery'],
      ['band4', arcBand(200, 404, 120, 96, 180, 360), BLUE, 'scenery'],
      ['cloudL', cloud(50, 372, 150), WHITE, 'scenery'],
      ['cloudR', cloud(350, 372, 150), WHITE, 'scenery'],
      [
        'tail',
        'M282 214C326 186 374 212 366 262C358 244 344 238 330 246C344 226 326 216 294 238Z',
        PINK,
      ],
      ['hindLegB', thickLine(curvePoints([284, 246], [304, 296], [340, 296]), 22), WHITE],
      ['frontLegB', thickLine(curvePoints([188, 262], [186, 316], [142, 310]), 22), WHITE],
      ['hoofHB', circle(342, 296, 13), PURPLE],
      ['hoofFB', circle(140, 310, 13), PURPLE],
      ['neck', 'M132 184L186 170L210 226L152 240Z', WHITE],
      ['body', rotEllipse(218, 234, 80, 50, -10), WHITE],
      ['hindLegA', thickLine(curvePoints([258, 262], [258, 318], [298, 330]), 24), WHITE],
      ['frontLegA', thickLine(curvePoints([160, 254], [150, 304], [106, 288]), 24), WHITE],
      ['hoofHA', circle(300, 330, 14), PURPLE],
      ['hoofFA', circle(104, 288, 14), PURPLE],
      [
        'wing',
        'M204 224C198 160 240 108 302 94C298 116 290 128 276 136C300 132 316 136 322 146C308 158 292 164 276 166C296 168 306 178 306 188C278 206 236 216 204 224Z',
        SKY,
      ],
      [
        'mane',
        'M150 106C186 98 206 128 196 152C218 158 226 186 210 206C196 190 184 184 172 182C178 160 170 142 150 138Z',
        PURPLE,
      ],
      ['ear', poly(140, 106, 158, 64, 172, 110), WHITE],
      ['horn', poly(102, 110, 92, 34, 134, 100), YELLOW],
      ['head', circle(128, 150, 50), WHITE],
      ['snout', rotEllipse(90, 170, 30, 24, -10), PINK],
      ['forelock', 'M148 100C126 90 104 102 100 124C114 114 136 110 156 110Z', PURPLE],
      ['cheek', circle(146, 174, 9), PINK],
    ],
    lines: [
      'M99 62L112 58',
      'M103 82L122 76',
      'M78 182Q90 192 104 184',
      'M236 204Q262 180 280 150',
      'M228 196Q244 168 260 132',
      'M300 222Q332 214 350 236',
    ],
    dots: [ellipse(122, 148, 6, 9), circle(76, 164, 3)],
  },
]);

// ───────────── Das Kind im Winter ─────────────

const winterKid = scene('winterKid', 'stories', 'das Kind im Winter', 'family_12', [
  {
    regions: [
      ['snow', 'M0 368Q200 348 400 368L400 400L0 400Z', SKY, 'scenery'],
      ['legL', rect(158, 282, 30, 56), PURPLE],
      ['legR', rect(212, 282, 30, 56), PURPLE],
      ['bootL', rect(148, 338, 46, 38, 12), BROWN],
      ['bootR', rect(206, 338, 46, 38, 12), BROWN],
      ['cuffL', rect(144, 330, 54, 15, 7), CREAM],
      ['cuffR', rect(202, 330, 54, 15, 7), CREAM],
      ['armL', rotEllipse(116, 236, 16, 42, 32), RED],
      ['armR', rotEllipse(284, 236, 16, 42, -32), RED],
      ['coat', 'M136 188Q200 168 264 188L290 288Q200 308 110 288Z', RED],
      ['hem', 'M110 288Q200 308 290 288L294 306Q200 328 106 306Z', CREAM],
      ['mittenL', circle(136, 268, 15), BLUE],
      ['mittenR', circle(264, 268, 15), BLUE],
      ['button1', circle(200, 232, 8), YELLOW],
      ['button2', circle(200, 262, 8), YELLOW],
      ['scarfEnd', 'M214 186L246 186L252 248L224 250Z', GREEN],
      ['scarf', rect(146, 168, 108, 28, 14), GREEN],
      ['earL', ellipse(140, 122, 12, 16), SKIN],
      ['earR', ellipse(260, 122, 12, 16), SKIN],
      ['head', circle(200, 116, 60), SKIN],
      ['hat', 'M140 104Q144 40 200 38Q256 40 260 104Q200 84 140 104Z', BLUE],
      ['brim', 'M134 98Q200 76 266 98L266 116Q200 94 134 116Z', CREAM],
      ['pompom', circle(200, 34, 17), YELLOW],
      ['eyeL', circle(178, 130, 11), WHITE],
      ['eyeR', circle(222, 130, 11), WHITE],
      ['cheekL', circle(160, 150, 9), PINK],
      ['cheekR', circle(240, 150, 9), PINK],
    ],
    lines: [
      'M185 154Q200 168 215 154',
      'M228 250L227 262',
      'M238 249L238 261',
      'M247 248L249 260',
      'M168 284L168 334',
      'M178 284L178 334',
      'M222 284L222 334',
      'M232 284L232 334',
      ...snowflake(54, 92, 13),
      ...snowflake(346, 108, 13),
      ...snowflake(336, 232, 10),
      ...snowflake(62, 226, 10),
    ],
    dots: [circle(179, 132, 5), circle(221, 132, 5), circle(200, 144, 3)],
  },
]);

export const STORY_SCENES: readonly ColoringTemplate[] = [
  readingChild,
  unicorn,
  winterKid,
  happyCat,
  basketCat,
  happyFlower,
];

import {
  circle,
  cloud,
  ellipse,
  heart,
  poly,
  rect,
  rotEllipse,
  sector,
  star,
  thickLine,
} from './shapes';
import { balloon, butterfly, critter, daisy, scene, smile, snowflake, type Part } from './sceneKit';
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

/**
 * Storybook pages built from the scene kit: round animal friends and little
 * worlds around them (a garden, the sea, a train ride, a birthday table).
 */

const ground = (y: number, color = GREEN): Part => ({
  regions: [['ground', `M0 ${y}Q200 ${y - 20} 400 ${y}L400 400L0 400Z`, color, 'scenery']],
});

const sun = (cx: number, cy: number, r: number): Part => {
  const lines: string[] = [];
  for (let deg = 0; deg < 360; deg += 45) {
    const a = (deg * Math.PI) / 180;
    lines.push(
      `M${Math.round(cx + (r + 8) * Math.cos(a))} ${Math.round(cy + (r + 8) * Math.sin(a))}` +
        `L${Math.round(cx + (r + 22) * Math.cos(a))} ${Math.round(cy + (r + 22) * Math.sin(a))}`,
    );
  }
  return {
    regions: [['sun', circle(cx, cy, r), YELLOW, 'scenery']],
    lines: [...lines, ...(smile(cx, cy, r / 34).lines ?? [])],
    dots: smile(cx, cy, r / 34).dots,
  };
};

const grassTufts = (...xs: number[]): Part => ({
  regions: [],
  lines: xs.flatMap((x) => [`M${x} 372L${x + 7} 352L${x + 14} 372`]),
});

// ───────────── Der Teddybär mit Luftballons ─────────────

const bearBalloons = scene('bearBalloons', 'things', 'der Teddybär', 'toys_02', [
  ground(354),
  { regions: [['cloud', cloud(74, 58, 112), WHITE, 'scenery']] },
  balloon('balloonRed', 300, 70, 34, RED),
  balloon('balloonYellow', 350, 128, 29, YELLOW),
  balloon('balloonBlue', 252, 122, 29, BLUE),
  { regions: [], lines: ['M300 112Q292 170 252 224', 'M350 164Q318 206 252 224', 'M252 158Q262 190 252 224'] },
  daisy('daisyL', 52, 300, 22, PINK, 352),
  daisy('daisyR', 344, 306, 22, PURPLE, 354),
  butterfly('fly', 56, 176, 0.72, -15, YELLOW, ORANGE),
  critter('bear', 170, 196, 1, { kind: 'bear', fur: BROWN, wave: true }),
  {
    regions: [
      ['bowL', poly(170, 252, 142, 238, 142, 266), RED],
      ['bowR', poly(170, 252, 198, 238, 198, 266), RED],
      ['bowKnot', circle(170, 252, 8), YELLOW],
    ],
  },
  grassTufts(96, 250, 300),
]);

// ───────────── Der Hase und die Karotte ─────────────

const bunnyCarrot = scene('bunnyCarrot', 'animals', 'der Hase', 'forest_04', [
  ground(352),
  sun(346, 60, 32),
  { regions: [['cloud', cloud(232, 50, 100), WHITE, 'scenery']] },
  {
    regions: [
      ['mushStem', rect(46, 316, 24, 34, 8), CREAM],
      ['mushCap', 'M22 322Q58 262 94 322Z', RED],
      ['mushSpot1', circle(46, 306, 6), WHITE],
      ['mushSpot2', circle(66, 296, 6), WHITE],
      ['leaf1', 'M300 234Q274 190 258 198Q268 224 292 238Z', GREEN],
      ['leaf2', 'M300 234Q294 178 304 174Q320 200 308 236Z', GREEN],
      ['leaf3', 'M306 234Q330 194 346 204Q332 228 312 240Z', GREEN],
      ['carrot', 'M262 240Q300 222 338 240L308 346Q300 358 292 346Z', ORANGE],
    ],
    lines: ['M284 296L306 300', 'M290 320L306 322', ...(smile(300, 262, 0.75).lines ?? [])],
    dots: smile(300, 262, 0.75).dots,
  },
  critter('bunny', 150, 204, 0.95, { kind: 'bunny', fur: GREY }),
  butterfly('fly', 56, 150, 0.7, -14, PINK, PURPLE),
  grassTufts(96, 216, 350),
]);

// ───────────── Der Hund und sein Ball ─────────────

const dogBall = scene('dogBall', 'animals', 'der Hund', 'pets_01', [
  ground(352),
  { regions: [['cloud', cloud(84, 56, 112), WHITE, 'scenery']] },
  {
    regions: [
      ['hutWall', rect(270, 226, 112, 122, 6), RED, 'scenery'],
      ['hutRoof', poly(254, 232, 326, 158, 398, 232), BLUE, 'scenery'],
      ['hutDoor', 'M298 348L298 296Q326 258 354 296L354 348Z', BROWN, 'scenery'],
      ['hutSign', rect(304, 204, 44, 18, 8), YELLOW, 'scenery'],
    ],
  },
  butterfly('fly', 208, 96, 0.72, 12, PINK, PURPLE),
  critter('dog', 140, 198, 1, { kind: 'dog', fur: ORANGE }),
  {
    regions: [
      ['collar', rect(104, 246, 72, 13, 6), RED],
      ['tag', circle(140, 264, 8), YELLOW],
      ['ball', circle(232, 330, 26), BLUE],
      ['ballStar', star(232, 330, 14, 6), YELLOW],
      [
        'bone',
        'M40 332C32 320 18 328 26 338C18 348 32 356 40 344L76 344C84 356 98 348 90 338C98 328 84 320 76 332Z',
        WHITE,
      ],
    ],
  },
  grassTufts(4, 196, 372),
]);

// ───────────── Der Fisch im Meer ─────────────

const fishSea = scene('fishSea', 'animals', 'der Fisch im Meer', undefined, [
  {
    regions: [
      ['sand', 'M0 350Q100 332 200 350Q300 368 400 348L400 400L0 400Z', CREAM, 'scenery'],
      ['weedL', 'M30 358C10 322 46 300 26 262C18 240 34 226 40 212C54 240 36 262 52 296C62 322 54 344 50 358Z', GREEN, 'scenery'],
      ['weedR', 'M372 356C392 322 356 302 376 268C384 250 370 238 364 226C350 250 366 270 352 300C342 324 350 344 354 356Z', GREEN, 'scenery'],
      ['bubble1', circle(60, 58, 15), SKY, 'scenery'],
      ['bubble2', circle(94, 96, 10), SKY, 'scenery'],
      ['bubble3', circle(250, 50, 12), SKY, 'scenery'],
      ['bubble4', circle(226, 84, 8), SKY, 'scenery'],
      ['starfish', star(112, 364, 27, 12), PINK, 'scenery'],
      ['shell', sector(292, 378, 28, 180, 360), PURPLE, 'scenery'],
      ['tail', 'M276 192L352 136Q336 192 352 248Z', YELLOW],
      ['finTop', 'M146 134Q190 82 240 138Z', YELLOW],
      ['finBottom', 'M168 250Q196 290 224 250Z', YELLOW],
      ['body', ellipse(190, 192, 98, 66), ORANGE],
      ['stripe', 'M200 127Q222 192 200 257Q232 252 244 244Q262 192 244 140Q226 130 200 127Z', WHITE],
      ['finSide', 'M176 206Q204 198 212 230Q186 238 176 206Z', YELLOW],
      ['eye', circle(138, 172, 19), WHITE],
      ['cheek', circle(150, 212, 9), PINK],
      ['smallBody', ellipse(322, 86, 34, 22), BLUE],
      ['smallTail', poly(352, 86, 380, 66, 380, 106), TEAL],
      ['tinyBody', ellipse(126, 300, 30, 19), PINK],
      ['tinyTail', poly(100, 300, 74, 284, 74, 316), PURPLE],
    ],
    lines: [
      'M100 204Q114 220 132 210',
      'M292 378L270 362',
      'M292 378L292 352',
      'M292 378L314 362',
      'M308 192L340 170',
      'M308 196L340 214',
      'M310 78Q318 86 310 94',
    ],
    dots: [circle(134, 174, 8), circle(306, 82, 4), circle(138, 296, 4)],
  },
]);

// ───────────── Das Haus im Garten ─────────────

const pickets: RegionSpec[] = [8, 34, 60, 86].map((x, i) => [
  `picket${i + 1}`,
  poly(x, 302, x + 9, 286, x + 18, 302, x + 18, 344, x, 344),
  WHITE,
  'scenery',
]);

const cottage = scene('cottage', 'houses', 'das Haus im Garten', 'city_01', [
  ground(334),
  sun(50, 56, 28),
  {
    regions: [
      ['cloud', cloud(150, 44, 100), WHITE, 'scenery'],
      ['path', 'M172 400L190 320L232 320L254 400Z', CREAM, 'scenery'],
      ['trunk', rect(336, 236, 22, 100, 4), BROWN, 'scenery'],
      ['crown', circle(347, 198, 48), GREEN, 'scenery'],
      ['apple1', circle(328, 186, 8), RED, 'scenery'],
      ['apple2', circle(364, 212, 8), RED, 'scenery'],
      ['smoke1', circle(272, 72, 12), GREY, 'scenery'],
      ['smoke2', circle(288, 44, 16), GREY, 'scenery'],
      ...pickets,
      ['chimney', rect(258, 96, 28, 56, 4), BROWN],
      ['wall', rect(110, 182, 200, 140, 4), YELLOW],
      ['roof', poly(88, 188, 210, 84, 332, 188), RED],
      ['attic', circle(210, 148, 18), SKY],
      ['door', 'M186 322L186 258Q210 228 234 258L234 322Z', BROWN],
      ['windowL', rect(126, 208, 46, 46, 6), SKY],
      ['windowR', rect(248, 208, 46, 46, 6), SKY],
    ],
    lines: [
      'M149 208L149 254',
      'M126 231L172 231',
      'M271 208L271 254',
      'M248 231L294 231',
      'M192 148L228 148',
      'M210 130L210 166',
      'M8 318L104 318',
      'M148 152Q160 164 172 152',
      'M248 152Q260 164 272 152',
    ],
    dots: [circle(226, 292, 4)],
  },
  daisy('daisyL', 136, 352, 15, PINK, 388),
  daisy('daisyR', 292, 354, 15, PURPLE, 390),
  butterfly('fly', 56, 196, 0.66, -12, BLUE, TEAL),
]);

// ───────────── Die Zugfahrt ─────────────

const trainRide = scene('trainRide', 'vehicles', 'der Zug', 'vehicles_04', [
  {
    regions: [
      ['hills', 'M0 300Q110 226 220 300Q310 246 400 296L400 344L0 344Z', GREEN, 'scenery'],
      ['earth', 'M0 344L400 344L400 400L0 400Z', CREAM, 'scenery'],
      ['cloud', cloud(292, 96, 104), WHITE, 'scenery'],
      ['puff1', circle(84, 160, 14), WHITE, 'scenery'],
      ['puff2', circle(106, 128, 18), WHITE, 'scenery'],
      ['puff3', circle(138, 94, 23), WHITE, 'scenery'],
    ],
    lines: ['M0 348L400 348', 'M30 348L24 366', 'M110 348L104 366', 'M190 348L184 366', 'M270 348L264 366', 'M350 348L344 366'],
  },
  sun(352, 44, 26),
  {
    regions: [
      ['bearHead', circle(292, 206, 24), BROWN],
      ['bearEarL', circle(274, 186, 9), BROWN],
      ['bearEarR', circle(310, 186, 9), BROWN],
      ['bunnyEarL', rotEllipse(338, 166, 8, 22, -8), GREY],
      ['bunnyEarR', rotEllipse(356, 166, 8, 22, 8), GREY],
      ['bunnyHead', circle(347, 206, 24), GREY],
      ['wagon', rect(256, 234, 126, 76, 10), GREEN],
      ['wagonRim', rect(250, 224, 138, 16, 8), YELLOW],
      ['wagonStar', star(319, 274, 20, 9), YELLOW],
      ['chimney', 'M62 238L66 198L96 198L100 238Z', PURPLE],
      ['chimneyTop', rect(56, 186, 50, 16, 7), YELLOW],
      ['boiler', rect(38, 238, 124, 70, 18), RED],
      ['cab', rect(150, 196, 82, 112, 10), BLUE],
      ['cabRoof', rect(140, 184, 102, 18, 8), YELLOW],
      ['cabWindow', rect(166, 214, 50, 46, 8), SKY],
      ['lamp', circle(48, 256, 11), YELLOW],
      ['bumper', rect(22, 290, 24, 22, 6), YELLOW],
      ['wheel1', circle(80, 320, 25), BROWN],
      ['wheel2', circle(138, 320, 25), BROWN],
      ['wheel3', circle(200, 322, 22), BROWN],
      ['wheel4', circle(288, 324, 20), BROWN],
      ['wheel5', circle(350, 324, 20), BROWN],
      ['hub1', circle(80, 320, 9), YELLOW],
      ['hub2', circle(138, 320, 9), YELLOW],
      ['hub3', circle(200, 322, 8), YELLOW],
      ['hub4', circle(288, 324, 8), YELLOW],
      ['hub5', circle(350, 324, 8), YELLOW],
    ],
    lines: [
      'M232 292L256 292',
      'M70 262L150 262',
      ...(smile(292, 206, 0.62).lines ?? []),
      ...(smile(347, 206, 0.62).lines ?? []),
    ],
    dots: [...(smile(292, 206, 0.62).dots ?? []), ...(smile(347, 206, 0.62).dots ?? [])],
  },
]);

// ───────────── Die Obst-Freunde ─────────────

const flagY = (x: number) => 40 + 80 * (x / 400) * (1 - x / 400);
const flagColors = [RED, YELLOW, GREEN, BLUE, PURPLE, ORANGE];
const flags: RegionSpec[] = flagColors.map((color, i) => {
  const x0 = 22 + i * 62;
  const x1 = x0 + 44;
  const mid = (x0 + x1) / 2;
  return [`flag${i + 1}`, poly(x0, flagY(x0), x1, flagY(x1), mid, flagY(mid) + 46), color, 'scenery'];
});

const fruitFriends = scene('fruitFriends', 'food', 'das Obst', undefined, [
  {
    regions: [['cloth', 'M0 322L400 322L400 400L0 400Z', PINK, 'scenery'], ...flags],
    lines: ['M0 40Q200 80 400 40', 'M0 348L400 348', 'M0 374L400 374'],
  },
  {
    regions: [
      ['appleStem', thickLine([[96, 196], [102, 162]], 9), BROWN],
      ['appleLeaf', 'M102 174Q126 148 148 162Q128 184 102 174Z', GREEN],
      [
        'apple',
        'M96 196C60 166 26 200 34 248C40 294 74 316 96 304C118 316 152 294 158 248C166 200 132 166 96 196Z',
        RED,
      ],
      ['appleCheekL', circle(62, 266, 9), PINK],
      ['appleCheekR', circle(130, 266, 9), PINK],
      ['pearStem', thickLine([[204, 124], [210, 94]], 9), BROWN],
      ['pearLeaf', 'M208 106Q232 82 252 96Q232 116 208 106Z', GREEN],
      [
        'pear',
        'M204 120C180 120 172 150 172 178C150 202 138 238 148 272C158 310 250 310 260 272C270 238 258 202 236 178C236 150 228 120 204 120Z',
        YELLOW,
      ],
      ['pearCheekL', circle(172, 262, 9), PINK],
      ['pearCheekR', circle(236, 262, 9), PINK],
      [
        'berry',
        'M312 318C270 294 248 240 262 208C276 184 348 184 362 208C376 240 354 294 312 318Z',
        RED,
      ],
      ['berryTop', 'M268 202L290 178L302 196L312 170L322 196L334 178L356 202Q312 220 268 202Z', GREEN],
      ['berryCheekL', circle(282, 262, 9), PINK],
      ['berryCheekR', circle(342, 262, 9), PINK],
    ],
    lines: [
      ...(smile(96, 246, 1).lines ?? []),
      ...(smile(204, 242, 1).lines ?? []),
      ...(smile(312, 244, 1).lines ?? []),
    ],
    dots: [
      ...(smile(96, 246, 1).dots ?? []),
      ...(smile(204, 242, 1).dots ?? []),
      ...(smile(312, 244, 1).dots ?? []),
      ellipse(286, 228, 3, 4.5),
      ellipse(338, 228, 3, 4.5),
      ellipse(300, 290, 3, 4.5),
      ellipse(324, 290, 3, 4.5),
    ],
  },
]);

// ───────────── Der Geburtstagskuchen ─────────────

const candles: RegionSpec[] = [];
[160, 200, 240].forEach((x, i) => {
  candles.push([`candle${i + 1}`, rect(x - 8, 126, 16, 54, 5), [BLUE, GREEN, PURPLE][i]]);
  candles.push([`flame${i + 1}`, `M${x} 92Q${x + 14} 112 ${x} 128Q${x - 14} 112 ${x} 92Z`, ORANGE]);
});

const birthdayCake = scene('birthdayCake', 'things', 'der Kuchen', 'food_13', [
  { regions: [['table', 'M0 342L400 342L400 400L0 400Z', CREAM, 'scenery']] },
  balloon('balloonL', 48, 108, 32, RED),
  balloon('balloonR', 352, 100, 32, BLUE),
  {
    regions: [
      ['giftL', rect(12, 288, 58, 54, 6), GREEN, 'scenery'],
      ['ribbonL', rect(34, 288, 14, 54), YELLOW, 'scenery'],
      ['giftR', rect(330, 294, 58, 48, 6), PURPLE, 'scenery'],
      ['ribbonR', rect(352, 294, 14, 48), YELLOW, 'scenery'],
      ['plate', ellipse(200, 340, 146, 17), WHITE],
      ['layerBottom', rect(84, 252, 232, 86, 14), PINK],
      [
        'icingBottom',
        'M84 264Q84 252 98 252L302 252Q316 252 316 264L316 278Q302 298 287 278Q272 298 258 278Q243 298 229 278Q214 298 200 278Q185 298 171 278Q156 298 142 278Q127 298 113 278Q98 296 84 278Z',
        WHITE,
      ],
      ['layerTop', rect(122, 178, 156, 76, 14), YELLOW],
      [
        'icingTop',
        'M122 190Q122 178 136 178L264 178Q278 178 278 190L278 202Q265 222 252 202Q239 222 226 202Q213 222 200 202Q187 222 174 202Q161 222 148 202Q135 220 122 202Z',
        BROWN,
      ],
      ...candles,
      ['heart', heart(200, 314, 11), RED],
      ['starL', star(138, 316, 12, 5), YELLOW],
      ['starR', star(262, 316, 12, 5), YELLOW],
      ['dotL', circle(160, 236, 8), RED],
      ['dotM', circle(200, 236, 8), GREEN],
      ['dotR', circle(240, 236, 8), BLUE],
    ],
    lines: ['M48 148Q60 220 44 288', 'M352 140Q340 220 358 294'],
  },
]);

// ───────────── Der Schneemann ─────────────

const snowman = scene('snowman', 'nature', 'der Schneemann', undefined, [
  {
    regions: [
      ['snow', 'M0 342Q200 318 400 342L400 400L0 400Z', SKY, 'scenery'],
      ['bush', cloud(58, 338, 112), WHITE, 'scenery'],
      ['treeTrunk', rect(330, 322, 20, 26), BROWN, 'scenery'],
      ['treeLow', poly(340, 250, 288, 330, 392, 330), GREEN, 'scenery'],
      ['treeMid', poly(340, 198, 298, 272, 382, 272), GREEN, 'scenery'],
      ['treeTop', poly(340, 152, 306, 216, 374, 216), GREEN, 'scenery'],
      ['treeStar', star(340, 148, 15, 6), YELLOW, 'scenery'],
      ['bellyLow', circle(190, 292, 66), WHITE],
      ['bellyMid', circle(190, 198, 48), WHITE],
      ['scarfEnd', 'M212 164L238 164L242 210L218 212Z', RED],
      ['head', circle(190, 124, 38), WHITE],
      ['scarf', rect(148, 152, 84, 18, 9), RED],
      ['hatTop', rect(164, 42, 52, 50, 6), BLUE],
      ['hatBand', rect(164, 72, 52, 13), YELLOW],
      ['hatBrim', rect(148, 84, 84, 13, 6), BLUE],
      ['nose', poly(190, 118, 190, 132, 228, 128), ORANGE],
      ['button1', circle(190, 186, 7), PURPLE],
      ['button2', circle(190, 210, 7), PURPLE],
      ['cheekL', circle(166, 134, 7), PINK],
    ],
    lines: [
      'M146 192L96 162',
      'M96 162L84 146',
      'M96 162L80 166',
      'M234 192L282 164',
      'M282 164L294 148',
      'M282 164L298 168',
      ...snowflake(46, 70, 13),
      ...snowflake(116, 44, 10),
      ...snowflake(272, 60, 12),
      ...snowflake(354, 96, 10),
      ...snowflake(58, 220, 10),
      ...snowflake(268, 250, 9),
    ],
    dots: [
      circle(176, 112, 5),
      circle(204, 112, 5),
      circle(172, 140, 2.6),
      circle(180, 146, 2.6),
      circle(190, 148, 2.6),
      circle(200, 146, 2.6),
    ],
  },
]);

export const FRIEND_SCENES: readonly ColoringTemplate[] = [
  bearBalloons,
  bunnyCarrot,
  dogBall,
  fishSea,
  cottage,
  trainRide,
  fruitFriends,
  birthdayCake,
  snowman,
];

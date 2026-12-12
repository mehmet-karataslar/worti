import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export type CharacterMood = 'idle' | 'happy' | 'celebrate' | 'listening' | 'encourage';
export type CharacterGesture = 'wave' | 'open' | 'cheer';

interface HivdaCharacterProps {
  /** `full` shows the whole figure, `bust` only head and shoulders (for small spots). */
  variant?: 'full' | 'bust';
  /** Height in px for `full`, width in px for `bust`. */
  size: number;
  mood?: CharacterMood;
  /**
   * A gesture she keeps up for as long as it is set: `wave` (hello), `open`
   * (both arms wide, "I missed you") or `cheer` (both arms up).
   */
  gesture?: CharacterGesture;
  /** Change this number to make her wave hello once more (e.g. on a tap). */
  waveSignal?: number;
}

/* The figure is drawn in a 200 x 290 box; every layer below uses these units. */
const FULL_W = 200;
const FULL_H = 290;
const BUST = { x: 4, y: 0, w: 192, h: 176 };
const SHOULDER = { x: 142, y: 134 };
const LEFT_SHOULDER = { x: 58, y: 134 };
const ARM_REACH = 80;
const HEAD = { x: 36, y: 0, w: 128, h: 132 };
const EYE = { w: 18, h: 22, y: 69, leftX: 72, rightX: 110 };

const C = {
  skin: '#F7D7C4',
  skinShade: '#E9B9A2',
  hair: '#3A2A24',
  hairLight: '#5A433B',
  tie: '#F0408C',
  sweat: '#F2A6B8',
  sweatDark: '#E48DA5',
  bow: '#A0507A',
  bowDark: '#7E3A5E',
  bear: '#B8996E',
  bearDark: '#5B4632',
  bearLight: '#EBDCC4',
  heart: '#8C2F58',
  leggings: '#F4B0C0',
  sock: '#F8C4D0',
  sockPrint: '#C58BBE',
  eye: '#3B2620',
  cheek: '#F29C9C',
  mouth: '#C0595A',
  mouthOpen: '#A8424A',
  tongue: '#F29A9A',
};

function heart(cx: number, cy: number, k: number): string {
  return (
    `M ${cx} ${cy + 0.9 * k} ` +
    `C ${cx - 1.6 * k} ${cy - 0.3 * k}, ${cx - 0.8 * k} ${cy - 1.3 * k}, ${cx} ${cy - 0.4 * k} ` +
    `C ${cx + 0.8 * k} ${cy - 1.3 * k}, ${cx + 1.6 * k} ${cy - 0.3 * k}, ${cx} ${cy + 0.9 * k} Z`
  );
}

function BodyArt() {
  return (
    <>
      {/* Soft shadow on the floor */}
      <Ellipse cx={100} cy={280} rx={46} ry={6} fill="#000000" opacity={0.08} />

      {/* Leggings and socks */}
      <Rect x={70} y={188} width={27} height={82} rx={11} fill={C.leggings} />
      <Rect x={103} y={188} width={27} height={82} rx={11} fill={C.leggings} />
      <Ellipse cx={80} cy={272} rx={17} ry={10} fill={C.sock} />
      <Ellipse cx={120} cy={272} rx={17} ry={10} fill={C.sock} />
      <Circle cx={78} cy={271} r={4.2} fill={C.sockPrint} />
      <Circle cx={122} cy={271} r={4.2} fill={C.sockPrint} />
      {/* Little flower print on the leggings */}
      <Circle cx={119} cy={213} r={2.6} fill="#E0709A" />
      <Circle cx={124} cy={216} r={2.6} fill="#E0709A" />
      <Circle cx={118} cy={219} r={2.6} fill="#E0709A" />
      <Circle cx={121} cy={216} r={1.8} fill="#FBE7A1" />

      {/* Neck */}
      <Rect x={91} y={104} width={18} height={18} rx={6} fill={C.skinShade} />

      {/* Sweatshirt */}
      <Path
        d="M 58 132 Q 58 118 76 116 L 124 116 Q 142 118 142 132 L 146 196 Q 146 205 138 205 L 62 205 Q 54 205 54 196 Z"
        fill={C.sweat}
      />
      <Rect x={56} y={195} width={88} height={11} rx={5.5} fill={C.sweatDark} />
      <Path d="M 84 116 Q 100 131 116 116 Z" fill={C.skin} />
      <Path d="M 82 117 Q 100 133 118 117" stroke={C.sweatDark} strokeWidth={6} strokeLinecap="round" fill="none" />

      {/* Hearts on the left */}
      <Path d={heart(72, 134, 3.4)} fill={C.heart} />
      <Path d={heart(80, 141, 2.4)} fill={C.heart} />
      <Path d={heart(70, 146, 2.6)} fill={C.heart} />
      <Path d={heart(77, 152, 2)} fill={C.heart} />

      {/* Bow in the middle */}
      <Path d="M 100 160 C 90 147, 77 149, 79 160 C 77 171, 90 172, 100 163 Z" fill={C.bow} />
      <Path d="M 100 160 C 110 147, 123 149, 121 160 C 123 171, 110 172, 100 163 Z" fill={C.bow} />
      <Path d="M 99 165 Q 94 177 90 190 L 97 185 Q 99 175 101 167 Z" fill={C.bowDark} />
      <Path d="M 101 165 Q 106 177 110 190 L 103 185 Q 101 175 99 167 Z" fill={C.bowDark} />
      <Rect x={95.5} y={155.5} width={9} height={11} rx={3.5} fill={C.bowDark} />

      {/* Bear face on the right */}
      <Circle cx={116} cy={131} r={4.6} fill={C.bear} />
      <Circle cx={132} cy={131} r={4.6} fill={C.bear} />
      <Circle cx={116} cy={131} r={2.2} fill="#F6D9CF" />
      <Circle cx={132} cy={131} r={2.2} fill="#F6D9CF" />
      <Circle cx={124} cy={140} r={10.5} fill={C.bear} />
      <Circle cx={120} cy={133.5} r={1.3} fill={C.bearDark} />
      <Circle cx={124.5} cy={132.2} r={1.3} fill={C.bearDark} />
      <Circle cx={128.5} cy={134} r={1.3} fill={C.bearDark} />
      <Ellipse cx={124} cy={144} rx={4.6} ry={3.4} fill={C.bearLight} />
      <Circle cx={124} cy={142.6} r={1.2} fill={C.bearDark} />
      <Path d="M 118.5 139 q 1.6 -1.8 3.2 0" stroke={C.bearDark} strokeWidth={1.1} strokeLinecap="round" fill="none" />
      <Path d="M 126.3 139 q 1.6 -1.8 3.2 0" stroke={C.bearDark} strokeWidth={1.1} strokeLinecap="round" fill="none" />
      <Circle cx={117.5} cy={143} r={1.7} fill="#F2A0B0" />
      <Circle cx={130.5} cy={143} r={1.7} fill="#F2A0B0" />
      <Path d={heart(121, 123, 1.7)} fill="#D2506E" />
    </>
  );
}

/** One arm, drawn hanging down from the shoulder at (0, 0); the left one is this mirrored. */
function ArmArt() {
  return (
    <>
      <Circle cx={3} cy={72} r={3.7} fill={C.skin} />
      <Circle cx={8} cy={74.5} r={3.8} fill={C.skin} />
      <Circle cx={13.2} cy={74} r={3.7} fill={C.skin} />
      <Circle cx={17.5} cy={70.8} r={3.5} fill={C.skin} />
      <Circle cx={-1.6} cy={65} r={3.8} fill={C.skin} />
      <Circle cx={9.5} cy={64} r={10.5} fill={C.skin} />
      <Line x1={0} y1={2} x2={8} y2={49} stroke={C.sweat} strokeWidth={24} strokeLinecap="round" />
      <Line x1={7.8} y1={46} x2={9.2} y2={55} stroke={C.sweatDark} strokeWidth={23} strokeLinecap="butt" />
      <Path d={heart(3, 33, 2.1)} fill={C.heart} />
      <Path d={heart(10, 38, 1.6)} fill={C.heart} />
    </>
  );
}

function HeadArt({ smiling }: { smiling: boolean }) {
  return (
    <>
      {/* Hair gathered up on top, held by a pink tie */}
      <Ellipse cx={100} cy={18} rx={15.5} ry={14.5} fill={C.hair} />
      <Path d="M 90 8 q -5 -4 -9 -1" stroke={C.hair} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M 110 8 q 5 -4 9 -1" stroke={C.hair} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M 100 5 q 1 -3 4 -3" stroke={C.hair} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Path d="M 93 14 q 6 -5 13 0" stroke={C.hairLight} strokeWidth={1.5} strokeLinecap="round" fill="none" />
      <Ellipse cx={100} cy={72} rx={47} ry={46} fill={C.hair} />
      <Ellipse cx={100} cy={33} rx={9.5} ry={4.8} fill={C.tie} />

      {/* Ears and face */}
      <Circle cx={57} cy={85} r={7.5} fill={C.skin} />
      <Circle cx={143} cy={85} r={7.5} fill={C.skin} />
      <Circle cx={57.5} cy={85.5} r={3.4} fill={C.skinShade} />
      <Circle cx={142.5} cy={85.5} r={3.4} fill={C.skinShade} />
      <Ellipse cx={100} cy={80} rx={42} ry={43} fill={C.skin} />

      {/* Strands pulled back and the loose baby hair at the temples */}
      <Path d="M 77 43 Q 89 31 97 33" stroke={C.hairLight} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Path d="M 123 43 Q 111 31 103 33" stroke={C.hairLight} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Path d="M 64 60 q -7 9 -3 20" stroke={C.hair} strokeWidth={2.3} strokeLinecap="round" fill="none" />
      <Path d="M 136 60 q 7 9 3 20" stroke={C.hair} strokeWidth={2.3} strokeLinecap="round" fill="none" />
      <Path d="M 57 93 q -5 5 -1 11" stroke={C.hair} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M 143 93 q 5 5 1 11" stroke={C.hair} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M 70 49 q -8 2 -10 10" stroke={C.hair} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M 130 49 q 8 2 10 10" stroke={C.hair} strokeWidth={2} strokeLinecap="round" fill="none" />

      {/* Brows, nose, cheeks */}
      <Path d="M 72 66.5 Q 80 61.5 89 65" stroke={C.hair} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M 111 65 Q 120 61.5 128 66.5" stroke={C.hair} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M 97.5 93 Q 100 96.5 102.5 93" stroke="#D49C84" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Ellipse cx={70} cy={97} rx={7.5} ry={4.6} fill={C.cheek} opacity={0.5} />
      <Ellipse cx={130} cy={97} rx={7.5} ry={4.6} fill={C.cheek} opacity={0.5} />

      {/* Mouth */}
      {smiling ? (
        <>
          <Path d="M 89 102.5 Q 100 117 111 102.5 Z" fill={C.mouthOpen} />
          <Ellipse cx={100} cy={109.5} rx={5} ry={2.8} fill={C.tongue} />
        </>
      ) : (
        <Path d="M 90 104 Q 100 111 110 104" stroke={C.mouth} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      )}
    </>
  );
}

/** One eye in an 18 x 22 box; squashed vertically to blink. */
function EyeArt() {
  return (
    <>
      <Ellipse cx={9} cy={11} rx={6.6} ry={8.2} fill={C.eye} />
      <Circle cx={11.2} cy={7.6} r={2.4} fill="#FFFFFF" />
      <Circle cx={6.8} cy={14.2} r={1.1} fill="#FFFFFF" opacity={0.85} />
    </>
  );
}

/**
 * The child's own cartoon figure: she waves hello, blinks, tilts her head while
 * listening and hops when something is celebrated. Drawn entirely in the app
 * (no photo, no network).
 */
export function HivdaCharacter({
  variant = 'full',
  size,
  mood = 'idle',
  gesture,
  waveSignal = 0,
}: HivdaCharacterProps) {
  const s = variant === 'full' ? size / FULL_H : size / BUST.w;

  const arm = useRef(new Animated.Value(0)).current;
  const leftArm = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const tilt = useRef(new Animated.Value(0)).current;

  // Celebrating means both arms up, unless a gesture was asked for.
  const held: CharacterGesture | null = gesture ?? (mood === 'celebrate' ? 'cheer' : null);

  // Arms: 0 hangs down, 1 is raised up and out. A held gesture loops; otherwise
  // she waves hello a few times when she appears, when the mood turns happy or
  // when asked (`waveSignal`), and lets the arm sink again.
  const isHappy = mood === 'happy';
  const seen = useRef({ mounted: false, isHappy, waveSignal });
  useEffect(() => {
    const move = (value: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(value, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      });
    // Swings between two angles until the gesture changes. (Animated.loop would
    // snap the arm back to where it started on every round.)
    let stopped = false;
    const sway = (value: Animated.Value, rest: number, high: number, low: number, ms: number) => {
      const round = () => {
        if (stopped) return;
        Animated.sequence([move(value, high, ms), move(value, low, ms)]).start(({ finished }) => {
          if (finished) round();
        });
      };
      move(value, rest, 260).start(({ finished }) => {
        if (finished) round();
      });
    };

    const before = seen.current;
    const sayHello =
      !before.mounted || (isHappy && !before.isHappy) || waveSignal !== before.waveSignal;
    seen.current = { mounted: true, isHappy, waveSignal };

    if (held === 'wave') {
      sway(arm, 1, 1.12, 0.86, 210);
      move(leftArm, 0, 320).start();
    } else if (held === 'cheer') {
      sway(arm, 1.04, 1.16, 0.98, 230);
      sway(leftArm, 1.04, 1.16, 0.98, 230);
    } else if (held === 'open') {
      sway(arm, 0.46, 0.53, 0.4, 460);
      sway(leftArm, 0.46, 0.53, 0.4, 460);
    } else if (sayHello) {
      move(leftArm, 0, 320).start();
      Animated.sequence([
        move(arm, 1, 280),
        move(arm, 1.12, 200),
        move(arm, 0.86, 200),
        move(arm, 1.12, 200),
        move(arm, 0.86, 200),
        move(arm, 1.12, 200),
        move(arm, 1, 160),
        Animated.delay(140),
        move(arm, 0, 380),
      ]).start();
    } else {
      move(arm, 0, 380).start();
      move(leftArm, 0, 320).start();
    }
    return () => {
      stopped = true;
      arm.stopAnimation();
      leftArm.stopAnimation();
    };
  }, [held, isHappy, waveSignal, arm, leftArm]);

  // Blink every few seconds.
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2800),
        Animated.timing(blink, { toValue: 0.08, duration: 80, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(blink, { toValue: 1, duration: 100, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [blink]);

  // Breathing; little hops when happy, bigger ones when celebrating.
  useEffect(() => {
    const lift = mood === 'celebrate' ? -9 : mood === 'happy' ? -4 : -2;
    const half = mood === 'celebrate' ? 260 : mood === 'happy' ? 480 : 1300;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: lift,
          duration: half,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: half,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, bob]);

  // Head tilt: leans in to listen, to the other side to encourage.
  useEffect(() => {
    const target = mood === 'listening' ? -1 : mood === 'encourage' ? 1 : 0;
    const animation = Animated.timing(tilt, {
      toValue: target,
      duration: 320,
      easing: Easing.out(Easing.quad),
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [mood, tilt]);

  const armRotate = arm.interpolate({
    inputRange: [0, 1, 1.2],
    outputRange: ['0deg', '-135deg', '-162deg'],
  });
  const leftArmRotate = leftArm.interpolate({
    inputRange: [0, 1, 1.2],
    outputRange: ['0deg', '135deg', '162deg'],
  });
  const headRotate = tilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-7deg', '0deg', '6deg'],
  });

  const smiling = mood === 'happy' || mood === 'celebrate' || held !== null;
  const offsetX = variant === 'bust' ? -BUST.x * s : 0;
  const offsetY = variant === 'bust' ? -BUST.y * s : 0;
  const frame =
    variant === 'bust'
      ? {
          width: BUST.w * s,
          height: BUST.h * s,
          overflow: 'hidden' as const,
          borderBottomLeftRadius: 26 * s,
          borderBottomRightRadius: 26 * s,
        }
      : { width: FULL_W * s, height: FULL_H * s };

  const armBox = ARM_REACH * 2;

  return (
    <View style={frame} pointerEvents="none">
      <Animated.View
        style={[
          styles.layer,
          {
            left: offsetX,
            top: offsetY,
            width: FULL_W * s,
            height: FULL_H * s,
            transform: [{ translateY: Animated.multiply(bob, s * 2.2) }],
          },
        ]}
      >
        <Svg width={FULL_W * s} height={FULL_H * s} viewBox={`0 0 ${FULL_W} ${FULL_H}`}>
          <BodyArt />
        </Svg>

        {/* Each arm's view is centred on its shoulder, so rotating it moves the arm. */}
        <Animated.View
          style={[
            styles.layer,
            {
              left: (LEFT_SHOULDER.x - ARM_REACH) * s,
              top: (LEFT_SHOULDER.y - ARM_REACH) * s,
              width: armBox * s,
              height: armBox * s,
              transform: [{ rotate: leftArmRotate }, { scaleX: -1 }],
            },
          ]}
        >
          <Svg
            width={armBox * s}
            height={armBox * s}
            viewBox={`${-ARM_REACH} ${-ARM_REACH} ${armBox} ${armBox}`}
          >
            <ArmArt />
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.layer,
            {
              left: (SHOULDER.x - ARM_REACH) * s,
              top: (SHOULDER.y - ARM_REACH) * s,
              width: armBox * s,
              height: armBox * s,
              transform: [{ rotate: armRotate }],
            },
          ]}
        >
          <Svg
            width={armBox * s}
            height={armBox * s}
            viewBox={`${-ARM_REACH} ${-ARM_REACH} ${armBox} ${armBox}`}
          >
            <ArmArt />
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.layer,
            {
              left: HEAD.x * s,
              top: HEAD.y * s,
              width: HEAD.w * s,
              height: HEAD.h * s,
              transform: [{ rotate: headRotate }],
            },
          ]}
        >
          <Svg
            width={HEAD.w * s}
            height={HEAD.h * s}
            viewBox={`${HEAD.x} ${HEAD.y} ${HEAD.w} ${HEAD.h}`}
          >
            <HeadArt smiling={smiling} />
          </Svg>
          {[EYE.leftX, EYE.rightX].map((eyeX) => (
            <Animated.View
              key={eyeX}
              style={[
                styles.layer,
                {
                  left: (eyeX - HEAD.x) * s,
                  top: (EYE.y - HEAD.y) * s,
                  width: EYE.w * s,
                  height: EYE.h * s,
                  transform: [{ scaleY: blink }],
                },
              ]}
            >
              <Svg width={EYE.w * s} height={EYE.h * s} viewBox={`0 0 ${EYE.w} ${EYE.h}`}>
                <EyeArt />
              </Svg>
            </Animated.View>
          ))}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
  },
});

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import {
  emptyCoverage,
  getTraceShape,
  HIT_RADIUS,
  isTraceComplete,
  markTrace,
  nextTraceTarget,
  traceProgress,
  type TraceCoverage,
  type TracePoint,
} from '../../features/learning/tracingGlyphs';
import { Colors, PALETTE_CYCLE, Radii, Shadows } from '../../theme';
import { CelebrationBurst } from '../games/CelebrationBurst';

interface InkStroke {
  color: string;
  points: TracePoint[];
}

interface TracingCanvasProps {
  /** A letter or a number such as "12". */
  character: string;
  accentColor?: string;
  /** The whole shape was traced. */
  onComplete?: () => void;
  /** Worti starts showing how the shape is written. */
  onDemoStart?: () => void;
}

const PAD_HEIGHT = 280;
const PAD_MARGIN = 24;
/** Width of the guide "road", in glyph units. */
const ROAD_WIDTH = 15;
const MAX_INK_POINTS = 1400;
const DEMO_STEP_MS = 55;
const GUIDE_COLOR = '#E9E3D9';

/** Consecutive passed check points, as runs that can be drawn as lines. */
function coveredRuns(points: TracePoint[], hits: boolean[]): TracePoint[][] {
  const runs: TracePoint[][] = [];
  let run: TracePoint[] = [];
  for (let i = 0; i < points.length; i += 1) {
    if (hits[i]) {
      run.push(points[i]);
    } else if (run.length > 0) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 0) runs.push(run);
  return runs;
}

/**
 * Finger tracing with a real shape check: the guide is a road made of the
 * letter's pen strokes, it fills with colour where the finger has been, a star
 * shows where to go next, and "done" needs the whole letter. Scribbling next
 * to the letter is simply paint; nothing is ever marked as wrong.
 */
export function TracingCanvas({
  character,
  accentColor = Colors.purple,
  onComplete,
  onDemoStart,
}: TracingCanvasProps) {
  const shape = useMemo(() => getTraceShape(character), [character]);
  const [selectedColor, setSelectedColor] = useState<string>(accentColor);
  const [ink, setInk] = useState<InkStroke[]>([]);
  const [coverage, setCoverage] = useState<TraceCoverage>(() => (shape ? emptyCoverage(shape) : []));
  const [completed, setCompleted] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [padWidth, setPadWidth] = useState(300);
  const [demoStep, setDemoStep] = useState<number | null>(null);

  const padRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const originRef = useRef({ x: 0, y: 0 });
  const lastPtRef = useRef<TracePoint | null>(null);
  /** The next point begins a new line (set when a finger goes down). */
  const newLineRef = useRef(true);
  /** False between finger-down and the pad position being known. */
  const measuredRef = useRef(true);
  const inkRef = useRef<InkStroke[]>([]);
  const coverageRef = useRef(coverage);
  const colorRef = useRef(selectedColor);
  colorRef.current = selectedColor;
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onDemoStartRef = useRef(onDemoStart);
  onDemoStartRef.current = onDemoStart;
  const demoTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const pulse = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  // ---- geometry: glyph units <-> pad pixels ----
  const layout = useMemo(() => {
    if (!shape) return { scale: 1, ox: 0, oy: 0 };
    const scale = Math.min(
      (padWidth - PAD_MARGIN * 2) / shape.width,
      (PAD_HEIGHT - PAD_MARGIN * 2) / shape.height,
    );
    return {
      scale,
      ox: (padWidth - shape.width * scale) / 2,
      oy: (PAD_HEIGHT - shape.height * scale) / 2,
    };
  }, [shape, padWidth]);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const shapeRef = useRef(shape);
  shapeRef.current = shape;

  const toPx = useCallback(
    (p: TracePoint) => `${(layout.ox + p.x * layout.scale).toFixed(1)},${(layout.oy + p.y * layout.scale).toFixed(1)}`,
    [layout],
  );

  /** Every check point in writing order: the route the demo travels. */
  const demoRoute = useMemo(() => {
    const route: Array<{ stroke: number; index: number }> = [];
    shape?.strokes.forEach((stroke, s) => stroke.forEach((_, index) => route.push({ stroke: s, index })));
    return route;
  }, [shape]);

  const stopDemo = useCallback(() => {
    if (demoTimer.current) {
      clearInterval(demoTimer.current);
      demoTimer.current = null;
    }
    setDemoStep(null);
  }, []);

  const startDemo = useCallback(() => {
    if (demoRoute.length === 0) return;
    stopDemo();
    onDemoStartRef.current?.();
    let step = 0;
    setDemoStep(0);
    demoTimer.current = setInterval(() => {
      step += 1;
      if (step >= demoRoute.length + 8) {
        stopDemo();
      } else {
        setDemoStep(Math.min(step, demoRoute.length - 1));
      }
    }, DEMO_STEP_MS);
  }, [demoRoute, stopDemo]);

  const handleClear = useCallback(() => {
    inkRef.current = [];
    lastPtRef.current = null;
    completedRef.current = false;
    const fresh = shapeRef.current ? emptyCoverage(shapeRef.current) : [];
    coverageRef.current = fresh;
    setInk([]);
    setCoverage(fresh);
    setCompleted(false);
  }, []);

  // A new letter: start clean and let Worti show once how it is written.
  useEffect(() => {
    handleClear();
    setSelectedColor(accentColor);
    const timer = setTimeout(startDemo, 500);
    return () => {
      clearTimeout(timer);
      stopDemo();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 550, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 550, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const finish = useCallback(() => {
    completedRef.current = true;
    setCompleted(true);
    setBurstTrigger((b) => b + 1);
    pop.setValue(0.94);
    Animated.spring(pop, { toValue: 1, friction: 3, tension: 120, useNativeDriver: true }).start();
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onCompleteRef.current?.();
  }, [pop]);

  const addPoint = useCallback(
    (padX: number, padY: number) => {
      const isStart = newLineRef.current;
      newLineRef.current = false;
      const { scale, ox, oy } = layoutRef.current;
      const point: TracePoint = {
        x: Math.max(6, Math.min(padWidth - 6, padX)),
        y: Math.max(6, Math.min(PAD_HEIGHT - 6, padY)),
      };
      const prev = isStart ? null : lastPtRef.current;
      if (prev && Math.hypot(point.x - prev.x, point.y - prev.y) < 3) return;

      // Paint.
      const strokes = inkRef.current;
      if (isStart || strokes.length === 0) {
        strokes.push({ color: colorRef.current, points: [point] });
      } else {
        strokes[strokes.length - 1].points.push(point);
      }
      let total = strokes.reduce((sum, s) => sum + s.points.length, 0);
      while (total > MAX_INK_POINTS && strokes.length > 1) {
        total -= strokes[0].points.length;
        strokes.shift();
      }
      inkRef.current = strokes;
      setInk(strokes.map((s) => ({ color: s.color, points: s.points })));
      lastPtRef.current = point;

      // Check the shape, also between two samples of a fast swipe.
      const activeShape = shapeRef.current;
      if (!activeShape || completedRef.current) return;
      let next = coverageRef.current;
      const from = prev ?? point;
      const distance = Math.hypot(point.x - from.x, point.y - from.y) / scale;
      const steps = Math.max(1, Math.ceil(distance / (HIT_RADIUS / 2)));
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        next = markTrace(
          activeShape,
          next,
          (from.x + (point.x - from.x) * t - ox) / scale,
          (from.y + (point.y - from.y) * t - oy) / scale,
        );
      }
      if (next !== coverageRef.current) {
        coverageRef.current = next;
        setCoverage(next);
        if (isTraceComplete(next)) finish();
      }
    },
    [padWidth, finish],
  );

  const addPointRef = useRef(addPoint);
  addPointRef.current = addPoint;
  const stopDemoRef = useRef(stopDemo);
  stopDemoRef.current = stopDemo;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          stopDemoRef.current();
          lastPtRef.current = null;
          newLineRef.current = true;
          const { pageX, pageY, locationX, locationY } = evt.nativeEvent;
          if (padRef.current && typeof padRef.current.measureInWindow === 'function') {
            // The answer can arrive after the first move; moves wait for it so
            // the line never starts in the wrong place.
            measuredRef.current = false;
            padRef.current.measureInWindow((wx: number, wy: number) => {
              measuredRef.current = true;
              if (Number.isFinite(wx) && Number.isFinite(wy)) {
                originRef.current = { x: wx, y: wy };
                addPointRef.current(pageX - wx, pageY - wy);
              } else {
                addPointRef.current(locationX, locationY);
              }
            });
          } else {
            addPointRef.current(locationX, locationY);
          }
        },
        onPanResponderMove: (evt) => {
          if (!measuredRef.current) return;
          const { pageX, pageY, locationX, locationY } = evt.nativeEvent;
          if (originRef.current.x !== 0 || originRef.current.y !== 0) {
            addPointRef.current(pageX - originRef.current.x, pageY - originRef.current.y);
          } else {
            addPointRef.current(locationX, locationY);
          }
        },
        onPanResponderRelease: () => {
          lastPtRef.current = null;
        },
        onPanResponderTerminate: () => {
          lastPtRef.current = null;
        },
      }),
    [],
  );

  const progressPct = completed ? 100 : Math.round(traceProgress(coverage) * 100);
  const roadWidth = ROAD_WIDTH * layout.scale;
  const target = shape && !completed && demoStep === null ? nextTraceTarget(shape, coverage) : null;
  const demoAt = shape && demoStep !== null ? demoRoute[demoStep] : null;
  const demoPoint = shape && demoAt ? shape.strokes[demoAt.stroke][demoAt.index] : null;
  const marker = demoPoint ?? target?.point ?? null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.toolbarRow}>
        <View style={styles.crayonsRow}>
          {PALETTE_CYCLE.map((color) => {
            const active = selectedColor === color;
            return (
              <Pressable
                key={color}
                accessibilityRole="button"
                accessibilityLabel="Farbe wählen"
                hitSlop={6}
                onPress={() => setSelectedColor(color)}
                style={[styles.crayonBtn, { backgroundColor: color }, active && styles.crayonBtnActive]}
              >
                {active ? <Ionicons name="brush" size={14} color="#FFFFFF" /> : null}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.toolsRow}>
          {shape ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Zeig mir, wie man es schreibt"
              onPress={startDemo}
              style={({ pressed }) => [styles.toolBtn, styles.demoBtn, pressed && styles.pressed]}
            >
              <Ionicons name="play" size={20} color="#FFFFFF" />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Neu zeichnen"
            onPress={() => {
              stopDemo();
              handleClear();
            }}
            style={({ pressed }) => [styles.toolBtn, pressed && styles.pressed]}
          >
            <Ionicons name="refresh" size={20} color={Colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <View
        ref={padRef}
        onLayout={(e) => {
          const { width } = e.nativeEvent.layout;
          if (width > 0) setPadWidth(width);
        }}
        {...panResponder.panHandlers}
        style={[styles.pad, completed && { borderColor: Colors.success }]}
      >
        <CelebrationBurst trigger={burstTrigger} />

        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { transform: [{ scale: pop }] }]}
        >
          {!shape ? (
            <View style={styles.glyphWrap}>
              <Text style={[styles.fallbackGlyph, { color: accentColor }]}>{character}</Text>
            </View>
          ) : null}

          <Svg width={padWidth} height={PAD_HEIGHT}>
            {/* The road to follow. */}
            {shape?.strokes.map((stroke, s) =>
              stroke.length === 1 ? (
                <Circle
                  key={`g${s}`}
                  cx={layout.ox + stroke[0].x * layout.scale}
                  cy={layout.oy + stroke[0].y * layout.scale}
                  r={roadWidth / 2}
                  fill={GUIDE_COLOR}
                />
              ) : (
                <Polyline
                  key={`g${s}`}
                  points={stroke.map(toPx).join(' ')}
                  fill="none"
                  stroke={GUIDE_COLOR}
                  strokeWidth={roadWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ),
            )}

            {/* Where the finger has already been: the letter fills with colour. */}
            {shape?.strokes.map((stroke, s) =>
              coveredRuns(stroke, completed ? stroke.map(() => true) : coverage[s] ?? []).map((run, r) =>
                run.length === 1 ? (
                  <Circle
                    key={`c${s}-${r}`}
                    cx={layout.ox + run[0].x * layout.scale}
                    cy={layout.oy + run[0].y * layout.scale}
                    r={roadWidth / 2}
                    fill={completed ? Colors.success : accentColor}
                    opacity={0.55}
                  />
                ) : (
                  <Polyline
                    key={`c${s}-${r}`}
                    points={run.map(toPx).join(' ')}
                    fill="none"
                    stroke={completed ? Colors.success : accentColor}
                    strokeOpacity={0.55}
                    strokeWidth={roadWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ),
              ),
            )}

            {/* Dashed middle line, like a little street. */}
            {shape?.strokes.map((stroke, s) =>
              stroke.length > 1 ? (
                <Polyline
                  key={`d${s}`}
                  points={stroke.map(toPx).join(' ')}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  strokeDasharray="5 7"
                  strokeLinecap="round"
                />
              ) : null,
            )}

            {/* Worti shows the way. */}
            {shape && demoAt
              ? shape.strokes.map((stroke, s) => {
                  if (s > demoAt.stroke) return null;
                  const upTo = s < demoAt.stroke ? stroke : stroke.slice(0, demoAt.index + 1);
                  if (upTo.length < 2) return null;
                  return (
                    <Polyline
                      key={`m${s}`}
                      points={upTo.map(toPx).join(' ')}
                      fill="none"
                      stroke={Colors.orange}
                      strokeWidth={roadWidth * 0.55}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })
              : null}

            {/* The child's own paint. */}
            {ink.map((stroke, idx) =>
              stroke.points.length === 1 ? (
                <Circle key={`i${idx}`} cx={stroke.points[0].x} cy={stroke.points[0].y} r={5} fill={stroke.color} />
              ) : (
                <Polyline
                  key={`i${idx}`}
                  points={stroke.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                  fill="none"
                  stroke={stroke.color}
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ),
            )}

          </Svg>

          {marker ? (
            <Animated.View
              style={[
                styles.marker,
                {
                  left: layout.ox + marker.x * layout.scale - 17,
                  top: layout.oy + marker.y * layout.scale - 17,
                  backgroundColor: demoPoint ? Colors.orange : '#FFFFFF',
                  transform: [
                    {
                      scale: demoPoint
                        ? 1.1
                        : pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.2] }),
                    },
                  ],
                },
              ]}
            >
              <Ionicons
                name={demoPoint ? 'hand-left' : 'star'}
                size={18}
                color={demoPoint ? '#FFFFFF' : Colors.orange}
              />
            </Animated.View>
          ) : null}
        </Animated.View>

        {completed ? (
          <View pointerEvents="none" style={styles.doneBadge}>
            <Ionicons name="star" size={18} color="#FFFFFF" />
            <Ionicons name="star" size={18} color="#FFFFFF" />
            <Ionicons name="star" size={18} color="#FFFFFF" />
          </View>
        ) : null}
      </View>

      <View
        style={styles.progressTrack}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: progressPct }}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.max(4, progressPct)}%`,
              backgroundColor: completed ? Colors.success : accentColor,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: 10,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  crayonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 6,
  },
  crayonBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  crayonBtnActive: {
    transform: [{ scale: 1.16 }],
    borderColor: Colors.textPrimary,
  },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  demoBtn: {
    backgroundColor: Colors.orange,
    borderColor: Colors.orange,
  },
  pad: {
    width: '100%',
    height: PAD_HEIGHT,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 3,
    borderColor: Colors.border,
    overflow: 'hidden',
    position: 'relative',
    ...Shadows.card,
  },
  glyphWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackGlyph: {
    fontSize: 168,
    fontWeight: '900',
    opacity: 0.16,
    includeFontPadding: false,
  },
  marker: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.orange,
    ...Shadows.card,
  },
  doneBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.success,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
});

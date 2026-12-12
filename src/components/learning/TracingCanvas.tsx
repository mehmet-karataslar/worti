import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CelebrationBurst } from '../games/CelebrationBurst';
import { Colors, PALETTE_CYCLE, Radii, Shadows, Spacing } from '../../theme';

interface BrushDot {
  x: number;
  y: number;
  color: string;
}

interface TracingCanvasProps {
  character: string;
  accentColor?: string;
  onComplete?: () => void;
}

const MAX_DOTS = 260;
const COMPLETE_DOT_THRESHOLD = 26;
const COMPLETE_SPAN_THRESHOLD = 72;

export function TracingCanvas({
  character,
  accentColor = Colors.purple,
  onComplete,
}: TracingCanvasProps) {
  const [selectedColor, setSelectedColor] = useState<string>(accentColor);
  const [dots, setDots] = useState<BrushDot[]>([]);
  const [completed, setCompleted] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [padSize, setPadSize] = useState({ width: 300, height: 240 });

  const padRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const originRef = useRef({ x: 0, y: 0 });
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const dotsRef = useRef<BrushDot[]>([]);
  const colorRef = useRef(selectedColor);
  colorRef.current = selectedColor;
  const completedRef = useRef(completed);
  completedRef.current = completed;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    setSelectedColor(accentColor);
  }, [accentColor]);

  const handleClear = useCallback(() => {
    dotsRef.current = [];
    lastPtRef.current = null;
    completedRef.current = false;
    setDots([]);
    setCompleted(false);
  }, []);

  useEffect(() => {
    handleClear();
  }, [character, handleClear]);

  const checkProgressAndComplete = useCallback((nextDots: BrushDot[]) => {
    if (completedRef.current || nextDots.length < COMPLETE_DOT_THRESHOLD) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const d of nextDots) {
      if (d.x < minX) minX = d.x;
      if (d.x > maxX) maxX = d.x;
      if (d.y < minY) minY = d.y;
      if (d.y > maxY) maxY = d.y;
    }
    const span = Math.max(maxX - minX, maxY - minY);
    if (span >= COMPLETE_SPAN_THRESHOLD) {
      completedRef.current = true;
      setCompleted(true);
      setBurstTrigger((b) => b + 1);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      if (onCompleteRef.current) onCompleteRef.current();
    }
  }, []);

  const appendStrokePoint = useCallback(
    (localX: number, localY: number) => {
      const clampedX = Math.max(10, Math.min(padSize.width - 10, localX));
      const clampedY = Math.max(10, Math.min(padSize.height - 10, localY));

      const prev = lastPtRef.current;
      const newPoints: BrushDot[] = [];
      if (prev) {
        const dx = clampedX - prev.x;
        const dy = clampedY - prev.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) return;
        const steps = Math.min(8, Math.floor(dist / 7));
        for (let i = 1; i <= steps; i += 1) {
          const t = i / (steps + 1);
          newPoints.push({
            x: prev.x + dx * t,
            y: prev.y + dy * t,
            color: colorRef.current,
          });
        }
      }
      newPoints.push({ x: clampedX, y: clampedY, color: colorRef.current });
      lastPtRef.current = { x: clampedX, y: clampedY };

      const combined = [...dotsRef.current, ...newPoints];
      const trimmed = combined.length > MAX_DOTS ? combined.slice(combined.length - MAX_DOTS) : combined;
      dotsRef.current = trimmed;
      setDots(trimmed);
      checkProgressAndComplete(trimmed);
    },
    [padSize.width, padSize.height, checkProgressAndComplete],
  );

  const appendRef = useRef(appendStrokePoint);
  appendRef.current = appendStrokePoint;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          lastPtRef.current = null;
          const { pageX, pageY, locationX, locationY } = evt.nativeEvent;
          if (padRef.current && typeof padRef.current.measureInWindow === 'function') {
            padRef.current.measureInWindow((wx: number, wy: number) => {
              if (Number.isFinite(wx) && Number.isFinite(wy)) {
                originRef.current = { x: wx, y: wy };
                appendRef.current(pageX - wx, pageY - wy);
              } else {
                appendRef.current(locationX, locationY);
              }
            });
          } else {
            appendRef.current(locationX, locationY);
          }
        },
        onPanResponderMove: (evt) => {
          const { pageX, pageY, locationX, locationY } = evt.nativeEvent;
          if (originRef.current.x !== 0 || originRef.current.y !== 0) {
            appendRef.current(pageX - originRef.current.x, pageY - originRef.current.y);
          } else {
            appendRef.current(locationX, locationY);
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

  const progressPct = completed
    ? 100
    : Math.min(96, Math.round((dots.length / COMPLETE_DOT_THRESHOLD) * 100));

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
                onPress={() => setSelectedColor(color)}
                style={[
                  styles.crayonBtn,
                  { backgroundColor: color },
                  active && styles.crayonBtnActive,
                ]}
              >
                {active ? <Ionicons name="brush" size={15} color="#FFFFFF" /> : null}
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Neu zeichnen"
          onPress={handleClear}
          style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
        >
          <Ionicons name="refresh" size={16} color={Colors.textPrimary} />
          <Text style={styles.clearText}>Neu</Text>
        </Pressable>
      </View>

      <View
        ref={padRef}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) setPadSize({ width, height });
        }}
        {...panResponder.panHandlers}
        style={[
          styles.pad,
          completed && { borderColor: Colors.success },
        ]}
      >
        <CelebrationBurst trigger={burstTrigger} />

        {/* Preschool Ruled Guide Lines & Huge Trace Glyph */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={[styles.guideLine, { top: '26%' }]} />
          <View style={[styles.guideLineMid, { top: '50%' }]} />
          <View style={[styles.guideLine, { top: '74%' }]} />

          <View style={styles.glyphWrap}>
            <Text style={[styles.guideGlyph, { color: accentColor }]}>{character}</Text>
          </View>

          {dots.length === 0 ? (
            <View style={styles.startHintPill}>
              <Ionicons name="finger-print" size={15} color={Colors.orange} />
              <Text style={styles.startHintText}>Mit dem Finger nachfahren!</Text>
            </View>
          ) : null}

          {dots.map((dot, idx) => (
            <View
              key={idx}
              style={[
                styles.brushDot,
                {
                  left: dot.x - 10,
                  top: dot.y - 10,
                  backgroundColor: dot.color,
                },
              ]}
            />
          ))}
        </View>

        {completed ? (
          <View pointerEvents="none" style={styles.doneBadge}>
            <Ionicons name="star" size={16} color="#FFFFFF" />
            <Text style={styles.doneText}>Super!</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.max(4, progressPct)}%`,
              backgroundColor: completed ? Colors.success : selectedColor,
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
    gap: 8,
  },
  crayonBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  pad: {
    width: '100%',
    height: 240,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 3,
    borderColor: Colors.border,
    overflow: 'hidden',
    position: 'relative',
    ...Shadows.card,
  },
  guideLine: {
    position: 'absolute',
    left: 18,
    right: 18,
    height: 1.5,
    backgroundColor: '#E5E7EB',
  },
  guideLineMid: {
    position: 'absolute',
    left: 18,
    right: 18,
    height: 1.5,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  glyphWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideGlyph: {
    fontSize: 168,
    fontWeight: '900',
    opacity: 0.16,
    includeFontPadding: false,
  },
  startHintPill: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF7E8',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.orange,
  },
  startHintText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  brushDot: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    opacity: 0.92,
  },
  doneBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.success,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  doneText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
});

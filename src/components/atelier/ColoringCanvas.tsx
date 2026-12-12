import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import {
  CANVAS_SIZE,
  PAPER_COLOR,
  regionAt,
  type ColoringTemplate,
  type DrawAction,
  type StrokeAction,
} from '../../features/atelier';
import { Radii, Shadows } from '../../theme';
import { DrawingSvg } from './DrawingSvg';

export type PaintTool = 'fill' | 'brush' | 'eraser';

interface ColoringCanvasProps {
  template: ColoringTemplate;
  size: number;
  actions: readonly DrawAction[];
  tool: PaintTool;
  color: string;
  brushWidth: number;
  /** Magic pen: strokes stay inside the area where the finger started. */
  smart: boolean;
  onCommit: (action: DrawAction) => void;
}

/** Finger travel (in drawing units) before a new point is recorded. */
const MIN_POINT_DISTANCE = 2.5;
/** Long scribbles are split so no single path grows without bound. */
const MAX_POINTS_PER_STROKE = 500;

const fmt = (v: number): string => String(Math.round(v * 10) / 10);

export function ColoringCanvas({
  template,
  size,
  actions,
  tool,
  color,
  brushWidth,
  smart,
  onCommit,
}: ColoringCanvasProps) {
  const [live, setLive] = useState<StrokeAction | null>(null);

  const padRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const strokeRef = useRef<{
    region: string | null;
    color: string;
    width: number;
    d: string;
    count: number;
    lastX: number;
    lastY: number;
  } | null>(null);

  const measureOriginRef = useRef<() => void>(() => {});

  // The responder is created once; it reads the latest props through this ref.
  const propsRef = useRef({ template, size, tool, color, brushWidth, smart, onCommit });
  propsRef.current = { template, size, tool, color, brushWidth, smart, onCommit };

  const panResponder = useMemo(() => {
    const toCanvas = (pageX: number, pageY: number, locX: number, locY: number) => {
      const scale = CANVAS_SIZE / propsRef.current.size;
      const origin = originRef.current;
      const px = origin ? pageX - origin.x : locX;
      const py = origin ? pageY - origin.y : locY;
      return {
        x: Math.max(0, Math.min(CANVAS_SIZE, px * scale)),
        y: Math.max(0, Math.min(CANVAS_SIZE, py * scale)),
      };
    };

    const begin = (x: number, y: number) => {
      const p = propsRef.current;
      const region = regionAt(p.template, x, y);

      if (p.tool === 'fill') {
        p.onCommit({ t: 'fill', region, color: p.color });
        if (Platform.OS !== 'web') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        return;
      }

      strokeRef.current = {
        region: p.smart ? region : null,
        color: p.tool === 'eraser' ? PAPER_COLOR : p.color,
        width: p.tool === 'eraser' ? Math.max(p.brushWidth, 20) : p.brushWidth,
        d: `M${fmt(x)} ${fmt(y)}L${fmt(x + 0.1)} ${fmt(y)}`,
        count: 1,
        lastX: x,
        lastY: y,
      };
      const s = strokeRef.current;
      setLive({ t: 'stroke', region: s.region, color: s.color, width: s.width, d: s.d });
    };

    const commit = () => {
      const s = strokeRef.current;
      if (!s) return;
      strokeRef.current = null;
      propsRef.current.onCommit({
        t: 'stroke',
        region: s.region,
        color: s.color,
        width: s.width,
        d: s.d,
      });
      setLive(null);
    };

    const extend = (x: number, y: number) => {
      const s = strokeRef.current;
      if (!s) return;
      if (Math.hypot(x - s.lastX, y - s.lastY) < MIN_POINT_DISTANCE) return;
      s.d += `L${fmt(x)} ${fmt(y)}`;
      s.count += 1;
      s.lastX = x;
      s.lastY = y;

      if (s.count >= MAX_POINTS_PER_STROKE) {
        // Hand the long stroke over and seamlessly continue with a fresh one.
        const { region, color: strokeColor, width } = s;
        commit();
        strokeRef.current = {
          region,
          color: strokeColor,
          width,
          d: `M${fmt(x)} ${fmt(y)}L${fmt(x + 0.1)} ${fmt(y)}`,
          count: 1,
          lastX: x,
          lastY: y,
        };
        return;
      }
      setLive({ t: 'stroke', region: s.region, color: s.color, width: s.width, d: s.d });
    };

    const measureOrigin = () => {
      const pad = padRef.current;
      if (pad && typeof pad.measureInWindow === 'function') {
        pad.measureInWindow((wx: number, wy: number) => {
          if (Number.isFinite(wx) && Number.isFinite(wy)) originRef.current = { x: wx, y: wy };
        });
      }
    };
    measureOriginRef.current = measureOrigin;

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        const { pageX, pageY, locationX, locationY } = evt.nativeEvent;
        // Start synchronously from the cached position so even the quickest tap
        // lands, then refresh the measurement for the rest of the gesture.
        const pt = toCanvas(pageX, pageY, locationX, locationY);
        begin(pt.x, pt.y);
        measureOrigin();
      },
      onPanResponderMove: (evt) => {
        const { pageX, pageY, locationX, locationY } = evt.nativeEvent;
        const pt = toCanvas(pageX, pageY, locationX, locationY);
        extend(pt.x, pt.y);
      },
      onPanResponderRelease: commit,
      onPanResponderTerminate: commit,
    });
  }, []);

  return (
    <View
      ref={padRef}
      {...panResponder.panHandlers}
      onLayout={() => measureOriginRef.current()}
      accessibilityLabel="Malfläche"
      style={[styles.pad, { width: size, height: size }]}
    >
      <View pointerEvents="none">
        <DrawingSvg template={template} size={size} mode="paint" actions={actions} live={live} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    backgroundColor: PAPER_COLOR,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    ...Shadows.card,
  },
});

import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ColoringCanvas, PaintFinishModal, type PaintTool } from '../../src/components/atelier';
import type { PlayStep } from '../../src/core/audio';
import { formatGermanDisplay, getWordMedia } from '../../src/core/content/repository';
import {
  BRUSH_SIZES,
  coloredRatio,
  getNextTemplate,
  getTemplate,
  hasVisiblePaint,
  PAINT_COLORS,
  undoLast,
  type ColoringTemplate,
  type DrawAction,
  type PaintColor,
} from '../../src/features/atelier';
import { guideLine, sayGerman, sayGuide } from '../../src/features/guide';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { useAtelierStore } from '../../src/stores/useAtelierStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

/** Paint actions between two optional words of praise. */
const ACTIONS_PER_PRAISE = 6;
const PRAISE_MIN_GAP_MS = 28000;

const TOOLS: Array<{
  key: PaintTool;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  german: string;
}> = [
  { key: 'fill', icon: 'format-color-fill', german: 'Der Farbeimer' },
  { key: 'brush', icon: 'brush', german: 'Der Pinsel' },
  { key: 'eraser', icon: 'eraser', german: 'Der Radiergummi' },
];

interface Session {
  template: ColoringTemplate;
  artworkId?: string;
  actions: DrawAction[];
}

function templateSteps(template: ColoringTemplate): PlayStep[] {
  const steps: PlayStep[] = [];
  if (template.id !== 'free') {
    steps.push({
      kind: 'speech',
      text: formatGermanDisplay(template.german),
      fallbackAudio: template.wordId ? getWordMedia(template.wordId).pronunciation : undefined,
    });
  }
  steps.push({ kind: 'speech', text: guideLine('askColor') });
  return steps;
}

export default function PaintScreen() {
  const params = useLocalSearchParams<{ template?: string; artwork?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const playSteps = useAppStore((s) => s.playSteps);
  const stopAudio = useAppStore((s) => s.stopAudio);
  const saveArtwork = useAtelierStore((s) => s.saveArtwork);
  const loadArtworks = useAtelierStore((s) => s.loadArtworks);

  const [session, setSession] = useState<Session | null>(null);
  const [tool, setTool] = useState<PaintTool>('fill');
  const [color, setColor] = useState<PaintColor>(PAINT_COLORS[0]);
  const [brushWidth, setBrushWidth] = useState<number>(BRUSH_SIZES[1]);
  const [smart, setSmart] = useState(true);
  const [finishVisible, setFinishVisible] = useState(false);

  const dirtyRef = useRef(false);
  const sessionRef = useRef<Session | null>(null);
  sessionRef.current = session;
  const actionsSincePraiseRef = useRef(0);
  const donePulse = useRef(new Animated.Value(1)).current;

  // Open either a saved painting (to continue it) or a fresh template.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (params.artwork) {
        if (!useAtelierStore.getState().loaded) await loadArtworks();
        const artwork = useAtelierStore.getState().artworks.find((a) => a.id === params.artwork);
        const template = getTemplate(artwork?.templateId);
        if (!cancelled && artwork && template) {
          setSession({ template, artworkId: artwork.id, actions: artwork.actions });
          return;
        }
      }
      const template = getTemplate(params.template) ?? getTemplate('free');
      if (!cancelled && template) setSession({ template, actions: [] });
    })();
    return () => {
      cancelled = true;
    };
  }, [params.artwork, params.template, loadArtworks]);

  // Say the picture's name, then invite the child to pick a colour.
  const templateId = session?.template.id;
  useEffect(() => {
    const template = sessionRef.current?.template;
    if (!template) return;
    const timer = setTimeout(() => {
      void playSteps(templateSteps(template), 'guide:paint-start');
    }, 500);
    return () => clearTimeout(timer);
  }, [templateId, playSteps]);

  const persist = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || !dirtyRef.current || !hasVisiblePaint(current.actions)) return;
    dirtyRef.current = false;
    const id = await saveArtwork({
      id: current.artworkId,
      templateId: current.template.id,
      actions: current.actions,
    });
    if (sessionRef.current === current) {
      setSession({ ...current, artworkId: id });
    }
  }, [saveArtwork]);

  // Whatever way the child leaves (back button, system back), the picture is kept.
  useEffect(() => {
    return () => {
      const current = sessionRef.current;
      if (current && dirtyRef.current && hasVisiblePaint(current.actions)) {
        dirtyRef.current = false;
        void saveArtwork({
          id: current.artworkId,
          templateId: current.template.id,
          actions: current.actions,
        });
      }
      stopAudio();
    };
  }, [saveArtwork, stopAudio]);

  const complete = session ? coloredRatio(session.template, session.actions) >= 1 : false;

  // When every area has colour, the "done" button gently pulses — an invitation, never a demand.
  useEffect(() => {
    if (!complete) {
      donePulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(donePulse, {
          toValue: 1.12,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(donePulse, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [complete, donePulse]);

  const handleCommit = useCallback((action: DrawAction) => {
    setSession((prev) => (prev ? { ...prev, actions: [...prev.actions, action] } : prev));
    dirtyRef.current = true;
    actionsSincePraiseRef.current += 1;
    if (actionsSincePraiseRef.current >= ACTIONS_PER_PRAISE) {
      const spoken = sayGuide('paintPraise', { priority: 'ambient', minGapMs: PRAISE_MIN_GAP_MS });
      if (spoken) actionsSincePraiseRef.current = 0;
    }
  }, []);

  const handleUndo = () => {
    setSession((prev) => (prev ? { ...prev, actions: undoLast(prev.actions) } : prev));
    dirtyRef.current = true;
  };

  const handleClear = () => {
    if (!session || !hasVisiblePaint(session.actions)) return;
    // Clearing is just another action, so one tap on "undo" brings everything back.
    handleCommit({ t: 'clear' });
  };

  const handleSelectColor = (next: PaintColor) => {
    setColor(next);
    if (tool === 'eraser') setTool('brush');
    sayGerman(next.german, getWordMedia(next.wordId).pronunciation, `guide:color:${next.id}`);
  };

  const handleSelectTool = (next: (typeof TOOLS)[number]) => {
    setTool(next.key);
    sayGerman(next.german, undefined, `guide:tool:${next.key}`);
  };

  const handleToggleSmart = () => {
    const next = !smart;
    setSmart(next);
    if (tool === 'fill') setTool('brush');
    sayGerman(next ? 'Der Zauberstift' : 'Frei malen', undefined, 'guide:tool:smart');
  };

  const handleDone = () => {
    if (!session) return;
    setFinishVisible(true);
    void playSteps(
      [
        { kind: 'speech', text: guideLine('paintFinished') },
        { kind: 'speech', text: guideLine('askAnother') },
      ],
      'guide:paint-finished',
    );
  };

  const handleYes = () => {
    if (!session) return;
    sayGuide('yes');
    void persist();
    const next = getNextTemplate(session.template.id);
    setTimeout(() => {
      setFinishVisible(false);
      dirtyRef.current = false;
      actionsSincePraiseRef.current = 0;
      setTool('fill');
      setSession({ template: next, actions: [] });
    }, 650);
  };

  const handleNo = () => {
    void playSteps(
      [
        { kind: 'speech', text: guideLine('no') },
        { kind: 'speech', text: guideLine('artSaved') },
      ],
      'guide:paint-saved',
    );
    void persist().then(() => {
      setFinishVisible(false);
      router.replace('/atelier?tab=gallery' as never);
    });
  };

  const handleBack = () => {
    void persist().then(() => {
      if (router.canGoBack()) router.back();
      else router.replace('/atelier' as never);
    });
  };

  const speakTitle = () => {
    if (!session) return;
    void playSteps(templateSteps(session.template), 'guide:paint-start');
  };

  // Layout: the canvas takes whatever square fits above the tools and crayons.
  const sidePad = layout.isCompactMobile ? 10 : 14;
  const contentWidth = Math.min(layout.width, 760) - sidePad * 2;
  const swatchGap = 8;
  const swatch = Math.max(40, Math.min(58, Math.floor((contentWidth - swatchGap * 5) / 6)));
  const showSizes = tool !== 'fill';
  // The size row keeps its space even when hidden, so the canvas never jumps.
  const reservedHeight = insets.top + insets.bottom + 68 + 62 + 50 + swatch * 2 + swatchGap + 44;
  const paletteWidth = swatch * 6 + swatchGap * 5;
  const canvasSize = Math.max(200, Math.min(contentWidth, layout.height - reservedHeight));

  const hasPaint = useMemo(() => (session ? hasVisiblePaint(session.actions) : false), [session]);

  if (!session) {
    return <SafeAreaView style={styles.safe} />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.shell, { paddingHorizontal: sidePad }]}>
        {/* Top bar: back · picture name · done */}
        <View style={[styles.topBar, { width: contentWidth }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zurück zum Atelier"
            onPress={handleBack}
            style={({ pressed }) => [styles.roundBtn, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={28} color={Colors.textPrimary} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${session.template.german} anhören`}
            onPress={speakTitle}
            style={({ pressed }) => [styles.titlePill, pressed && styles.pressed]}
          >
            <Ionicons name="volume-high" size={20} color={Colors.purple} />
            <Text style={styles.titleText} numberOfLines={1}>
              {formatGermanDisplay(session.template.german)}
            </Text>
          </Pressable>

          <Animated.View style={{ transform: [{ scale: donePulse }] }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fertig"
              disabled={!hasPaint}
              onPress={handleDone}
              style={({ pressed }) => [
                styles.roundBtn,
                styles.doneBtn,
                !hasPaint && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="checkmark" size={32} color="#FFFFFF" />
            </Pressable>
          </Animated.View>
        </View>

        {/* Canvas */}
        <View style={styles.canvasWrap}>
          <ColoringCanvas
            template={session.template}
            size={canvasSize}
            actions={session.actions}
            tool={tool}
            color={color.hex}
            brushWidth={brushWidth}
            smart={smart}
            onCommit={handleCommit}
          />
        </View>

        {/* Tools */}
        <View style={[styles.toolsRow, { width: contentWidth }]}>
          <View style={styles.toolGroup}>
            {TOOLS.map((item) => {
              const active = tool === item.key;
              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  accessibilityLabel={item.german}
                  accessibilityState={{ selected: active }}
                  onPress={() => handleSelectTool(item)}
                  style={({ pressed }) => [
                    styles.toolBtn,
                    active && { backgroundColor: item.key === 'eraser' ? Colors.textSecondary : color.hex === '#FFFFFF' ? Colors.textSecondary : color.hex, borderColor: '#FFFFFF' },
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={28}
                    color={active ? '#FFFFFF' : Colors.textPrimary}
                  />
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel="Zauberstift: innerhalb der Linien malen"
              accessibilityState={{ checked: smart }}
              onPress={handleToggleSmart}
              style={({ pressed }) => [
                styles.toolBtn,
                smart && styles.smartOn,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name="auto-fix"
                size={28}
                color={smart ? '#FFFFFF' : Colors.textPrimary}
              />
            </Pressable>
          </View>

          <View style={styles.toolGroup}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Rückgängig"
              disabled={session.actions.length === 0}
              onPress={handleUndo}
              style={({ pressed }) => [
                styles.toolBtn,
                session.actions.length === 0 && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons name="undo-variant" size={28} color={Colors.textPrimary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Neu anfangen"
              disabled={!hasPaint}
              onPress={handleClear}
              style={({ pressed }) => [
                styles.toolBtn,
                !hasPaint && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons name="delete-sweep" size={28} color={Colors.heart} />
            </Pressable>
          </View>
        </View>

        {/* Brush sizes */}
        {
          <View
            pointerEvents={showSizes ? 'auto' : 'none'}
            style={[styles.sizesRow, !showSizes && styles.hidden]}
          >
            {BRUSH_SIZES.map((size, idx) => {
              const active = brushWidth === size;
              const dot = 12 + idx * 9;
              return (
                <Pressable
                  key={size}
                  accessibilityRole="button"
                  accessibilityLabel={['Dünn', 'Mittel', 'Dick'][idx]}
                  accessibilityState={{ selected: active }}
                  onPress={() => setBrushWidth(size)}
                  style={({ pressed }) => [
                    styles.sizeBtn,
                    active && styles.sizeBtnActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={{
                      width: dot,
                      height: dot,
                      borderRadius: dot / 2,
                      backgroundColor:
                        tool === 'eraser' || color.hex === '#FFFFFF' ? Colors.textSecondary : color.hex,
                    }}
                  />
                </Pressable>
              );
            })}
          </View>
        }

        {/* Crayons */}
        <View style={[styles.palette, { width: paletteWidth, gap: swatchGap }]}>
          {PAINT_COLORS.map((item) => {
            const active = item.id === color.id && tool !== 'eraser';
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={item.german}
                accessibilityState={{ selected: active }}
                onPress={() => handleSelectColor(item)}
                style={({ pressed }) => [
                  styles.swatch,
                  {
                    width: swatch,
                    height: swatch,
                    borderRadius: swatch / 2,
                    backgroundColor: item.hex,
                  },
                  item.hex === '#FFFFFF' && styles.swatchLight,
                  active && styles.swatchActive,
                  pressed && styles.pressed,
                ]}
              >
                {active ? (
                  <Ionicons
                    name="checkmark"
                    size={Math.round(swatch * 0.5)}
                    color={item.hex === '#FFFFFF' || item.id === 'gelb' ? Colors.textPrimary : '#FFFFFF'}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <PaintFinishModal
        visible={finishVisible}
        template={session.template}
        actions={session.actions}
        onYes={handleYes}
        onNo={handleNo}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFF6E9',
  },
  shell: {
    flex: 1,
    alignItems: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingVertical: 6,
  },
  roundBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  doneBtn: {
    backgroundColor: Colors.success,
    borderColor: '#FFFFFF',
    borderWidth: 3,
  },
  titlePill: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: '#E7DDF6',
  },
  titleText: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  canvasWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  toolGroup: {
    flexDirection: 'row',
    gap: 7,
  },
  toolBtn: {
    width: 50,
    height: 50,
    borderRadius: 17,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  smartOn: {
    backgroundColor: Colors.purple,
    borderColor: '#FFFFFF',
  },
  sizesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
  },
  sizeBtn: {
    width: 54,
    height: 42,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  sizeBtnActive: {
    borderColor: Colors.textPrimary,
    borderWidth: 3,
  },
  palette: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  swatch: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  swatchLight: {
    borderColor: Colors.border,
  },
  swatchActive: {
    borderColor: Colors.textPrimary,
    transform: [{ scale: 1.12 }],
  },
  disabled: {
    opacity: 0.4,
  },
  hidden: {
    opacity: 0,
  },
  pressed: {
    transform: [{ scale: 0.93 }],
    opacity: 0.9,
  },
});

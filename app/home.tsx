import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar, ParentGateModal } from '../src/components';
import { PlaygroundBackdrop, WortiMascot, type MascotMood } from '../src/components/games';
import { WorldIsland } from '../src/components/world';
import { formatGermanDisplay, getWordsByCategory } from '../src/core/content/repository';
import { getIdleNudge, getTapChatLine, normalizeChildName } from '../src/features/companion';
import { BreakReminder, sayGerman, sayGuide } from '../src/features/guide';
import { starsForProgress, WORLDS, type World } from '../src/features/worlds';
import { useResponsiveLayout } from '../src/hooks/useResponsiveLayout';
import { useAppStore } from '../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../src/theme';

const BRAND_LETTERS = [
  { char: 'w', color: Colors.blue },
  { char: 'o', color: Colors.orange },
  { char: 'r', color: Colors.green },
  { char: 't', color: Colors.purple },
  { char: 'i', color: Colors.pink },
];

/** Screens that live in the bottom bar are swapped in, not stacked. */
const TAB_ROUTES = new Set(['/games', '/atelier']);

const breakReminder = new BreakReminder();

function PathDots({ mirrored }: { mirrored: boolean }) {
  const spots: Array<[number, number]> = [
    [0.1, 0.56],
    [0.38, 0.72],
    [0.66, 0.9],
  ];
  return (
    <View pointerEvents="none" style={styles.pathArea}>
      {spots.map(([x, y], idx) => (
        <View
          key={idx}
          style={[
            styles.pathDot,
            { top: `${y * 100}%` },
            mirrored ? { right: `${x * 100}%` } : { left: `${x * 100}%` },
          ]}
        />
      ))}
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const initialized = useAppStore((s) => s.initialized);
  const settings = useAppStore((s) => s.settings);
  const progressMap = useAppStore((s) => s.progressMap);
  const welcomeGreeting = useAppStore((s) => s.welcomeGreeting);
  const hasSpokenSessionWelcome = useAppStore((s) => s.hasSpokenSessionWelcome);
  const speakCompanionLine = useAppStore((s) => s.speakCompanionLine);
  const markSessionWelcomeSpoken = useAppStore((s) => s.markSessionWelcomeSpoken);
  const [gateVisible, setGateVisible] = useState(false);

  const childName = normalizeChildName(settings.childName);
  const [tapIndex, setTapIndex] = useState(0);
  const [speechText, setSpeechText] = useState<string | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');
  const [interactionTick, setInteractionTick] = useState(0);
  const nudgeSpokenVisitRef = useRef(false);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeSpeech = speechText ?? welcomeGreeting;

  // Speak welcome greeting once per app session
  useEffect(() => {
    if (!initialized || hasSpokenSessionWelcome) return;
    const timer = setTimeout(() => {
      markSessionWelcomeSpoken();
      setMascotMood('happy');
      void speakCompanionLine(welcomeGreeting, 'hivda-welcome');
    }, 450);
    return () => clearTimeout(timer);
  }, [initialized, hasSpokenSessionWelcome, welcomeGreeting, markSessionWelcomeSpoken, speakCompanionLine]);

  // Time spent with the app in the background counts as a break.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') breakReminder.noteBack();
      else breakReminder.noteAway();
    });
    return () => sub.remove();
  }, []);

  // Back on the map after a long stretch of play: gently offer a pause (never enforce one).
  useFocusEffect(
    useCallback(() => {
      if (!useAppStore.getState().hasSpokenSessionWelcome) return undefined;
      const timer = setTimeout(() => {
        if (!breakReminder.shouldSuggestBreak()) return;
        const line = sayGuide('breakTime', { priority: 'ambient', minGapMs: 0 });
        if (line) {
          setSpeechText(line);
          setMascotMood('listening');
        }
      }, 900);
      return () => clearTimeout(timer);
    }, []),
  );

  // Gentle 35-second idle nudge while Home is focused (once per visit)
  useFocusEffect(
    useCallback(() => {
      nudgeSpokenVisitRef.current = false;
      const timer = setTimeout(() => {
        if (nudgeSpokenVisitRef.current) return;
        if (useAppStore.getState().currentlyPlayingTag !== null) return;
        nudgeSpokenVisitRef.current = true;
        const nudge = getIdleNudge(childName);
        setSpeechText(nudge);
        setMascotMood('listening');
        void speakCompanionLine(nudge, 'hivda-nudge');
      }, 35000);
      return () => clearTimeout(timer);
    }, [childName, interactionTick, speakCompanionLine]),
  );

  useEffect(
    () => () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    },
    [],
  );

  const handleMascotPress = () => {
    setInteractionTick((t) => t + 1);
    const line = getTapChatLine(childName, tapIndex);
    setTapIndex((i) => i + 1);
    setSpeechText(line);
    setMascotMood('celebrate');
    void speakCompanionLine(line, `hivda-tap:${tapIndex}`);
  };

  /** Stars per vocabulary world, from how many of its words were explored. */
  const worldStars = useMemo(() => {
    const stars: Record<string, number | null> = {};
    for (const world of WORLDS) {
      if (!world.categoryIds) {
        stars[world.id] = null;
        continue;
      }
      let total = 0;
      let explored = 0;
      for (const catId of world.categoryIds) {
        for (const word of getWordsByCategory(catId)) {
          total += 1;
          if (progressMap[word.id]) explored += 1;
        }
      }
      stars[world.id] = starsForProgress(explored, total);
    }
    return stars;
  }, [progressMap]);

  const handleWorldPress = useCallback(
    (world: World) => {
      setInteractionTick((t) => t + 1);
      const name = formatGermanDisplay(world.german);
      setSpeechText(`${name}!`);
      setMascotMood('celebrate');
      // Vocabulary worlds tell their story on arrival; the others just get announced.
      if (!world.categoryIds) sayGerman(name, undefined, `world:${world.id}`);
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
      navTimerRef.current = setTimeout(() => {
        if (world.route) {
          if (TAB_ROUTES.has(world.route)) router.replace(world.route as never);
          else router.push(world.route as never);
        } else {
          router.push(`/world/${world.id}` as never);
        }
      }, 260);
    },
    [router],
  );

  const inlineHeader = layout.width >= 900;
  const gridMap = layout.width >= 700;
  const islandSize = layout.isCompactMobile ? 112 : layout.isMobile ? 126 : 140;

  return (
    <PlaygroundBackdrop variant="sky">
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View
          style={[
            styles.headerShell,
            { maxWidth: layout.containerMaxWidth, paddingHorizontal: layout.horizontalPadding },
          ]}
        >
          <View style={styles.header}>
            <View>
              <View style={styles.brandRow}>
                {BRAND_LETTERS.map((item, index) => (
                  <Text
                    key={index}
                    style={[
                      styles.brandLetter,
                      layout.isCompactMobile && styles.brandLetterCompact,
                      { color: item.color },
                    ]}
                  >
                    {item.char}
                  </Text>
                ))}
              </View>
              <Text style={styles.tagline}>Entdecke deine Welt.</Text>
            </View>

            {inlineHeader && (
              <View style={styles.mascotInlineWrap}>
                <WortiMascot
                  mood={mascotMood}
                  size="sm"
                  speech={activeSpeech}
                  onPress={handleMascotPress}
                />
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Elternbereich"
              onPress={() => {
                setInteractionTick((t) => t + 1);
                setGateVisible(true);
              }}
              style={({ pressed }) => [styles.parentBtn, pressed && styles.pressed]}
            >
              <Ionicons name="settings-outline" size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>

          {!inlineHeader && (
            <View style={styles.mascotBannerWrap}>
              <WortiMascot
                mood={mascotMood}
                size="sm"
                speech={activeSpeech}
                onPress={handleMascotPress}
              />
            </View>
          )}
        </View>

        {/* The adventure map: every island is a world to explore, in any order. */}
        <ScrollView
          style={styles.mapScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.mapContent,
            { maxWidth: layout.containerMaxWidth, paddingHorizontal: layout.horizontalPadding },
          ]}
        >
          {gridMap ? (
            <View style={styles.mapGrid}>
              {WORLDS.map((world, index) => (
                <WorldIsland
                  key={world.id}
                  world={world}
                  stars={worldStars[world.id]}
                  size={islandSize}
                  index={index}
                  onPress={() => handleWorldPress(world)}
                />
              ))}
            </View>
          ) : (
            WORLDS.map((world, index) => {
              const onRight = index % 2 === 1;
              const isLast = index === WORLDS.length - 1;
              return (
                <View
                  key={world.id}
                  style={[styles.mapRow, index > 0 && { marginTop: -Math.round(islandSize * 0.2) }]}
                >
                  {onRight ? isLast ? <View style={styles.pathArea} /> : <PathDots mirrored /> : null}
                  <WorldIsland
                    world={world}
                    stars={worldStars[world.id]}
                    size={islandSize}
                    index={index}
                    onPress={() => handleWorldPress(world)}
                  />
                  {onRight ? null : isLast ? <View style={styles.pathArea} /> : <PathDots mirrored={false} />}
                </View>
              );
            })
          )}
        </ScrollView>

        <BottomNavBar activeTab="discover" />

        <ParentGateModal
          visible={gateVisible}
          onClose={() => setGateVisible(false)}
          onSuccess={() => {
            setGateVisible(false);
            router.push('/settings');
          }}
        />
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  headerShell: {
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    gap: Spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  brandLetter: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandLetterCompact: {
    fontSize: 28,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: -2,
  },
  parentBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  mascotBannerWrap: {
    marginVertical: Spacing.xs,
    alignItems: 'center',
  },
  mascotInlineWrap: {
    flex: 1,
    maxWidth: 480,
    alignItems: 'center',
  },
  mapScroll: {
    flex: 1,
  },
  mapContent: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  mapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: Spacing.xl,
    rowGap: Spacing.lg,
    paddingTop: Spacing.md,
  },
  mapRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: '4%',
  },
  pathArea: {
    flex: 1,
  },
  pathDot: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CFE2F3',
  },
});

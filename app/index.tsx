import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HivdaCharacter } from '../src/components/character';
import { PlaygroundBackdrop } from '../src/components/games';
import { getInstructionAudio } from '../src/core/content/repository';
import { getOpeningScene, type OpeningLine } from '../src/features/companion';
import { useAppStore } from '../src/stores/useAppStore';
import { Colors, Radii, Shadows } from '../src/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const BRAND_LETTERS = [
  { char: 'w', color: Colors.blue },
  { char: 'o', color: Colors.orange },
  { char: 'r', color: Colors.green },
  { char: 't', color: Colors.purple },
  { char: 'i', color: Colors.pink },
];

/** Each line stays at least this long, so the gesture is seen even without a voice. */
const MIN_LINE_MS = 1700;
/** A line never holds the scene longer than this, whatever the speech engine does. */
const MAX_LINE_MS = 7000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * The opening screen: the child's own figure says hello, opens her arms and
 * cheers, then the adventure map follows by itself. Nothing has to be read or
 * tapped; the big play button only skips ahead.
 */
export default function OpeningScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const initialized = useAppStore((s) => s.initialized);
  const playSteps = useAppStore((s) => s.playSteps);
  const stopAudio = useAppStore((s) => s.stopAudio);
  const markSessionWelcomeSpoken = useAppStore((s) => s.markSessionWelcomeSpoken);
  // Greeted already in this session (e.g. the page was opened again): go straight on.
  const alreadyWelcomed = useRef(useAppStore.getState().hasSpokenSessionWelcome).current;

  const [line, setLine] = useState<OpeningLine | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [waveSignal, setWaveSignal] = useState(0);
  const leavingRef = useRef(false);
  const bubblePop = useRef(new Animated.Value(0)).current;
  const playPulse = useRef(new Animated.Value(1)).current;

  const goHome = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    router.replace('/home' as never);
  }, [router]);

  // The scene: three short lines, each with its own gesture.
  useEffect(() => {
    if (!initialized || alreadyWelcomed) return undefined;
    let cancelled = false;
    void (async () => {
      const { settings, welcomeIsMissYou } = useAppStore.getState();
      const scene = getOpeningScene(settings.childName, welcomeIsMissYou);
      markSessionWelcomeSpoken();
      await wait(500);
      for (let i = 0; i < scene.length; i += 1) {
        if (cancelled) return;
        setLine(scene[i]);
        setLineIndex(i);
        const speaking = playSteps(
          [
            {
              kind: 'speech',
              text: scene[i].text,
              fallbackAudio: i === 0 ? getInstructionAudio('greeting') : undefined,
            },
          ],
          `opening:${i}`,
        ).catch(() => undefined);
        await Promise.all([Promise.race([speaking, wait(MAX_LINE_MS)]), wait(MIN_LINE_MS)]);
        if (cancelled) return;
        await wait(260);
      }
      await wait(800);
      if (!cancelled) goHome();
    })();
    return () => {
      cancelled = true;
    };
  }, [initialized, alreadyWelcomed, playSteps, markSessionWelcomeSpoken, goHome]);

  // Each new line pops its bubble.
  useEffect(() => {
    if (!line) return;
    bubblePop.setValue(0);
    Animated.spring(bubblePop, {
      toValue: 1,
      friction: 5,
      tension: 120,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [line, bubblePop]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(playPulse, {
          toValue: 1.1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(playPulse, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [playPulse]);

  if (alreadyWelcomed) {
    return <Redirect href="/home" />;
  }

  const figureHeight = Math.round(Math.min(400, Math.max(210, height * 0.45)));
  const lastLine = lineIndex >= 2;

  return (
    <PlaygroundBackdrop variant="sky">
      <SafeAreaView style={styles.safe}>
        <View style={styles.brandRow}>
          {BRAND_LETTERS.map((item) => (
            <Text key={item.char} style={[styles.brandLetter, { color: item.color }]}>
              {item.char}
            </Text>
          ))}
        </View>

        <View style={styles.stage}>
          <View style={styles.bubbleSlot}>
            {line ? (
              <Animated.View
                style={[
                  styles.bubble,
                  {
                    opacity: bubblePop,
                    transform: [
                      { scale: bubblePop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
                    ],
                  },
                ]}
              >
                <Text style={styles.bubbleText}>{line.text}</Text>
                <View style={styles.bubbleTail} />
              </Animated.View>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={line?.text ?? 'Hallo!'}
            onPress={() => setWaveSignal((n) => n + 1)}
          >
            <HivdaCharacter
              variant="full"
              size={figureHeight}
              mood={lastLine ? 'celebrate' : 'happy'}
              gesture={line?.gesture}
              waveSignal={waveSignal}
            />
          </Pressable>
        </View>

        <Animated.View style={[styles.playWrap, { transform: [{ scale: playPulse }] }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Los geht's"
            onPress={() => {
              stopAudio();
              goHome();
            }}
            style={({ pressed }) => [styles.playBtn, pressed && styles.pressed]}
          >
            <Ionicons name="play" size={44} color="#FFFFFF" style={styles.playIcon} />
          </Pressable>
        </Animated.View>
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 18,
  },
  brandRow: {
    flexDirection: 'row',
    marginTop: 14,
  },
  brandLetter: {
    fontSize: 46,
    fontWeight: '900',
    letterSpacing: -1,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  bubbleSlot: {
    minHeight: 96,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bubble: {
    maxWidth: 440,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 2.5,
    borderColor: '#F6C6D3',
    ...Shadows.card,
  },
  bubbleText: {
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '900',
    textAlign: 'center',
    color: Colors.textPrimary,
  },
  bubbleTail: {
    position: 'absolute',
    bottom: -9,
    alignSelf: 'center',
    width: 16,
    height: 16,
    backgroundColor: Colors.surface,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: '#F6C6D3',
    transform: [{ rotate: '45deg' }],
  },
  playWrap: {
    marginTop: 6,
  },
  playBtn: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.green,
    borderWidth: 5,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  playIcon: {
    marginLeft: 6,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },
});

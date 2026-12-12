import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, ScreenHeader } from '../../src/components';
import {
  CelebrationBurst,
  GameProgressStars,
  PlaygroundBackdrop,
  SessionRewardModal,
  WortiMascot,
  type MascotMood,
} from '../../src/components/games';
import type { PlayStep } from '../../src/core/audio';
import {
  formatGermanDisplay,
  getAllWords,
  getCategoryById,
  getInstructionAudio,
  getWordMedia,
  getWordsByCategory,
} from '../../src/core/content/repository';
import { generateBalloonPopRound } from '../../src/features/games/gameEngine';
import { getPraisePhrase, getTryAgainPhrase, normalizeChildName } from '../../src/features/companion';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, getArticleColor, Radii, Shadows, Spacing } from '../../src/theme';
import type { BalloonItem, BalloonPopRound, Word } from '../../src/types';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const SESSION_GOAL = 5;

interface FloatingBalloonProps {
  item: BalloonItem;
  size: number;
  offsetY: number;
  isWrong: boolean;
  isWinner: boolean;
  isHint: boolean;
  disabled: boolean;
  onPop: () => void;
}

function FloatingBalloon({
  item,
  size,
  offsetY,
  isWrong,
  isWinner,
  isHint,
  disabled,
  onPop,
}: FloatingBalloonProps) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const popScale = useRef(new Animated.Value(1)).current;
  const popOpacity = useRef(new Animated.Value(1)).current;
  const wobbleX = useRef(new Animated.Value(0)).current;
  const hintAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: item.bobDuration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: item.bobDuration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [item.bobDuration, floatAnim]);

  useEffect(() => {
    if (isWinner) {
      Animated.parallel([
        Animated.sequence([
          Animated.timing(popScale, {
            toValue: 1.32,
            duration: 130,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(popScale, {
            toValue: 0.05,
            duration: 180,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.timing(popOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    } else if (isWrong) {
      wobbleX.setValue(0);
      Animated.sequence([
        Animated.timing(wobbleX, { toValue: -9, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wobbleX, { toValue: 9, duration: 60, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wobbleX, { toValue: -6, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wobbleX, { toValue: 0, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
    } else {
      popScale.setValue(1);
      popOpacity.setValue(1);
    }
  }, [isWinner, isWrong, popScale, popOpacity, wobbleX]);

  useEffect(() => {
    if (!isHint) {
      hintAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintAnim, { toValue: 1, duration: 480, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(hintAnim, { toValue: 0, duration: 480, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isHint, hintAnim]);

  const media = getWordMedia(item.word.id);
  const img = media.image ?? media.thumbnail;

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [offsetY, offsetY - 14],
  });
  const sway = floatAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-3deg', '3deg', '-3deg'],
  });
  const hintScale = hintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });

  const photoBoxSize = Math.floor(size * 0.78);
  const balloonHeight = Math.floor(size * 1.16);

  return (
    <Animated.View
      style={[
        styles.balloonColumn,
        {
          width: size,
          opacity: isWrong ? 0.34 : popOpacity,
          transform: [
            { translateY },
            { translateX: wobbleX },
            { rotate: sway },
            { scale: isWrong ? 0.84 : isHint ? hintScale : popScale },
          ],
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${formatGermanDisplay(item.word.german.fullName)} Ballon`}
        disabled={disabled || isWrong || isWinner}
        onPress={onPop}
        style={[
          styles.balloonShell,
          {
            width: size,
            height: balloonHeight,
            borderRadius: size * 0.52,
            backgroundColor: item.color,
            borderColor: isHint ? Colors.orange : '#FFFFFF',
            borderWidth: isHint ? 5 : 3.5,
          },
        ]}
      >
        <View style={styles.shineDot} />
        <View
          style={[
            styles.photoWindow,
            {
              width: photoBoxSize,
              height: photoBoxSize,
            },
          ]}
        >
          {img ? (
            <Image
              source={img}
              style={styles.balloonPhoto}
              contentFit="contain"
              transition={140}
            />
          ) : null}
        </View>
        {isHint ? (
          <View style={styles.hintSparkBadge}>
            <Ionicons name="sparkles" size={16} color="#FFFFFF" />
          </View>
        ) : null}
      </Pressable>

      {/* Balloon Knot & String */}
      <View style={[styles.knot, { borderBottomColor: item.color }]} />
      <View style={styles.stringLine} />
    </Animated.View>
  );
}

export default function BalloonPopScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const playSteps = useAppStore((s) => s.playSteps);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const pool = useMemo(() => {
    const catWords = category ? getWordsByCategory(category) : [];
    return catWords.length >= 2 ? catWords : getAllWords();
  }, [category]);

  const catInfo = useMemo(() => (category ? getCategoryById(category) : undefined), [category]);

  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [round, setRound] = useState<BalloonPopRound | null>(() =>
    generateBalloonPopRound(pool, settings.gameChoices, []),
  );
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [stars, setStars] = useState(0);
  const [streak, setStreak] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);
  const [showReward, setShowReward] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');

  const loggedWrongRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const playPrompt = useCallback(
    (target: Word) => {
      const woIst = getInstructionAudio('wo_ist');
      const pron = getWordMedia(target.id).pronunciation;
      if (settings.speechEngine === 'device') {
        void playSteps(
          [
            {
              kind: 'speech',
              text: `Wo ist ${target.german.fullName}?`,
              fallbackAudio: woIst,
            },
          ],
          `balloon-prompt:${target.id}`,
        );
      } else {
        void playSteps(
          [
            { kind: 'audio', source: woIst },
            { kind: 'audio', source: pron },
          ],
          `balloon-prompt:${target.id}`,
        );
      }
    },
    [playSteps, settings.speechEngine],
  );

  useEffect(() => {
    if (round?.target && !showReward) {
      setMascotMood('idle');
      playPrompt(round.target);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopAudio();
    };
  }, [round, showReward, playPrompt, stopAudio]);

  const startNextRound = useCallback(
    (lastTargetId: string) => {
      const nextRecent = [lastTargetId, ...recentIds].slice(0, 14);
      setRecentIds(nextRecent);
      setWrongIds([]);
      setSolved(false);
      loggedWrongRef.current = false;
      setRound(generateBalloonPopRound(pool, settings.gameChoices, nextRecent));
    },
    [pool, recentIds, settings.gameChoices],
  );

  const restartSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowReward(false);
    setStars(0);
    setPracticedWords([]);
    setWrongIds([]);
    setSolved(false);
    loggedWrongRef.current = false;
    setRound(generateBalloonPopRound(pool, settings.gameChoices, recentIds));
  }, [pool, recentIds, settings.gameChoices]);

  const handlePop = (item: BalloonItem) => {
    if (!round || solved || showReward) return;
    if (item.word.id === round.target.id) {
      setSolved(true);
      setMascotMood('celebrate');
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      const nextStars = stars + 1;
      setStars(nextStars);
      setStreak((s) => s + 1);
      setBurstTrigger((b) => b + 1);
      setPracticedWords((prev) =>
        prev.some((w) => w.id === round.target.id) ? prev : [...prev, round.target],
      );

      const childName = normalizeChildName(settings.childName);
      const praise = getPraisePhrase(childName);
      const media = getWordMedia(round.target.id);
      const steps: PlayStep[] = [
        { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
        {
          kind: 'speech',
          text: `${praise} ${formatGermanDisplay(round.target.german.fullName)}`,
          fallbackAudio: media.pronunciation,
        },
      ];
      if (round.target.hasNaturalSound && media.naturalSound) {
        steps.push({ kind: 'audio', source: media.naturalSound, rate: 1.0 });
      }
      void playSteps(steps, `balloon-win:${round.target.id}`);
      void recordGameOutcome('balloon_pop', round.target.id, category ?? null, true);

      timerRef.current = setTimeout(() => {
        if (nextStars >= SESSION_GOAL) {
          setShowReward(true);
        } else {
          startNextRound(round.target.id);
        }
      }, 1750);
    } else if (!wrongIds.includes(item.word.id)) {
      setWrongIds((prev) => [...prev, item.word.id]);
      setStreak(0);
      setMascotMood('encourage');
      if (!loggedWrongRef.current) {
        loggedWrongRef.current = true;
        void recordGameOutcome('balloon_pop', round.target.id, category ?? null, false);
      }
      const retryText = getTryAgainPhrase(normalizeChildName(settings.childName));
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${retryText} ${formatGermanDisplay(round.target.german.fullName)}`,
            fallbackAudio: getWordMedia(round.target.id).pronunciation,
          },
        ],
        `balloon-retry:${round.target.id}`,
      );
    }
  };

  if (!round) {
    return (
      <PlaygroundBackdrop variant="sky">
        <SafeAreaView style={styles.safe} edges={['top']}>
          <ScreenHeader
            title="Ballon-Pop!"
            accentColor={Colors.blue}
            maxWidth={layout.narrowMaxWidth}
          />
          <EmptyState
            icon="balloon-outline"
            iconColor={Colors.blue}
            title="Nicht genug Wörter"
            description="Für dieses Spiel werden mindestens zwei Wörter benötigt."
          />
        </SafeAreaView>
      </PlaygroundBackdrop>
    );
  }

  const balloonCount = round.balloons.length;
  const balloonSize =
    balloonCount <= 2
      ? Math.min(184, Math.floor((layout.effectiveContentWidth - 32) / 2))
      : balloonCount === 3
        ? Math.min(162, Math.floor((layout.effectiveContentWidth - 28) / 2.1))
        : Math.min(156, Math.floor((layout.effectiveContentWidth - 32) / 2.15));

  const winnerMedia = getWordMedia(round.target.id);
  const winnerImg = winnerMedia.image ?? winnerMedia.thumbnail;
  const targetArticleColor = getArticleColor(round.target.german.article);

  return (
    <PlaygroundBackdrop variant="sky">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Ballon-Pop!"
          subtitle={catInfo?.germanTitle}
          accentColor={Colors.blue}
          maxWidth={layout.narrowMaxWidth}
          rightSlot={
            <View style={styles.streakBadge}>
              <Ionicons name="flame" size={16} color={Colors.orange} />
              <Text style={styles.streakText}>{streak}</Text>
            </View>
          }
        />

        <View style={[styles.shell, { maxWidth: layout.narrowMaxWidth }]}>
          <CelebrationBurst trigger={burstTrigger} />

          <View style={styles.starsWrap}>
            <GameProgressStars total={SESSION_GOAL} filled={stars} accentColor={Colors.blue} />
          </View>

          <View style={[styles.mascotWrap, { paddingHorizontal: layout.horizontalPadding }]}>
            <WortiMascot
              mood={mascotMood}
              size="sm"
              speech={
                solved
                  ? `${getPraisePhrase(normalizeChildName(settings.childName))} ${formatGermanDisplay(round.target.german.fullName)}!`
                  : `${normalizeChildName(settings.childName)}, wo ist ${round.target.german.fullName}?`
              }
              onPress={() => playPrompt(round.target)}
            />
          </View>

          <View style={styles.skyStage}>
            {solved && winnerImg ? (
              <View style={styles.winnerReveal}>
                <View style={styles.winnerFrame}>
                  <Image
                    source={winnerImg}
                    style={styles.winnerPhoto}
                    contentFit="contain"
                    transition={140}
                  />
                </View>
                <View style={[styles.winnerBanner, { backgroundColor: targetArticleColor }]}>
                  <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
                  <Text style={styles.winnerText}>
                    {formatGermanDisplay(round.target.german.fullName)}
                  </Text>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.balloonsGrid,
                  {
                    gap: layout.gridGap + 4,
                    paddingHorizontal: layout.horizontalPadding,
                  },
                ]}
              >
                {round.balloons.map((item, idx) => {
                  const isWrong = wrongIds.includes(item.word.id);
                  const isWinner = solved && item.word.id === round.target.id;
                  const isHint =
                    !solved &&
                    item.word.id === round.target.id &&
                    (wrongIds.length >= 2 || wrongIds.length >= balloonCount - 1);
                  const staggerOffset = idx % 2 === 0 ? -8 : 10;

                  return (
                    <FloatingBalloon
                      key={`${round.target.id}-${item.word.id}`}
                      item={item}
                      size={balloonSize}
                      offsetY={staggerOffset}
                      isWrong={isWrong}
                      isWinner={isWinner}
                      isHint={isHint}
                      disabled={solved}
                      onPop={() => handlePop(item)}
                    />
                  );
                })}
              </View>
            )}
          </View>
        </View>

        <SessionRewardModal
          visible={showReward}
          title="Ballon-Meister!"
          subtitle="Diese Ballons hast du platzen lassen:"
          accentColor={Colors.blue}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: word.hasNaturalSound,
              tag: `balloon-reward:${word.id}`,
            })
          }
          onPlayAgain={restartSession}
          onBackToHub={() => router.back()}
        />
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  shell: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  streakText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  starsWrap: {
    paddingVertical: Spacing.xs,
  },
  mascotWrap: {
    paddingVertical: Spacing.xs,
    alignItems: 'center',
  },
  skyStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: Spacing.md,
  },
  balloonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: 480,
  },
  balloonColumn: {
    alignItems: 'center',
  },
  balloonShell: {
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.floating,
  },
  shineDot: {
    position: 'absolute',
    top: 14,
    left: 20,
    width: 18,
    height: 10,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.45)',
    transform: [{ rotate: '-28deg' }],
  },
  photoWindow: {
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: 5,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  balloonPhoto: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  hintSparkBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  knot: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderBottomWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -2,
  },
  stringLine: {
    width: 2.5,
    height: 26,
    backgroundColor: 'rgba(30, 41, 59, 0.25)',
    borderRadius: 2,
  },
  winnerReveal: {
    alignItems: 'center',
    gap: 14,
  },
  winnerFrame: {
    width: 236,
    height: 236,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    padding: 8,
    borderWidth: 5,
    borderColor: Colors.success,
    backgroundColor: Colors.surface,
    ...Shadows.floating,
  },
  winnerPhoto: {
    width: '100%',
    height: '100%',
    borderRadius: Radii.lg,
  },
  winnerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.floating,
  },
  winnerText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});

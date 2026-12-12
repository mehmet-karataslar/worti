import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import {
  CelebrationBurst,
  GameProgressStars,
  PlaygroundBackdrop,
  SessionRewardModal,
  WortiMascot,
  type MascotMood,
} from '../../src/components/games';
import { getInstructionAudio, getWordById, getWordMedia } from '../../src/core/content/repository';
import { getPraisePhrase, normalizeChildName } from '../../src/features/companion';
import {
  GERMAN_NUMBERS,
  formatCountPhrase,
  generateCountGameRound,
  type CountGameRound,
} from '../../src/features/learning';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';
import type { Word } from '../../src/types';

const SESSION_GOAL = 5;

export default function FruitBasketGameScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const childName = normalizeChildName(settings.childName);
  const maxTarget = settings.gameChoices === 2 ? 5 : settings.gameChoices === 3 ? 7 : 10;

  const [recentValues, setRecentValues] = useState<number[]>([]);
  const [round, setRound] = useState<CountGameRound | null>(() =>
    generateCountGameRound(maxTarget, 3, []),
  );
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [stars, setStars] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);
  const [showReward, setShowReward] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const speakGoal = useCallback(
    (r: CountGameRound) => {
      void playSteps(
        [{ kind: 'speech', text: `${childName}, ich möchte ${formatCountPhrase(r.target.value, r.item)}!` }],
        `basket-goal:${r.target.value}:${r.item.id}`,
      );
    },
    [childName, playSteps],
  );

  useEffect(() => {
    if (round && !showReward) {
      setMascotMood('idle');
      speakGoal(round);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopAudio();
    };
  }, [round, showReward, speakGoal, stopAudio]);

  const startNextRound = useCallback(
    (lastValue: number) => {
      const nextRecent = [lastValue, ...recentValues].slice(0, 6);
      setRecentValues(nextRecent);
      setPickedIndices([]);
      setSolved(false);
      setRound(generateCountGameRound(maxTarget, 3, nextRecent));
    },
    [maxTarget, recentValues],
  );

  const restartSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowReward(false);
    setStars(0);
    setPracticedWords([]);
    setPickedIndices([]);
    setSolved(false);
    setRound(generateCountGameRound(maxTarget, 3, recentValues));
  }, [maxTarget, recentValues]);

  const handleFruitTap = (slotIdx: number) => {
    if (!round || solved || showReward || pickedIndices.includes(slotIdx)) return;

    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const nextPicked = [...pickedIndices, slotIdx];
    setPickedIndices(nextPicked);
    const countNow = nextPicked.length;
    const stepWord = GERMAN_NUMBERS[countNow]?.german ?? String(countNow);

    if (countNow >= round.target.value) {
      setSolved(true);
      setMascotMood('celebrate');
      const nextStars = stars + 1;
      setStars(nextStars);
      setBurstTrigger((b) => b + 1);

      const wordObj = getWordById(round.item.wordId);
      if (wordObj) {
        setPracticedWords((prev) =>
          prev.some((w) => w.id === wordObj.id) ? prev : [...prev, wordObj],
        );
      }

      const praise = getPraisePhrase(childName);
      void playSteps(
        [
          { kind: 'speech', text: `${stepWord}!` },
          { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${praise} ${formatCountPhrase(round.target.value, round.item)}!`,
          },
        ],
        `basket-win:${round.target.value}`,
      );
      void recordGameOutcome('fruit_basket', round.item.wordId, 'fruit', true);

      timerRef.current = setTimeout(() => {
        if (nextStars >= SESSION_GOAL) {
          setShowReward(true);
        } else {
          startNextRound(round.target.value);
        }
      }, 1750);
    } else {
      void playSteps([{ kind: 'speech', text: stepWord }], `basket-step:${countNow}`);
    }
  };

  const totalBoardSlots = useMemo(() => {
    if (!round) return 0;
    return Math.min(12, round.target.value + 3);
  }, [round]);

  if (!round) return null;

  const media = getWordMedia(round.item.wordId);
  const fruitImg = media.thumbnail ?? media.image;
  const tileSize = totalBoardSlots <= 6 ? 88 : totalBoardSlots <= 9 ? 76 : 66;

  return (
    <PlaygroundBackdrop variant="meadow">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Früchte-Korb"
          accentColor={Colors.pink}
          maxWidth={layout.narrowMaxWidth}
        />

        <View style={[styles.shell, { maxWidth: layout.narrowMaxWidth }]}>
          <CelebrationBurst trigger={burstTrigger} />

          <View style={styles.starsWrap}>
            <GameProgressStars total={SESSION_GOAL} filled={stars} accentColor={Colors.pink} />
          </View>

          <View style={[styles.mascotWrap, { paddingHorizontal: layout.horizontalPadding }]}>
            <WortiMascot
              mood={mascotMood}
              size="sm"
              speech={
                solved
                  ? `Danke, ${childName}! ${formatCountPhrase(round.target.value, round.item)}!`
                  : `${childName}, ich möchte ${formatCountPhrase(round.target.value, round.item)}!`
              }
              onPress={() => speakGoal(round)}
            />
          </View>

          {/* Picnic Basket Counter Card */}
          <View style={[styles.basketCard, { marginHorizontal: layout.horizontalPadding }]}>
            <View style={styles.basketHeader}>
              <Ionicons name="basket" size={26} color={Colors.orange} />
              <Text style={styles.basketTitle}>
                Korb: {pickedIndices.length} / {round.target.value} {round.item.plural}
              </Text>
            </View>
            <View style={styles.basketSlotsRow}>
              {Array.from({ length: round.target.value }).map((_, idx) => {
                const filled = idx < pickedIndices.length;
                return (
                  <View
                    key={idx}
                    style={[
                      styles.basketSlot,
                      filled && { borderColor: Colors.success, backgroundColor: '#EEF9EE' },
                    ]}
                  >
                    {filled && fruitImg ? (
                      <Image source={fruitImg} style={styles.basketImg} contentFit="contain" />
                    ) : (
                      <Text style={styles.slotNum}>{idx + 1}</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {/* Fruit Picking Grid */}
          <View
            style={[
              styles.boardGrid,
              {
                paddingHorizontal: layout.horizontalPadding,
                gap: layout.gridGap,
              },
            ]}
          >
            {Array.from({ length: totalBoardSlots }).map((_, slotIdx) => {
              const picked = pickedIndices.includes(slotIdx);
              return (
                <Pressable
                  key={`${round.target.value}-${round.item.id}-${slotIdx}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${round.item.germanLabel} in den Korb legen`}
                  disabled={picked || solved}
                  onPress={() => handleFruitTap(slotIdx)}
                  style={({ pressed }) => [
                    styles.fruitBtn,
                    { width: tileSize, height: tileSize },
                    picked && styles.fruitBtnPicked,
                    pressed && !picked && styles.pressed,
                  ]}
                >
                  {fruitImg ? (
                    <Image source={fruitImg} style={styles.fruitImg} contentFit="contain" />
                  ) : null}
                  {picked ? (
                    <View style={styles.pickedBadge}>
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <SessionRewardModal
          visible={showReward}
          title="Korb-Meister!"
          subtitle="Diese Früchte hast du gesammelt:"
          accentColor={Colors.pink}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: false,
              tag: `basket-reward:${word.id}`,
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
  starsWrap: {
    paddingVertical: Spacing.xs,
  },
  mascotWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  basketCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: 12,
    borderWidth: 2.5,
    borderColor: Colors.orange,
    gap: 8,
    marginVertical: Spacing.xs,
    ...Shadows.floating,
  },
  basketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  basketTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  basketSlotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  basketSlot: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  basketImg: {
    width: '100%',
    height: '100%',
  },
  slotNum: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  boardGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    paddingBottom: Spacing.md,
  },
  fruitBtn: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 6,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...Shadows.card,
  },
  fruitBtnPicked: {
    opacity: 0.35,
    transform: [{ scale: 0.9 }],
  },
  fruitImg: {
    width: '100%',
    height: '100%',
  },
  pickedBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  pressed: {
    transform: [{ scale: 0.93 }],
  },
});

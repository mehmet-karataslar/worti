import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { getPraisePhrase, getTryAgainPhrase, normalizeChildName } from '../../src/features/companion';
import {
  GERMAN_NUMBERS,
  formatCountPhrase,
  generateCountGameRound,
  type CountGameRound,
  type GermanNumberItem,
} from '../../src/features/learning';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';
import type { Word } from '../../src/types';

const SESSION_GOAL = 5;

export default function CountFruitsGameScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const childName = normalizeChildName(settings.childName);
  const maxNumber = settings.gameChoices === 2 ? 6 : 10;

  const [recentValues, setRecentValues] = useState<number[]>([]);
  const [round, setRound] = useState<CountGameRound | null>(() =>
    generateCountGameRound(maxNumber, settings.gameChoices, []),
  );
  const [tappedFruits, setTappedFruits] = useState<number[]>([]);
  const [wrongValues, setWrongValues] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [stars, setStars] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);
  const [showReward, setShowReward] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');

  const loggedWrongRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const speakPrompt = useCallback(
    (r: CountGameRound) => {
      void playSteps(
        [{ kind: 'speech', text: `${childName}, wie viele ${r.item.plural} siehst du?` }],
        `count-prompt:${r.target.value}:${r.item.id}`,
      );
    },
    [childName, playSteps],
  );

  useEffect(() => {
    if (round && !showReward) {
      setMascotMood('idle');
      speakPrompt(round);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopAudio();
    };
  }, [round, showReward, speakPrompt, stopAudio]);

  const startNextRound = useCallback(
    (lastValue: number) => {
      const nextRecent = [lastValue, ...recentValues].slice(0, 6);
      setRecentValues(nextRecent);
      setTappedFruits([]);
      setWrongValues([]);
      setSolved(false);
      loggedWrongRef.current = false;
      setRound(generateCountGameRound(maxNumber, settings.gameChoices, nextRecent));
    },
    [maxNumber, recentValues, settings.gameChoices],
  );

  const restartSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowReward(false);
    setStars(0);
    setPracticedWords([]);
    setTappedFruits([]);
    setWrongValues([]);
    setSolved(false);
    loggedWrongRef.current = false;
    setRound(generateCountGameRound(maxNumber, settings.gameChoices, recentValues));
  }, [maxNumber, recentValues, settings.gameChoices]);

  const handleFruitAidTap = (idx: number) => {
    if (solved) return;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setTappedFruits((prev) => {
      const next = prev.includes(idx) ? prev : [...prev, idx];
      const n = prev.includes(idx) ? idx + 1 : next.length;
      const word = GERMAN_NUMBERS[n]?.german ?? String(n);
      void playSteps([{ kind: 'speech', text: word }], `count-aid:${n}`);
      return next;
    });
  };

  const handleNumberPick = (choice: GermanNumberItem) => {
    if (!round || solved || showReward) return;
    if (choice.value === round.target.value) {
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
          { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${praise} ${formatCountPhrase(round.target.value, round.item)}!`,
          },
        ],
        `count-win:${round.target.value}`,
      );
      void recordGameOutcome('count_fruits', round.item.wordId, 'fruit', true);

      timerRef.current = setTimeout(() => {
        if (nextStars >= SESSION_GOAL) {
          setShowReward(true);
        } else {
          startNextRound(round.target.value);
        }
      }, 1750);
    } else if (!wrongValues.includes(choice.value)) {
      setWrongValues((prev) => [...prev, choice.value]);
      setMascotMood('encourage');
      if (!loggedWrongRef.current) {
        loggedWrongRef.current = true;
        void recordGameOutcome('count_fruits', round.item.wordId, 'fruit', false);
      }
      const retry = getTryAgainPhrase(childName);
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 },
          { kind: 'speech', text: `Das ist ${choice.german}. ${retry}` },
        ],
        `count-miss:${choice.value}`,
      );
    }
  };

  if (!round) return null;

  const media = getWordMedia(round.item.wordId);
  const fruitImg = media.thumbnail ?? media.image;
  const fruitSize = round.target.value <= 4 ? 82 : round.target.value <= 7 ? 70 : 60;

  return (
    <PlaygroundBackdrop variant="sunset">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Zähl mit!"
          accentColor={Colors.orange}
          maxWidth={layout.narrowMaxWidth}
        />

        <View style={[styles.shell, { maxWidth: layout.narrowMaxWidth }]}>
          <CelebrationBurst trigger={burstTrigger} />

          <View style={styles.starsWrap}>
            <GameProgressStars total={SESSION_GOAL} filled={stars} accentColor={Colors.orange} />
          </View>

          <View style={[styles.mascotWrap, { paddingHorizontal: layout.horizontalPadding }]}>
            <WortiMascot
              mood={mascotMood}
              size="sm"
              speech={
                solved
                  ? `${getPraisePhrase(childName)} ${formatCountPhrase(round.target.value, round.item)}!`
                  : `${childName}, wie viele ${round.item.plural} siehst du?`
              }
              onPress={() => speakPrompt(round)}
            />
          </View>

          {/* Visual Fruit Display (Tap to count aid!) */}
          <View style={[styles.showcaseCard, { marginHorizontal: layout.horizontalPadding }]}>
            <View style={styles.fruitsGrid}>
              {Array.from({ length: round.target.value }).map((_, idx) => {
                const aidCounted = tappedFruits.includes(idx);
                return (
                  <Pressable
                    key={`${round.target.value}-${round.item.id}-${idx}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${round.item.germanLabel} antippen zum Zählen`}
                    onPress={() => handleFruitAidTap(idx)}
                    style={[
                      styles.fruitTile,
                      { width: fruitSize, height: fruitSize },
                      aidCounted && styles.fruitTileAid,
                    ]}
                  >
                    {fruitImg ? (
                      <Image source={fruitImg} style={styles.fruitImg} contentFit="contain" />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.aidHint}>Tipp: Tippe auf die Früchte zum Mit-Zählen!</Text>
          </View>

          {/* Big Number Choice Pills */}
          <View style={[styles.choicesRow, { paddingHorizontal: layout.horizontalPadding }]}>
            {round.choices.map((choice) => {
              const isWrong = wrongValues.includes(choice.value);
              const isWinner = solved && choice.value === round.target.value;
              const isHint =
                !solved &&
                choice.value === round.target.value &&
                (wrongValues.length >= 2 || wrongValues.length >= round.choices.length - 1);

              return (
                <Pressable
                  key={choice.value}
                  accessibilityRole="button"
                  accessibilityLabel={choice.german}
                  disabled={solved || isWrong}
                  onPress={() => handleNumberPick(choice)}
                  style={({ pressed }) => [
                    styles.choicePill,
                    {
                      backgroundColor: isWinner
                        ? Colors.success
                        : isHint
                          ? Colors.orange
                          : choice.color,
                      opacity: isWrong ? 0.35 : 1,
                    },
                    isHint && styles.hintBorder,
                    pressed && !solved && !isWrong && styles.pressed,
                  ]}
                >
                  <Text style={styles.choiceDigit}>{choice.value}</Text>
                  <Text style={styles.choiceWord}>{choice.german}</Text>
                  {isHint && !solved ? (
                    <View style={styles.sparkleDot}>
                      <Ionicons name="sparkles" size={14} color="#FFFFFF" />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <SessionRewardModal
          visible={showReward}
          title="Zahlen-Profi!"
          subtitle="Diese Früchte hast du gezählt:"
          accentColor={Colors.orange}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: false,
              tag: `count-reward:${word.id}`,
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
  showcaseCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginVertical: Spacing.xs,
    ...Shadows.floating,
  },
  fruitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  fruitTile: {
    borderRadius: Radii.md,
    backgroundColor: Colors.background,
    padding: 5,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  fruitTileAid: {
    borderColor: Colors.orange,
    backgroundColor: '#FFFBEB',
    transform: [{ scale: 1.05 }],
  },
  fruitImg: {
    width: '100%',
    height: '100%',
  },
  aidHint: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  choicesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: Spacing.md,
  },
  choicePill: {
    minWidth: 88,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: Radii.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    position: 'relative',
    ...Shadows.floating,
  },
  hintBorder: {
    borderColor: Colors.textPrimary,
    borderWidth: 4,
  },
  choiceDigit: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 38,
  },
  choiceWord: {
    fontSize: 13,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.95)',
  },
  sparkleDot: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});

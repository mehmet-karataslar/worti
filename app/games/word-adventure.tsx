import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, ScreenHeader } from '../../src/components';
import {
  AnimatedGameCard,
  CelebrationBurst,
  GameProgressStars,
  MysteryBox,
  PlaygroundBackdrop,
  PulsingSoundOrb,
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
import { generateWordAdventureSession } from '../../src/features/games/gameEngine';
import { getPraisePhrase, getTryAgainPhrase, normalizeChildName } from '../../src/features/companion';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, getArticleColor, Radii, Shadows, Spacing } from '../../src/theme';
import type { Word, WordAdventureSession } from '../../src/types';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

type AdventurePhase = 'teach' | 'quiz' | 'celebrate';

export default function WordAdventureScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const progressMap = useAppStore((s) => s.progressMap);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const playWordNaturalSound = useAppStore((s) => s.playWordNaturalSound);
  const playSteps = useAppStore((s) => s.playSteps);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const pool = useMemo(() => {
    const catWords = category ? getWordsByCategory(category) : [];
    return catWords.length >= 2 ? catWords : getAllWords();
  }, [category]);

  const catInfo = useMemo(() => (category ? getCategoryById(category) : undefined), [category]);

  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [session, setSession] = useState<WordAdventureSession | null>(() =>
    generateWordAdventureSession(pool, progressMap, settings.gameChoices, [], Math.random, 3, 5),
  );
  const [phase, setPhase] = useState<AdventurePhase>('teach');
  const [teachIndex, setTeachIndex] = useState(0);
  const [boxTaps, setBoxTaps] = useState(0);
  const [boxOpened, setBoxOpened] = useState(false);

  const [questionIndex, setQuestionIndex] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [stars, setStars] = useState(0);
  const [quizMood, setQuizMood] = useState<MascotMood>('idle');

  const loggedWrongRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardAnim = useRef(new Animated.Value(0)).current;

  const teachWord = session?.teachWords[teachIndex];
  const currentQuestion = session?.questions[questionIndex];

  const speakTeachWord = useCallback(
    (word: Word) => {
      void playWordPronunciation(word, {
        includeNaturalSound: word.hasNaturalSound,
        tag: `adventure-teach:${word.id}`,
      });
    },
    [playWordPronunciation],
  );

  const speakQuizPrompt = useCallback(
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
          `adventure-quiz:${target.id}`,
        );
      } else {
        void playSteps(
          [
            { kind: 'audio', source: woIst },
            { kind: 'audio', source: pron },
          ],
          `adventure-quiz:${target.id}`,
        );
      }
    },
    [playSteps, settings.speechEngine],
  );

  useEffect(() => {
    if (phase === 'teach' && boxOpened && teachWord) {
      cardAnim.setValue(0.6);
      Animated.spring(cardAnim, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
      speakTeachWord(teachWord);
    }
  }, [phase, boxOpened, teachWord, cardAnim, speakTeachWord]);

  useEffect(() => {
    if (phase === 'quiz' && currentQuestion?.target) {
      setQuizMood('idle');
      speakQuizPrompt(currentQuestion.target);
    }
  }, [phase, currentQuestion, speakQuizPrompt]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopAudio();
    };
  }, [stopAudio]);

  const handleBoxTap = () => {
    if (boxOpened || !teachWord) return;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    const nextTaps = boxTaps + 1;
    if (nextTaps >= 2) {
      setBoxTaps(2);
      setBoxOpened(true);
      setBurstTrigger((b) => b + 1);
      void playSteps(
        [{ kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 }],
        `box-open:${teachWord.id}`,
      );
    } else {
      setBoxTaps(nextTaps);
      void playSteps(
        [{ kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 }],
        `box-knock:${teachWord.id}`,
      );
    }
  };

  const selectTeachWord = (idx: number) => {
    setTeachIndex(idx);
    setBoxTaps(0);
    setBoxOpened(false);
  };

  const startFreshSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const learnedIds = session?.teachWords.map((w) => w.id) ?? [];
    const nextRecent = [...learnedIds, ...recentIds].slice(0, 18);
    setRecentIds(nextRecent);
    setSession(
      generateWordAdventureSession(
        pool,
        progressMap,
        settings.gameChoices,
        nextRecent,
        Math.random,
        3,
        5,
      ),
    );
    setPhase('teach');
    setTeachIndex(0);
    setBoxTaps(0);
    setBoxOpened(false);
    setQuestionIndex(0);
    setWrongIds([]);
    setSolved(false);
    setStars(0);
    setQuizMood('idle');
    loggedWrongRef.current = false;
  }, [pool, progressMap, recentIds, session, settings.gameChoices]);

  const handleNextTeach = () => {
    if (!session) return;
    if (teachIndex + 1 < session.teachWords.length) {
      setTeachIndex((idx) => idx + 1);
      setBoxTaps(0);
      setBoxOpened(false);
    } else {
      setPhase('quiz');
      setQuestionIndex(0);
      setWrongIds([]);
      setSolved(false);
      loggedWrongRef.current = false;
    }
  };

  const handleQuizChoice = (choice: Word) => {
    if (!session || !currentQuestion || solved) return;
    const target = currentQuestion.target;

    if (choice.id === target.id) {
      setSolved(true);
      setQuizMood('celebrate');
      setStars((s) => s + 1);
      setBurstTrigger((t) => t + 1);

      const bravo = getPraisePhrase(normalizeChildName(settings.childName));
      const media = getWordMedia(target.id);
      const steps: PlayStep[] = [
        { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
        {
          kind: 'speech',
          text: `${bravo} ${formatGermanDisplay(target.german.fullName)}`,
          fallbackAudio: media.pronunciation,
        },
      ];
      if (target.hasNaturalSound && media.naturalSound) {
        steps.push({ kind: 'audio', source: media.naturalSound, rate: 1.0 });
      }
      void playSteps(steps, `adventure-win:${target.id}`);
      void recordGameOutcome('word_adventure', target.id, category ?? null, true);

      timerRef.current = setTimeout(() => {
        if (questionIndex + 1 >= session.questions.length) {
          setPhase('celebrate');
        } else {
          setQuestionIndex((idx) => idx + 1);
          setWrongIds([]);
          setSolved(false);
          loggedWrongRef.current = false;
        }
      }, 1700);
    } else if (!wrongIds.includes(choice.id)) {
      setWrongIds((prev) => [...prev, choice.id]);
      setQuizMood('encourage');
      if (!loggedWrongRef.current) {
        loggedWrongRef.current = true;
        void recordGameOutcome('word_adventure', target.id, category ?? null, false);
      }
      const retry = getTryAgainPhrase(normalizeChildName(settings.childName));
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${retry} ${formatGermanDisplay(target.german.fullName)}`,
            fallbackAudio: getWordMedia(target.id).pronunciation,
          },
        ],
        `adventure-retry:${target.id}`,
      );
    }
  };

  if (!session) {
    return (
      <PlaygroundBackdrop variant="magic">
        <SafeAreaView style={styles.safe} edges={['top']}>
          <ScreenHeader
            title="Zauber-Kiste"
            accentColor={Colors.purple}
            maxWidth={layout.narrowMaxWidth}
          />
          <EmptyState
            icon="gift-outline"
            iconColor={Colors.purple}
            title="Nicht genug Wörter"
            description="Für dieses Thema werden mindestens zwei Wörter benötigt."
          />
        </SafeAreaView>
      </PlaygroundBackdrop>
    );
  }

  const teachPhotoSize = Math.min(layout.isMobile ? 236 : 290, Math.floor(layout.height * 0.31));
  const boardMaxWidth = layout.gameCardSize * 2 + layout.gridGap + layout.horizontalPadding * 2;
  const totalQuestions = session.questions.length;

  return (
    <PlaygroundBackdrop variant="magic">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Zauber-Kiste"
          subtitle={catInfo?.germanTitle}
          accentColor={Colors.purple}
          maxWidth={layout.narrowMaxWidth}
          rightSlot={
            <View style={styles.phaseBadge}>
              <Ionicons
                name={phase === 'teach' ? 'gift' : 'game-controller'}
                size={15}
                color={Colors.purple}
              />
              <Text style={styles.phaseBadgeText}>
                {phase === 'teach' ? 'Entdecken' : 'Quiz'}
              </Text>
            </View>
          }
        />

        {phase === 'teach' && teachWord ? (
          <ScrollView
            contentContainerStyle={[
              styles.teachContainer,
              { maxWidth: layout.narrowMaxWidth, paddingHorizontal: layout.horizontalPadding },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <CelebrationBurst trigger={burstTrigger} />

            <View style={styles.stepsRow}>
              {session.teachWords.map((w, idx) => {
                const active = idx === teachIndex;
                const done = idx < teachIndex;
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => selectTeachWord(idx)}
                    style={[
                      styles.stepBubble,
                      done && styles.stepBubbleDone,
                      active && styles.stepBubbleActive,
                    ]}
                  >
                    {done ? (
                      <Ionicons name="checkmark" size={16} color={Colors.textOnColor} />
                    ) : (
                      <Text style={[styles.stepNum, active && styles.stepNumActive]}>
                        {idx + 1}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.mascotBoxRow}>
              <WortiMascot
                mood={boxOpened ? 'happy' : 'idle'}
                size="sm"
                speech={
                  boxOpened
                    ? `Schau mal! ${formatGermanDisplay(teachWord.german.fullName)}!`
                    : 'Was steckt wohl in der Kiste?'
                }
                onPress={boxOpened ? () => speakTeachWord(teachWord) : undefined}
              />
            </View>

            {!boxOpened ? (
              <MysteryBox
                taps={boxTaps}
                maxTaps={2}
                color={Colors.purple}
                onTap={handleBoxTap}
              />
            ) : (
              <>
                <Animated.View
                  style={[
                    styles.teachCard,
                    {
                      width: Math.min(layout.effectiveContentWidth, 420),
                      transform: [{ scale: cardAnim }],
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${formatGermanDisplay(teachWord.german.fullName)} anhören`}
                    onPress={() => speakTeachWord(teachWord)}
                    style={styles.teachPhotoFrame}
                  >
                    <Image
                      source={getWordMedia(teachWord.id).image ?? getWordMedia(teachWord.id).thumbnail}
                      style={{ width: teachPhotoSize, height: teachPhotoSize, borderRadius: Radii.lg }}
                      contentFit="cover"
                      transition={160}
                    />
                  </Pressable>

                  <View style={styles.wordTitleRow}>
                    {teachWord.german.article ? (
                      <View
                        style={[
                          styles.articlePill,
                          { backgroundColor: getArticleColor(teachWord.german.article) },
                        ]}
                      >
                        <Text style={styles.articleText}>{teachWord.german.article}</Text>
                      </View>
                    ) : null}
                    <Text style={styles.wordText}>
                      {teachWord.german.singular || formatGermanDisplay(teachWord.german.fullName)}
                    </Text>
                  </View>

                  {settings.showTurkishSubtitle ? (
                    <Text style={styles.turkishHint}>{teachWord.turkish.name}</Text>
                  ) : null}

                  <View style={styles.soundButtonsRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Wort hören"
                      onPress={() =>
                        void playWordPronunciation(teachWord, {
                          includeNaturalSound: false,
                          tag: `adventure-btn:${teachWord.id}`,
                        })
                      }
                      style={({ pressed }) => [
                        styles.soundBtn,
                        { backgroundColor: Colors.blue },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons name="volume-high" size={22} color={Colors.textOnColor} />
                      <Text style={styles.soundBtnText}>Wort hören</Text>
                    </Pressable>

                    {teachWord.hasNaturalSound ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={teachWord.type === 'animal' ? 'Tierlaut' : 'Ton'}
                        onPress={() => void playWordNaturalSound(teachWord)}
                        style={({ pressed }) => [
                          styles.soundBtn,
                          { backgroundColor: Colors.orange },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Ionicons name="musical-notes" size={22} color={Colors.textOnColor} />
                        <Text style={styles.soundBtnText}>
                          {teachWord.type === 'animal' ? 'Tierlaut' : 'Ton'}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </Animated.View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    teachIndex + 1 < session.teachWords.length ? 'Nächste Überraschung' : 'Jetzt spielen'
                  }
                  onPress={handleNextTeach}
                  style={({ pressed }) => [styles.nextBigBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.nextBigBtnText}>
                    {teachIndex + 1 < session.teachWords.length
                      ? 'Nächste Überraschung'
                      : 'Jetzt spielen!'}
                  </Text>
                  <Ionicons
                    name={teachIndex + 1 < session.teachWords.length ? 'arrow-forward' : 'star'}
                    size={24}
                    color={Colors.textOnColor}
                  />
                </Pressable>
              </>
            )}
          </ScrollView>
        ) : null}

        {phase === 'quiz' && currentQuestion ? (
          <View style={[styles.quizShell, { maxWidth: layout.narrowMaxWidth }]}>
            <CelebrationBurst trigger={burstTrigger} />

            <View style={styles.quizTopBar}>
              <GameProgressStars
                total={totalQuestions}
                filled={stars}
                accentColor={Colors.purple}
              />
            </View>

            <View style={[styles.mascotBoxRow, { paddingHorizontal: layout.horizontalPadding }]}>
              <WortiMascot
                mood={quizMood}
                size="sm"
                speech={
                  solved
                    ? `Juhu! ${formatGermanDisplay(currentQuestion.target.german.fullName)}!`
                    : `Hilf mir! Wo ist ${currentQuestion.target.german.fullName}?`
                }
                onPress={() => speakQuizPrompt(currentQuestion.target)}
              />
            </View>

            <View style={[styles.orbContainer, { paddingHorizontal: layout.horizontalPadding }]}>
              <PulsingSoundOrb
                label={`Wo ist ${currentQuestion.target.german.fullName}?`}
                color={Colors.purple}
                isPlaying={currentlyPlayingTag?.startsWith('adventure-quiz') ?? false}
                onPress={() => speakQuizPrompt(currentQuestion.target)}
              />
            </View>

            <View
              style={[
                styles.grid,
                {
                  maxWidth: boardMaxWidth,
                  gap: layout.gridGap,
                  paddingHorizontal: layout.horizontalPadding,
                },
              ]}
            >
              {currentQuestion.choices.map((choice) => {
                const media = getWordMedia(choice.id);
                const img = media.image ?? media.thumbnail;
                const isWrong = wrongIds.includes(choice.id);
                const isWinner = solved && choice.id === currentQuestion.target.id;
                const showHint =
                  !solved &&
                  choice.id === currentQuestion.target.id &&
                  (wrongIds.length >= 2 || wrongIds.length >= currentQuestion.choices.length - 1);

                const cardState = isWinner
                  ? 'winner'
                  : isWrong
                    ? 'wrong'
                    : showHint
                      ? 'hint'
                      : 'idle';

                return (
                  <AnimatedGameCard
                    key={choice.id}
                    imageSource={img}
                    size={layout.gameCardSize}
                    label={formatGermanDisplay(choice.german.fullName)}
                    article={choice.german.article}
                    state={cardState}
                    accentColor={Colors.purple}
                    disabled={solved}
                    accessibilityLabel={formatGermanDisplay(choice.german.fullName)}
                    onPress={() => handleQuizChoice(choice)}
                  />
                );
              })}
            </View>
          </View>
        ) : null}

        <SessionRewardModal
          visible={phase === 'celebrate'}
          title="Zauber-Profi!"
          subtitle="Tippe auf ein Wort, um es nochmal zu hören:"
          accentColor={Colors.purple}
          starsEarned={stars}
          practicedWords={session.teachWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: word.hasNaturalSound,
              tag: `adventure-reward:${word.id}`,
            })
          }
          onPlayAgain={startFreshSession}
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
  phaseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.purple,
  },
  phaseBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.purple,
  },
  teachContainer: {
    alignSelf: 'center',
    width: '100%',
    alignItems: 'center',
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xl,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.xs,
  },
  stepBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBubbleActive: {
    backgroundColor: Colors.purple,
    borderColor: Colors.purple,
    transform: [{ scale: 1.1 }],
  },
  stepBubbleDone: {
    backgroundColor: Colors.green,
    borderColor: Colors.green,
  },
  stepNum: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textSecondary,
  },
  stepNumActive: {
    color: Colors.textOnColor,
  },
  mascotBoxRow: {
    paddingVertical: 4,
    alignItems: 'center',
  },
  teachCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    marginTop: Spacing.xs,
    ...Shadows.floating,
  },
  teachPhotoFrame: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceMuted,
  },
  wordTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.md,
  },
  articlePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  articleText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  wordText: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  turkishHint: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 4,
  },
  soundButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: Spacing.md,
  },
  soundBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: Radii.pill,
    ...Shadows.card,
  },
  soundBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textOnColor,
  },
  nextBigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: Spacing.md,
    backgroundColor: Colors.green,
    paddingVertical: 15,
    paddingHorizontal: 28,
    borderRadius: Radii.pill,
    borderWidth: 3,
    borderColor: Colors.surface,
    ...Shadows.floating,
  },
  nextBigBtnText: {
    fontSize: 19,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  quizShell: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
  },
  quizTopBar: {
    paddingVertical: Spacing.xs,
  },
  orbContainer: {
    paddingVertical: Spacing.xs,
    alignItems: 'center',
  },
  grid: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
});

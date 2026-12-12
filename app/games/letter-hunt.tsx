import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import {
  AnimatedGameCard,
  CelebrationBurst,
  GameProgressStars,
  PlaygroundBackdrop,
  SessionRewardModal,
  WortiMascot,
  type MascotMood,
} from '../../src/components/games';
import {
  formatGermanDisplay,
  getAllWords,
  getInstructionAudio,
  getWordMedia,
} from '../../src/core/content/repository';
import { getPraisePhrase, getTryAgainPhrase, normalizeChildName } from '../../src/features/companion';
import {
  generateLetterHuntRound,
  type AlphabetLetter,
  type LetterHuntRound,
} from '../../src/features/learning';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';
import type { Word } from '../../src/types';

const SESSION_GOAL = 5;

export default function LetterHuntGameScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const allWords = useMemo(() => getAllWords(), []);
  const playSteps = useAppStore((s) => s.playSteps);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const childName = normalizeChildName(settings.childName);
  const [recentLetters, setRecentLetters] = useState<string[]>([]);
  const [round, setRound] = useState<LetterHuntRound | null>(() =>
    generateLetterHuntRound(allWords, settings.gameChoices, []),
  );
  const [wrongKeys, setWrongKeys] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [stars, setStars] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);
  const [showReward, setShowReward] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');

  const loggedWrongRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const speakRoundPrompt = useCallback(
    (r: LetterHuntRound) => {
      if (r.mode === 'find_word') {
        void playSteps(
          [{ kind: 'speech', text: `${childName}, welches Bild beginnt mit ${r.targetLetter.speakName}?` }],
          `lh-prompt:${r.targetLetter.letter}`,
        );
      } else {
        void playSteps(
          [
            {
              kind: 'speech',
              text: `${childName}, mit welchem Buchstaben beginnt ${formatGermanDisplay(r.targetWord.german.fullName)}?`,
              fallbackAudio: getWordMedia(r.targetWord.id).pronunciation,
            },
          ],
          `lh-prompt:${r.targetWord.id}`,
        );
      }
    },
    [childName, playSteps],
  );

  useEffect(() => {
    if (round && !showReward) {
      setMascotMood('idle');
      speakRoundPrompt(round);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopAudio();
    };
  }, [round, showReward, speakRoundPrompt, stopAudio]);

  const startNextRound = useCallback(
    (lastLetter: string) => {
      const nextRecent = [lastLetter, ...recentLetters].slice(0, 12);
      setRecentLetters(nextRecent);
      setWrongKeys([]);
      setSolved(false);
      loggedWrongRef.current = false;
      setRound(generateLetterHuntRound(allWords, settings.gameChoices, nextRecent));
    },
    [allWords, recentLetters, settings.gameChoices],
  );

  const restartSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowReward(false);
    setStars(0);
    setPracticedWords([]);
    setWrongKeys([]);
    setSolved(false);
    loggedWrongRef.current = false;
    setRound(generateLetterHuntRound(allWords, settings.gameChoices, recentLetters));
  }, [allWords, recentLetters, settings.gameChoices]);

  const handleWin = (r: LetterHuntRound) => {
    setSolved(true);
    setMascotMood('celebrate');
    const nextStars = stars + 1;
    setStars(nextStars);
    setBurstTrigger((b) => b + 1);
    setPracticedWords((prev) =>
      prev.some((w) => w.id === r.targetWord.id) ? prev : [...prev, r.targetWord],
    );

    const praise = getPraisePhrase(childName);
    void playSteps(
      [
        { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
        {
          kind: 'speech',
          text: `${praise} ${r.targetLetter.speakName} wie ${formatGermanDisplay(r.targetWord.german.fullName)}!`,
          fallbackAudio: getWordMedia(r.targetWord.id).pronunciation,
        },
      ],
      `lh-win:${r.targetWord.id}`,
    );
    void recordGameOutcome('letter_hunt', r.targetWord.id, r.targetWord.categories[0] ?? null, true);

    timerRef.current = setTimeout(() => {
      if (nextStars >= SESSION_GOAL) {
        setShowReward(true);
      } else {
        startNextRound(r.targetLetter.letter);
      }
    }, 1750);
  };

  const handleMiss = (r: LetterHuntRound, key: string) => {
    if (wrongKeys.includes(key)) return;
    setWrongKeys((prev) => [...prev, key]);
    setMascotMood('encourage');
    if (!loggedWrongRef.current) {
      loggedWrongRef.current = true;
      void recordGameOutcome(
        'letter_hunt',
        r.targetWord.id,
        r.targetWord.categories[0] ?? null,
        false,
      );
    }
    const retry = getTryAgainPhrase(childName);
    void playSteps(
      [
        { kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 },
        { kind: 'speech', text: retry },
      ],
      `lh-miss:${key}`,
    );
  };

  const handleWordChoice = (choice: Word) => {
    if (!round || solved || showReward) return;
    if (choice.id === round.targetWord.id) {
      handleWin(round);
    } else {
      handleMiss(round, choice.id);
    }
  };

  const handleLetterChoice = (choice: AlphabetLetter) => {
    if (!round || solved || showReward) return;
    if (choice.letter === round.targetLetter.letter) {
      handleWin(round);
    } else {
      handleMiss(round, choice.letter);
    }
  };

  if (!round) return null;

  const targetMedia = getWordMedia(round.targetWord.id);
  const targetImg = targetMedia.image ?? targetMedia.thumbnail;
  const boardMaxWidth = layout.gameCardSize * 2 + layout.gridGap + layout.horizontalPadding * 2;

  return (
    <PlaygroundBackdrop variant="magic">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Buchstaben-Jagd"
          accentColor={Colors.purple}
          maxWidth={layout.narrowMaxWidth}
        />

        <View style={[styles.shell, { maxWidth: layout.narrowMaxWidth }]}>
          <CelebrationBurst trigger={burstTrigger} />

          <View style={styles.starsWrap}>
            <GameProgressStars total={SESSION_GOAL} filled={stars} accentColor={Colors.purple} />
          </View>

          <View style={[styles.mascotWrap, { paddingHorizontal: layout.horizontalPadding }]}>
            <WortiMascot
              mood={mascotMood}
              size="sm"
              speech={
                solved
                  ? `${getPraisePhrase(childName)} ${round.targetLetter.letter} wie ${formatGermanDisplay(round.targetWord.german.fullName)}!`
                  : round.mode === 'find_word'
                    ? `${childName}, was beginnt mit ${round.targetLetter.letter}?`
                    : `${childName}, welcher Buchstabe passt zu ${formatGermanDisplay(round.targetWord.german.fullName)}?`
              }
              onPress={() => speakRoundPrompt(round)}
            />
          </View>

          {round.mode === 'find_word' ? (
            <>
              <Pressable
                onPress={() => speakRoundPrompt(round)}
                style={[styles.targetLetterCard, { borderColor: round.targetLetter.color }]}
              >
                <Text style={[styles.targetBigLetter, { color: round.targetLetter.color }]}>
                  {round.targetLetter.display}
                </Text>
                <Ionicons name="volume-high" size={22} color={round.targetLetter.color} />
              </Pressable>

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
                {round.wordChoices.map((choice) => {
                  const media = getWordMedia(choice.id);
                  const img = media.image ?? media.thumbnail;
                  const isWrong = wrongKeys.includes(choice.id);
                  const isWinner = solved && choice.id === round.targetWord.id;
                  const showHint =
                    !solved &&
                    choice.id === round.targetWord.id &&
                    (wrongKeys.length >= 2 || wrongKeys.length >= round.wordChoices.length - 1);

                  return (
                    <AnimatedGameCard
                      key={choice.id}
                      imageSource={img}
                      size={layout.gameCardSize}
                      label={formatGermanDisplay(choice.german.fullName)}
                      article={choice.german.article}
                      state={isWinner ? 'winner' : isWrong ? 'wrong' : showHint ? 'hint' : 'idle'}
                      accentColor={Colors.purple}
                      disabled={solved}
                      accessibilityLabel={formatGermanDisplay(choice.german.fullName)}
                      onPress={() => handleWordChoice(choice)}
                    />
                  );
                })}
              </View>
            </>
          ) : (
            <>
              <Pressable
                onPress={() => speakRoundPrompt(round)}
                style={styles.targetPhotoCard}
              >
                {targetImg ? (
                  <Image source={targetImg} style={styles.targetPhoto} contentFit="contain" />
                ) : null}
                <Text style={styles.targetPhotoWord}>
                  {formatGermanDisplay(round.targetWord.german.fullName)}
                </Text>
              </Pressable>

              <View style={[styles.letterChoicesRow, { paddingHorizontal: layout.horizontalPadding }]}>
                {round.letterChoices.map((choice) => {
                  const isWrong = wrongKeys.includes(choice.letter);
                  const isWinner = solved && choice.letter === round.targetLetter.letter;
                  const isHint =
                    !solved &&
                    choice.letter === round.targetLetter.letter &&
                    (wrongKeys.length >= 2 || wrongKeys.length >= round.letterChoices.length - 1);

                  return (
                    <Pressable
                      key={choice.letter}
                      accessibilityRole="button"
                      accessibilityLabel={choice.speakName}
                      disabled={solved || isWrong}
                      onPress={() => handleLetterChoice(choice)}
                      style={({ pressed }) => [
                        styles.letterChoiceBtn,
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
                      <Text style={styles.letterChoiceGlyph}>{choice.letter}</Text>
                      <Text style={styles.letterChoiceSub}>{choice.lowercase}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>

        <SessionRewardModal
          visible={showReward}
          title="ABC-Detektiv!"
          subtitle="Diese Buchstaben & Wörter hast du gefunden:"
          accentColor={Colors.purple}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: word.hasNaturalSound,
              tag: `lh-reward:${word.id}`,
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
  targetLetterCard: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    paddingHorizontal: 26,
    paddingVertical: 10,
    borderRadius: Radii.xl,
    borderWidth: 3.5,
    marginVertical: Spacing.xs,
    ...Shadows.floating,
  },
  targetBigLetter: {
    fontSize: 44,
    fontWeight: '900',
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
  targetPhotoCard: {
    flex: 1,
    maxHeight: 250,
    width: '86%',
    maxWidth: 320,
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: 12,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: Spacing.xs,
    ...Shadows.floating,
  },
  targetPhoto: {
    width: '100%',
    flex: 1,
  },
  targetPhotoWord: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  letterChoicesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: Spacing.md,
  },
  letterChoiceBtn: {
    width: 92,
    height: 92,
    borderRadius: Radii.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.floating,
  },
  hintBorder: {
    borderColor: Colors.textPrimary,
    borderWidth: 4,
  },
  letterChoiceGlyph: {
    fontSize: 38,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 42,
  },
  letterChoiceSub: {
    fontSize: 14,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.9)',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});

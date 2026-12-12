import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import {
  AnimatedGameCard,
  CelebrationBurst,
  GameProgressStars,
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
import { generateListenAndFindRound } from '../../src/features/games/gameEngine';
import { getPraisePhrase, getTryAgainPhrase, normalizeChildName } from '../../src/features/companion';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Spacing } from '../../src/theme';
import type { ListenAndFindRound, Word } from '../../src/types';

const SESSION_GOAL = 5;

export default function ListenAndFindScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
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
  const [round, setRound] = useState<ListenAndFindRound | null>(() =>
    generateListenAndFindRound(pool, settings.gameChoices, []),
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
        const steps: PlayStep[] = [
          {
            kind: 'speech',
            text: `Wo ist ${target.german.fullName}?`,
            fallbackAudio: woIst,
          },
        ];
        void playSteps(steps, `game-prompt:${target.id}`);
      } else {
        void playSteps(
          [
            { kind: 'audio', source: woIst },
            { kind: 'audio', source: pron },
          ],
          `game-prompt:${target.id}`,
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
      setRound(generateListenAndFindRound(pool, settings.gameChoices, nextRecent));
    },
    [pool, recentIds, settings.gameChoices],
  );

  const restartSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const nextRecent = recentIds.slice(0, 14);
    setShowReward(false);
    setStars(0);
    setPracticedWords([]);
    setWrongIds([]);
    setSolved(false);
    loggedWrongRef.current = false;
    setRound(generateListenAndFindRound(pool, settings.gameChoices, nextRecent));
  }, [pool, recentIds, settings.gameChoices]);

  const handleChoice = (choice: Word) => {
    if (!round || solved || showReward) return;
    if (choice.id === round.target.id) {
      setSolved(true);
      setMascotMood('celebrate');
      const nextStars = stars + 1;
      setStars(nextStars);
      setStreak((s) => s + 1);
      setBurstTrigger((b) => b + 1);
      setPracticedWords((prev) =>
        prev.some((w) => w.id === round.target.id) ? prev : [...prev, round.target],
      );

      const bravo = getPraisePhrase(normalizeChildName(settings.childName));
      const media = getWordMedia(round.target.id);
      const steps: PlayStep[] = [
        { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
        {
          kind: 'speech',
          text: `${bravo} ${formatGermanDisplay(round.target.german.fullName)}`,
          fallbackAudio: media.pronunciation,
        },
      ];
      if (round.target.hasNaturalSound && media.naturalSound) {
        steps.push({ kind: 'audio', source: media.naturalSound, rate: 1.0 });
      }
      void playSteps(steps, `game-win:${round.target.id}`);
      void recordGameOutcome('listen_find', round.target.id, category ?? null, true);

      timerRef.current = setTimeout(() => {
        if (nextStars >= SESSION_GOAL) {
          setShowReward(true);
        } else {
          startNextRound(round.target.id);
        }
      }, 1700);
    } else if (!wrongIds.includes(choice.id)) {
      setWrongIds((prev) => [...prev, choice.id]);
      setStreak(0);
      setMascotMood('encourage');
      if (!loggedWrongRef.current) {
        loggedWrongRef.current = true;
        void recordGameOutcome('listen_find', round.target.id, category ?? null, false);
      }
      const retry = getTryAgainPhrase(normalizeChildName(settings.childName));
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${retry} ${formatGermanDisplay(round.target.german.fullName)}`,
            fallbackAudio: getWordMedia(round.target.id).pronunciation,
          },
        ],
        `game-retry:${round.target.id}`,
      );
    }
  };

  if (!round) return null;

  const questionTarget = round.target.german.fullName;
  const boardMaxWidth = layout.gameCardSize * 2 + layout.gridGap + layout.horizontalPadding * 2;

  return (
    <PlaygroundBackdrop variant="sky">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Hör zu & finde"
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
                  : `${normalizeChildName(settings.childName)}, findest du ${questionTarget}?`
              }
              onPress={() => playPrompt(round.target)}
            />
          </View>

          <View style={[styles.orbWrap, { paddingHorizontal: layout.horizontalPadding }]}>
            <PulsingSoundOrb
              label={`Wo ist ${questionTarget}?`}
              sublabel="Tippe zum Anhören"
              color={Colors.blue}
              isPlaying={currentlyPlayingTag?.startsWith('game-prompt') ?? false}
              onPress={() => playPrompt(round.target)}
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
            {round.choices.map((choice) => {
              const media = getWordMedia(choice.id);
              const img = media.image ?? media.thumbnail;
              const isWrong = wrongIds.includes(choice.id);
              const isWinner = solved && choice.id === round.target.id;
              const showHint =
                !solved &&
                choice.id === round.target.id &&
                (wrongIds.length >= 2 || wrongIds.length >= round.choices.length - 1);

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
                  accentColor={Colors.blue}
                  disabled={solved}
                  accessibilityLabel={formatGermanDisplay(choice.german.fullName)}
                  onPress={() => handleChoice(choice)}
                />
              );
            })}
          </View>
        </View>

        <SessionRewardModal
          visible={showReward}
          title="Toll zugehört!"
          subtitle="Diese Wörter hast du gerade geübt:"
          accentColor={Colors.blue}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: word.hasNaturalSound,
              tag: `listen-reward:${word.id}`,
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
    alignItems: 'center',
    paddingBottom: 2,
  },
  orbWrap: {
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
});

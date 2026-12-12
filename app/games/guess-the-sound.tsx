import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, ScreenHeader } from '../../src/components';
import {
  AnimatedGameCard,
  CelebrationBurst,
  GameProgressStars,
  PlaygroundBackdrop,
  SessionRewardModal,
  SoundEqualizerStage,
  WortiMascot,
  type MascotMood,
} from '../../src/components/games';
import {
  formatGermanDisplay,
  getAllWords,
  getCategoryById,
  getInstructionAudio,
  getWordMedia,
  getWordsWithNaturalSound,
} from '../../src/core/content/repository';
import { generateGuessSoundRound } from '../../src/features/games/gameEngine';
import { getPraisePhrase, getTryAgainPhrase, normalizeChildName } from '../../src/features/companion';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';
import type { GuessSoundRound, Word } from '../../src/types';

const SESSION_GOAL = 5;

export default function GuessTheSoundScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const playSteps = useAppStore((s) => s.playSteps);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const soundPool = useMemo(() => {
    const catSounds = category ? getWordsWithNaturalSound(category) : [];
    return catSounds.length >= 2 ? catSounds : getWordsWithNaturalSound();
  }, [category]);

  const catInfo = useMemo(() => (category ? getCategoryById(category) : undefined), [category]);
  const choiceCount = Math.min(settings.gameChoices, 4);

  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [round, setRound] = useState<GuessSoundRound | null>(() =>
    generateGuessSoundRound(soundPool, choiceCount, [], Math.random, getAllWords()),
  );
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [manualHint, setManualHint] = useState(false);
  const [stars, setStars] = useState(0);
  const [streak, setStreak] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);
  const [showReward, setShowReward] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('listening');

  const loggedWrongRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const playTargetSound = useCallback(
    (target: Word) => {
      const snd = getWordMedia(target.id).naturalSound;
      void playSteps([{ kind: 'audio', source: snd, rate: 1.0 }], `guess-sound:${target.id}`);
    },
    [playSteps],
  );

  useEffect(() => {
    if (round?.target && !showReward) {
      setMascotMood('listening');
      playTargetSound(round.target);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopAudio();
    };
  }, [round, showReward, playTargetSound, stopAudio]);

  const startNextRound = useCallback(
    (lastTargetId: string) => {
      const nextRecent = [lastTargetId, ...recentIds].slice(0, 14);
      setRecentIds(nextRecent);
      setWrongIds([]);
      setSolved(false);
      setManualHint(false);
      loggedWrongRef.current = false;
      setRound(
        generateGuessSoundRound(soundPool, choiceCount, nextRecent, Math.random, getAllWords()),
      );
    },
    [soundPool, choiceCount, recentIds],
  );

  const restartSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowReward(false);
    setStars(0);
    setPracticedWords([]);
    setWrongIds([]);
    setSolved(false);
    setManualHint(false);
    loggedWrongRef.current = false;
    setRound(
      generateGuessSoundRound(soundPool, choiceCount, recentIds, Math.random, getAllWords()),
    );
  }, [soundPool, choiceCount, recentIds]);

  const handlePick = (choice: Word) => {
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

      const praise = getPraisePhrase(normalizeChildName(settings.childName));
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${praise} ${formatGermanDisplay(round.target.german.fullName)}`,
            fallbackAudio: getWordMedia(round.target.id).pronunciation,
          },
        ],
        `guess-win:${round.target.id}`,
      );
      void recordGameOutcome('guess_sound', round.target.id, category ?? null, true);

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
        void recordGameOutcome('guess_sound', round.target.id, category ?? null, false);
      }
      const retry = getTryAgainPhrase(normalizeChildName(settings.childName));
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 },
          { kind: 'speech', text: retry },
          { kind: 'audio', source: getWordMedia(round.target.id).naturalSound, rate: 1.0 },
        ],
        `guess-retry:${round.target.id}`,
      );
    }
  };

  if (!round) {
    return (
      <PlaygroundBackdrop variant="sunset">
        <SafeAreaView style={styles.safe} edges={['top']}>
          <ScreenHeader
            title="Geräusche-Konzert"
            accentColor={Colors.orange}
            maxWidth={layout.narrowMaxWidth}
          />
          <EmptyState
            icon="musical-notes-outline"
            iconColor={Colors.orange}
            title="Keine Geräusche verfügbar"
            description="Für diese Auswahl wurden keine Naturgeräusche gefunden."
          />
        </SafeAreaView>
      </PlaygroundBackdrop>
    );
  }

  const boardMaxWidth = layout.gameCardSize * 2 + layout.gridGap + layout.horizontalPadding * 2;
  const isPlayingSound = currentlyPlayingTag?.startsWith('guess-sound') ?? false;

  return (
    <PlaygroundBackdrop variant="sunset">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Geräusche-Konzert"
          subtitle={catInfo?.germanTitle}
          accentColor={Colors.orange}
          maxWidth={layout.narrowMaxWidth}
          rightSlot={
            <View style={styles.headerRightRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tipp anzeigen"
                onPress={() => setManualHint(true)}
                style={({ pressed }) => [
                  styles.tippBtn,
                  manualHint && styles.tippBtnActive,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="bulb"
                  size={16}
                  color={manualHint ? '#FFFFFF' : Colors.orange}
                />
                <Text style={[styles.tippText, manualHint && styles.tippTextActive]}>Tipp</Text>
              </Pressable>
              <View style={styles.streakBadge}>
                <Ionicons name="flame" size={16} color={Colors.orange} />
                <Text style={styles.streakText}>{streak}</Text>
              </View>
            </View>
          }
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
                  ? `${getPraisePhrase(normalizeChildName(settings.childName))} ${formatGermanDisplay(round.target.german.fullName)}!`
                  : `${normalizeChildName(settings.childName)}, wer macht dieses Geräusch?`
              }
              onPress={() => playTargetSound(round.target)}
            />
          </View>

          <View style={[styles.soundStage, { paddingHorizontal: layout.horizontalPadding }]}>
            <SoundEqualizerStage
              isPlaying={isPlayingSound}
              color={Colors.orange}
              label="Geräusch abspielen"
              onPress={() => playTargetSound(round.target)}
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
                (manualHint || wrongIds.length >= 2 || wrongIds.length >= round.choices.length - 1);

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
                  accentColor={Colors.orange}
                  disabled={solved}
                  accessibilityLabel={formatGermanDisplay(choice.german.fullName)}
                  onPress={() => handlePick(choice)}
                />
              );
            })}
          </View>
        </View>

        <SessionRewardModal
          visible={showReward}
          title="Konzert-Meister!"
          subtitle="Diese Geräusche hast du erkannt:"
          accentColor={Colors.orange}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: true,
              tag: `guess-reward:${word.id}`,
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
  headerRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tippBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.orange,
    ...Shadows.card,
  },
  tippBtnActive: {
    backgroundColor: Colors.orange,
  },
  tippText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.orange,
  },
  tippTextActive: {
    color: '#FFFFFF',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  starsWrap: {
    paddingVertical: Spacing.xs,
  },
  mascotWrap: {
    alignItems: 'center',
    paddingBottom: 4,
  },
  soundStage: {
    alignItems: 'center',
    paddingBottom: Spacing.sm,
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
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
});

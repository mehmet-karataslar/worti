import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import { DrawingSvg } from '../../src/components/atelier';
import {
  CelebrationBurst,
  GameProgressStars,
  PlaygroundBackdrop,
  SessionRewardModal,
  WortiMascot,
} from '../../src/components/games';
import { getInstructionAudio, getWordById, getWordMedia } from '../../src/core/content/repository';
import { getShadowTemplates, type ColoringTemplate } from '../../src/features/atelier';
import { getPraisePhrase, getTryAgainPhrase, normalizeChildName } from '../../src/features/companion';
import { generatePickRound, type PickRound } from '../../src/features/games/gameEngine';
import { guideLine } from '../../src/features/guide';
import { useGameSession } from '../../src/hooks/useGameSession';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';
import type { Word } from '../../src/types';

const SESSION_GOAL = 5;
const ACCENT = '#5B6779';

function pronunciationOf(template: ColoringTemplate): number | undefined {
  return template.wordId ? (getWordMedia(template.wordId).pronunciation ?? undefined) : undefined;
}

export default function ShadowMatchScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);
  const childName = normalizeChildName(settings.childName);
  const pool = useMemo(() => getShadowTemplates(), []);

  const session = useGameSession({
    goal: SESSION_GOAL,
    ceiling: settings.gameChoices,
    bounds: { min: 2, max: settings.gameChoices },
  });

  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [round, setRound] = useState<PickRound<ColoringTemplate> | null>(() =>
    generatePickRound(pool, session.level, []),
  );
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);
  const hintPulse = useRef(new Animated.Value(1)).current;

  const speakPrompt = useCallback(() => {
    const line = guideLine('shadowPrompt');
    setPrompt(line);
    void playSteps([{ kind: 'speech', text: line }], 'game-prompt:shadow');
  }, [playSteps]);

  useEffect(() => {
    if (round && !session.showReward) speakPrompt();
  }, [round, session.showReward, speakPrompt]);

  useEffect(() => () => stopAudio(), [stopAudio]);

  const showHint = !solved && wrongIds.length >= 2;
  useEffect(() => {
    if (!showHint) {
      hintPulse.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintPulse, { toValue: 1.08, duration: 520, useNativeDriver: false }),
        Animated.timing(hintPulse, { toValue: 1, duration: 520, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [hintPulse, showHint]);

  const startRound = useCallback(
    (level: number, lastId?: string) => {
      const nextRecent = lastId ? [lastId, ...recentIds].slice(0, 10) : recentIds;
      setRecentIds(nextRecent);
      setWrongIds([]);
      setSolved(false);
      setRound(generatePickRound(pool, level, nextRecent));
    },
    [pool, recentIds],
  );

  const handlePick = (choice: ColoringTemplate) => {
    if (!round || solved || session.showReward) return;
    const target = round.target;
    if (choice.id === target.id) {
      setSolved(true);
      const word = target.wordId ? getWordById(target.wordId) : undefined;
      if (word) {
        setPracticedWords((prev) => (prev.some((w) => w.id === word.id) ? prev : [...prev, word]));
      }
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${getPraisePhrase(childName)} Das ist ${target.german}.`,
            fallbackAudio: pronunciationOf(target),
          },
        ],
        `game-win:shadow:${target.id}`,
      );
      void recordGameOutcome('shadow_match', target.wordId ?? target.id, null, true);
      session.completeRound(wrongIds.length === 0, (level) => startRound(level, target.id));
    } else if (!wrongIds.includes(choice.id)) {
      if (wrongIds.length === 0) {
        void recordGameOutcome('shadow_match', target.wordId ?? target.id, null, false);
      }
      setWrongIds((prev) => [...prev, choice.id]);
      session.setMood('encourage');
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 },
          {
            kind: 'speech',
            text: `Das ist ${choice.german}. ${getTryAgainPhrase(childName)}`,
            fallbackAudio: pronunciationOf(choice),
          },
        ],
        `game-retry:shadow:${choice.id}`,
      );
    }
  };

  if (!round) return null;

  const shadowSize = Math.min(layout.gameCardSize * 1.15, 230);
  const choiceSize = Math.min(
    layout.gameCardSize * 0.82,
    (Math.min(layout.width, layout.narrowMaxWidth) - layout.horizontalPadding * 2 - 24) /
      Math.min(round.choices.length, 2) -
      8,
  );

  return (
    <PlaygroundBackdrop variant="magic">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader title="Schatten-Rätsel" accentColor={ACCENT} maxWidth={layout.narrowMaxWidth} />
        <View style={[styles.shell, { maxWidth: layout.narrowMaxWidth }]}>
          <CelebrationBurst trigger={session.burst} />
          <View style={styles.starsWrap}>
            <GameProgressStars total={SESSION_GOAL} filled={session.stars} accentColor={Colors.purple} />
          </View>
          <View style={[styles.mascotWrap, { paddingHorizontal: layout.horizontalPadding }]}>
            <WortiMascot
              mood={session.mood}
              size="sm"
              speech={solved ? `Das ist ${round.target.german}!` : prompt}
              onPress={speakPrompt}
            />
          </View>

          <Pressable
            onPress={speakPrompt}
            accessibilityRole="button"
            accessibilityLabel="Schatten"
            style={[styles.shadowCard, { width: shadowSize + 20, height: shadowSize + 20 }]}
          >
            <DrawingSvg
              template={round.target}
              size={shadowSize}
              mode={solved ? 'sample' : 'shadow'}
            />
          </Pressable>

          <View style={[styles.grid, { paddingHorizontal: layout.horizontalPadding }]}>
            {round.choices.map((choice) => {
              const isWrong = wrongIds.includes(choice.id);
              const isTarget = choice.id === round.target.id;
              return (
                <Animated.View
                  key={choice.id}
                  style={isTarget && showHint ? { transform: [{ scale: hintPulse }] } : undefined}
                >
                  <Pressable
                    onPress={() => handlePick(choice)}
                    disabled={solved}
                    accessibilityRole="button"
                    accessibilityLabel={choice.german}
                    style={({ pressed }) => [
                      styles.choice,
                      { width: choiceSize + 16, height: choiceSize + 16 },
                      pressed && styles.choicePressed,
                      isWrong && styles.choiceWrong,
                      isTarget && solved && styles.choiceWinner,
                      isTarget && showHint && styles.choiceHint,
                    ]}
                  >
                    <DrawingSvg template={choice} size={choiceSize} mode="sample" />
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        </View>

        <SessionRewardModal
          visible={session.showReward}
          title="Schatten-Detektiv!"
          subtitle="Diese Bilder hast du erkannt:"
          accentColor={Colors.purple}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: word.hasNaturalSound,
              tag: `shadow-reward:${word.id}`,
            })
          }
          onPlayAgain={() => {
            setPracticedWords([]);
            session.restart((level) => startRound(level));
          }}
          onBackToHub={() => router.back()}
        />
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  shell: { flex: 1, width: '100%', alignSelf: 'center' },
  starsWrap: { paddingVertical: Spacing.xs },
  mascotWrap: { alignItems: 'center', paddingBottom: Spacing.xs },
  shadowCard: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 3,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 12,
    paddingTop: Spacing.sm,
  },
  choice: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 3,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  choicePressed: { transform: [{ scale: 0.96 }] },
  choiceWrong: { opacity: 0.4 },
  choiceWinner: { borderColor: Colors.success, backgroundColor: Colors.successSoft },
  choiceHint: { borderColor: Colors.orange },
});

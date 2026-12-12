import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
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
import { getInstructionAudio } from '../../src/core/content/repository';
import {
  getPraisePhrase,
  getTryAgainPhrase,
  normalizeChildName,
} from '../../src/features/companion';
import {
  generateCalendarQuizRound,
  type CalendarQuizItem,
  type CalendarQuizRound,
} from '../../src/features/learning';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

const SESSION_GOAL = 5;
type QuizMode = 'mixed' | 'weekday' | 'month';

export default function CalendarQuizGameScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const childName = normalizeChildName(settings.childName);

  const [mode, setMode] = useState<QuizMode>('mixed');
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [round, setRound] = useState<CalendarQuizRound>(() =>
    generateCalendarQuizRound('mixed', settings.gameChoices, []),
  );
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [stars, setStars] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [showReward, setShowReward] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [bannerText, setBannerText] = useState<string | null>(null);

  const loggedWrongRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const speakRoundPrompt = useCallback(
    (r: CalendarQuizRound) => {
      void playSteps(
        [{ kind: 'speech', text: `${childName}, ${r.promptDe}` }],
        `cal-quiz-prompt:${r.target.id}`,
      );
    },
    [childName, playSteps],
  );

  useEffect(() => {
    if (!showReward) {
      setMascotMood('idle');
      setBannerText(null);
      speakRoundPrompt(round);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopAudio();
    };
  }, [round, showReward, speakRoundPrompt, stopAudio]);

  const startNextRound = useCallback(
    (nextMode: QuizMode, lastId?: string) => {
      const nextRecent = lastId ? [lastId, ...recentIds].slice(0, 6) : recentIds;
      setRecentIds(nextRecent);
      setWrongIds([]);
      setSolved(false);
      loggedWrongRef.current = false;
      setRound(generateCalendarQuizRound(nextMode, settings.gameChoices, nextRecent));
    },
    [recentIds, settings.gameChoices],
  );

  const handleModeChange = (nextMode: QuizMode) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setMode(nextMode);
    setWrongIds([]);
    setSolved(false);
    loggedWrongRef.current = false;
    setRound(generateCalendarQuizRound(nextMode, settings.gameChoices, []));
  };

  const restartSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowReward(false);
    setStars(0);
    setWrongIds([]);
    setSolved(false);
    loggedWrongRef.current = false;
    setRound(generateCalendarQuizRound(mode, settings.gameChoices, recentIds));
  }, [mode, recentIds, settings.gameChoices]);

  const handlePick = (item: CalendarQuizItem) => {
    if (solved || showReward) return;

    if (item.id === round.target.id) {
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      const praise = getPraisePhrase(childName);
      setSolved(true);
      setMascotMood('celebrate');
      setBannerText(`${praise} ${item.german}!`);
      const nextStars = stars + 1;
      setStars(nextStars);
      setBurstTrigger((b) => b + 1);

      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
          { kind: 'speech', text: `${praise} ${item.german}!` },
        ],
        `cal-quiz-win:${item.id}`,
      );
      void recordGameOutcome('calendar_quiz', `cal_${item.id}`, 'calendar', true);

      timerRef.current = setTimeout(() => {
        if (nextStars >= SESSION_GOAL) {
          setShowReward(true);
        } else {
          startNextRound(mode, round.target.id);
        }
      }, 1700);
    } else {
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
      const retry = getTryAgainPhrase(childName);
      setMascotMood('encourage');
      setBannerText(retry);
      if (!wrongIds.includes(item.id)) {
        setWrongIds((prev) => [...prev, item.id]);
      }
      if (!loggedWrongRef.current) {
        loggedWrongRef.current = true;
        void recordGameOutcome('calendar_quiz', `cal_${round.target.id}`, 'calendar', false);
      }
      void playSteps([{ kind: 'speech', text: retry }], `cal-quiz-try:${item.id}`);
    }
  };

  const shellWidth = layout.isDesktop ? 900 : layout.containerMaxWidth;
  const cols = round.choices.length <= 2 ? 2 : layout.isWideRow ? round.choices.length : 2;
  const cardWidth = Math.min(
    220,
    Math.floor((Math.min(layout.width, shellWidth) - layout.horizontalPadding * 2 - (cols - 1) * 14) / cols),
  );

  return (
    <PlaygroundBackdrop variant="meadow">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <CelebrationBurst trigger={burstTrigger} />

        <ScreenHeader
          title="Kalender-Spiel"
          subtitle="Tage & Monate finden"
          accentColor={Colors.green}
          maxWidth={shellWidth}
          rightSlot={<GameProgressStars total={SESSION_GOAL} filled={stars} accentColor={Colors.green} />}
        />

        <View style={[styles.body, { maxWidth: shellWidth, paddingHorizontal: layout.horizontalPadding }]}>
          {/* Mode Filter Pills */}
          <View style={styles.modeRow}>
            {[
              { id: 'mixed' as const, label: 'Gemischt' },
              { id: 'weekday' as const, label: 'Wochentage' },
              { id: 'month' as const, label: 'Monate' },
            ].map((m) => {
              const active = mode === m.id;
              return (
                <Pressable
                  key={m.id}
                  accessibilityRole="button"
                  onPress={() => handleModeChange(m.id)}
                  style={({ pressed }) => [
                    styles.modeChip,
                    active && styles.modeChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <WortiMascot
            mood={mascotMood}
            size="md"
            speech={bannerText ?? `${childName}, ${round.promptDe}`}
            onPress={() => speakRoundPrompt(round)}
          />

          <View style={styles.cardsGrid}>
            {round.choices.map((item) => {
              const isWinner = solved && item.id === round.target.id;
              const isWrong = wrongIds.includes(item.id);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={item.german}
                  disabled={solved}
                  onPress={() => handlePick(item)}
                  style={({ pressed }) => [
                    styles.choiceCard,
                    {
                      width: cardWidth,
                      borderColor: isWinner ? Colors.success : isWrong ? Colors.heart : item.color,
                      backgroundColor: isWinner
                        ? '#E9F8EF'
                        : isWrong
                          ? '#FDECEC'
                          : Colors.surface,
                    },
                    isWrong && { opacity: 0.6 },
                    pressed && !solved && styles.pressed,
                  ]}
                >
                  <View style={[styles.badgePill, { backgroundColor: item.color }]}>
                    <Text style={styles.badgeText}>{item.badgeText}</Text>
                  </View>

                  <View style={[styles.iconCircle, { backgroundColor: item.color }]}>
                    <Ionicons name={item.icon} size={38} color="#FFFFFF" />
                  </View>

                  <Text style={styles.choiceTitle}>{item.german}</Text>
                  {settings.showTurkishSubtitle ? (
                    <Text style={styles.choiceTurkish}>{item.turkish}</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <SessionRewardModal
          visible={showReward}
          accentColor={Colors.green}
          starsEarned={SESSION_GOAL}
          practicedWords={[]}
          onPlayWord={() => {}}
          onPlayAgain={restartSession}
          onBackToHub={() => {
            setShowReward(false);
            router.back();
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
  body: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  modeChipActive: {
    backgroundColor: Colors.green,
    borderColor: Colors.green,
  },
  modeChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modeChipTextActive: {
    color: '#FFFFFF',
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    width: '100%',
  },
  choiceCard: {
    borderRadius: Radii.xl,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 10,
    borderWidth: 3,
    ...Shadows.floating,
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  choiceTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  choiceTurkish: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
});

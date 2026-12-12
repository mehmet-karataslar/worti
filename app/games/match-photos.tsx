import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, ScreenHeader } from '../../src/components';
import {
  CelebrationBurst,
  FlipPhotoCard,
  GameProgressStars,
  PlaygroundBackdrop,
  SessionRewardModal,
  WortiMascot,
  type MascotMood,
} from '../../src/components/games';
import {
  formatGermanDisplay,
  getCategoryById,
  getInstructionAudio,
  getWordMedia,
  getWordsWithAltImage,
} from '../../src/core/content/repository';
import { generateMatchPhotosRound } from '../../src/features/games/gameEngine';
import { getPraisePhrase, normalizeChildName } from '../../src/features/companion';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';
import type { MatchPhotoCard, MatchPhotosRound, Word } from '../../src/types';

const SESSION_GOAL = 3;

export default function MatchPhotosScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playInstruction = useAppStore((s) => s.playInstruction);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const playSteps = useAppStore((s) => s.playSteps);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const pairCount = settings.gameChoices === 2 ? 2 : 3;

  const altPool = useMemo(() => {
    const catAlts = category ? getWordsWithAltImage(category) : [];
    return catAlts.length >= pairCount ? catAlts : getWordsWithAltImage();
  }, [category, pairCount]);

  const catInfo = useMemo(() => (category ? getCategoryById(category) : undefined), [category]);

  const [memoryHidden, setMemoryHidden] = useState<boolean>(settings.gameChoices >= 4);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [round, setRound] = useState<MatchPhotosRound | null>(() =>
    generateMatchPhotosRound(altPool, pairCount, []),
  );
  const [selectedCard, setSelectedCard] = useState<MatchPhotoCard | null>(null);
  const [matchedWordIds, setMatchedWordIds] = useState<string[]>([]);
  const [mismatchPair, setMismatchPair] = useState<[string, string] | null>(null);
  const [roundsWon, setRoundsWon] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);
  const [showReward, setShowReward] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [lastMatchedWord, setLastMatchedWord] = useState<Word | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void playInstruction('match_photos_prompt', 'match-prompt');
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopAudio();
    };
  }, [playInstruction, stopAudio]);

  const startNextRound = useCallback(
    (completedIds: string[]) => {
      const nextRecent = [...completedIds, ...recentIds].slice(0, 15);
      setRecentIds(nextRecent);
      setSelectedCard(null);
      setMatchedWordIds([]);
      setMismatchPair(null);
      setLastMatchedWord(null);
      setMascotMood('idle');
      setRound(generateMatchPhotosRound(altPool, pairCount, nextRecent));
    },
    [altPool, pairCount, recentIds],
  );

  const restartSession = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowReward(false);
    setRoundsWon(0);
    setPracticedWords([]);
    setSelectedCard(null);
    setMatchedWordIds([]);
    setMismatchPair(null);
    setLastMatchedWord(null);
    setMascotMood('idle');
    setRound(generateMatchPhotosRound(altPool, pairCount, recentIds));
  }, [altPool, pairCount, recentIds]);

  const handleCardPress = (card: MatchPhotoCard) => {
    if (!round || mismatchPair || showReward) return;
    if (matchedWordIds.includes(card.word.id)) return;

    if (!selectedCard) {
      setSelectedCard(card);
      setMascotMood('idle');
      void playWordPronunciation(card.word, {
        includeNaturalSound: false,
        tag: `match-peek:${card.cardId}`,
      });
      return;
    }

    if (selectedCard.cardId === card.cardId) {
      if (!memoryHidden) {
        setSelectedCard(null);
      }
      return;
    }

    if (selectedCard.word.id === card.word.id) {
      const nextMatched = [...matchedWordIds, card.word.id];
      setMatchedWordIds(nextMatched);
      setSelectedCard(null);
      setLastMatchedWord(card.word);
      setMascotMood('celebrate');
      setBurstTrigger((b) => b + 1);
      setPracticedWords((prev) =>
        prev.some((w) => w.id === card.word.id) ? prev : [...prev, card.word],
      );

      const allDone = nextMatched.length === round.targets.length;
      const nextRoundsWon = allDone ? roundsWon + 1 : roundsWon;
      if (allDone) {
        setRoundsWon(nextRoundsWon);
      }

      const praise = getPraisePhrase(normalizeChildName(settings.childName));
      void playSteps(
        allDone
          ? [
              { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
              {
                kind: 'speech',
                text: `${formatGermanDisplay(card.word.german.fullName)}. ${praise}`,
                fallbackAudio: getWordMedia(card.word.id).pronunciation,
              },
            ]
          : [
              { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
              {
                kind: 'speech',
                text: formatGermanDisplay(card.word.german.fullName),
                fallbackAudio: getWordMedia(card.word.id).pronunciation,
              },
            ],
        `match:${card.word.id}`,
      );
      void recordGameOutcome('match_photos', card.word.id, category ?? null, true);

      if (allDone) {
        timerRef.current = setTimeout(() => {
          if (nextRoundsWon >= SESSION_GOAL) {
            setShowReward(true);
          } else {
            startNextRound(round.targets.map((t) => t.id));
          }
        }, 1700);
      }
    } else {
      setMismatchPair([selectedCard.cardId, card.cardId]);
      setMascotMood('encourage');
      void playSteps(
        [{ kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 }],
        'match-miss',
      );
      setTimeout(() => {
        setMismatchPair(null);
        setSelectedCard(null);
      }, memoryHidden ? 760 : 480);
    }
  };

  if (!round) {
    return (
      <PlaygroundBackdrop variant="meadow">
        <SafeAreaView style={styles.safe} edges={['top']}>
          <ScreenHeader
            title="Foto-Memory"
            accentColor={Colors.green}
            maxWidth={layout.narrowMaxWidth}
          />
          <EmptyState
            icon="images-outline"
            iconColor={Colors.green}
            title="Keine Fotopaare verfügbar"
            description="Es werden mindestens zwei Wörter mit Vergleichsfotos benötigt."
          />
        </SafeAreaView>
      </PlaygroundBackdrop>
    );
  }

  const allMatched = matchedWordIds.length === round.targets.length;
  const cols = pairCount === 2 ? 2 : layout.matchColumns;
  const boardMaxWidth =
    layout.matchCardSize * cols +
    layout.gridGap * (cols - 1) +
    layout.horizontalPadding * 2;

  const childName = normalizeChildName(settings.childName);
  const mascotSpeech = allMatched
    ? `${getPraisePhrase(childName)} Alle Paare!`
    : lastMatchedWord
      ? `Super, ${childName}! ${formatGermanDisplay(lastMatchedWord.german.fullName)}!`
      : memoryHidden
        ? `${childName}, drehe zwei Zauberkarten um!`
        : `${childName}, finde zwei gleiche Fotos!`;

  return (
    <PlaygroundBackdrop variant="meadow">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Foto-Memory"
          subtitle={catInfo?.germanTitle}
          accentColor={Colors.green}
          maxWidth={layout.narrowMaxWidth}
          rightSlot={
            <View style={styles.streakBadge}>
              <Ionicons name="star" size={16} color={Colors.orange} />
              <Text style={styles.streakText}>
                {roundsWon}/{SESSION_GOAL}
              </Text>
            </View>
          }
        />

        <View style={[styles.shell, { maxWidth: layout.narrowMaxWidth }]}>
          <CelebrationBurst trigger={burstTrigger} />

          <View style={styles.topControlsRow}>
            <GameProgressStars
              total={SESSION_GOAL}
              filled={roundsWon}
              accentColor={Colors.green}
            />
          </View>

          <View style={styles.modeToggleRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setMemoryHidden(false)}
              style={[styles.modePill, !memoryHidden && styles.modePillActive]}
            >
              <Ionicons
                name="eye"
                size={15}
                color={!memoryHidden ? '#FFFFFF' : Colors.textPrimary}
              />
              <Text style={[styles.modeText, !memoryHidden && styles.modeTextActive]}>
                Offen (3–4 J.)
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => setMemoryHidden(true)}
              style={[styles.modePill, memoryHidden && styles.modePillActivePurple]}
            >
              <Ionicons
                name="sparkles"
                size={15}
                color={memoryHidden ? '#FFFFFF' : Colors.textPrimary}
              />
              <Text style={[styles.modeText, memoryHidden && styles.modeTextActive]}>
                Versteckt (4–5 J.)
              </Text>
            </Pressable>
          </View>

          <View style={[styles.mascotWrap, { paddingHorizontal: layout.horizontalPadding }]}>
            <WortiMascot
              mood={mascotMood}
              size="sm"
              speech={mascotSpeech}
              onPress={() => void playInstruction('match_photos_prompt', 'match-prompt')}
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
            {round.cards.map((card) => {
              const media = getWordMedia(card.word.id);
              const img =
                card.variant === 'alt'
                  ? media.altImage ?? media.altThumbnail ?? media.image
                  : media.image ?? media.thumbnail;
              const isMatched = matchedWordIds.includes(card.word.id);
              const isSelected = selectedCard?.cardId === card.cardId;
              const isMismatch = mismatchPair?.includes(card.cardId) ?? false;
              const isFlipped = !memoryHidden || isMatched || isSelected || isMismatch;

              return (
                <FlipPhotoCard
                  key={card.cardId}
                  imageSource={img}
                  size={layout.matchCardSize}
                  flipped={isFlipped}
                  selected={isSelected}
                  matched={isMatched}
                  mismatch={isMismatch}
                  label={formatGermanDisplay(card.word.german.fullName)}
                  article={card.word.german.article}
                  backColor={Colors.green}
                  disabled={isMatched}
                  accessibilityLabel={
                    isFlipped
                      ? `${formatGermanDisplay(card.word.german.fullName)} Foto`
                      : 'Verdeckte Zauberkarte'
                  }
                  onPress={() => handleCardPress(card)}
                />
              );
            })}
          </View>
        </View>

        <SessionRewardModal
          visible={showReward}
          title="Paar-Profi!"
          subtitle="Alle Fotopaare gemeistert:"
          accentColor={Colors.green}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: word.hasNaturalSound,
              tag: `match-reward:${word.id}`,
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
  topControlsRow: {
    paddingVertical: 4,
  },
  modeToggleRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  modePillActive: {
    backgroundColor: Colors.green,
    borderColor: Colors.green,
  },
  modePillActivePurple: {
    backgroundColor: Colors.purple,
    borderColor: Colors.purple,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modeTextActive: {
    color: '#FFFFFF',
  },
  mascotWrap: {
    paddingVertical: 4,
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

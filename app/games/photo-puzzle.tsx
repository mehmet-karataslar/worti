import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import {
  CelebrationBurst,
  GameProgressStars,
  PlaygroundBackdrop,
  SessionRewardModal,
  WortiMascot,
} from '../../src/components/games';
import {
  formatGermanDisplay,
  getAllWords,
  getCategoryById,
  getInstructionAudio,
  getWordMedia,
  getWordsByCategory,
} from '../../src/core/content/repository';
import { getPraisePhrase, normalizeChildName } from '../../src/features/companion';
import {
  generatePickRound,
  isPuzzleSolved,
  puzzleGridForLevel,
  shufflePuzzle,
  swapPuzzleSlots,
  type PuzzleGrid,
} from '../../src/features/games/gameEngine';
import { guideLine } from '../../src/features/guide';
import { useGameSession } from '../../src/hooks/useGameSession';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';
import type { Word } from '../../src/types';

const SESSION_GOAL = 3;
const ACCENT = Colors.purple;
const GAP = 4;

interface Puzzle {
  word: Word;
  image: number;
  grid: PuzzleGrid;
  /** order[slot] = piece lying in that slot. */
  order: number[];
  swaps: number;
}

export default function PhotoPuzzleScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);
  const childName = normalizeChildName(settings.childName);

  const pool = useMemo(() => {
    const hasPhoto = (w: Word) => Boolean(getWordMedia(w.id).image);
    const catWords = category ? getWordsByCategory(category).filter(hasPhoto) : [];
    return catWords.length >= 2 ? catWords : getAllWords().filter(hasPhoto);
  }, [category]);
  const catInfo = useMemo(() => (category ? getCategoryById(category) : undefined), [category]);

  const session = useGameSession({
    goal: SESSION_GOAL,
    ceiling: settings.gameChoices,
    bounds: { min: 2, max: 4 },
    celebrateMs: 2600,
  });

  const makePuzzle = useCallback(
    (level: number, recent: readonly string[]): Puzzle | null => {
      const word = generatePickRound(pool, 2, recent)?.target;
      const image = word ? getWordMedia(word.id).image : null;
      if (!word || !image) return null;
      const grid = puzzleGridForLevel(level);
      return { word, image, grid, order: shufflePuzzle(grid.cols * grid.rows), swaps: 0 };
    },
    [pool],
  );

  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(() => makePuzzle(session.level, []));
  const [selected, setSelected] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);

  const speakPrompt = useCallback(() => {
    const line = guideLine('puzzlePrompt');
    setPrompt(line);
    void playSteps([{ kind: 'speech', text: line }], 'game-prompt:puzzle');
  }, [playSteps]);

  const puzzleWordId = puzzle?.word.id;
  useEffect(() => {
    if (puzzleWordId && !session.showReward) speakPrompt();
  }, [puzzleWordId, session.showReward, speakPrompt]);

  useEffect(() => () => stopAudio(), [stopAudio]);

  const startPuzzle = useCallback(
    (level: number, lastId?: string) => {
      const nextRecent = lastId ? [lastId, ...recentIds].slice(0, 12) : recentIds;
      setRecentIds(nextRecent);
      setSelected(null);
      setSolved(false);
      setPuzzle(makePuzzle(level, nextRecent));
    },
    [makePuzzle, recentIds],
  );

  const handleTile = (slot: number) => {
    if (!puzzle || solved || session.showReward) return;
    if (selected === null) {
      setSelected(slot);
      return;
    }
    if (selected === slot) {
      setSelected(null);
      return;
    }
    const order = swapPuzzleSlots(puzzle.order, selected, slot);
    const swaps = puzzle.swaps + 1;
    setSelected(null);
    setPuzzle({ ...puzzle, order, swaps });

    if (isPuzzleSolved(order)) {
      setSolved(true);
      const { word } = puzzle;
      setPracticedWords((prev) => (prev.some((w) => w.id === word.id) ? prev : [...prev, word]));
      const media = getWordMedia(word.id);
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${getPraisePhrase(childName)} ${formatGermanDisplay(word.german.fullName)}`,
            fallbackAudio: media.pronunciation,
          },
          ...(word.hasNaturalSound && media.naturalSound
            ? [{ kind: 'audio' as const, source: media.naturalSound, rate: 1.0 }]
            : []),
        ],
        `game-win:puzzle:${word.id}`,
      );
      void recordGameOutcome('photo_puzzle', word.id, category ?? null, true);
      // "First try" here means: solved without many extra swaps.
      session.completeRound(swaps <= order.length, (level) => startPuzzle(level, word.id));
    }
  };

  if (!puzzle) return null;

  const { cols, rows } = puzzle.grid;
  const boardSize = Math.min(
    Math.min(layout.width, layout.narrowMaxWidth) - layout.horizontalPadding * 2,
    layout.gameCardSize * 2 + 24,
    440,
  );
  const tileW = (boardSize - GAP * (cols - 1)) / cols;
  const tileH = (boardSize - GAP * (rows - 1)) / rows;

  return (
    <PlaygroundBackdrop variant="sunset">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Foto-Puzzle"
          subtitle={catInfo?.germanTitle}
          accentColor={ACCENT}
          maxWidth={layout.narrowMaxWidth}
        />
        <View style={[styles.shell, { maxWidth: layout.narrowMaxWidth }]}>
          <CelebrationBurst trigger={session.burst} />
          <View style={styles.starsWrap}>
            <GameProgressStars total={SESSION_GOAL} filled={session.stars} accentColor={ACCENT} />
          </View>

          <View style={[styles.topRow, { paddingHorizontal: layout.horizontalPadding }]}>
            <View style={styles.mascotWrap}>
              <WortiMascot
                mood={session.mood}
                size="sm"
                speech={
                  solved
                    ? `${guideLine('puzzleDone')} ${formatGermanDisplay(puzzle.word.german.fullName)}`
                    : prompt
                }
                onPress={speakPrompt}
              />
            </View>
            {/* The finished picture, small, as a guide for the child. */}
            <Pressable
              onPress={() => void playWordPronunciation(puzzle.word, { tag: `puzzle-word:${puzzle.word.id}` })}
              accessibilityRole="button"
              accessibilityLabel={formatGermanDisplay(puzzle.word.german.fullName)}
              style={styles.preview}
            >
              <Image source={puzzle.image} style={styles.previewImage} contentFit="cover" />
              <View style={styles.previewBadge}>
                <Ionicons name="volume-high" size={14} color={Colors.textOnColor} />
              </View>
            </Pressable>
          </View>

          <View style={styles.boardWrap}>
            <View style={[styles.board, { width: boardSize, height: boardSize }]}>
              {puzzle.order.map((piece, slot) => {
                const pieceCol = piece % cols;
                const pieceRow = Math.floor(piece / cols);
                const isSelected = selected === slot;
                const isHome = piece === slot;
                return (
                  <Pressable
                    key={slot}
                    onPress={() => handleTile(slot)}
                    disabled={solved}
                    accessibilityRole="button"
                    accessibilityLabel={`Teil ${slot + 1}`}
                    style={[
                      styles.tile,
                      {
                        left: (slot % cols) * (tileW + GAP),
                        top: Math.floor(slot / cols) * (tileH + GAP),
                        width: tileW,
                        height: tileH,
                      },
                      isHome && !solved && styles.tileHome,
                      isSelected && styles.tileSelected,
                      solved && styles.tileSolved,
                    ]}
                  >
                    <Image
                      source={puzzle.image}
                      contentFit="cover"
                      style={{
                        position: 'absolute',
                        width: boardSize,
                        height: boardSize,
                        left: -pieceCol * (tileW + GAP),
                        top: -pieceRow * (tileH + GAP),
                      }}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <SessionRewardModal
          visible={session.showReward}
          title="Puzzle-Profi!"
          subtitle="Diese Bilder hast du zusammengesetzt:"
          accentColor={ACCENT}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) =>
            void playWordPronunciation(word, {
              includeNaturalSound: word.hasNaturalSound,
              tag: `puzzle-reward:${word.id}`,
            })
          }
          onPlayAgain={() => {
            setPracticedWords([]);
            session.restart((level) => startPuzzle(level));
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
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mascotWrap: { flex: 1, alignItems: 'center' },
  preview: {
    width: 76,
    height: 76,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: Colors.surface,
    backgroundColor: Colors.surfaceMuted,
    ...Shadows.card,
  },
  previewImage: { width: '100%', height: '100%' },
  previewBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
  },
  boardWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  board: { position: 'relative' },
  tile: {
    position: 'absolute',
    overflow: 'hidden',
    borderRadius: 10,
    borderWidth: 3,
    borderColor: Colors.surface,
    backgroundColor: Colors.surfaceMuted,
  },
  tileHome: { borderColor: Colors.success },
  tileSelected: { borderColor: Colors.orange, transform: [{ scale: 1.05 }], zIndex: 2 },
  tileSolved: { borderColor: Colors.success },
});

import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { ScreenHeader } from '../../src/components';
import {
  CelebrationBurst,
  GameProgressStars,
  PlaygroundBackdrop,
  SessionRewardModal,
  WortiMascot,
} from '../../src/components/games';
import { getInstructionAudio, getWordById, getWordMedia } from '../../src/core/content/repository';
import { OUTLINE_COLOR, PAINT_COLORS, type PaintColor } from '../../src/features/atelier';
import { getPraisePhrase, getTryAgainPhrase, normalizeChildName } from '../../src/features/companion';
import { generatePickRound, type PickRound } from '../../src/features/games/gameEngine';
import { useGameSession } from '../../src/hooks/useGameSession';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Spacing } from '../../src/theme';
import type { Word } from '../../src/types';

const SESSION_GOAL = 5;
const ACCENT = Colors.pink;
const BOUNDS = { min: 2, max: 4 };
/** Black, white and grey flowers are hard to tell apart on the meadow. */
const FLOWER_COLORS = PAINT_COLORS.filter(
  (c) => !['schwarz', 'weiss', 'grau'].includes(c.id),
);

interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
}

function Flower({ size, color }: { size: number; color: string }) {
  const petals = [0, 60, 120, 180, 240, 300].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { cx: 50 + 24 * Math.cos(a), cy: 44 + 24 * Math.sin(a) };
  });
  return (
    <Svg width={size} height={size * 1.3} viewBox="0 0 100 130">
      <Path d="M47 66L47 126L55 126L55 66Z" fill="#5DB85B" stroke={OUTLINE_COLOR} strokeWidth={3} />
      <Path
        d="M53 104Q74 84 90 96Q74 116 53 104Z"
        fill="#5DB85B"
        stroke={OUTLINE_COLOR}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {petals.map((p, i) => (
        <Circle key={i} cx={p.cx} cy={p.cy} r={17} fill={color} stroke={OUTLINE_COLOR} strokeWidth={3} />
      ))}
      <Circle cx={50} cy={44} r={13} fill="#FFF6D8" stroke={OUTLINE_COLOR} strokeWidth={3} />
    </Svg>
  );
}

function Butterfly({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size * 0.8} viewBox="0 0 100 80">
      <Ellipse cx={27} cy={28} rx={24} ry={21} fill={color} stroke={OUTLINE_COLOR} strokeWidth={3} />
      <Ellipse cx={73} cy={28} rx={24} ry={21} fill={color} stroke={OUTLINE_COLOR} strokeWidth={3} />
      <Ellipse cx={32} cy={57} rx={17} ry={15} fill={color} stroke={OUTLINE_COLOR} strokeWidth={3} />
      <Ellipse cx={68} cy={57} rx={17} ry={15} fill={color} stroke={OUTLINE_COLOR} strokeWidth={3} />
      <Ellipse cx={50} cy={42} rx={6} ry={26} fill="#9A6A44" stroke={OUTLINE_COLOR} strokeWidth={3} />
      <Path d="M47 18Q40 4 32 3M53 18Q60 4 68 3" fill="none" stroke={OUTLINE_COLOR} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export default function ColorMatchScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const recordGameOutcome = useAppStore((s) => s.recordGameOutcome);
  const stopAudio = useAppStore((s) => s.stopAudio);
  const childName = normalizeChildName(settings.childName);

  const session = useGameSession({
    goal: SESSION_GOAL,
    ceiling: settings.gameChoices,
    bounds: { min: BOUNDS.min, max: Math.min(BOUNDS.max, settings.gameChoices) },
  });

  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [round, setRound] = useState<PickRound<PaintColor> | null>(() =>
    generatePickRound(FLOWER_COLORS, session.level, []),
  );
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [practicedWords, setPracticedWords] = useState<Word[]>([]);
  const [board, setBoard] = useState({ w: 0, h: 0 });

  const pan = useRef(new Animated.ValueXY()).current;
  const hintPulse = useRef(new Animated.Value(1)).current;

  const speakPrompt = useCallback(
    (color: PaintColor) => {
      void playSteps(
        [
          {
            kind: 'speech',
            text: `${childName}, welche Blume ist ${color.german.toLowerCase()}?`,
            fallbackAudio: getWordMedia(color.wordId).pronunciation,
          },
        ],
        `game-prompt:color:${color.id}`,
      );
    },
    [childName, playSteps],
  );

  useEffect(() => {
    if (round && !session.showReward) speakPrompt(round.target);
  }, [round, session.showReward, speakPrompt]);

  useEffect(() => () => stopAudio(), [stopAudio]);

  // Geometry: the butterfly waits at the top, the flowers stand below it.
  const butterflySize = Math.max(84, Math.min(120, board.w * 0.26));
  const home = { x: (board.w - butterflySize) / 2, y: 6 };
  const slots = useMemo<Slot[]>(() => {
    const n = round?.choices.length ?? 0;
    if (!n || !board.w || !board.h) return [];
    const top = butterflySize * 0.8 + 26;
    const cols = n <= 3 ? n : 2;
    const rows = Math.ceil(n / cols);
    const cellW = board.w / cols;
    const cellH = (board.h - top) / rows;
    const size = Math.max(64, Math.min(cellW - 14, (cellH - 10) / 1.3, 176));
    // Keep the flowers close below the butterfly instead of spreading them
    // over a tall screen, so the way to drag stays short for small arms.
    const rowH = Math.min(cellH, size * 1.3 + 22);
    const offset = Math.min((board.h - top - rowH * rows) / 2, 48);
    return Array.from({ length: n }, (_, i) => ({
      x: (i % cols) * cellW + (cellW - size) / 2,
      y: top + offset + Math.floor(i / cols) * rowH + (rowH - size * 1.3) / 2,
      w: size,
      h: size * 1.3,
    }));
  }, [board.h, board.w, butterflySize, round]);

  const showHint = !solved && wrongIds.length >= 2;
  useEffect(() => {
    if (!showHint) {
      hintPulse.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintPulse, { toValue: 1.1, duration: 520, useNativeDriver: false }),
        Animated.timing(hintPulse, { toValue: 1, duration: 520, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [hintPulse, showHint]);

  const flyHome = useCallback(() => {
    Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: false }).start();
  }, [pan]);

  const startRound = useCallback(
    (level: number, lastId?: string) => {
      const nextRecent = lastId ? [lastId, ...recentIds].slice(0, 4) : recentIds;
      setRecentIds(nextRecent);
      setWrongIds([]);
      setSolved(false);
      pan.setValue({ x: 0, y: 0 });
      setRound(generatePickRound(FLOWER_COLORS, level, nextRecent));
    },
    [pan, recentIds],
  );

  const handlePick = (index: number) => {
    if (!round || solved || session.showReward) return;
    const choice = round.choices[index];
    const slot = slots[index];
    if (!choice || !slot) return;

    if (choice.id === round.target.id) {
      setSolved(true);
      // The butterfly lands on its flower.
      Animated.spring(pan, {
        toValue: {
          x: slot.x + slot.w / 2 - butterflySize / 2 - home.x,
          y: slot.y - butterflySize * 0.2 - home.y,
        },
        friction: 7,
        useNativeDriver: false,
      }).start();
      const word = getWordById(choice.wordId);
      if (word) {
        setPracticedWords((prev) => (prev.some((w) => w.id === word.id) ? prev : [...prev, word]));
      }
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
          {
            kind: 'speech',
            text: `${getPraisePhrase(childName)} Die Blume ist ${choice.german.toLowerCase()}.`,
            fallbackAudio: getWordMedia(choice.wordId).pronunciation,
          },
        ],
        `game-win:color:${choice.id}`,
      );
      void recordGameOutcome('color_match', choice.wordId, 'colors', true);
      session.completeRound(wrongIds.length === 0, (level) => startRound(level, choice.id));
    } else {
      flyHome();
      session.setMood('encourage');
      if (wrongIds.length === 0) {
        void recordGameOutcome('color_match', round.target.wordId, 'colors', false);
      }
      if (!wrongIds.includes(choice.id)) setWrongIds((prev) => [...prev, choice.id]);
      void playSteps(
        [
          { kind: 'audio', source: getInstructionAudio('chime_soft'), rate: 1.0 },
          {
            kind: 'speech',
            text: `Das ist ${choice.german.toLowerCase()}. ${getTryAgainPhrase(childName)}`,
          },
        ],
        `game-retry:color:${choice.id}`,
      );
    }
  };

  // The drag handlers are created once, so they read the latest state via refs.
  const dropRef = useRef<(dx: number, dy: number) => void>(() => {});
  dropRef.current = (dx, dy) => {
    const cx = home.x + butterflySize / 2 + dx;
    const cy = home.y + butterflySize * 0.4 + dy;
    const index = slots.findIndex(
      (s) => cx >= s.x - 12 && cx <= s.x + s.w + 12 && cy >= s.y - 12 && cy <= s.y + s.h + 12,
    );
    if (index >= 0) handlePick(index);
    else flyHome();
  };
  const tapRef = useRef<() => void>(() => {});
  tapRef.current = () => {
    if (round) speakPrompt(round.target);
  };
  const lockedRef = useRef(false);
  lockedRef.current = solved || session.showReward;

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !lockedRef.current,
        onMoveShouldSetPanResponder: () => !lockedRef.current,
        onPanResponderMove: (_e, g) => pan.setValue({ x: g.dx, y: g.dy }),
        onPanResponderRelease: (_e, g) => {
          if (Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8) {
            pan.setValue({ x: 0, y: 0 });
            tapRef.current();
          } else {
            dropRef.current(g.dx, g.dy);
          }
        },
        onPanResponderTerminate: () => pan.setValue({ x: 0, y: 0 }),
      }),
    [pan],
  );

  const onBoardLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBoard({ w: width, h: height });
  };

  if (!round) return null;
  const colorWord = round.target.german.toLowerCase();

  return (
    <PlaygroundBackdrop variant="meadow">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader title="Farben-Blumen" accentColor={ACCENT} maxWidth={layout.narrowMaxWidth} />
        <View style={[styles.shell, { maxWidth: layout.narrowMaxWidth }]}>
          <CelebrationBurst trigger={session.burst} />
          <View style={styles.starsWrap}>
            <GameProgressStars total={SESSION_GOAL} filled={session.stars} accentColor={ACCENT} />
          </View>
          <View style={[styles.mascotWrap, { paddingHorizontal: layout.horizontalPadding }]}>
            <WortiMascot
              mood={session.mood}
              size="sm"
              speech={
                solved
                  ? `${getPraisePhrase(childName)} ${round.target.german}!`
                  : `${childName}, welche Blume ist ${colorWord}?`
              }
              onPress={() => speakPrompt(round.target)}
            />
          </View>

          <View
            style={[styles.board, { marginHorizontal: layout.horizontalPadding }]}
            onLayout={onBoardLayout}
          >
            {slots.map((slot, i) => {
              const choice = round.choices[i];
              if (!choice) return null;
              const isWrong = wrongIds.includes(choice.id);
              const isTarget = choice.id === round.target.id;
              return (
                <Animated.View
                  key={`${choice.id}-${i}`}
                  style={[
                    styles.flower,
                    { left: slot.x, top: slot.y, width: slot.w, height: slot.h },
                    isWrong && styles.flowerWrong,
                    isTarget && showHint && { transform: [{ scale: hintPulse }] },
                    isTarget && solved && styles.flowerWinner,
                  ]}
                >
                  <Pressable
                    onPress={() => handlePick(i)}
                    disabled={solved}
                    accessibilityRole="button"
                    accessibilityLabel={`Blume ${choice.german}`}
                    hitSlop={8}
                  >
                    <Flower size={slot.w} color={choice.hex} />
                  </Pressable>
                </Animated.View>
              );
            })}

            {board.w > 0 && (
              <Animated.View
                {...responder.panHandlers}
                accessibilityLabel={`Schmetterling ${round.target.german}`}
                style={[
                  styles.butterfly,
                  { left: home.x, top: home.y, width: butterflySize, height: butterflySize * 0.8 },
                  { transform: pan.getTranslateTransform() },
                ]}
              >
                <Butterfly size={butterflySize} color={round.target.hex} />
              </Animated.View>
            )}
          </View>
        </View>

        <SessionRewardModal
          visible={session.showReward}
          title="Bunte Blumen!"
          subtitle="Diese Farben kennst du jetzt:"
          accentColor={ACCENT}
          starsEarned={SESSION_GOAL}
          practicedWords={practicedWords}
          onPlayWord={(word) => void playWordPronunciation(word, { tag: `color-reward:${word.id}` })}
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
  mascotWrap: { alignItems: 'center', paddingBottom: 2 },
  board: { flex: 1, marginBottom: Spacing.sm },
  flower: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  flowerWrong: { opacity: 0.45 },
  flowerWinner: {
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderRadius: Radii.lg,
  },
  butterfly: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});

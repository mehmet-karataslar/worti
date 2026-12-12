import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import {
  PlaygroundBackdrop,
  WortiMascot,
  type MascotMood,
} from '../../src/components/games';
import { TracingCanvas } from '../../src/components/learning';
import {
  formatGermanDisplay,
  getAllWords,
  getInstructionAudio,
  getWordMedia,
} from '../../src/core/content/repository';
import { getPraisePhrase, normalizeChildName } from '../../src/features/companion';
import {
  GERMAN_ALPHABET,
  getAlphabetWordsForLetter,
  type AlphabetLetter,
} from '../../src/features/learning';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing, getArticleColor } from '../../src/theme';
import type { Word } from '../../src/types';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const KIND_LABELS = {
  vowel: 'Vokal',
  consonant: 'Konsonant',
  umlaut: 'Spezial',
} as const;

export default function AlphabetStudioScreen() {
  const layout = useResponsiveLayout();
  const allWords = useMemo(() => getAllWords(), []);
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const stopAudio = useAppStore((s) => s.stopAudio);
  const markGlyphTraced = useAppStore((s) => s.markGlyphTraced);
  const tracedGlyphs = useAppStore((s) => s.settings.tracedGlyphs);
  const childName = normalizeChildName(settings.childName);

  const [activeIndex, setActiveIndex] = useState(0);
  const [tab, setTab] = useState<'discover' | 'trace'>('discover');
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');

  const heroBounce = useRef(new Animated.Value(1)).current;
  const activeEntry = GERMAN_ALPHABET[activeIndex] ?? GERMAN_ALPHABET[0];

  const matchingWords = useMemo(
    () => getAlphabetWordsForLetter(activeEntry.letter, allWords, 6),
    [activeEntry.letter, allWords],
  );

  const speakLetterEntry = useCallback(
    (entry: AlphabetLetter, wordsForLetter: Word[]) => {
      const lead = wordsForLetter[0];
      const exampleText = lead
        ? formatGermanDisplay(lead.german.fullName)
        : entry.fallbackExample?.german ?? '';
      const spoken = exampleText ? `${entry.speakName}! Wie ${exampleText}.` : entry.speakName;

      void playSteps(
        [
          {
            kind: 'speech',
            text: spoken,
            fallbackAudio: lead ? getWordMedia(lead.id).pronunciation : undefined,
          },
        ],
        `alpha:${entry.letter}`,
      );
    },
    [playSteps],
  );

  useEffect(() => {
    heroBounce.setValue(0.92);
    Animated.spring(heroBounce, {
      toValue: 1,
      friction: 5,
      tension: 130,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    speakLetterEntry(activeEntry, matchingWords);
  }, [activeEntry, matchingWords, heroBounce, speakLetterEntry]);

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        if (prev + 1 >= GERMAN_ALPHABET.length) {
          setIsAutoPlaying(false);
          setMascotMood('celebrate');
          void playSteps(
            [{ kind: 'speech', text: `${getPraisePhrase(childName)} Das war das ganze Alphabet!` }],
            'alpha-tour-done',
          );
          return prev;
        }
        return prev + 1;
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [isAutoPlaying, childName, playSteps]);

  const selectIndex = (idx: number) => {
    setIsAutoPlaying(false);
    setMascotMood('happy');
    setActiveIndex(idx);
  };

  const leadWord = matchingWords[0];
  const speechPrompt = leadWord
    ? `${childName}, ${activeEntry.letter} wie ${formatGermanDisplay(leadWord.german.fullName)}!`
    : `${childName}, ${activeEntry.letter} wie ${activeEntry.fallbackExample?.german ?? activeEntry.speakName}!`;

  const tileSize = layout.isMobile
    ? Math.max(46, Math.floor((layout.effectiveContentWidth - 8 * 4) / 5))
    : 58;

  const wordCardWidth = layout.isMobile
    ? Math.floor((layout.effectiveContentWidth - 28) / 3)
    : 138;

  return (
    <PlaygroundBackdrop variant="magic">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Das Alphabet"
          subtitle="30 Buchstaben"
          accentColor={Colors.purple}
          maxWidth={layout.narrowMaxWidth}
          rightSlot={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isAutoPlaying ? 'Tour stoppen' : 'Alphabet abspielen'}
              onPress={() => {
                if (!isAutoPlaying) {
                  setTab('discover');
                  if (activeIndex >= GERMAN_ALPHABET.length - 1) setActiveIndex(0);
                }
                setIsAutoPlaying((v) => !v);
              }}
              style={({ pressed }) => [
                styles.autoPlayBtn,
                isAutoPlaying && styles.autoPlayBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={isAutoPlaying ? 'pause' : 'play'}
                size={16}
                color={isAutoPlaying ? '#FFFFFF' : Colors.purple}
              />
              <Text style={[styles.autoPlayText, isAutoPlaying && styles.autoPlayTextActive]}>
                {isAutoPlaying ? 'Stopp' : 'Alle A–Z'}
              </Text>
            </Pressable>
          }
        />

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { maxWidth: layout.narrowMaxWidth, paddingHorizontal: layout.horizontalPadding },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.mascotWrap}>
            <WortiMascot
              mood={mascotMood}
              size="sm"
              speech={speechPrompt}
              onPress={() => speakLetterEntry(activeEntry, matchingWords)}
            />
          </View>

          {/* Animated Hero Letter Card */}
          <Animated.View
            style={[
              styles.heroCard,
              {
                borderColor: activeEntry.color,
                transform: [{ scale: heroBounce }],
              },
            ]}
          >
            <View style={styles.heroTopBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Vorheriger Buchstabe"
                disabled={activeIndex === 0}
                onPress={() => selectIndex(Math.max(0, activeIndex - 1))}
                style={[styles.stepBtn, activeIndex === 0 && styles.stepDisabled]}
              >
                <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
              </Pressable>

              <View style={[styles.kindPill, { backgroundColor: activeEntry.color }]}>
                <Text style={styles.kindText}>{KIND_LABELS[activeEntry.kind]}</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Nächster Buchstabe"
                disabled={activeIndex >= GERMAN_ALPHABET.length - 1}
                onPress={() => selectIndex(Math.min(GERMAN_ALPHABET.length - 1, activeIndex + 1))}
                style={[
                  styles.stepBtn,
                  activeIndex >= GERMAN_ALPHABET.length - 1 && styles.stepDisabled,
                ]}
              >
                <Ionicons name="chevron-forward" size={22} color={Colors.textPrimary} />
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${activeEntry.speakName} anhören`}
              onPress={() => speakLetterEntry(activeEntry, matchingWords)}
              style={styles.glyphCenter}
            >
              <Text style={[styles.bigLetter, { color: activeEntry.color }]}>
                {activeEntry.display}
              </Text>
              <View style={[styles.listenPill, { backgroundColor: activeEntry.color }]}>
                <Ionicons name="volume-high" size={18} color="#FFFFFF" />
                <Text style={styles.listenText}>Anhören</Text>
              </View>
            </Pressable>

            {/* Discover / Trace Mode Switcher */}
            <View style={styles.modeTabsRow}>
              <Pressable
                onPress={() => setTab('discover')}
                style={[
                  styles.modeTab,
                  tab === 'discover' && { backgroundColor: activeEntry.color, borderColor: activeEntry.color },
                ]}
              >
                <Ionicons
                  name="images"
                  size={24}
                  color={tab === 'discover' ? '#FFFFFF' : Colors.textPrimary}
                />
                <Text style={[styles.modeTabText, tab === 'discover' && styles.modeTabTextActive]}>
                  Wörter ({matchingWords.length > 0 ? matchingWords.length : 1})
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setIsAutoPlaying(false);
                  setTab('trace');
                }}
                style={[
                  styles.modeTab,
                  tab === 'trace' && { backgroundColor: activeEntry.color, borderColor: activeEntry.color },
                ]}
              >
                <Ionicons
                  name="pencil"
                  size={24}
                  color={tab === 'trace' ? '#FFFFFF' : Colors.textPrimary}
                />
                <Text style={[styles.modeTabText, tab === 'trace' && styles.modeTabTextActive]}>
                  Schreiben
                </Text>
              </Pressable>
            </View>

            {tab === 'discover' ? (
              matchingWords.length > 0 ? (
                <View style={styles.wordsGrid}>
                  {matchingWords.map((w) => {
                    const media = getWordMedia(w.id);
                    const img = media.thumbnail ?? media.image;
                    const pillColor = getArticleColor(w.german.article);
                    return (
                      <Pressable
                        key={w.id}
                        accessibilityRole="button"
                        accessibilityLabel={`${formatGermanDisplay(w.german.fullName)} anhören`}
                        onPress={() => {
                          setMascotMood('celebrate');
                          void playWordPronunciation(w, {
                            includeNaturalSound: w.hasNaturalSound,
                            tag: `alpha-word:${w.id}`,
                          });
                        }}
                        style={({ pressed }) => [
                          styles.wordChip,
                          { width: wordCardWidth },
                          pressed && styles.pressed,
                        ]}
                      >
                        <View style={styles.wordImgWrap}>
                          {img ? (
                            <Image
                              source={img}
                              style={styles.wordImg}
                              contentFit="contain"
                              transition={130}
                            />
                          ) : null}
                        </View>
                        <View style={[styles.wordLabelPill, { backgroundColor: pillColor }]}>
                          <Text style={styles.wordLabelText} numberOfLines={1}>
                            {formatGermanDisplay(w.german.fullName)}
                          </Text>
                        </View>
                        {settings.showTurkishSubtitle ? (
                          <Text style={styles.turkishSub} numberOfLines={1}>
                            {w.turkish.name}
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              ) : activeEntry.fallbackExample ? (
                <Pressable
                  onPress={() => speakLetterEntry(activeEntry, matchingWords)}
                  style={styles.fallbackCard}
                >
                  <View style={[styles.fallbackIconCircle, { backgroundColor: activeEntry.color }]}>
                    <Ionicons
                      name={activeEntry.fallbackExample.icon}
                      size={36}
                      color="#FFFFFF"
                    />
                  </View>
                  <Text style={styles.fallbackGerman}>
                    {activeEntry.fallbackExample.german}
                  </Text>
                  {settings.showTurkishSubtitle ? (
                    <Text style={styles.turkishSub}>
                      {activeEntry.fallbackExample.turkish}
                    </Text>
                  ) : null}
                </Pressable>
              ) : null
            ) : (
              <TracingCanvas
                character={activeEntry.letter}
                accentColor={activeEntry.color}
                onDemoStart={() => {
                  // Children here cannot read yet: Worti says what happens and what to do.
                  void playSteps(
                    [
                      {
                        kind: 'speech',
                        text: `Das ${activeEntry.speakName}! Schau mal, so schreibt man es. Und jetzt du, ${childName}!`,
                      },
                    ],
                    `alpha-demo:${activeEntry.letter}`,
                  );
                }}
                onComplete={() => {
                  void markGlyphTraced(activeEntry.letter);
                  setMascotMood('celebrate');
                  void playSteps(
                    [
                      { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
                      {
                        kind: 'speech',
                        text: `${getPraisePhrase(childName)} Das ist das ${activeEntry.speakName}!`,
                      },
                    ],
                    `alpha-trace:${activeEntry.letter}`,
                  );
                }}
              />
            )}
          </Animated.View>

          {/* Interactive 30-Letter Rainbow Grid */}
          <Text style={styles.gridHeading}>Alle Buchstaben (A–Z, Ä, Ö, Ü, ß)</Text>
          <View style={styles.lettersGrid}>
            {GERMAN_ALPHABET.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <Pressable
                  key={item.letter}
                  accessibilityRole="button"
                  accessibilityLabel={item.speakName}
                  onPress={() => selectIndex(idx)}
                  style={({ pressed }) => [
                    styles.letterTile,
                    {
                      width: tileSize,
                      height: tileSize,
                      backgroundColor: active ? item.color : Colors.surface,
                      borderColor: item.color,
                    },
                    active && styles.letterTileActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.letterTileText,
                      { color: active ? '#FFFFFF' : item.color },
                    ]}
                  >
                    {item.letter}
                  </Text>
                  {tracedGlyphs?.includes(item.letter) ? (
                    <View style={styles.tileStar}>
                      <Ionicons name="star" size={12} color="#FFFFFF" />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  autoPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.purple,
    ...Shadows.card,
  },
  autoPlayBtnActive: {
    backgroundColor: Colors.purple,
  },
  autoPlayText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.purple,
  },
  autoPlayTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    width: '100%',
    alignSelf: 'center',
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  mascotWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    borderWidth: 3,
    gap: Spacing.sm,
    ...Shadows.floating,
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: {
    opacity: 0.3,
  },
  kindPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  kindText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  glyphCenter: {
    alignItems: 'center',
    gap: 8,
  },
  bigLetter: {
    fontSize: 64,
    fontWeight: '900',
    letterSpacing: 2,
  },
  listenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    ...Shadows.card,
  },
  listenText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modeTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  modeTabText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
  wordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  wordChip: {
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    padding: 6,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: 5,
  },
  wordImgWrap: {
    width: '100%',
    height: 76,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface,
    padding: 3,
    overflow: 'hidden',
  },
  wordImg: {
    width: '100%',
    height: '100%',
  },
  wordLabelPill: {
    width: '100%',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: Radii.sm,
  },
  wordLabelText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  turkishSub: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  fallbackCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: 8,
  },
  fallbackIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  fallbackGerman: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  gridHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: Spacing.xs,
  },
  lettersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  letterTile: {
    borderRadius: Radii.md,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  tileStar: {
    position: 'absolute',
    top: -7,
    right: -7,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.orange,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  letterTileActive: {
    transform: [{ scale: 1.08 }],
  },
  letterTileText: {
    fontSize: 22,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
});

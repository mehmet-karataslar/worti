import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar } from '../../src/components';
import { PlaygroundBackdrop, WortiMascot, type MascotMood } from '../../src/components/games';
import {
  getAllWords,
  getCategories,
  getCategoryMedia,
  getWordsByCategory,
  getWordsWithAltImage,
  getWordsWithNaturalSound,
} from '../../src/core/content/repository';
import { getGamesHubGreeting, normalizeChildName } from '../../src/features/companion';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const AGE_PRESETS: Array<{ choices: 2 | 3 | 4; label: string; sub: string; color: string }> = [
  { choices: 2, label: '3 J.', sub: '2 Bilder', color: Colors.green },
  { choices: 3, label: '4 J.', sub: '3 Bilder', color: Colors.blue },
  { choices: 4, label: '5 J.', sub: '4 Bilder', color: Colors.purple },
];

type AdventureRoute =
  | '/games/balloon-pop'
  | '/games/word-adventure'
  | '/games/guess-the-sound'
  | '/games/match-photos'
  | '/games/listen-and-find'
  | '/games/fruit-basket'
  | '/games/count-fruits'
  | '/games/letter-hunt'
  | '/games/calendar-quiz'
  | '/games/color-match'
  | '/games/shadow-match'
  | '/games/photo-puzzle';

export default function GamesHubScreen() {
  const { category: initialCat } = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const categories = useMemo(() => getCategories(), []);
  const [selectedCat, setSelectedCat] = useState<string | null>(initialCat ?? null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');
  const [hubTapIdx, setHubTapIdx] = useState(0);

  const gameStats = useAppStore((s) => s.gameStats);
  const progressMap = useAppStore((s) => s.progressMap);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const speakCompanionLine = useAppStore((s) => s.speakCompanionLine);
  const playCategoryAudio = useAppStore((s) => s.playCategoryAudio);

  const childName = normalizeChildName(settings.childName);
  const hubSpeech = getGamesHubGreeting(childName, hubTapIdx);

  const surprisePulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (initialCat) setSelectedCat(initialCat);
  }, [initialCat]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(surprisePulse, {
          toValue: 1.03,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(surprisePulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [surprisePulse]);

  const counts = useMemo(() => {
    const words = selectedCat ? getWordsByCategory(selectedCat) : getAllWords();
    const soundWords = getWordsWithNaturalSound(selectedCat);
    const altWords = getWordsWithAltImage(selectedCat);
    return {
      total: words.length,
      sounds: soundWords.length,
      allSounds: getWordsWithNaturalSound().length,
      alts: altWords.length,
      allAlts: getWordsWithAltImage().length,
    };
  }, [selectedCat]);

  const learnedWordsCount = useMemo(
    () =>
      Object.values(progressMap).filter((p) => p.listenCount > 0 || p.correctGameCount > 0).length,
    [progressMap],
  );

  const levelInfo = useMemo(() => {
    const stars = gameStats.correctRounds;
    if (stars >= 30) return { title: 'Sternen-Held', icon: 'trophy' as const, color: Colors.orange };
    if (stars >= 10) return { title: 'Wort-Profi', icon: 'ribbon' as const, color: Colors.purple };
    return { title: 'Entdecker', icon: 'sparkles' as const, color: Colors.blue };
  }, [gameStats.correctRounds]);

  const launchGame = (path: AdventureRoute) => {
    const query = selectedCat ? `?category=${selectedCat}` : '';
    router.push(`${path}${query}` as never);
  };

  const launchSurpriseGame = () => {
    const worlds: AdventureRoute[] = [
      '/games/balloon-pop',
      '/games/word-adventure',
      '/games/guess-the-sound',
      '/games/match-photos',
      '/games/fruit-basket',
      '/games/count-fruits',
      '/games/letter-hunt',
      '/games/calendar-quiz',
      '/games/color-match',
      '/games/shadow-match',
      '/games/photo-puzzle',
    ];
    const picked = worlds[Math.floor(Math.random() * worlds.length)];
    launchGame(picked);
  };

  const handleSelectCategory = (catId: string | null) => {
    setSelectedCat(catId);
    if (catId) {
      setMascotMood('celebrate');
      void playCategoryAudio(catId);
    } else {
      setMascotMood('happy');
    }
  };

  const shellWidth = layout.isDesktop ? 1060 : layout.containerMaxWidth;
  const twoByTwo = layout.isWideRow;

  const worldCards = [
    {
      key: 'balloon',
      path: '/games/balloon-pop' as const,
      color: Colors.blue,
      accentLight: 'rgba(255,255,255,0.22)',
      badge: 'NEU • HIMMEL',
      title: 'Ballon-Pop!',
      desc: 'Lass die bunten Foto-Ballons im Himmel platzen!',
      meta: `${counts.total} Wörter im Himmel`,
      stars: gameStats.byGame.balloon_pop?.correct ?? 0,
      mainIcon: 'balloon' as const,
      subIcon: 'cloudy' as const,
    },
    {
      key: 'mystery',
      path: '/games/word-adventure' as const,
      color: Colors.purple,
      accentLight: 'rgba(255,255,255,0.22)',
      badge: 'LERNEN & STAUNEN',
      title: 'Zauber-Kiste',
      desc: 'Klopf an die Kiste und entdecke 3 neue Wörter!',
      meta: `${counts.total} Überraschungen`,
      stars: gameStats.byGame.word_adventure?.correct ?? 0,
      mainIcon: 'gift' as const,
      subIcon: 'sparkles' as const,
    },
    {
      key: 'concert',
      path: '/games/guess-the-sound' as const,
      color: Colors.orange,
      accentLight: 'rgba(255,255,255,0.22)',
      badge: 'MUSIK & TIERE',
      title: 'Geräusche-Konzert',
      desc: 'Hör die Bühne an & rate, welches Tier klingt!',
      meta:
        counts.sounds >= 2
          ? `${counts.sounds} Klänge im Thema`
          : `Alle ${counts.allSounds} Klänge`,
      stars: gameStats.byGame.guess_sound?.correct ?? 0,
      mainIcon: 'musical-notes' as const,
      subIcon: 'mic' as const,
    },
    {
      key: 'memory',
      path: '/games/match-photos' as const,
      color: Colors.green,
      accentLight: 'rgba(255,255,255,0.22)',
      badge: 'VERSTECKEN',
      title: 'Foto-Memory',
      desc: 'Drehe Zauberkarten um & finde gleiche Fotos!',
      meta:
        counts.alts >= 3
          ? `${counts.alts} Fotopaare`
          : `Alle ${counts.allAlts} Fotopaare`,
      stars: gameStats.byGame.match_photos?.correct ?? 0,
      mainIcon: 'images' as const,
      subIcon: 'star' as const,
    },
  ];

  return (
    <PlaygroundBackdrop variant="sky">
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.shell, { maxWidth: shellWidth }]}>
          {/* Top Title & Schatz-Sterne Header */}
          <View style={[styles.header, { paddingHorizontal: layout.horizontalPadding }]}>
            <View>
              <Text style={styles.title}>Worti Spielwelt</Text>
              <Text style={styles.subtitleText}>{childName} • {learnedWordsCount} Wörter entdeckt</Text>
            </View>
            <View style={styles.treasureBadge}>
              <Ionicons name={levelInfo.icon} size={18} color={levelInfo.color} />
              <Text style={styles.levelText}>{levelInfo.title}</Text>
              <View style={styles.starDivider} />
              <Ionicons name="star" size={17} color={Colors.orange} />
              <Text style={styles.streakText}>{gameStats.correctRounds}</Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Living Mascot Stage */}
            <View style={[styles.heroStage, { paddingHorizontal: layout.horizontalPadding }]}>
              <WortiMascot
                mood={mascotMood}
                size="md"
                speech={hubSpeech}
                onPress={() => {
                  const nextIdx = hubTapIdx + 1;
                  setHubTapIdx(nextIdx);
                  setMascotMood('celebrate');
                  void speakCompanionLine(getGamesHubGreeting(childName, nextIdx), 'hub-greeting');
                }}
              />
            </View>

            {/* Quick Surprise Launcher for 1-tap play */}
            <View style={{ paddingHorizontal: layout.horizontalPadding }}>
              <Animated.View style={{ transform: [{ scale: surprisePulse }] }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Überraschungs-Spiel starten"
                  onPress={launchSurpriseGame}
                  style={({ pressed }) => [styles.surpriseBtn, pressed && styles.pressed]}
                >
                  <View style={styles.surpriseIconCircle}>
                    <Ionicons name="dice" size={26} color={Colors.pink} />
                  </View>
                  <View style={styles.surpriseTextCol}>
                    <Text style={styles.surpriseTitle}>Überraschungs-Spiel!</Text>
                    <Text style={styles.surpriseSub}>
                      Einmal tippen und sofort losspielen
                    </Text>
                  </View>
                  <Ionicons name="play-circle" size={38} color="#FFFFFF" />
                </Pressable>
              </Animated.View>
            </View>

            {/* Age / Choice Difficulty Pills */}
            <View style={[styles.ageSection, { paddingHorizontal: layout.horizontalPadding }]}>
              <Text style={styles.sectionLabel}>Alter & Schwierigkeit</Text>
              <View style={styles.ageRow}>
                {AGE_PRESETS.map((preset) => {
                  const active = settings.gameChoices === preset.choices;
                  return (
                    <Pressable
                      key={preset.choices}
                      accessibilityRole="button"
                      onPress={() => void updateSettings({ gameChoices: preset.choices })}
                      style={({ pressed }) => [
                        styles.agePill,
                        active && { backgroundColor: preset.color, borderColor: preset.color },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name="star"
                        size={14}
                        color={active ? '#FFFFFF' : preset.color}
                      />
                      <Text style={[styles.ageLabel, active && styles.ageTextActive]}>
                        {preset.label}
                      </Text>
                      <Text style={[styles.ageSub, active && styles.ageSubActive]}>
                        • {preset.sub}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Visual Sticker Category Carousel */}
            <Text style={[styles.sectionLabel, { paddingHorizontal: layout.horizontalPadding }]}>
              Themenwelt wählen
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.stickerCarousel,
                { paddingHorizontal: layout.horizontalPadding },
              ]}
            >
              <Pressable
                onPress={() => handleSelectCategory(null)}
                style={styles.stickerItem}
              >
                <View
                  style={[
                    styles.stickerRing,
                    !selectedCat && { borderColor: Colors.purple, backgroundColor: Colors.purple },
                  ]}
                >
                  <Ionicons
                    name="earth"
                    size={26}
                    color={!selectedCat ? '#FFFFFF' : Colors.purple}
                  />
                </View>
                <Text style={[styles.stickerName, !selectedCat && styles.stickerNameActive]}>
                  Alle
                </Text>
              </Pressable>

              {categories.map((cat) => {
                const active = selectedCat === cat.id;
                const { cover } = getCategoryMedia(cat.id);
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => handleSelectCategory(cat.id)}
                    style={styles.stickerItem}
                  >
                    <View
                      style={[
                        styles.stickerRing,
                        active && {
                          borderColor: cat.accentColor,
                          backgroundColor: cat.accentColor,
                          transform: [{ scale: 1.07 }],
                        },
                      ]}
                    >
                      {cover ? (
                        <Image source={cover} style={styles.stickerImg} contentFit="cover" />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.stickerName,
                        active && { color: cat.accentColor, fontWeight: '900' },
                      ]}
                      numberOfLines={1}
                    >
                      {cat.germanName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* 4 Illustrated Adventure Worlds */}
            <View
              style={[
                styles.worldsContainer,
                { paddingHorizontal: layout.horizontalPadding },
                twoByTwo && styles.worldsGridWide,
              ]}
            >
              {worldCards.map((w) => (
                <Pressable
                  key={w.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${w.title} starten`}
                  onPress={() => launchGame(w.path)}
                  style={({ pressed }) => [
                    styles.worldCard,
                    twoByTwo && styles.worldCardGrid,
                    { backgroundColor: w.color },
                    pressed && styles.pressed,
                  ]}
                >
                  {/* Illustrated Floating Mini-Scene */}
                  <View pointerEvents="none" style={styles.sceneBubbleBig} />
                  <View pointerEvents="none" style={styles.sceneSubIcon}>
                    <Ionicons name={w.subIcon} size={62} color="rgba(255,255,255,0.18)" />
                  </View>

                  <View style={styles.worldTopRow}>
                    <View style={styles.worldBadge}>
                      <Text style={[styles.worldBadgeText, { color: w.color }]}>{w.badge}</Text>
                    </View>
                    <View style={styles.worldStarPill}>
                      <Ionicons name="star" size={13} color={Colors.orange} />
                      <Text style={styles.worldStarText}>{w.stars}</Text>
                    </View>
                  </View>

                  <View style={styles.worldMainRow}>
                    <View style={styles.worldIconBox}>
                      <Ionicons name={w.mainIcon} size={34} color={w.color} />
                    </View>
                    <View style={styles.worldInfo}>
                      <Text style={styles.worldTitle}>{w.title}</Text>
                      <Text style={styles.worldDesc}>{w.desc}</Text>
                      <Text style={styles.worldMeta}>{w.meta}</Text>
                    </View>
                    <Ionicons name="play-circle" size={40} color="#FFFFFF" />
                  </View>
                </Pressable>
              ))}
            </View>

            {/* ABC, 123 & Kalender Learning Mini-Games */}
            <Text
              style={[
                styles.sectionLabel,
                { paddingHorizontal: layout.horizontalPadding, marginTop: Spacing.md },
              ]}
            >
              Lernspiele: ABC, 123, Farben &amp; Puzzle
            </Text>
            <View
              style={[
                styles.abcGamesRow,
                { paddingHorizontal: layout.horizontalPadding },
              ]}
            >
              {[
                {
                  key: 'basket',
                  path: '/games/fruit-basket' as const,
                  color: Colors.pink,
                  icon: 'basket' as const,
                  title: 'Früchte-Korb',
                  desc: 'Sammle genau so viele Früchte!',
                  stars: gameStats.byGame.fruit_basket?.correct ?? 0,
                },
                {
                  key: 'count',
                  path: '/games/count-fruits' as const,
                  color: Colors.orange,
                  icon: 'calculator' as const,
                  title: 'Zähl mit!',
                  desc: 'Wie viele Früchte siehst du?',
                  stars: gameStats.byGame.count_fruits?.correct ?? 0,
                },
                {
                  key: 'letter',
                  path: '/games/letter-hunt' as const,
                  color: Colors.purple,
                  icon: 'text' as const,
                  title: 'Buchstaben-Jagd',
                  desc: 'Finde den passenden Anfangsbuchstaben!',
                  stars: gameStats.byGame.letter_hunt?.correct ?? 0,
                },
                {
                  key: 'calendar',
                  path: '/games/calendar-quiz' as const,
                  color: Colors.green,
                  icon: 'calendar' as const,
                  title: 'Kalender-Spiel',
                  desc: 'Finde Wochentage & Monate auf Deutsch!',
                  stars: gameStats.byGame.calendar_quiz?.correct ?? 0,
                },
                {
                  key: 'colors',
                  path: '/games/color-match' as const,
                  color: Colors.pink,
                  icon: 'color-palette' as const,
                  title: 'Farben-Blumen',
                  desc: 'Bring den Schmetterling zur richtigen Blume!',
                  stars: gameStats.byGame.color_match?.correct ?? 0,
                },
                {
                  key: 'shadow',
                  path: '/games/shadow-match' as const,
                  color: Colors.blue,
                  icon: 'moon' as const,
                  title: 'Schatten-Rätsel',
                  desc: 'Wer versteckt sich im Schatten?',
                  stars: gameStats.byGame.shadow_match?.correct ?? 0,
                },
                {
                  key: 'puzzle',
                  path: '/games/photo-puzzle' as const,
                  color: Colors.purple,
                  icon: 'extension-puzzle' as const,
                  title: 'Foto-Puzzle',
                  desc: 'Setz das Foto wieder zusammen!',
                  stars: gameStats.byGame.photo_puzzle?.correct ?? 0,
                },
              ].map((item) => (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title} starten`}
                  onPress={() => launchGame(item.path)}
                  style={({ pressed }) => [
                    styles.abcGameCard,
                    { backgroundColor: item.color },
                    twoByTwo && styles.abcGameCardWide,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.abcIconBox}>
                    <Ionicons name={item.icon} size={24} color={item.color} />
                  </View>
                  <View style={styles.abcInfo}>
                    <Text style={styles.abcTitle}>{item.title}</Text>
                    <Text style={styles.abcDesc} numberOfLines={2}>
                      {item.desc}
                    </Text>
                  </View>
                  <View style={styles.worldStarPill}>
                    <Ionicons name="star" size={12} color={Colors.orange} />
                    <Text style={styles.worldStarText}>{item.stars}</Text>
                  </View>
                </Pressable>
              ))}
            </View>

            {/* Classic Listen & Find Sleek Secondary Pill */}
            <View style={[styles.classicWrap, { paddingHorizontal: layout.horizontalPadding }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Hör zu und finde Klassisch starten"
                onPress={() => launchGame('/games/listen-and-find')}
                style={({ pressed }) => [styles.classicPill, pressed && styles.pressed]}
              >
                <View style={styles.classicIcon}>
                  <Ionicons name="ear" size={20} color={Colors.blue} />
                </View>
                <View style={styles.classicTextCol}>
                  <Text style={styles.classicTitle}>Hör zu & finde (Klassisch)</Text>
                  <Text style={styles.classicSub}>
                    Direktes Fotokarten-Quiz • {gameStats.byGame.listen_find?.correct ?? 0} Sterne
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color={Colors.textSecondary} />
              </Pressable>
            </View>
          </ScrollView>
        </View>

        <BottomNavBar activeTab="games" />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    gap: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  subtitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  treasureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  levelText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  starDivider: {
    width: 1,
    height: 14,
    backgroundColor: Colors.border,
    marginHorizontal: 2,
  },
  streakText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  heroStage: {
    paddingVertical: Spacing.xs,
    alignItems: 'center',
  },
  surpriseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.pink,
    borderRadius: Radii.xl,
    paddingVertical: 13,
    paddingHorizontal: 16,
    marginTop: Spacing.xs,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.floating,
  },
  surpriseIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  surpriseTextCol: {
    flex: 1,
  },
  surpriseTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  surpriseSub: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.92)',
  },
  ageSection: {
    marginTop: Spacing.sm,
  },
  sectionLabel: {
    marginTop: Spacing.xs,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  ageRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  agePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  ageLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  ageSub: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  ageTextActive: {
    color: '#FFFFFF',
  },
  ageSubActive: {
    color: 'rgba(255,255,255,0.9)',
  },
  stickerCarousel: {
    paddingVertical: Spacing.sm,
    gap: 12,
  },
  stickerItem: {
    width: 66,
    alignItems: 'center',
    gap: 5,
  },
  stickerRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    padding: 3,
    backgroundColor: Colors.surface,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  stickerImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  stickerName: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  stickerNameActive: {
    color: Colors.purple,
    fontWeight: '900',
  },
  worldsContainer: {
    paddingTop: Spacing.xs,
    gap: Spacing.md,
  },
  worldsGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  worldCard: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: Radii.xl,
    padding: Spacing.md,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.floating,
  },
  worldCardGrid: {
    width: '48.8%',
  },
  sceneBubbleBig: {
    position: 'absolute',
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: 'rgba(255,255,255,0.14)',
    right: -28,
    bottom: -36,
  },
  sceneSubIcon: {
    position: 'absolute',
    right: 46,
    bottom: -8,
  },
  worldTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  worldBadge: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  worldBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  worldStarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  worldStarText: {
    fontSize: 12,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  worldMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  worldIconBox: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  worldInfo: {
    flex: 1,
  },
  worldTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  worldDesc: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.95)',
    lineHeight: 19,
  },
  worldMeta: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.88)',
  },
  classicWrap: {
    paddingTop: Spacing.md,
    paddingBottom: 112,
  },
  abcGamesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
  abcGameCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: Radii.lg,
    padding: 13,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  abcGameCardWide: {
    flex: 1,
    minWidth: 250,
  },
  abcIconBox: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  abcInfo: {
    flex: 1,
  },
  abcTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  abcDesc: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.93)',
    marginTop: 2,
  },
  classicPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: Radii.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  classicIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EDF4FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  classicTextCol: {
    flex: 1,
  },
  classicTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  classicSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 1,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
});

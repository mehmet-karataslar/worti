import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar } from '../../src/components';
import {
  getAllWords,
  getCategories,
  getCategoryMedia,
  getWordsByCategory,
  getWordsWithAltImage,
  getWordsWithNaturalSound,
} from '../../src/core/content/repository';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

const AGE_PRESETS: Array<{ choices: 2 | 3 | 4; label: string; sub: string; color: string }> = [
  { choices: 2, label: '3 Jahre', sub: '2 Bilder', color: Colors.green },
  { choices: 3, label: '4 Jahre', sub: '3 Bilder', color: Colors.blue },
  { choices: 4, label: '5 Jahre', sub: '4 Bilder', color: Colors.purple },
];

export default function GamesHubScreen() {
  const { category: initialCat } = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const categories = useMemo(() => getCategories(), []);
  const [selectedCat, setSelectedCat] = useState<string | null>(initialCat ?? null);
  const gameStats = useAppStore((s) => s.gameStats);
  const progressMap = useAppStore((s) => s.progressMap);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  useEffect(() => {
    if (initialCat) setSelectedCat(initialCat);
  }, [initialCat]);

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
    () => Object.values(progressMap).filter((p) => p.listenCount > 0 || p.correctGameCount > 0).length,
    [progressMap],
  );

  const levelInfo = useMemo(() => {
    const stars = gameStats.correctRounds;
    if (stars >= 30) return { title: 'Sternen-Held', icon: 'trophy' as const, color: Colors.orange };
    if (stars >= 10) return { title: 'Wort-Profi', icon: 'ribbon' as const, color: Colors.purple };
    return { title: 'Entdecker', icon: 'sparkles' as const, color: Colors.blue };
  }, [gameStats.correctRounds]);

  const launchGame = (
    path:
      | '/games/word-adventure'
      | '/games/listen-and-find'
      | '/games/guess-the-sound'
      | '/games/match-photos',
  ) => {
    const query = selectedCat ? `?category=${selectedCat}` : '';
    router.push(`${path}${query}` as never);
  };

  const shellWidth = layout.isDesktop ? 1040 : layout.containerMaxWidth;
  const twoByTwo = layout.isWideRow;

  const gameItems = [
    {
      key: 'adventure',
      path: '/games/word-adventure' as const,
      color: Colors.purple,
      icon: 'sparkles' as const,
      badge: 'LERNEN & SPIELEN',
      title: 'Wort-Abenteuer',
      desc: 'Erst 3 Wörter kennenlernen, dann spielerisch finden!',
      meta: `${counts.total} Wörter zum Entdecken`,
      stars: gameStats.byGame.word_adventure?.correct ?? 0,
      a11y: 'Wort-Abenteuer starten',
    },
    {
      key: 'listen',
      path: '/games/listen-and-find' as const,
      color: Colors.blue,
      icon: 'ear' as const,
      badge: 'HÖREN',
      title: 'Hör zu & finde',
      desc: 'Höre das deutsche Wort und tippe auf das richtige Foto!',
      meta: `${counts.total} Wörter bereit`,
      stars: gameStats.byGame.listen_find?.correct ?? 0,
      a11y: 'Hör zu und finde starten',
    },
    {
      key: 'sound',
      path: '/games/guess-the-sound' as const,
      color: Colors.orange,
      icon: 'musical-notes' as const,
      badge: 'GERÄUSCHE',
      title: 'Erkenne das Geräusch',
      desc: 'Welches Tier oder Ding klingt so? Rate mit!',
      meta:
        counts.sounds >= 2
          ? `${counts.sounds} Geräusche im Thema`
          : `Alle ${counts.allSounds} Geräusche`,
      stars: gameStats.byGame.guess_sound?.correct ?? 0,
      a11y: 'Erkenne das Geräusch starten',
    },
    {
      key: 'match',
      path: '/games/match-photos' as const,
      color: Colors.green,
      icon: 'images' as const,
      badge: 'MEMORY',
      title: 'Finde das Paar',
      desc: 'Finde zwei echte Fotos vom selben Tier oder Ding!',
      meta:
        counts.alts >= 3
          ? `${counts.alts} Fotopaare im Thema`
          : `Alle ${counts.allAlts} Fotopaare`,
      stars: gameStats.byGame.match_photos?.correct ?? 0,
      a11y: 'Finde das Paar starten',
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={[styles.shell, { maxWidth: shellWidth }]}>
        <View style={[styles.header, { paddingHorizontal: layout.horizontalPadding }]}>
          <View>
            <Text style={styles.title}>Spielen</Text>
            <Text style={styles.subtitleText}>
              {learnedWordsCount} Wörter entdeckt
            </Text>
          </View>
          <View style={styles.levelBadge}>
            <Ionicons name={levelInfo.icon} size={18} color={levelInfo.color} />
            <Text style={styles.levelText}>{levelInfo.title}</Text>
            <View style={styles.starDivider} />
            <Ionicons name="star" size={17} color={Colors.orange} />
            <Text style={styles.streakText}>{gameStats.correctRounds}</Text>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={[styles.ageSection, { paddingHorizontal: layout.horizontalPadding }]}>
            <Text style={styles.sectionLabel}>Alter & Schwierigkeit</Text>
            <View style={styles.ageRow}>
              {AGE_PRESETS.map((preset) => {
                const active = settings.gameChoices === preset.choices;
                return (
                  <Pressable
                    key={preset.choices}
                    accessibilityRole="button"
                    accessibilityLabel={`${preset.label}, ${preset.sub}`}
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
                      color={active ? Colors.textOnColor : preset.color}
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

          <Text style={[styles.sectionLabel, { paddingHorizontal: layout.horizontalPadding }]}>
            Thema wählen
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.filterRow,
              { paddingHorizontal: layout.horizontalPadding },
            ]}
          >
            <Pressable
              onPress={() => setSelectedCat(null)}
              style={[styles.catPill, !selectedCat && styles.catPillActive]}
            >
              <View style={[styles.allIconCircle, !selectedCat && styles.allIconCircleActive]}>
                <Ionicons
                  name="globe-outline"
                  size={20}
                  color={!selectedCat ? Colors.purple : Colors.textPrimary}
                />
              </View>
              <Text style={[styles.catPillText, !selectedCat && styles.catPillTextActive]}>
                Alle
              </Text>
            </Pressable>

            {categories.map((cat) => {
              const active = selectedCat === cat.id;
              const { cover } = getCategoryMedia(cat.id);
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setSelectedCat(cat.id)}
                  style={[
                    styles.catPill,
                    active && { backgroundColor: cat.accentColor, borderColor: cat.accentColor },
                  ]}
                >
                  {cover ? (
                    <Image source={cover} style={styles.catThumb} contentFit="cover" />
                  ) : null}
                  <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                    {cat.germanName}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.cardsContainer,
              { paddingHorizontal: layout.horizontalPadding },
              twoByTwo && styles.cardsGridWide,
            ]}
          >
            {gameItems.map((g) => (
              <Pressable
                key={g.key}
                accessibilityRole="button"
                accessibilityLabel={g.a11y}
                onPress={() => launchGame(g.path)}
                style={({ pressed }) => [
                  styles.gameCard,
                  twoByTwo && styles.gameCardGrid,
                  { backgroundColor: g.color },
                  pressed && styles.pressed,
                ]}
              >
                <View pointerEvents="none" style={styles.decorCircleLarge} />
                <View pointerEvents="none" style={styles.decorCircleSmall} />

                <View style={styles.cardTopRow}>
                  <View style={styles.badgePill}>
                    <Text style={[styles.badgeText, { color: g.color }]}>{g.badge}</Text>
                  </View>
                  <View style={styles.gameStarPill}>
                    <Ionicons name="star" size={13} color={Colors.orange} />
                    <Text style={styles.gameStarText}>{g.stars}</Text>
                  </View>
                </View>

                <View style={styles.cardMainRow}>
                  <View style={styles.gameIconBox}>
                    <Ionicons name={g.icon} size={32} color={g.color} />
                  </View>
                  <View style={styles.gameInfo}>
                    <Text style={styles.gameTitle}>{g.title}</Text>
                    <Text style={styles.gameDesc}>{g.desc}</Text>
                    <Text style={styles.gameMeta}>{g.meta}</Text>
                  </View>
                  <Ionicons name="play-circle" size={40} color={Colors.textOnColor} />
                </View>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>

      <BottomNavBar activeTab="games" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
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
    fontSize: 30,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  subtitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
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
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  ageSection: {
    marginTop: Spacing.xs,
    marginBottom: Spacing.xs,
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
    color: Colors.textOnColor,
  },
  ageSubActive: {
    color: 'rgba(255,255,255,0.9)',
  },
  filterRow: {
    paddingVertical: Spacing.sm,
    gap: 10,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  catPillActive: {
    backgroundColor: Colors.purple,
    borderColor: Colors.purple,
  },
  allIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allIconCircleActive: {
    backgroundColor: Colors.surface,
  },
  catThumb: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  catPillText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  catPillTextActive: {
    color: Colors.textOnColor,
  },
  cardsContainer: {
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
    paddingBottom: 110,
  },
  cardsGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gameCard: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: Radii.xl,
    padding: Spacing.md,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.floating,
  },
  gameCardGrid: {
    width: '48.8%',
  },
  decorCircleLarge: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.14)',
    right: -30,
    bottom: -40,
  },
  decorCircleSmall: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.12)',
    left: -18,
    top: -18,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badgePill: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  gameStarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  gameStarText: {
    fontSize: 12,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  gameIconBox: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  gameInfo: {
    flex: 1,
  },
  gameTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  gameDesc: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.95)',
    lineHeight: 19,
  },
  gameMeta: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.88)',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.93,
  },
});

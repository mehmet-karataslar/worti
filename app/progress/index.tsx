import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import {
  formatGermanDisplay,
  getAllWords,
  getCategories,
  getCategoryMedia,
  getWordById,
  getWordsByCategory,
} from '../../src/core/content/repository';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

export default function ProgressScreen() {
  const layout = useResponsiveLayout();
  const categories = useMemo(() => getCategories(), []);
  const allWords = useMemo(() => getAllWords(), []);
  const progressMap = useAppStore((s) => s.progressMap);
  const favorites = useAppStore((s) => s.favorites);
  const gameStats = useAppStore((s) => s.gameStats);

  const metrics = useMemo(() => {
    const entries = Object.values(progressMap);
    const discovered = entries.length;
    const totalListens = entries.reduce((acc, p) => acc + p.listenCount, 0);
    const accuracy =
      gameStats.totalRounds > 0
        ? Math.round((gameStats.correctRounds / gameStats.totalRounds) * 100)
        : 0;
    const recentWords = [...entries]
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
      .slice(0, 8)
      .map((p) => getWordById(p.wordId))
      .filter((w): w is NonNullable<typeof w> => Boolean(w));

    return { discovered, totalListens, accuracy, recentWords };
  }, [progressMap, gameStats]);

  const shellWidth = layout.isMobile ? '100%' : 780;
  const statCols = layout.width >= 720 ? '23.5%' : '48%';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader
        title="Lernfortschritt"
        accentColor={Colors.purple}
        maxWidth={layout.isMobile ? undefined : 780}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { maxWidth: shellWidth, paddingHorizontal: layout.horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { width: statCols, borderLeftColor: Colors.blue }]}>
            <Text style={styles.statValue}>
              {metrics.discovered} / {allWords.length}
            </Text>
            <Text style={styles.statLabel}>Entdeckte Wörter</Text>
          </View>
          <View style={[styles.statCard, { width: statCols, borderLeftColor: Colors.green }]}>
            <Text style={styles.statValue}>{metrics.totalListens}</Text>
            <Text style={styles.statLabel}>Anhörungen</Text>
          </View>
          <View style={[styles.statCard, { width: statCols, borderLeftColor: Colors.pink }]}>
            <Text style={styles.statValue}>{favorites.length}</Text>
            <Text style={styles.statLabel}>Favoriten</Text>
          </View>
          <View style={[styles.statCard, { width: statCols, borderLeftColor: Colors.orange }]}>
            <Text style={styles.statValue}>{metrics.accuracy}%</Text>
            <Text style={styles.statLabel}>Spiel-Genauigkeit</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Spiele im Überblick</Text>
        <View style={styles.card}>
          <View style={styles.gameRow}>
            <Text style={styles.gameName}>Hör zu & finde</Text>
            <Text style={styles.gameScore}>
              {gameStats.byGame.listen_find.correct} / {gameStats.byGame.listen_find.total}
            </Text>
          </View>
          <View style={styles.gameRow}>
            <Text style={styles.gameName}>Erkenne das Geräusch</Text>
            <Text style={styles.gameScore}>
              {gameStats.byGame.guess_sound.correct} / {gameStats.byGame.guess_sound.total}
            </Text>
          </View>
          <View style={styles.gameRow}>
            <Text style={styles.gameName}>Finde das Paar</Text>
            <Text style={styles.gameScore}>
              {gameStats.byGame.match_photos.correct} / {gameStats.byGame.match_photos.total}
            </Text>
          </View>
        </View>

        {metrics.recentWords.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Zuletzt entdeckt</Text>
            <View style={styles.recentWrap}>
              {metrics.recentWords.map((w) => (
                <View key={w.id} style={styles.recentChip}>
                  <Ionicons name="checkmark-circle" size={16} color={Colors.green} />
                  <Text style={styles.recentText}>{formatGermanDisplay(w.german.fullName)}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <Text style={styles.sectionTitle}>Fortschritt nach Modulen</Text>
        <View style={styles.card}>
          {categories.map((cat) => {
            const catWords = getWordsByCategory(cat.id);
            const seen = catWords.filter((w) => Boolean(progressMap[w.id])).length;
            const pct = catWords.length > 0 ? Math.round((seen / catWords.length) * 100) : 0;
            const { cover } = getCategoryMedia(cat.id);
            return (
              <View key={cat.id} style={styles.catRow}>
                {cover ? (
                  <Image source={cover} style={styles.catImg} contentFit="cover" />
                ) : (
                  <View style={[styles.catImg, { backgroundColor: cat.accentColor }]} />
                )}
                <View style={styles.catInfo}>
                  <View style={styles.catTop}>
                    <Text style={styles.catName}>{cat.germanName}</Text>
                    <Text style={styles.catCount}>
                      {seen} / {catWords.length}
                    </Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${pct}%`, backgroundColor: cat.accentColor },
                      ]}
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingVertical: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderLeftWidth: 5,
    ...Shadows.card,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  statLabel: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  gameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gameName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  gameScore: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.blue,
  },
  recentWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  recentText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  catImg: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  catInfo: {
    flex: 1,
    gap: 5,
  },
  catTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  catName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  catCount: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
});

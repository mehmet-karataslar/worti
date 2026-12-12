import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar, CategoryCard, EmptyState, ScreenHeader } from '../../src/components';
import { PlaygroundBackdrop, WortiMascot, type MascotMood } from '../../src/components/games';
import {
  formatGermanDisplay,
  getCategoryById,
  getWordsByCategory,
} from '../../src/core/content/repository';
import { normalizeChildName } from '../../src/features/companion';
import { fillName, sayGerman } from '../../src/features/guide';
import { getWorld, type WorldQuest } from '../../src/features/worlds';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';
import type { Category } from '../../src/types';

type IconName = keyof typeof Ionicons.glyphMap;

export default function WorldScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();
  const world = useMemo(() => getWorld(id), [id]);

  const initialized = useAppStore((s) => s.initialized);
  const settings = useAppStore((s) => s.settings);
  const progressMap = useAppStore((s) => s.progressMap);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
  const playCategoryAudio = useAppStore((s) => s.playCategoryAudio);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const [mood, setMood] = useState<MascotMood>('happy');
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const categories = useMemo<Category[]>(
    () =>
      (world?.categoryIds ?? [])
        .map((catId) => getCategoryById(catId))
        .filter((c): c is Category => Boolean(c)),
    [world],
  );

  const story = world ? fillName(world.story, normalizeChildName(settings.childName)) : '';

  // Worti tells the world's one-sentence story on arrival.
  useEffect(() => {
    if (!initialized || !story) return;
    const timer = setTimeout(() => sayGerman(story, undefined, `world-story:${id}`), 400);
    return () => clearTimeout(timer);
  }, [initialized, story, id]);

  useEffect(
    () => () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
      stopAudio();
    },
    [stopAudio],
  );

  const exploredByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of categories) {
      let seen = 0;
      for (const w of getWordsByCategory(cat.id)) {
        if (progressMap[w.id]) seen += 1;
      }
      counts[cat.id] = seen;
    }
    return counts;
  }, [categories, progressMap]);

  if (!world || categories.length === 0) {
    return (
      <SafeAreaView style={styles.safeFallback} edges={['top']}>
        <ScreenHeader title="Worti" maxWidth={layout.containerMaxWidth} />
        <EmptyState
          icon="map-outline"
          title="Welt nicht gefunden"
          description="Diese Welt konnte leider nicht geladen werden."
        />
      </SafeAreaView>
    );
  }

  const handleCategoryPress = (category: Category) => {
    void playCategoryAudio(category.id);
    if (navTimerRef.current) clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(() => router.push(`/category/${category.id}`), 280);
  };

  /** Quests start with a surprise theme from this world, so every visit feels different. */
  const handleQuestPress = (quest: WorldQuest) => {
    const pick = categories[Math.floor(Math.random() * categories.length)];
    sayGerman(quest.german, undefined, `quest:${quest.route}`);
    setMood('celebrate');
    if (navTimerRef.current) clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(
      () => router.push(`${quest.route}?category=${pick.id}` as never),
      300,
    );
  };

  return (
    <PlaygroundBackdrop variant={world.backdrop}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader
          title={formatGermanDisplay(world.german)}
          accentColor={world.color}
          maxWidth={layout.containerMaxWidth}
          rightSlot={
            <View style={[styles.worldBadge, { backgroundColor: world.color }]}>
              <Ionicons name={world.icon as IconName} size={24} color="#FFFFFF" />
            </View>
          }
        />

        <FlatList
          key={`world-grid-${layout.categoryColumns}`}
          data={categories}
          keyExtractor={(item) => item.id}
          numColumns={layout.categoryColumns}
          style={styles.listFlex}
          contentContainerStyle={[
            styles.listContent,
            {
              maxWidth: layout.containerMaxWidth,
              paddingHorizontal: layout.horizontalPadding,
              gap: layout.gridGap,
            },
          ]}
          columnWrapperStyle={layout.categoryColumns > 1 ? { gap: layout.gridGap } : undefined}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <View style={styles.mascotWrap}>
                <WortiMascot
                  mood={mood}
                  size="sm"
                  speech={story}
                  onPress={() => {
                    setMood('celebrate');
                    sayGerman(story, undefined, `world-story:${id}`);
                  }}
                />
              </View>

              {world.quests && world.quests.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.questRow}
                >
                  {world.quests.map((quest) => (
                    <Pressable
                      key={quest.route}
                      accessibilityRole="button"
                      accessibilityLabel={`${quest.german} spielen`}
                      onPress={() => handleQuestPress(quest)}
                      style={({ pressed }) => [
                        styles.questCard,
                        { backgroundColor: quest.color },
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.questIcon}>
                        <Ionicons name={quest.icon as IconName} size={30} color={quest.color} />
                      </View>
                      <Text style={styles.questLabel} numberOfLines={2}>
                        {quest.german}
                      </Text>
                      <Ionicons name="play-circle" size={26} color="#FFFFFF" />
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <CategoryCard
              category={item}
              cardWidth={layout.categoryCardWidth}
              exploredCount={exploredByCategory[item.id] ?? 0}
              isPlaying={currentlyPlayingTag === `cat:${item.id}`}
              onPress={() => handleCategoryPress(item)}
            />
          )}
        />

        <BottomNavBar activeTab="discover" />
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  safeFallback: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  worldBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  listFlex: {
    flex: 1,
  },
  listContent: {
    width: '100%',
    alignSelf: 'center',
    paddingBottom: Spacing.xl,
  },
  headerBlock: {
    gap: Spacing.sm,
    paddingBottom: 2,
  },
  mascotWrap: {
    alignItems: 'center',
  },
  questRow: {
    gap: 10,
    paddingVertical: 4,
    paddingRight: 4,
  },
  questCard: {
    width: 124,
    minHeight: 132,
    borderRadius: Radii.lg,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  questIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  questLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 16,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
});

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar, EmptyState, ScreenHeader, WordCard } from '../../src/components';
import { getCategoryById, getWordsByCategory } from '../../src/core/content/repository';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();

  const category = useMemo(() => (id ? getCategoryById(id) : undefined), [id]);
  const words = useMemo(() => (id ? getWordsByCategory(id) : []), [id]);

  const favorites = useAppStore((s) => s.favorites);
  const settings = useAppStore((s) => s.settings);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
  const playCategoryAudio = useAppStore((s) => s.playCategoryAudio);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const playWordNaturalSound = useAppStore((s) => s.playWordNaturalSound);

  if (!category) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Worti" maxWidth={layout.containerMaxWidth} />
        <EmptyState
          icon="albums-outline"
          title="Kategorie nicht gefunden"
          description="Diese Kategorie konnte leider nicht geladen werden."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={category.germanTitle}
        subtitle={settings.showTurkishSubtitle ? category.turkishName : undefined}
        accentColor={category.accentColor}
        maxWidth={layout.containerMaxWidth}
        companion
        rightSlot={
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${category.germanTitle} vorlesen`}
              onPress={() => void playCategoryAudio(category.id)}
              style={({ pressed }) => [
                styles.iconBtn,
                { backgroundColor: category.accentColor },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="volume-high" size={20} color={Colors.textOnColor} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="In dieser Kategorie spielen"
              onPress={() => router.push(`/games?category=${category.id}`)}
              style={({ pressed }) => [styles.iconBtn, styles.gameBtn, pressed && styles.pressed]}
            >
              <Ionicons name="game-controller" size={20} color={Colors.orange} />
            </Pressable>
          </View>
        }
      />

      <FlatList
        key={`word-grid-${layout.wordColumns}`}
        data={words}
        keyExtractor={(item) => item.id}
        numColumns={layout.wordColumns}
        style={styles.listFlex}
        contentContainerStyle={[
          styles.listContent,
          {
            maxWidth: layout.containerMaxWidth,
            paddingHorizontal: layout.horizontalPadding,
            gap: layout.gridGap,
          },
        ]}
        columnWrapperStyle={layout.wordColumns > 1 ? { gap: layout.gridGap } : undefined}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <WordCard
            word={item}
            cardWidth={layout.wordCardWidth}
            compact={layout.isCompactMobile}
            isFavorite={favorites.includes(item.id)}
            isPlayingWord={currentlyPlayingTag === `word:${item.id}`}
            isPlayingSound={currentlyPlayingTag === `sound:${item.id}`}
            showTurkishSubtitle={settings.showTurkishSubtitle}
            onPlayWord={() =>
              void playWordPronunciation(item, {
                includeNaturalSound: false,
                tag: `word:${item.id}`,
              })
            }
            onPlaySound={() => void playWordNaturalSound(item)}
            onExpand={() => router.push(`/word/${item.id}?category=${category.id}`)}
          />
        )}
      />

      <BottomNavBar activeTab="discover" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  gameBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.9,
  },
  listFlex: {
    flex: 1,
  },
  listContent: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xl,
  },
});

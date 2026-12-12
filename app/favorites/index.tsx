import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar, EmptyState, WordCard } from '../../src/components';
import { HivdaCharacter } from '../../src/components/character';
import { getWordById } from '../../src/core/content/repository';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Spacing } from '../../src/theme';
import type { Word } from '../../src/types';

export default function FavoritesScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const favorites = useAppStore((s) => s.favorites);
  const settings = useAppStore((s) => s.settings);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const playWordNaturalSound = useAppStore((s) => s.playWordNaturalSound);
  const playInstruction = useAppStore((s) => s.playInstruction);

  const favoriteWords = useMemo(
    () =>
      favorites
        .map((id) => getWordById(id))
        .filter((w): w is Word => Boolean(w)),
    [favorites],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View
        style={[
          styles.header,
          { maxWidth: layout.containerMaxWidth, paddingHorizontal: layout.horizontalPadding },
        ]}
      >
        <View style={styles.titleRow}>
          <HivdaCharacter variant="bust" size={46} mood="happy" />
          <Text style={styles.title}>Favoriten</Text>
        </View>
        <Text style={styles.countBadge}>{favoriteWords.length}</Text>
      </View>

      {favoriteWords.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          iconColor={Colors.pink}
          title="Noch keine Favoriten"
          description="Tippe bei einem Wort auf das Herz, um es hier zu speichern."
          actionLabel="Vorlesen"
          onAction={() => void playInstruction('favorites_empty', 'instr:fav-empty')}
        />
      ) : (
        <FlatList
          key={`fav-grid-${layout.wordColumns}`}
          data={favoriteWords}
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
              isFavorite={true}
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
              onExpand={() => router.push(`/word/${item.id}`)}
            />
          )}
        />
      )}

      <BottomNavBar activeTab="favorites" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  countBadge: {
    backgroundColor: Colors.heartSoft,
    color: Colors.heart,
    fontSize: 16,
    fontWeight: '900',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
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

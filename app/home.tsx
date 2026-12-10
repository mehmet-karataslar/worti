import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar, CategoryCard, ParentGateModal } from '../src/components';
import { getCategories, getWordsByCategory } from '../src/core/content/repository';
import { useResponsiveLayout } from '../src/hooks/useResponsiveLayout';
import { useAppStore } from '../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../src/theme';
import type { Category } from '../src/types';

const BRAND_LETTERS = [
  { char: 'w', color: Colors.blue },
  { char: 'o', color: Colors.orange },
  { char: 'r', color: Colors.green },
  { char: 't', color: Colors.purple },
  { char: 'i', color: Colors.pink },
];

export default function HomeScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const categories = useMemo(() => getCategories(), []);
  const progressMap = useAppStore((s) => s.progressMap);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
  const playCategoryAudio = useAppStore((s) => s.playCategoryAudio);
  const playInstruction = useAppStore((s) => s.playInstruction);
  const [gateVisible, setGateVisible] = useState(false);

  const exploredByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of categories) {
      const catWords = getWordsByCategory(cat.id);
      let seen = 0;
      for (const w of catWords) {
        if (progressMap[w.id]) seen += 1;
      }
      counts[cat.id] = seen;
    }
    return counts;
  }, [categories, progressMap]);

  const handleCategoryPress = (category: Category) => {
    void playCategoryAudio(category.id);
    setTimeout(() => {
      router.push(`/category/${category.id}`);
    }, 280);
  };

  const inlineHeader = layout.width >= 900;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View
        style={[
          styles.headerShell,
          { maxWidth: layout.containerMaxWidth, paddingHorizontal: layout.horizontalPadding },
        ]}
      >
        <View style={styles.header}>
          <View>
            <View style={styles.brandRow}>
              {BRAND_LETTERS.map((item, index) => (
                <Text
                  key={index}
                  style={[
                    styles.brandLetter,
                    layout.isCompactMobile && styles.brandLetterCompact,
                    { color: item.color },
                  ]}
                >
                  {item.char}
                </Text>
              ))}
            </View>
            <Text style={styles.tagline}>Entdecke deine Welt.</Text>
          </View>

          {inlineHeader && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hallo! Was entdecken wir heute?"
              onPress={() => void playInstruction('greeting', 'instr:greeting')}
              style={({ pressed }) => [
                styles.greetingInline,
                currentlyPlayingTag === 'instr:greeting' && styles.greetingActive,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.speakerCircle}>
                <Ionicons name="volume-high" size={20} color={Colors.textOnColor} />
              </View>
              <Text style={styles.greetingText}>Hallo! Was entdecken wir heute?</Text>
            </Pressable>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Elternbereich"
            onPress={() => setGateVisible(true)}
            style={({ pressed }) => [styles.parentBtn, pressed && styles.pressed]}
          >
            <Ionicons name="settings-outline" size={22} color={Colors.textSecondary} />
          </Pressable>
        </View>

        {!inlineHeader && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hallo! Was entdecken wir heute?"
            onPress={() => void playInstruction('greeting', 'instr:greeting')}
            style={({ pressed }) => [
              styles.greetingBanner,
              currentlyPlayingTag === 'instr:greeting' && styles.greetingActive,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.speakerCircle}>
              <Ionicons name="volume-high" size={20} color={Colors.textOnColor} />
            </View>
            <Text style={styles.greetingText}>Hallo! Was entdecken wir heute?</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        key={`cat-grid-${layout.categoryColumns}`}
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
        columnWrapperStyle={
          layout.categoryColumns > 1 ? { gap: layout.gridGap } : undefined
        }
        showsVerticalScrollIndicator={false}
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

      <ParentGateModal
        visible={gateVisible}
        onClose={() => setGateVisible(false)}
        onSuccess={() => {
          setGateVisible(false);
          router.push('/settings');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerShell: {
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    gap: Spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  brandLetter: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandLetterCompact: {
    fontSize: 28,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: -2,
  },
  parentBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  greetingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  greetingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    maxWidth: 420,
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  greetingActive: {
    borderColor: Colors.blue,
  },
  speakerCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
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

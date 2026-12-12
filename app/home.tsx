import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar, CategoryCard, ParentGateModal } from '../src/components';
import { WortiMascot, type MascotMood } from '../src/components/games';
import { getCategories, getWordsByCategory } from '../src/core/content/repository';
import {
  getIdleNudge,
  getTapChatLine,
  normalizeChildName,
} from '../src/features/companion';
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
  const initialized = useAppStore((s) => s.initialized);
  const settings = useAppStore((s) => s.settings);
  const progressMap = useAppStore((s) => s.progressMap);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
  const welcomeGreeting = useAppStore((s) => s.welcomeGreeting);
  const hasSpokenSessionWelcome = useAppStore((s) => s.hasSpokenSessionWelcome);
  const playCategoryAudio = useAppStore((s) => s.playCategoryAudio);
  const speakCompanionLine = useAppStore((s) => s.speakCompanionLine);
  const markSessionWelcomeSpoken = useAppStore((s) => s.markSessionWelcomeSpoken);
  const [gateVisible, setGateVisible] = useState(false);

  const childName = normalizeChildName(settings.childName);
  const [tapIndex, setTapIndex] = useState(0);
  const [speechText, setSpeechText] = useState<string | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');
  const [interactionTick, setInteractionTick] = useState(0);
  const nudgeSpokenVisitRef = useRef(false);

  const activeSpeech = speechText ?? welcomeGreeting;

  // Speak welcome greeting once per app session
  useEffect(() => {
    if (!initialized || hasSpokenSessionWelcome) return;
    const timer = setTimeout(() => {
      markSessionWelcomeSpoken();
      setMascotMood('happy');
      void speakCompanionLine(welcomeGreeting, 'hivda-welcome');
    }, 450);
    return () => clearTimeout(timer);
  }, [initialized, hasSpokenSessionWelcome, welcomeGreeting, markSessionWelcomeSpoken, speakCompanionLine]);

  // Gentle 35-second idle nudge while Home is focused (once per visit)
  useFocusEffect(
    useCallback(() => {
      nudgeSpokenVisitRef.current = false;
      const timer = setTimeout(() => {
        if (nudgeSpokenVisitRef.current) return;
        if (useAppStore.getState().currentlyPlayingTag !== null) return;
        nudgeSpokenVisitRef.current = true;
        const nudge = getIdleNudge(childName);
        setSpeechText(nudge);
        setMascotMood('listening');
        void speakCompanionLine(nudge, 'hivda-nudge');
      }, 35000);
      return () => clearTimeout(timer);
    }, [childName, interactionTick, speakCompanionLine]),
  );

  const handleMascotPress = () => {
    setInteractionTick((t) => t + 1);
    const line = getTapChatLine(childName, tapIndex);
    setTapIndex((i) => i + 1);
    setSpeechText(line);
    setMascotMood('celebrate');
    void speakCompanionLine(line, `hivda-tap:${tapIndex}`);
  };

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
    setInteractionTick((t) => t + 1);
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
            <View style={styles.mascotInlineWrap}>
              <WortiMascot
                mood={mascotMood}
                size="sm"
                speech={activeSpeech}
                onPress={handleMascotPress}
              />
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Elternbereich"
            onPress={() => {
              setInteractionTick((t) => t + 1);
              setGateVisible(true);
            }}
            style={({ pressed }) => [styles.parentBtn, pressed && styles.pressed]}
          >
            <Ionicons name="settings-outline" size={22} color={Colors.textSecondary} />
          </Pressable>
        </View>

        {!inlineHeader && (
          <View style={styles.mascotBannerWrap}>
            <WortiMascot
              mood={mascotMood}
              size="sm"
              speech={activeSpeech}
              onPress={handleMascotPress}
            />
          </View>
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
        ListHeaderComponent={
          <View style={styles.studioRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Das Alphabet lernen"
              onPress={() => router.push('/alphabet' as never)}
              style={({ pressed }) => [
                styles.studioCard,
                { backgroundColor: Colors.purple },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.studioBadgeCircle}>
                <Text style={[styles.studioBadgeText, { color: Colors.purple }]}>ABC</Text>
              </View>
              <View style={styles.studioTextCol}>
                <Text style={styles.studioTitle}>Das Alphabet</Text>
                <Text style={styles.studioSub} numberOfLines={2}>
                  30 Buchstaben • Hören & Schreiben
                </Text>
              </View>
              <Ionicons name="arrow-forward-circle" size={28} color="#FFFFFF" />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Die Zahlen mit Früchten lernen"
              onPress={() => router.push('/numbers' as never)}
              style={({ pressed }) => [
                styles.studioCard,
                { backgroundColor: Colors.orange },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.studioBadgeCircle}>
                <Text style={[styles.studioBadgeText, { color: Colors.orange }]}>123</Text>
              </View>
              <View style={styles.studioTextCol}>
                <Text style={styles.studioTitle}>Die Zahlen</Text>
                <Text style={styles.studioSub} numberOfLines={2}>
                  0–20 • Mit Früchten zählen
                </Text>
              </View>
              <Ionicons name="arrow-forward-circle" size={28} color="#FFFFFF" />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tage, Wochen und Monate lernen"
              onPress={() => router.push('/calendar' as never)}
              style={({ pressed }) => [
                styles.studioCard,
                { backgroundColor: Colors.green },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.studioBadgeCircle}>
                <Ionicons name="calendar" size={24} color={Colors.green} />
              </View>
              <View style={styles.studioTextCol}>
                <Text style={styles.studioTitle}>Tage &amp; Monate</Text>
                <Text style={styles.studioSub} numberOfLines={2}>
                  7 Tage • Wochen • 12 Monate
                </Text>
              </View>
              <Ionicons name="arrow-forward-circle" size={28} color="#FFFFFF" />
            </Pressable>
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
  mascotBannerWrap: {
    marginVertical: Spacing.xs,
    alignItems: 'center',
  },
  mascotInlineWrap: {
    flex: 1,
    maxWidth: 480,
    alignItems: 'center',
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
  studioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  studioCard: {
    flex: 1,
    minWidth: 210,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: Radii.xl,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  studioBadgeCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  studioBadgeText: {
    fontSize: 16,
    fontWeight: '900',
  },
  studioTextCol: {
    flex: 1,
  },
  studioTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  studioSub: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.92)',
    marginTop: 2,
  },
});

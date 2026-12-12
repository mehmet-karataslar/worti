import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNavBar } from '../../src/components';
import { DrawingSvg } from '../../src/components/atelier';
import { PlaygroundBackdrop, WortiMascot } from '../../src/components/games';
import { formatGermanDisplay, getWordMedia } from '../../src/core/content/repository';
import {
  ATELIER_CATEGORIES,
  getTemplate,
  getTemplatesByCategory,
  type AtelierCategoryId,
  type ColoringTemplate,
} from '../../src/features/atelier';
import { guideLine, sayGerman, sayGuide } from '../../src/features/guide';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { useAtelierStore, type Artwork } from '../../src/stores/useAtelierStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

type AtelierTab = AtelierCategoryId | 'gallery';

type GridItem =
  | { kind: 'template'; key: string; template: ColoringTemplate }
  | { kind: 'artwork'; key: string; artwork: Artwork; template: ColoringTemplate };

export default function AtelierHubScreen() {
  const { tab: initialTab } = useLocalSearchParams<{ tab?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();

  const artworks = useAtelierStore((s) => s.artworks);
  const loadArtworks = useAtelierStore((s) => s.loadArtworks);
  const deleteArtwork = useAtelierStore((s) => s.deleteArtwork);
  const initialized = useAppStore((s) => s.initialized);

  const [tab, setTab] = useState<AtelierTab>(initialTab === 'gallery' ? 'gallery' : 'stories');
  const [speech, setSpeech] = useState(() => guideLine('atelierWelcome'));
  const [pendingDelete, setPendingDelete] = useState<Artwork | null>(null);

  useEffect(() => {
    if (initialTab === 'gallery') setTab('gallery');
  }, [initialTab]);

  useFocusEffect(
    useCallback(() => {
      void loadArtworks();
    }, [loadArtworks]),
  );

  // Greet once when the atelier opens — but stay quiet right after saving a picture,
  // because Worti is still telling the child where the picture went.
  useEffect(() => {
    if (!initialized || initialTab === 'gallery') return;
    const timer = setTimeout(() => {
      const spoken = sayGuide('atelierWelcome', { priority: 'ambient', minGapMs: 0 });
      if (spoken) setSpeech(spoken);
    }, 500);
    return () => clearTimeout(timer);
  }, [initialized, initialTab]);

  const columns = layout.width >= 900 ? 4 : layout.width >= 600 ? 3 : 2;
  const contentWidth = Math.min(layout.width, layout.containerMaxWidth) - layout.horizontalPadding * 2;
  const cardWidth = Math.floor((contentWidth - layout.gridGap * (columns - 1)) / columns);
  const artSize = cardWidth - 20;

  const items = useMemo<GridItem[]>(() => {
    if (tab === 'gallery') {
      const list: GridItem[] = [];
      for (const artwork of artworks) {
        const template = getTemplate(artwork.templateId);
        if (template) list.push({ kind: 'artwork', key: artwork.id, artwork, template });
      }
      return list;
    }
    return getTemplatesByCategory(tab).map((template) => ({
      kind: 'template',
      key: template.id,
      template,
    }));
  }, [tab, artworks]);

  const speakTemplate = (template: ColoringTemplate) => {
    sayGerman(
      formatGermanDisplay(template.german),
      template.wordId ? getWordMedia(template.wordId).pronunciation : undefined,
      `atelier:${template.id}`,
    );
  };

  const openTemplate = (template: ColoringTemplate) => {
    speakTemplate(template);
    router.push(`/atelier/paint?template=${template.id}` as never);
  };

  const openArtwork = (artwork: Artwork) => {
    router.push(`/atelier/paint?artwork=${artwork.id}` as never);
  };

  const selectTab = (next: AtelierTab, german: string) => {
    setTab(next);
    sayGerman(german, undefined, `atelier-tab:${next}`);
  };

  const renderItem = ({ item }: { item: GridItem }) => {
    if (item.kind === 'artwork') {
      return (
        <View style={[styles.card, { width: cardWidth }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mein Bild: ${item.template.german}. Weitermalen`}
            onPress={() => openArtwork(item.artwork)}
            style={({ pressed }) => [styles.artFrame, pressed && styles.pressed]}
          >
            <DrawingSvg
              template={item.template}
              size={artSize}
              mode="paint"
              actions={item.artwork.actions}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bild löschen"
            hitSlop={8}
            onPress={() => setPendingDelete(item.artwork)}
            style={({ pressed }) => [styles.trashBtn, pressed && styles.pressed]}
          >
            <Ionicons name="trash-outline" size={18} color={Colors.textSecondary} />
          </Pressable>
        </View>
      );
    }

    const isFree = item.template.id === 'free';
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.template.german} ausmalen`}
        onPress={() => openTemplate(item.template)}
        style={({ pressed }) => [styles.card, { width: cardWidth }, pressed && styles.pressed]}
      >
        <View style={styles.artFrame}>
          {isFree ? (
            <View style={[styles.freeArt, { width: artSize, height: artSize }]}>
              <Ionicons name="brush" size={Math.round(artSize * 0.42)} color={Colors.blue} />
              <View style={styles.freeDots}>
                {[Colors.pink, Colors.orange, Colors.green, Colors.purple].map((c) => (
                  <View key={c} style={[styles.freeDot, { backgroundColor: c }]} />
                ))}
              </View>
            </View>
          ) : (
            <DrawingSvg template={item.template} size={artSize} mode="outline" />
          )}
        </View>
        <View style={styles.cardLabelRow}>
          <Ionicons name="volume-medium" size={15} color={Colors.purple} />
          <Text style={styles.cardLabel} numberOfLines={1}>
            {formatGermanDisplay(item.template.german)}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <PlaygroundBackdrop variant="magic">
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.shell, { maxWidth: layout.containerMaxWidth }]}>
          <View style={[styles.header, { paddingHorizontal: layout.horizontalPadding }]}>
            <Text style={styles.title}>Mal-Atelier</Text>
            <View style={styles.mascotWrap}>
              <WortiMascot
                mood="happy"
                size="sm"
                speech={speech}
                onPress={() => {
                  const line = sayGuide('atelierWelcome');
                  if (line) setSpeech(line);
                }}
              />
            </View>
          </View>

          {/* Picture-only category chips; each one says its German name when tapped. */}
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.chipsRow,
                { paddingHorizontal: layout.horizontalPadding },
              ]}
            >
              <CategoryChip
                icon="images"
                label="Meine Bilder"
                color={Colors.pink}
                active={tab === 'gallery'}
                badge={artworks.length > 0 ? artworks.length : undefined}
                onPress={() => selectTab('gallery', 'Meine Bilder')}
              />
              {ATELIER_CATEGORIES.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  icon={cat.icon as keyof typeof Ionicons.glyphMap}
                  label={cat.german}
                  color={cat.color}
                  active={tab === cat.id}
                  onPress={() => selectTab(cat.id, cat.german)}
                />
              ))}
            </ScrollView>
          </View>

          <FlatList
            key={`atelier-grid-${columns}`}
            data={items}
            keyExtractor={(item) => item.key}
            numColumns={columns}
            renderItem={renderItem}
            style={styles.listFlex}
            contentContainerStyle={[
              styles.listContent,
              { paddingHorizontal: layout.horizontalPadding, gap: layout.gridGap },
            ]}
            columnWrapperStyle={columns > 1 ? { gap: layout.gridGap } : undefined}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="color-palette" size={52} color={Colors.pink} />
                </View>
                <Text style={styles.emptyTitle}>Noch keine Bilder</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Jetzt malen"
                  onPress={() => selectTab('stories', 'Geschichten')}
                  style={({ pressed }) => [styles.emptyBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="brush" size={26} color="#FFFFFF" />
                </Pressable>
              </View>
            }
          />
        </View>

        <BottomNavBar activeTab="atelier" />

        {/* Deleting needs a second, deliberate tap so pictures don't vanish by accident. */}
        <Modal
          visible={pendingDelete !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setPendingDelete(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Ionicons name="trash" size={40} color={Colors.heart} />
              <Text style={styles.modalTitle}>Bild löschen?</Text>
              <View style={styles.modalRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Nein, behalten"
                  onPress={() => setPendingDelete(null)}
                  style={({ pressed }) => [
                    styles.modalBtn,
                    { backgroundColor: Colors.success },
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="heart" size={30} color="#FFFFFF" />
                  <Text style={styles.modalBtnText}>Nein</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ja, löschen"
                  onPress={() => {
                    if (pendingDelete) void deleteArtwork(pendingDelete.id);
                    setPendingDelete(null);
                  }}
                  style={({ pressed }) => [
                    styles.modalBtn,
                    { backgroundColor: Colors.heart },
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="trash" size={30} color="#FFFFFF" />
                  <Text style={styles.modalBtnText}>Ja</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

interface CategoryChipProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  active: boolean;
  badge?: number;
  onPress: () => void;
}

function CategoryChip({ icon, label, color, active, badge, onPress }: CategoryChipProps) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={styles.chip}
    >
      <View
        style={[
          styles.chipCircle,
          { borderColor: color },
          active && { backgroundColor: color, transform: [{ scale: 1.08 }] },
        ]}
      >
        <Ionicons name={icon} size={30} color={active ? '#FFFFFF' : color} />
        {badge ? (
          <View style={styles.chipBadge}>
            <Text style={styles.chipBadgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.chipLabel, active && { color, fontWeight: '900' }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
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
    paddingTop: Spacing.sm,
    gap: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  mascotWrap: {
    alignItems: 'flex-start',
  },
  chipsRow: {
    paddingVertical: Spacing.sm,
    gap: 10,
  },
  chip: {
    width: 78,
    alignItems: 'center',
    gap: 5,
  },
  chipCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.surface,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  chipBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 5,
    backgroundColor: Colors.heart,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  chipLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 13,
  },
  listFlex: {
    flex: 1,
  },
  listContent: {
    paddingTop: 4,
    paddingBottom: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 10,
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  artFrame: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  freeArt: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#F4F9FF',
  },
  freeDots: {
    flexDirection: 'row',
    gap: 8,
  },
  freeDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  cardLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 8,
    maxWidth: '100%',
  },
  cardLabel: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  trashBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingTop: Spacing.xxl,
    gap: Spacing.sm,
  },
  emptyIcon: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  emptyBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.floating,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadows.floating,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  modalRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
    minHeight: 84,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  modalBtnText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
});

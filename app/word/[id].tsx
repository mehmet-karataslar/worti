import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, ScreenHeader } from '../../src/components';
import { HivdaCharacter } from '../../src/components/character';
import {
  formatGermanDisplay,
  getWordById,
  getWordMedia,
  getWordsByCategory,
} from '../../src/core/content/repository';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing, getArticleColor } from '../../src/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export default function WordDetailScreen() {
  const { id, category } = useLocalSearchParams<{ id: string; category?: string }>();
  const router = useRouter();
  const layout = useResponsiveLayout();

  const initialWord = useMemo(() => (id ? getWordById(id) : undefined), [id]);
  const activeCategoryId = category ?? initialWord?.categories[0] ?? '';
  const siblings = useMemo(
    () => (activeCategoryId ? getWordsByCategory(activeCategoryId) : []),
    [activeCategoryId],
  );

  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const idx = siblings.findIndex((w) => w.id === id);
    return idx >= 0 ? idx : 0;
  });

  useEffect(() => {
    const idx = siblings.findIndex((w) => w.id === id);
    if (idx >= 0) {
      setActiveIndex(idx);
    }
  }, [id, siblings]);

  const word = useMemo(() => {
    if (siblings.length > 0 && activeIndex >= 0 && activeIndex < siblings.length) {
      return siblings[activeIndex];
    }
    return initialWord;
  }, [siblings, activeIndex, initialWord]);

  const prevWord = activeIndex > 0 ? siblings[activeIndex - 1] : null;
  const nextWord =
    activeIndex >= 0 && activeIndex < siblings.length - 1 ? siblings[activeIndex + 1] : null;

  const favorites = useAppStore((s) => s.favorites);
  const settings = useAppStore((s) => s.settings);
  const currentlyPlayingTag = useAppStore((s) => s.currentlyPlayingTag);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const playWordPronunciation = useAppStore((s) => s.playWordPronunciation);
  const playWordNaturalSound = useAppStore((s) => s.playWordNaturalSound);
  const recordDetailView = useAppStore((s) => s.recordDetailView);

  useEffect(() => {
    if (word) {
      void recordDetailView(word.id);
    }
  }, [word, recordDetailView]);

  const dragX = useRef(new Animated.Value(0)).current;
  const tapBounce = useRef(new Animated.Value(1)).current;
  const hintOpacity = useRef(new Animated.Value(1)).current;
  const [hasSwiped, setHasSwiped] = useState(false);
  const [dragDirection, setDragDirection] = useState<'prev' | 'next' | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(360);

  const isAnimatingRef = useRef(false);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const siblingsRef = useRef(siblings);
  siblingsRef.current = siblings;
  const stageWidthRef = useRef(stageWidth);
  stageWidthRef.current = stageWidth;

  const triggerLightHaptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const hideSwipeHint = useCallback(() => {
    if (hasSwiped) return;
    setHasSwiped(true);
    Animated.timing(hintOpacity, {
      toValue: 0,
      duration: 260,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [hasSwiped, hintOpacity]);

  const animateSwipe = useCallback(
    (direction: 'prev' | 'next') => {
      if (isAnimatingRef.current) return;
      const curIdx = activeIndexRef.current;
      const list = siblingsRef.current;
      const targetIdx = direction === 'next' ? curIdx + 1 : curIdx - 1;
      if (targetIdx < 0 || targetIdx >= list.length) {
        Animated.spring(dragX, {
          toValue: 0,
          friction: 6,
          tension: 90,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start(() => setDragDirection(null));
        return;
      }

      isAnimatingRef.current = true;
      setDragDirection(direction);
      hideSwipeHint();
      triggerLightHaptic();

      const exitX = (direction === 'next' ? -1 : 1) * Math.max(stageWidthRef.current * 1.25, 420);
      Animated.timing(dragX, {
        toValue: exitX,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start(() => {
        const nextItem = list[targetIdx];
        setActiveIndex(targetIdx);
        dragX.setValue(0);
        setDragDirection(null);
        tapBounce.setValue(0.95);
        Animated.spring(tapBounce, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start(() => {
          isAnimatingRef.current = false;
        });

        if (nextItem) {
          void playWordPronunciation(nextItem, {
            includeNaturalSound: settings.autoPlayNaturalSound,
            tag: `detail-swipe:${nextItem.id}`,
          });
        }
      });
    },
    [dragX, tapBounce, hideSwipeHint, triggerLightHaptic, playWordPronunciation, settings.autoPlayNaturalSound],
  );

  const animateSwipeRef = useRef(animateSwipe);
  animateSwipeRef.current = animateSwipe;

  const handleCardTap = useCallback(() => {
    if (!word || isAnimatingRef.current) return;
    triggerLightHaptic();
    tapBounce.setValue(0.96);
    Animated.sequence([
      Animated.spring(tapBounce, {
        toValue: 1.03,
        friction: 4,
        tension: 150,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(tapBounce, {
        toValue: 1,
        friction: 5,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
    void playWordPronunciation(word, {
      includeNaturalSound: false,
      tag: `detail-wort:${word.id}`,
    });
  }, [word, triggerLightHaptic, tapBounce, playWordPronunciation]);

  const handleCardTapRef = useRef(handleCardTap);
  handleCardTapRef.current = handleCardTap;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gs) =>
          !isAnimatingRef.current &&
          Math.abs(gs.dx) > 8 &&
          Math.abs(gs.dx) > Math.abs(gs.dy),
        onPanResponderMove: (_evt, gs) => {
          if (isAnimatingRef.current) return;
          const curIdx = activeIndexRef.current;
          const total = siblingsRef.current.length;
          const hasPrev = curIdx > 0;
          const hasNext = curIdx < total - 1;

          let clampedDx = gs.dx;
          if ((gs.dx > 0 && !hasPrev) || (gs.dx < 0 && !hasNext)) {
            clampedDx = gs.dx * 0.26;
          }
          dragX.setValue(clampedDx);
          if (gs.dx < -14) {
            setDragDirection((prev) => (prev === 'next' ? prev : 'next'));
          } else if (gs.dx > 14) {
            setDragDirection((prev) => (prev === 'prev' ? prev : 'prev'));
          } else {
            setDragDirection(null);
          }
        },
        onPanResponderRelease: (_evt, gs) => {
          if (isAnimatingRef.current) return;
          const threshold = Math.min(115, stageWidthRef.current * 0.22);
          const curIdx = activeIndexRef.current;
          const total = siblingsRef.current.length;
          const hasPrev = curIdx > 0;
          const hasNext = curIdx < total - 1;

          if ((gs.dx < -threshold || gs.vx < -0.45) && hasNext) {
            animateSwipeRef.current('next');
          } else if ((gs.dx > threshold || gs.vx > 0.45) && hasPrev) {
            animateSwipeRef.current('prev');
          } else {
            Animated.spring(dragX, {
              toValue: 0,
              friction: 6,
              tension: 90,
              useNativeDriver: USE_NATIVE_DRIVER,
            }).start(() => setDragDirection(null));
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(dragX, {
            toValue: 0,
            friction: 6,
            tension: 90,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start(() => setDragDirection(null));
        },
      }),
    [dragX],
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        animateSwipeRef.current('next');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        animateSwipeRef.current('prev');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const dotWindow = useMemo(() => {
    const total = siblings.length;
    if (total <= 1) return [];
    const maxDots = Math.min(7, total);
    let start = Math.max(0, activeIndex - 3);
    if (start + maxDots > total) {
      start = Math.max(0, total - maxDots);
    }
    return Array.from({ length: maxDots }, (_, idx) => start + idx);
  }, [siblings.length, activeIndex]);

  if (!word) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Worti" maxWidth={layout.narrowMaxWidth} />
        <EmptyState
          icon="image-outline"
          title="Wort nicht gefunden"
          description="Dieses Wort konnte nicht geladen werden."
        />
      </SafeAreaView>
    );
  }

  const media = getWordMedia(word.id);
  const fullImage = media.image ?? media.thumbnail;
  const peekWord = dragDirection === 'prev' ? prevWord : nextWord;
  const peekMedia = peekWord ? getWordMedia(peekWord.id) : null;
  const peekImage = peekMedia ? peekMedia.image ?? peekMedia.thumbnail : null;

  const isFav = favorites.includes(word.id);
  const displayTitle = formatGermanDisplay(word.german.fullName);
  const articleColor = getArticleColor(word.german.article);
  const soundLabel = word.type === 'animal' ? 'Tierlaut' : 'Geräusch';
  const shellWidth = layout.isMobile ? '100%' : Math.min(layout.width, 820);

  const rotateCard = dragX.interpolate({
    inputRange: [-320, 0, 320],
    outputRange: ['-11deg', '0deg', '11deg'],
    extrapolate: 'clamp',
  });
  const arcY = dragX.interpolate({
    inputRange: [-320, 0, 320],
    outputRange: [12, 0, 12],
    extrapolate: 'clamp',
  });
  const peekScale = dragX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: [1, 0.93, 1],
    extrapolate: 'clamp',
  });
  const peekOpacity = dragX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: [1, 0.65, 1],
    extrapolate: 'clamp',
  });
  const peekRotate = dragX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['0deg', '2.2deg', '0deg'],
    extrapolate: 'clamp',
  });
  const peekTranslateY = dragX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: [0, 8, 0],
    extrapolate: 'clamp',
  });
  const nextCueOpacity = dragX.interpolate({
    inputRange: [-110, -35, 0],
    outputRange: [1, 0, 0],
    extrapolate: 'clamp',
  });
  const prevCueOpacity = dragX.interpolate({
    inputRange: [0, 35, 110],
    outputRange: [0, 0, 1],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.shell, { maxWidth: shellWidth }]}>
        {/* Top Bar */}
        <View style={[styles.topBar, { paddingHorizontal: layout.horizontalPadding }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zurück"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
          </Pressable>

          <View style={styles.topCenter}>
            <HivdaCharacter variant="bust" size={46} mood="happy" waveSignal={activeIndex} />
            {siblings.length > 0 && (
              <View style={styles.counterPill}>
                <Text style={styles.counterText}>
                  {activeIndex + 1} / {siblings.length}
                </Text>
              </View>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isFav ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
            onPress={() => void toggleFavorite(word.id)}
            style={({ pressed }) => [
              styles.circleBtn,
              isFav && styles.favBtnActive,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={isFav ? 'heart' : 'heart-outline'}
              size={24}
              color={isFav ? Colors.heart : Colors.textSecondary}
            />
          </Pressable>
        </View>

        {/* Playful Stacked Card Deck Photo Stage */}
        <View
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0) setStageWidth(w);
          }}
          style={[
            styles.photoStage,
            { paddingHorizontal: layout.horizontalPadding },
            !layout.isMobile && { maxHeight: Math.min(layout.height * 0.62, 540) },
          ]}
        >
          <View style={styles.deckArea}>
            {/* Subtle third back card silhouette for tactile stack depth */}
            {siblings.length > 2 && nextWord ? (
              <View pointerEvents="none" style={[styles.photoFrame, styles.backCardDepth]} />
            ) : null}

            {/* Underlying peeking card (next or previous) */}
            {peekWord ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.photoFrame,
                  styles.peekCard,
                  {
                    opacity: peekOpacity,
                    transform: [
                      { scale: peekScale },
                      { translateY: peekTranslateY },
                      { rotate: peekRotate },
                    ],
                  },
                ]}
              >
                {peekImage ? (
                  <Image
                    source={peekImage}
                    style={styles.photo}
                    contentFit="contain"
                    transition={120}
                  />
                ) : (
                  <View style={styles.photoPlaceholder} />
                )}
              </Animated.View>
            ) : null}

            {/* Active draggable & bouncy front photo card */}
            <Animated.View
              {...panResponder.panHandlers}
              style={[
                styles.photoFrame,
                styles.frontCard,
                {
                  transform: [
                    { translateX: dragX },
                    { translateY: arcY },
                    { rotate: rotateCard },
                    { scale: tapBounce },
                  ],
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${displayTitle} anhören`}
                onPress={handleCardTap}
                style={styles.frontCardPressable}
              >
                {fullImage ? (
                  <Image
                    source={fullImage}
                    style={styles.photo}
                    contentFit="contain"
                    transition={150}
                  />
                ) : (
                  <View style={styles.photoPlaceholder} />
                )}
              </Pressable>

              {nextWord ? (
                <Animated.View
                  pointerEvents="none"
                  style={[styles.swipeCueBubble, styles.swipeCueRight, { opacity: nextCueOpacity }]}
                >
                  <Ionicons name="arrow-forward" size={20} color={Colors.textOnColor} />
                </Animated.View>
              ) : null}

              {prevWord ? (
                <Animated.View
                  pointerEvents="none"
                  style={[styles.swipeCueBubble, styles.swipeCueLeft, { opacity: prevCueOpacity }]}
                >
                  <Ionicons name="arrow-back" size={20} color={Colors.textOnColor} />
                </Animated.View>
              ) : null}
            </Animated.View>

            {/* Desktop/Tablet floating side bubbles flanking the card deck */}
            {!layout.isMobile && siblings.length > 1 ? (
              <View pointerEvents="box-none" style={styles.sideNavOverlay}>
                <Pressable
                  disabled={!prevWord}
                  accessibilityRole="button"
                  accessibilityLabel="Vorheriges Wort"
                  onPress={() => animateSwipe('prev')}
                  style={({ pressed }) => [
                    styles.sideArrowBtn,
                    !prevWord && styles.sideArrowHidden,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
                </Pressable>

                <Pressable
                  disabled={!nextWord}
                  accessibilityRole="button"
                  accessibilityLabel="Nächstes Wort"
                  onPress={() => animateSwipe('next')}
                  style={({ pressed }) => [
                    styles.sideArrowBtn,
                    !nextWord && styles.sideArrowHidden,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="chevron-forward" size={24} color={Colors.textPrimary} />
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>

        {/* Word Title, Audio Controls & Animated Swipe Dots */}
        <View style={[styles.controlsArea, { paddingHorizontal: layout.horizontalPadding }]}>
          <View style={styles.titleBlock}>
            <View style={styles.titleRow}>
              <View style={[styles.articlePill, { backgroundColor: articleColor }]} />
              <Text
                style={[styles.wordTitle, layout.isCompactMobile && styles.wordTitleCompact]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {displayTitle}
              </Text>
            </View>
            {settings.showTurkishSubtitle && (
              <Text style={styles.turkishText}>{word.turkish.name}</Text>
            )}
          </View>

          <View style={styles.buttonsRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Wort anhören"
              onPress={() =>
                void playWordPronunciation(word, {
                  includeNaturalSound: false,
                  tag: `detail-wort:${word.id}`,
                })
              }
              style={({ pressed }) => [
                styles.audioBtn,
                styles.wortBtn,
                currentlyPlayingTag === `detail-wort:${word.id}` && styles.btnActiveRing,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="volume-high" size={24} color={Colors.textOnColor} />
              <Text style={styles.audioBtnText}>Wort</Text>
            </Pressable>

            {word.hasNaturalSound && media.naturalSound ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${soundLabel} anhören`}
                onPress={() => void playWordNaturalSound(word)}
                style={({ pressed }) => [
                  styles.audioBtn,
                  styles.soundBtn,
                  currentlyPlayingTag === `sound:${word.id}` && styles.btnActiveRing,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="musical-notes" size={24} color={Colors.textOnColor} />
                <Text style={styles.audioBtnText}>{soundLabel}</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Animated Progress Dots + Gentle Swipe Hint */}
          {siblings.length > 1 ? (
            <View style={styles.dotsSection}>
              <View style={styles.dotsRow}>
                {dotWindow.map((idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.dot,
                        isActive && [styles.dotActive, { backgroundColor: articleColor }],
                      ]}
                    />
                  );
                })}
              </View>

              {!hasSwiped ? (
                <Animated.View style={[styles.swipeHintPill, { opacity: hintOpacity }]}>
                  <Ionicons name="swap-horizontal" size={14} color={Colors.textSecondary} />
                  <Text style={styles.swipeHintText}>Wischen für nächstes Bild</Text>
                </Animated.View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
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
  topCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
  circleBtn: {
    width: 46,
    height: 46,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  favBtnActive: {
    backgroundColor: Colors.heartSoft,
    borderColor: Colors.pink,
  },
  counterPill: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  counterText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  photoStage: {
    flex: 7,
    paddingVertical: Spacing.xs,
  },
  deckArea: {
    flex: 1,
    position: 'relative',
  },
  photoFrame: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    padding: 8,
    borderWidth: 2,
    borderColor: Colors.surface,
    ...Shadows.floating,
  },
  backCardDepth: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    transform: [{ scale: 0.89 }, { translateY: 14 }, { rotate: '-2.2deg' }],
    opacity: 0.7,
  },
  peekCard: {
    ...StyleSheet.absoluteFill,
    borderColor: Colors.border,
  },
  frontCard: {
    flex: 1,
    zIndex: 4,
    borderColor: Colors.border,
  },
  frontCardPressable: {
    flex: 1,
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: Radii.lg,
  },
  photoPlaceholder: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.lg,
  },
  swipeCueBubble: {
    position: 'absolute',
    top: 18,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
    ...Shadows.card,
  },
  swipeCueRight: {
    right: 18,
  },
  swipeCueLeft: {
    left: 18,
  },
  sideNavOverlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    zIndex: 8,
  },
  sideArrowBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  sideArrowHidden: {
    opacity: 0,
  },
  controlsArea: {
    flex: 3,
    minHeight: 176,
    paddingBottom: Spacing.sm,
    justifyContent: 'space-evenly',
  },
  titleBlock: {
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  articlePill: {
    width: 12,
    height: 28,
    borderRadius: 6,
  },
  wordTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.textPrimary,
    textAlign: 'center',
    maxWidth: '90%',
  },
  wordTitleCompact: {
    fontSize: 26,
  },
  turkishText: {
    marginTop: 2,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: Radii.pill,
    ...Shadows.card,
  },
  wortBtn: {
    backgroundColor: Colors.blue,
  },
  soundBtn: {
    backgroundColor: Colors.orange,
  },
  btnActiveRing: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  audioBtnText: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textOnColor,
  },
  dotsSection: {
    alignItems: 'center',
    gap: 6,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.border,
  },
  dotActive: {
    width: 26,
  },
  swipeHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  swipeHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
});

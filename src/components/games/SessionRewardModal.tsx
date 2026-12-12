import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { formatGermanDisplay, getWordMedia } from '../../core/content/repository';
import { getSessionCelebration, normalizeChildName } from '../../features/companion';
import { useAppStore } from '../../stores/useAppStore';
import { Colors, getArticleColor, Radii, Shadows, Spacing } from '../../theme';
import type { Word } from '../../types';
import { CelebrationBurst } from './CelebrationBurst';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface SessionRewardModalProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  accentColor: string;
  starsEarned: number;
  practicedWords: Word[];
  onPlayWord: (word: Word) => void;
  onPlayAgain: () => void;
  onBackToHub: () => void;
}

export function SessionRewardModal({
  visible,
  title,
  subtitle = 'Tippe auf ein Bild, um das Wort nochmal zu hören:',
  accentColor,
  starsEarned,
  practicedWords,
  onPlayWord,
  onPlayAgain,
  onBackToHub,
}: SessionRewardModalProps) {
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const wasVisibleRef = useRef(false);
  const childName = normalizeChildName(useAppStore((s) => s.settings.childName));
  const speakCompanionLine = useAppStore((s) => s.speakCompanionLine);

  const [celebration, setCelebration] = React.useState(() => getSessionCelebration(childName));

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      wasVisibleRef.current = true;
      const next = getSessionCelebration(childName);
      setCelebration(next);

      scaleAnim.setValue(0.82);
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();

      const timer = setTimeout(() => {
        void speakCompanionLine(next.spoken, 'session-celebrate');
      }, 250);
      return () => clearTimeout(timer);
    }
    if (!visible) {
      wasVisibleRef.current = false;
    }
  }, [visible, childName, scaleAnim, speakCompanionLine]);

  const resolvedTitle = title
    ? title.toLowerCase().includes(childName.toLowerCase())
      ? title
      : `${title.replace(/!+$/, '')}, ${childName}!`
    : celebration.title;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onBackToHub}>
      <View style={styles.backdrop}>
        <CelebrationBurst trigger={visible ? 1 : 0} active={visible} />

        <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
          <View style={[styles.trophyCircle, { backgroundColor: '#FFF4DA' }]}>
            <Ionicons name="trophy" size={46} color={Colors.orange} />
          </View>

          <Text style={styles.title}>{resolvedTitle}</Text>

          <View style={styles.starsRow}>
            {Array.from({ length: Math.max(1, starsEarned) }).map((_, idx) => (
              <Ionicons key={idx} name="star" size={28} color={Colors.orange} />
            ))}
          </View>

          {practicedWords.length > 0 ? (
            <>
              <Text style={styles.subtitle}>{subtitle}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.stickersRow}
              >
                {practicedWords.map((word) => {
                  const media = getWordMedia(word.id);
                  const img = media.thumbnail ?? media.image;
                  const pillColor = getArticleColor(word.german.article);
                  return (
                    <Pressable
                      key={word.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${formatGermanDisplay(word.german.fullName)} anhören`}
                      onPress={() => onPlayWord(word)}
                      style={({ pressed }) => [
                        styles.stickerCard,
                        pressed && styles.pressed,
                      ]}
                    >
                      {img ? (
                        <Image
                          source={img}
                          style={styles.stickerImg}
                          contentFit="cover"
                          transition={120}
                        />
                      ) : null}
                      <View style={[styles.stickerLabelBox, { backgroundColor: pillColor }]}>
                        <Ionicons name="volume-medium" size={13} color={Colors.textOnColor} />
                        <Text style={styles.stickerLabel} numberOfLines={1}>
                          {formatGermanDisplay(word.german.fullName)}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          <View style={styles.actionsRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nochmal spielen"
              onPress={onPlayAgain}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: accentColor },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="refresh" size={22} color={Colors.textOnColor} />
              <Text style={styles.primaryBtnText}>Nochmal spielen</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Alle Spiele"
              onPress={onBackToHub}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Ionicons name="grid" size={20} color={Colors.textPrimary} />
              <Text style={styles.secondaryBtnText}>Alle Spiele</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.surface,
    ...Shadows.floating,
  },
  trophyCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.orange,
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginBottom: Spacing.md,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  stickersRow: {
    gap: 10,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  stickerCard: {
    width: 112,
    borderRadius: Radii.md,
    backgroundColor: Colors.background,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  stickerImg: {
    width: '100%',
    height: 86,
  },
  stickerLabelBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  stickerLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textOnColor,
    flexShrink: 1,
  },
  actionsRow: {
    width: '100%',
    gap: 10,
    marginTop: Spacing.lg,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: Radii.pill,
    ...Shadows.card,
  },
  primaryBtnText: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  secondaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
});

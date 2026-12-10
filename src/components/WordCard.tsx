import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatGermanDisplay, getWordMedia } from '../core/content/repository';
import { Colors, Radii, Shadows, getArticleColor } from '../theme';
import type { Word } from '../types';

interface WordCardProps {
  word: Word;
  cardWidth: number;
  isFavorite: boolean;
  isPlayingWord: boolean;
  isPlayingSound: boolean;
  showTurkishSubtitle: boolean;
  compact?: boolean;
  onPlayWord: () => void;
  onPlaySound: () => void;
  onExpand: () => void;
}

export function WordCard({
  word,
  cardWidth,
  isFavorite,
  isPlayingWord,
  isPlayingSound,
  showTurkishSubtitle,
  compact = false,
  onPlayWord,
  onPlaySound,
  onExpand,
}: WordCardProps) {
  const media = getWordMedia(word.id);
  const imgSource = media.thumbnail ?? media.image;
  const articleColor = getArticleColor(word.german.article);
  const displayTitle = formatGermanDisplay(word.german.fullName);
  const hasSound = word.hasNaturalSound && Boolean(media.naturalSound);
  const isPlayingAny = isPlayingWord || isPlayingSound;
  const soundLabel = compact
    ? 'Laut'
    : word.type === 'animal'
      ? 'Tierlaut'
      : 'Ton';
  const soundIcon = word.type === 'animal' ? 'paw' : 'musical-notes';

  return (
    <View
      style={[
        styles.card,
        { width: cardWidth },
        isPlayingWord && { borderColor: Colors.blue, borderWidth: 2.5 },
        isPlayingSound && !isPlayingWord && { borderColor: Colors.orange, borderWidth: 2.5 },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${displayTitle} abspielen`}
        onPress={onPlayWord}
        style={({ pressed }) => [styles.imageWrap, pressed && styles.pressedSoft]}
      >
        {imgSource ? (
          <Image
            source={imgSource}
            style={styles.image}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <View style={styles.imageFallback} />
        )}

        {isFavorite && (
          <View style={styles.favBadge}>
            <Ionicons name="heart" size={14} color={Colors.heart} />
          </View>
        )}

        {isPlayingAny && (
          <View
            style={[
              styles.playingBadge,
              { backgroundColor: isPlayingSound ? Colors.orange : Colors.blue },
            ]}
          >
            <Ionicons
              name={isPlayingSound ? 'musical-notes' : 'volume-high'}
              size={14}
              color={Colors.textOnColor}
            />
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${displayTitle} vergrößern`}
          onPress={(e) => {
            e.stopPropagation?.();
            onExpand();
          }}
          hitSlop={8}
          style={({ pressed }) => [styles.expandBtn, pressed && styles.expandPressed]}
        >
          <Ionicons name="expand-outline" size={16} color={Colors.textPrimary} />
        </Pressable>
      </Pressable>

      <View style={styles.caption}>
        <View style={styles.titleRow}>
          <View style={[styles.articleDot, { backgroundColor: articleColor }]} />
          <Text style={[styles.germanTitle, compact && styles.germanTitleCompact]} numberOfLines={1}>
            {displayTitle}
          </Text>
        </View>
        {showTurkishSubtitle && (
          <Text style={styles.turkishSub} numberOfLines={1}>
            {word.turkish.name}
          </Text>
        )}
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${displayTitle} Wort anhören`}
          onPress={onPlayWord}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.wordBtn,
            isPlayingWord && styles.actionBtnActive,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="volume-high" size={16} color={Colors.textOnColor} />
          <Text style={styles.actionText} numberOfLines={1}>
            Wort
          </Text>
        </Pressable>

        {hasSound ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${displayTitle} ${soundLabel} anhören`}
            onPress={onPlaySound}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.soundBtn,
              isPlayingSound && styles.actionBtnActive,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name={soundIcon} size={15} color={Colors.textOnColor} />
            <Text style={styles.actionText} numberOfLines={1}>
              {soundLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
  pressedSoft: {
    opacity: 0.94,
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1.18,
    backgroundColor: Colors.surfaceMuted,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageFallback: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
  },
  favBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playingBadge: {
    position: 'absolute',
    bottom: 7,
    left: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  expandPressed: {
    transform: [{ scale: 0.92 }],
    backgroundColor: Colors.surface,
  },
  caption: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
  },
  articleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  germanTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  germanTitleCompact: {
    fontSize: 14,
  },
  turkishSub: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  actionBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: Radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  wordBtn: {
    backgroundColor: Colors.blue,
  },
  soundBtn: {
    backgroundColor: Colors.orange,
  },
  actionBtnActive: {
    borderWidth: 2,
    borderColor: Colors.textPrimary,
  },
  actionText: {
    color: Colors.textOnColor,
    fontSize: 13,
    fontWeight: '800',
  },
});

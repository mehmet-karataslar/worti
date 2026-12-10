import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getCategoryMedia } from '../core/content/repository';
import { Colors, Radii, Shadows } from '../theme';
import type { Category } from '../types';

interface CategoryCardProps {
  category: Category;
  cardWidth: number;
  exploredCount: number;
  isPlaying: boolean;
  onPress: () => void;
}

export function CategoryCard({
  category,
  cardWidth,
  exploredCount,
  isPlaying,
  onPress,
}: CategoryCardProps) {
  const { cover } = getCategoryMedia(category.id);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={category.germanTitle}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width: cardWidth },
        isPlaying && { borderColor: category.accentColor, borderWidth: 3 },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.imageContainer}>
        {cover ? (
          <Image
            source={cover}
            style={styles.image}
            contentFit="cover"
            transition={180}
          />
        ) : (
          <View style={[styles.imageFallback, { backgroundColor: category.accentColor }]} />
        )}
        <View style={styles.countBadge}>
          <Text style={styles.countText}>
            {exploredCount > 0 ? `${exploredCount}/${category.targetCount}` : `${category.targetCount}`}
          </Text>
        </View>
        {isPlaying && (
          <View style={[styles.audioIndicator, { backgroundColor: category.accentColor }]}>
            <Ionicons name="volume-high" size={16} color={Colors.textOnColor} />
          </View>
        )}
      </View>

      <View style={[styles.footer, { backgroundColor: category.accentColor }]}>
        <Text style={styles.title} numberOfLines={1}>
          {category.germanName}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.surface,
    ...Shadows.card,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.93,
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1.25,
    backgroundColor: Colors.surfaceMuted,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageFallback: {
    flex: 1,
    opacity: 0.35,
  },
  countBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(30, 41, 59, 0.72)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  countText: {
    color: Colors.textOnColor,
    fontSize: 12,
    fontWeight: '700',
  },
  audioIndicator: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.textOnColor,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});

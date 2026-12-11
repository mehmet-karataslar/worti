import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, getArticleColor, Radii, Shadows } from '../../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface FlipPhotoCardProps {
  imageSource: number | null | undefined;
  size: number;
  flipped: boolean;
  selected?: boolean;
  matched: boolean;
  mismatch: boolean;
  label?: string;
  article?: string;
  backColor?: string;
  disabled?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}

export function FlipPhotoCard({
  imageSource,
  size,
  flipped,
  selected = false,
  matched,
  mismatch,
  label,
  article,
  backColor = Colors.green,
  disabled = false,
  accessibilityLabel,
  onPress,
}: FlipPhotoCardProps) {
  const flipAnim = useRef(new Animated.Value(flipped ? 1 : 0)).current;
  const wiggleAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(flipAnim, {
      toValue: flipped ? 1 : 0,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [flipped, flipAnim]);

  useEffect(() => {
    if (mismatch) {
      wiggleAnim.setValue(0);
      Animated.sequence([
        Animated.timing(wiggleAnim, { toValue: -8, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wiggleAnim, { toValue: 8, duration: 60, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wiggleAnim, { toValue: -5, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wiggleAnim, { toValue: 0, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
    }
  }, [mismatch, wiggleAnim]);

  useEffect(() => {
    if (matched) {
      Animated.sequence([
        Animated.spring(scaleAnim, { toValue: 1.06, friction: 4, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 5, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
    }
  }, [matched, scaleAnim]);

  const frontRotateY = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '0deg'],
  });
  const backRotateY = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.49, 0.51, 1],
    outputRange: [0, 0, 1, 1],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.49, 0.51, 1],
    outputRange: [1, 1, 0, 0],
  });

  const articleColor = article ? getArticleColor(article) : Colors.success;
  const frontBorderColor = matched ? Colors.success : selected ? Colors.blue : Colors.surface;

  return (
    <Animated.View
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          transform: [{ translateX: wiggleAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        onPress={onPress}
        style={styles.press}
      >
        {/* Card Back Face */}
        <Animated.View
          style={[
            styles.face,
            styles.backFace,
            {
              backgroundColor: backColor,
              opacity: backOpacity,
              transform: [{ perspective: 900 }, { rotateY: backRotateY }],
            },
          ]}
        >
          <View style={styles.backInnerRing}>
            <Ionicons name="star" size={Math.max(28, Math.floor(size * 0.28))} color="#FFFFFF" />
          </View>
        </Animated.View>

        {/* Card Front Face (Real Photo) */}
        <Animated.View
          style={[
            styles.face,
            styles.frontFace,
            {
              borderColor: frontBorderColor,
              borderWidth: matched || selected ? 5 : 3,
              opacity: frontOpacity,
              transform: [{ perspective: 900 }, { rotateY: frontRotateY }],
            },
          ]}
        >
          {imageSource ? (
            <Image source={imageSource} style={styles.image} contentFit="contain" transition={140} />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="image-outline" size={32} color={Colors.textMuted} />
            </View>
          )}

          {selected && !matched ? (
            <View style={styles.selectedBadge}>
              <Ionicons name="hand-left" size={16} color="#FFFFFF" />
            </View>
          ) : null}

          {matched ? (
            <View style={styles.matchedOverlay}>
              <View style={styles.checkBadge}>
                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
              </View>
              {label ? (
                <View style={[styles.wordPill, { backgroundColor: articleColor }]}>
                  <Text style={styles.wordPillText} numberOfLines={1}>
                    {label}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
  },
  press: {
    flex: 1,
  },
  face: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
    ...Shadows.card,
  },
  backFace: {
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backInnerRing: {
    width: '68%',
    height: '68%',
    borderRadius: Radii.md,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.55)',
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frontFace: {
    backgroundColor: Colors.surface,
    padding: 6,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: Radii.md,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceMuted,
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  matchedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(78, 166, 97, 0.22)',
    justifyContent: 'space-between',
    padding: 8,
  },
  checkBadge: {
    alignSelf: 'flex-end',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  wordPill: {
    width: '100%',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  wordPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
});

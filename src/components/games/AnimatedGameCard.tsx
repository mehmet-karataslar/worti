import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, getArticleColor, Radii, Shadows } from '../../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export type GameCardState = 'idle' | 'selected' | 'winner' | 'wrong' | 'hint';

interface AnimatedGameCardProps {
  imageSource: number | null | undefined;
  size: number;
  label?: string;
  article?: string;
  state: GameCardState;
  accentColor?: string;
  disabled?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}

export function AnimatedGameCard({
  imageSource,
  size,
  label,
  article,
  state,
  accentColor = Colors.blue,
  disabled = false,
  accessibilityLabel,
  onPress,
}: AnimatedGameCardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const wiggleAnim = useRef(new Animated.Value(0)).current;
  const hintAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (state === 'wrong') {
      wiggleAnim.setValue(0);
      Animated.sequence([
        Animated.timing(wiggleAnim, { toValue: -8, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wiggleAnim, { toValue: 8, duration: 65, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wiggleAnim, { toValue: -5, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wiggleAnim, { toValue: 5, duration: 55, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(wiggleAnim, { toValue: 0, duration: 50, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
    } else if (state === 'winner') {
      scaleAnim.setValue(0.95);
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1.06,
          friction: 4,
          tension: 140,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1.0,
          friction: 6,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    } else if (state === 'selected') {
      Animated.spring(scaleAnim, {
        toValue: 1.03,
        friction: 5,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    } else {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    }
  }, [state, scaleAnim, wiggleAnim]);

  useEffect(() => {
    if (state !== 'hint') {
      hintAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintAnim, {
          toValue: 1,
          duration: 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(hintAnim, {
          toValue: 0,
          duration: 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [state, hintAnim]);

  const handlePressIn = () => {
    if (disabled) return;
    Animated.spring(scaleAnim, {
      toValue: 0.94,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.spring(scaleAnim, {
      toValue: state === 'selected' ? 1.03 : 1,
      friction: 5,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const hintScale = hintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });
  const hintBounceY = hintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });

  const articleColor = article ? getArticleColor(article) : Colors.success;
  const borderColor =
    state === 'winner'
      ? Colors.success
      : state === 'selected'
        ? accentColor
        : state === 'hint'
          ? Colors.orange
          : Colors.border;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          opacity: state === 'wrong' ? 0.42 : 1,
          transform: [
            { translateX: wiggleAnim },
            { scale: state === 'hint' ? hintScale : scaleAnim },
          ],
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.card,
          {
            borderColor,
            borderWidth: state === 'idle' ? 3 : 5,
          },
        ]}
      >
        {imageSource ? (
          <Image source={imageSource} style={styles.image} contentFit="contain" transition={150} />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={34} color={Colors.textMuted} />
          </View>
        )}

        {state === 'selected' && (
          <View style={[styles.selectedBadge, { backgroundColor: accentColor }]}>
            <Ionicons name="hand-left" size={16} color={Colors.textOnColor} />
          </View>
        )}

        {state === 'hint' && (
          <Animated.View
            pointerEvents="none"
            style={[styles.hintBadge, { transform: [{ translateY: hintBounceY }] }]}
          >
            <Ionicons name="sparkles" size={18} color={Colors.textOnColor} />
          </Animated.View>
        )}

        {state === 'winner' && (
          <View style={styles.winnerOverlay}>
            <View style={styles.checkBadge}>
              <Ionicons name="checkmark" size={24} color={Colors.textOnColor} />
            </View>
            {label ? (
              <View style={[styles.winnerPill, { backgroundColor: articleColor }]}>
                <Text style={styles.winnerLabel} numberOfLines={2}>
                  {label}
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  card: {
    flex: 1,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    padding: 6,
    backgroundColor: Colors.surface,
    ...Shadows.card,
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
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  hintBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: Colors.surface,
    ...Shadows.card,
  },
  winnerOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(78, 166, 97, 0.24)',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
  },
  checkBadge: {
    alignSelf: 'flex-end',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: Colors.surface,
    ...Shadows.card,
  },
  winnerPill: {
    width: '100%',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  winnerLabel: {
    color: Colors.textOnColor,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
});

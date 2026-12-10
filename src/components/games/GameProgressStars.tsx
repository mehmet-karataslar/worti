import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Shadows } from '../../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface StarSlotProps {
  earned: boolean;
  justEarned: boolean;
  accentColor: string;
}

function StarSlot({ earned, justEarned, accentColor }: StarSlotProps) {
  const scale = useRef(new Animated.Value(earned ? 1 : 0.92)).current;

  useEffect(() => {
    if (justEarned) {
      scale.setValue(0.4);
      Animated.spring(scale, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    } else {
      Animated.timing(scale, {
        toValue: earned ? 1 : 0.92,
        duration: 180,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    }
  }, [earned, justEarned, scale]);

  return (
    <Animated.View
      style={[
        styles.slot,
        earned
          ? { backgroundColor: '#FFF4DA', borderColor: Colors.orange }
          : { backgroundColor: Colors.surfaceMuted, borderColor: Colors.border },
        { transform: [{ scale }] },
      ]}
    >
      <Ionicons
        name={earned ? 'star' : 'star-outline'}
        size={22}
        color={earned ? Colors.orange : accentColor}
        style={!earned ? styles.unearnedIcon : undefined}
      />
    </Animated.View>
  );
}

interface GameProgressStarsProps {
  total: number;
  filled: number;
  accentColor?: string;
}

export function GameProgressStars({
  total,
  filled,
  accentColor = Colors.orange,
}: GameProgressStarsProps) {
  const prevFilledRef = useRef(filled);
  const justEarnedIndex = filled > prevFilledRef.current ? filled - 1 : -1;

  useEffect(() => {
    prevFilledRef.current = filled;
  }, [filled]);

  return (
    <View
      style={styles.container}
      accessibilityLabel={`${filled} von ${total} Sternen`}
    >
      <View style={styles.starsRow}>
        {Array.from({ length: total }).map((_, idx) => (
          <StarSlot
            key={idx}
            earned={idx < filled}
            justEarned={idx === justEarnedIndex}
            accentColor={accentColor}
          />
        ))}
      </View>
      <Text style={styles.counterText}>
        {filled}/{total}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignSelf: 'center',
    ...Shadows.card,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  unearnedIcon: {
    opacity: 0.45,
  },
  counterText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginLeft: 2,
  },
});

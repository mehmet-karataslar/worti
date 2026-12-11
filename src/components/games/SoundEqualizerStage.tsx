import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, PALETTE_CYCLE, Radii, Shadows } from '../../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const BAR_RATIOS = [0.42, 0.78, 0.56, 1.0, 0.64, 0.86, 0.48];

interface SoundEqualizerStageProps {
  isPlaying: boolean;
  color?: string;
  label: string;
  onPress: () => void;
}

export function SoundEqualizerStage({
  isPlaying,
  color = Colors.orange,
  label,
  onPress,
}: SoundEqualizerStageProps) {
  const barAnims = useRef(BAR_RATIOS.map(() => new Animated.Value(0.3))).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loops = barAnims.map((anim, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: isPlaying ? BAR_RATIOS[idx] : 0.25 + (idx % 2) * 0.14,
            duration: (isPlaying ? 210 : 620) + idx * 45,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(anim, {
            toValue: isPlaying ? 0.22 : 0.16,
            duration: (isPlaying ? 210 : 620) + idx * 35,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [isPlaying, barAnims]);

  const handlePress = () => {
    btnScale.setValue(0.92);
    Animated.spring(btnScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} abspielen`}
      onPress={handlePress}
      style={styles.card}
    >
      <View style={styles.barsRow}>
        {barAnims.map((anim, idx) => (
          <Animated.View
            key={idx}
            style={[
              styles.bar,
              {
                backgroundColor: PALETTE_CYCLE[idx % PALETTE_CYCLE.length],
                transform: [{ scaleY: anim }],
              },
            ]}
          />
        ))}
      </View>

      <Animated.View
        style={[
          styles.playPill,
          { backgroundColor: color, transform: [{ scale: btnScale }] },
        ]}
      >
        <Ionicons name="musical-notes" size={24} color="#FFFFFF" />
        <Text style={styles.label}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 10,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.floating,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
  },
  bar: {
    width: 12,
    height: 42,
    borderRadius: 6,
  },
  playPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: Radii.pill,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  label: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
